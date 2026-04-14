// Pagina de pagamento unificada.
// Suporta checkout do carrinho e confirmacao de marcacoes.
function obterUrlApiBase() {
  const hostnameAtual = window.location.hostname;
  const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
  return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

// Configuracao base do modulo e chave do rascunho partilhado com marcacao.
const URL_API_BASE = obterUrlApiBase();
const CHAVE_RASCUNHO_MARCACAO = "pagamentoMarcacaoDraft";

// Enum simples para distinguir os dois fluxos suportados pela pagina.
const TIPOS_FLUXO = {
  CARRINHO: "carrinho",
  MARCACAO: "marcacao"
};

const tipoFluxoAtual = obterTipoFluxoAtual();

// Referencias DOM centralizadas para manter a interface previsivel.
const elementosPagamento = {
  formulario: document.getElementById("paymentForm"),
  mensagem: document.getElementById("paymentMsg"),
  botaoConfirmar: document.getElementById("btnConfirmPayment"),
  botaoVoltar: document.getElementById("paymentBackLink"),
  titulo: document.getElementById("pagamentoTitulo"),
  subtitulo: document.getElementById("pagamentoSubtitle"),
  resumoSubtitulo: document.getElementById("resumoSubtitle"),
  nome: document.getElementById("paymentName"),
  telefone: document.getElementById("paymentPhone"),
  email: document.getElementById("paymentEmail"),
  morada: document.getElementById("paymentAddress"),
  codigoPostal: document.getElementById("paymentPostalCode"),
  localidade: document.getElementById("paymentCity"),
  campoMorada: document.getElementById("paymentFieldAddress"),
  campoCodigoPostal: document.getElementById("paymentFieldPostalCode"),
  campoLocalidade: document.getElementById("paymentFieldCity"),
  campoEntrega: document.getElementById("paymentDeliveryOptions"),
  dicaEntrega: document.getElementById("deliveryHint"),
  termos: document.getElementById("paymentTerms"),
  notas: document.getElementById("paymentNotes"),
  metodoExtra: document.getElementById("metodoExtra"),
  campoMbway: document.getElementById("fieldMbway"),
  inputMbway: document.getElementById("paymentMbway"),
  campoCartao: document.getElementById("fieldCartaoStripe"),
  campoQrCode: document.getElementById("fieldQrCode"),
  resumoItens: document.getElementById("summaryItems"),
  resumoSubtotal: document.getElementById("summarySubtotal"),
  resumoTaxa: document.getElementById("summaryFee"),
  resumoTotal: document.getElementById("summaryTotal"),
  notaResumo: document.getElementById("summaryNoteText")
};

// Cache em memoria do que foi lido do storage.
let itensCarrinhoCache = [];
let totalCarrinhoCache = 0;
let rascunhoMarcacaoCache = null;

// Stripe — inicializado apos carregar config do backend.
let stripeInstance = null;
let cardElement = null;
let cardElementMontado = false;
let configPagamento = {};

// --- Sessao, storage e normalizacao base ---
function obterTipoFluxoAtual() {
  const parametrosPagina = new URLSearchParams(window.location.search);
  const tipoFluxo = parametrosPagina.get("tipo");
  return tipoFluxo === TIPOS_FLUXO.MARCACAO ? TIPOS_FLUXO.MARCACAO : TIPOS_FLUXO.CARRINHO;
}

function lerObjetoStorage(chaveStorage) {
  try {
    const valorStorage = localStorage.getItem(chaveStorage);
    if (!valorStorage) return null;
    return JSON.parse(valorStorage);
  } catch {
    return null;
  }
}

function normalizarTokenAutenticacao(tokenBruto) {
  if (!tokenBruto) return "";

  let tokenNormalizado = String(tokenBruto).trim();
  if (!tokenNormalizado) return "";

  if (
    (tokenNormalizado.startsWith("\"") && tokenNormalizado.endsWith("\"")) ||
    (tokenNormalizado.startsWith("'") && tokenNormalizado.endsWith("'"))
  ) {
    tokenNormalizado = tokenNormalizado.slice(1, -1).trim();
  }

  while (tokenNormalizado.toLowerCase().startsWith("bearer ")) {
    tokenNormalizado = tokenNormalizado.slice(7).trim();
  }

  return tokenNormalizado;
}

function obterSessaoAutenticacao() {
  const utilizadorPadrao = lerObjetoStorage("pitstop_user");
  const utilizadorLegado = lerObjetoStorage("user");

  if (!utilizadorPadrao && utilizadorLegado) {
    localStorage.setItem("pitstop_user", JSON.stringify(utilizadorLegado));
  }

  const tokenPadrao = normalizarTokenAutenticacao(localStorage.getItem("pitstop_token"));
  const tokenLegado = normalizarTokenAutenticacao(localStorage.getItem("token"));

  if (!tokenPadrao && tokenLegado) {
    localStorage.setItem("pitstop_token", tokenLegado);
  }

  return {
    utilizadorAtual: utilizadorPadrao || utilizadorLegado || null,
    tokenAutenticacao: tokenPadrao || tokenLegado || ""
  };
}

function normalizarTexto(textoOriginal) {
  return String(textoOriginal || "").trim();
}

function normalizarNumeros(textoOriginal) {
  return normalizarTexto(textoOriginal).replace(/\D/g, "");
}

function obterIdiomaAtual() {
  if (window.i18n && typeof window.i18n.getLang === "function") {
    return window.i18n.getLang();
  }

  return document.documentElement.lang || "pt";
}

function tPagamento(chave, fallback, params) {
  try {
    if (window.i18n && typeof window.i18n.t === "function") {
      const traduzido = window.i18n.t(chave, params);
      if (traduzido && traduzido !== chave) return traduzido;
    }
  } catch {}

  return fallback;
}

function definirTextoTraduzido(elemento, chave, fallback) {
  if (!elemento) return;
  elemento.setAttribute("data-i18n", chave);
  elemento.textContent = tPagamento(chave, fallback);
}

function formatarMoeda(valor) {
  return `EUR ${Number(valor || 0).toFixed(2)}`;
}

function formatarDataVisual(dataTexto) {
  if (!dataTexto) return "-";

  const dataConvertida = new Date(`${dataTexto}T00:00:00`);
  if (Number.isNaN(dataConvertida.getTime())) return dataTexto;

  const idiomaAtual = obterIdiomaAtual();
  const locale = idiomaAtual === "hi" ? "hi-IN" : idiomaAtual === "en" ? "en-GB" : "pt-PT";

  return dataConvertida.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

// --- Leitura do estado atual do carrinho/marcacao e mensagens de UI ---
function obterItensCarrinho() {
  if (typeof getCart === "function") {
    return getCart();
  }

  try {
    return JSON.parse(localStorage.getItem("pitstop_cart") || "[]");
  } catch {
    return [];
  }
}

function obterRascunhoMarcacao() {
  return lerObjetoStorage(CHAVE_RASCUNHO_MARCACAO);
}

function limparRascunhoMarcacao() {
  localStorage.removeItem(CHAVE_RASCUNHO_MARCACAO);
}

function calcularTotalCarrinho(listaItensCarrinho) {
  return (Array.isArray(listaItensCarrinho) ? listaItensCarrinho : []).reduce(
    (total, itemCarrinho) => total + (Number(itemCarrinho.price) || 0) * (Number(itemCarrinho.qty) || 1),
    0
  );
}

function definirMensagem(tipoMensagem, textoMensagem, chaveTraducao = "", fallbackTraducao = "") {
  if (!elementosPagamento.mensagem) return;

  elementosPagamento.mensagem.classList.remove("is-error", "is-success");
  elementosPagamento.mensagem.textContent = textoMensagem || "";
  elementosPagamento.mensagem.dataset.i18nKey = chaveTraducao;
  elementosPagamento.mensagem.dataset.i18nFallback = fallbackTraducao;

  if (!textoMensagem) return;
  if (tipoMensagem === "erro") elementosPagamento.mensagem.classList.add("is-error");
  if (tipoMensagem === "sucesso") elementosPagamento.mensagem.classList.add("is-success");
}

function definirMensagemTraduzida(tipoMensagem, chaveTraducao, fallbackTraducao) {
  definirMensagem(
    tipoMensagem,
    tPagamento(chaveTraducao, fallbackTraducao),
    chaveTraducao,
    fallbackTraducao
  );
}

function atualizarMensagemTraduzidaAtual() {
  if (!elementosPagamento.mensagem) return;

  const chaveTraducao = elementosPagamento.mensagem.dataset.i18nKey;
  if (!chaveTraducao || !elementosPagamento.mensagem.textContent) return;

  elementosPagamento.mensagem.textContent = tPagamento(
    chaveTraducao,
    elementosPagamento.mensagem.dataset.i18nFallback || elementosPagamento.mensagem.textContent
  );
}

function limparMensagem() {
  definirMensagem("", "");
}

// --- Regras dinamicas do formulario conforme entrega e metodo de pagamento ---
function obterMetodoSelecionado() {
  const radioSelecionado = document.querySelector("input[name='metodoPagamento']:checked");
  return radioSelecionado ? radioSelecionado.value : "";
}

function obterTipoEntregaSelecionado() {
  const radioSelecionado = document.querySelector("input[name='tipoEntrega']:checked");
  return radioSelecionado ? radioSelecionado.value : "morada";
}

function setObrigatorioCampoEndereco(ativo) {
  if (elementosPagamento.morada) {
    elementosPagamento.morada.required = ativo;
    elementosPagamento.morada.disabled = !ativo;
  }
  if (elementosPagamento.codigoPostal) {
    elementosPagamento.codigoPostal.required = ativo;
    elementosPagamento.codigoPostal.disabled = !ativo;
  }
  if (elementosPagamento.localidade) {
    elementosPagamento.localidade.required = ativo;
    elementosPagamento.localidade.disabled = !ativo;
  }
}

function mostrarCamposEndereco(ativo) {
  const camposEndereco = [
    elementosPagamento.campoMorada,
    elementosPagamento.campoCodigoPostal,
    elementosPagamento.campoLocalidade
  ];

  camposEndereco.forEach(campoEndereco => {
    if (!campoEndereco) return;
    campoEndereco.classList.toggle("escondido", !ativo);
  });

  setObrigatorioCampoEndereco(ativo);
}

function atualizarNotaResumo() {
  if (!elementosPagamento.notaResumo) return;

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    definirTextoTraduzido(
      elementosPagamento.notaResumo,
      "payment.workshopNote",
      "A oficina valida o pedido e confirma os detalhes finais por contacto direto."
    );
    return;
  }

  if (obterTipoEntregaSelecionado() === "oficina") {
    definirTextoTraduzido(
      elementosPagamento.notaResumo,
      "payment.deliveryWorkshopNote",
      "As pecas seguem para a oficina e recebe um email quando estiverem prontas para montagem."
    );
    return;
  }

  definirTextoTraduzido(
    elementosPagamento.notaResumo,
    "payment.deliveryHomeNote",
    "Entregamos para a morada indicada e confirmamos os detalhes finais por contacto direto."
  );
}

function atualizarCamposEntrega() {
  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    if (elementosPagamento.campoEntrega) elementosPagamento.campoEntrega.classList.add("escondido");
    if (elementosPagamento.dicaEntrega) elementosPagamento.dicaEntrega.classList.add("escondido");
    mostrarCamposEndereco(false);
    atualizarNotaResumo();
    return;
  }

  if (elementosPagamento.campoEntrega) elementosPagamento.campoEntrega.classList.remove("escondido");

  const entregaNaOficina = obterTipoEntregaSelecionado() === "oficina";
  mostrarCamposEndereco(!entregaNaOficina);

  if (elementosPagamento.dicaEntrega) {
    elementosPagamento.dicaEntrega.classList.toggle("escondido", !entregaNaOficina);
  }

  atualizarNotaResumo();
}

function configurarPaginaPorFluxo() {
  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    definirTextoTraduzido(elementosPagamento.titulo, "payment.bookingTitle", "Pagamento da marcacao");
    definirTextoTraduzido(
      elementosPagamento.subtitulo,
      "payment.bookingSubtitle",
      "Confirme o metodo de pagamento para concluir a marcacao."
    );
    definirTextoTraduzido(
      elementosPagamento.resumoSubtitulo,
      "payment.bookingResumeSubtitle",
      "Resumo da marcacao que acabou de preencher."
    );
    definirTextoTraduzido(elementosPagamento.botaoConfirmar, "payment.bookingSubmitBtn", "Pagar e confirmar marcacao");

    if (elementosPagamento.botaoVoltar) {
      elementosPagamento.botaoVoltar.href = "marcacao.html";
      definirTextoTraduzido(elementosPagamento.botaoVoltar, "payment.backToBooking", "Voltar a marcacao");
    }

    atualizarCamposEntrega();
    return;
  }

  definirTextoTraduzido(elementosPagamento.titulo, "payment.title", "Pagamento do pedido");
  definirTextoTraduzido(
    elementosPagamento.subtitulo,
    "payment.subtitle",
    "Confirme os seus dados, selecione o metodo e finalize o pedido da oficina."
  );
  definirTextoTraduzido(elementosPagamento.resumoSubtitulo, "payment.resumeSubtitle", "Itens selecionados no carrinho.");
  definirTextoTraduzido(elementosPagamento.botaoConfirmar, "payment.submitBtn", "Confirmar pedido");

  if (elementosPagamento.botaoVoltar) {
    elementosPagamento.botaoVoltar.href = "carrinho.html";
    definirTextoTraduzido(elementosPagamento.botaoVoltar, "payment.backToCart", "Voltar ao carrinho");
  }

  atualizarCamposEntrega();
}

function atualizarCamposMetodo() {
  const metodoSelecionado = obterMetodoSelecionado();
  const deveMostrarMbway = metodoSelecionado === "mbway";
  const deveMostrarCartao = metodoSelecionado === "cartao";
  const deveMostrarQr = metodoSelecionado === "qrcode";

  if (elementosPagamento.metodoExtra) {
    elementosPagamento.metodoExtra.classList.toggle("escondido", !(deveMostrarMbway || deveMostrarCartao || deveMostrarQr));
  }

  if (elementosPagamento.campoMbway) {
    elementosPagamento.campoMbway.classList.toggle("escondido", !deveMostrarMbway);
  }

  if (elementosPagamento.campoCartao) {
    elementosPagamento.campoCartao.classList.toggle("escondido", !deveMostrarCartao);

    if (deveMostrarCartao && !cardElementMontado && stripeInstance && cardElement) {
      cardElement.mount("#stripe-card-element");
      cardElementMontado = true;
    }
  }

  if (elementosPagamento.campoQrCode) {
    elementosPagamento.campoQrCode.classList.toggle("escondido", !deveMostrarQr);
  }

  if (!deveMostrarMbway && elementosPagamento.inputMbway) {
    elementosPagamento.inputMbway.value = "";
  }

  if (!deveMostrarCartao && elementosPagamento.inputCartao) {
    elementosPagamento.inputCartao.value = "";
  }
}

function definirTotaisResumo(subtotal, taxaServico = 0, total = null) {
  const totalFinal = total === null ? subtotal : total;
  const pendente = tPagamento("payment.pending", "A confirmar");

  if (elementosPagamento.resumoSubtotal) {
    elementosPagamento.resumoSubtotal.textContent = subtotal === null ? pendente : formatarMoeda(subtotal);
  }

  if (elementosPagamento.resumoTaxa) {
    elementosPagamento.resumoTaxa.textContent = formatarMoeda(taxaServico);
  }

  if (elementosPagamento.resumoTotal) {
    elementosPagamento.resumoTotal.textContent = totalFinal === null ? pendente : formatarMoeda(totalFinal);
  }
}

// --- Renderizacao do resumo lateral para cada tipo de fluxo ---
function renderizarResumoCarrinho() {
  if (!elementosPagamento.resumoItens) return;

  elementosPagamento.resumoItens.innerHTML = "";

  if (!itensCarrinhoCache.length) {
    elementosPagamento.resumoItens.innerHTML = `<p class="resumo-empty">${tPagamento("payment.emptyCartSummary", "O carrinho esta vazio.")}</p>`;
    definirTotaisResumo(0);
    return;
  }

  const nomeServicoFallback = tPagamento("payment.serviceFallback", "Servico");
  const quantidadeLabel = tPagamento("payment.qtyMeta", "Qtd");

  itensCarrinhoCache.forEach(itemCarrinho => {
    const quantidade = Math.max(1, Number(itemCarrinho.qty) || 1);
    const precoUnitario = Number(itemCarrinho.price) || 0;
    const totalLinha = quantidade * precoUnitario;
    const nomeItem = normalizarTexto(itemCarrinho.title) || nomeServicoFallback;

    const itemResumo = document.createElement("article");
    itemResumo.className = "resumo-item";
    itemResumo.innerHTML = `
      <div class="resumo-item-topo">
        <p class="resumo-item-nome">${nomeItem}</p>
        <p class="resumo-item-preco">${formatarMoeda(totalLinha)}</p>
      </div>
      <p class="resumo-item-meta">${quantidadeLabel}: ${quantidade} x ${formatarMoeda(precoUnitario)}</p>
    `;

    elementosPagamento.resumoItens.appendChild(itemResumo);
  });

  definirTotaisResumo(totalCarrinhoCache, 0, totalCarrinhoCache);
}

function renderizarResumoMarcacao() {
  if (!elementosPagamento.resumoItens) return;

  elementosPagamento.resumoItens.innerHTML = "";

  if (!rascunhoMarcacaoCache) {
    elementosPagamento.resumoItens.innerHTML = `<p class="resumo-empty">${tPagamento("payment.emptyBookingSummary", "Nao foi encontrado um rascunho de marcacao.")}</p>`;
    definirTotaisResumo(0);
    return;
  }

  const servicoNome = normalizarTexto(rascunhoMarcacaoCache.servicoNome) || tPagamento("payment.serviceFallback", "Servico");
  const conectorHora = tPagamento("payment.atTime", "as");
  const dataHora = `${formatarDataVisual(rascunhoMarcacaoCache.data)} ${conectorHora} ${normalizarTexto(rascunhoMarcacaoCache.hora) || "--:--"}`;
  const matricula = normalizarTexto(rascunhoMarcacaoCache.matricula) || "-";
  const modelo = normalizarTexto(rascunhoMarcacaoCache.modelo) || "-";

  const precoServico = Number(rascunhoMarcacaoCache.servicoPreco);
  const precoValido = Number.isFinite(precoServico) && precoServico >= 0 ? precoServico : null;
  const pendente = tPagamento("payment.pending", "A confirmar");

  const itemResumo = document.createElement("article");
  itemResumo.className = "resumo-item";
  itemResumo.innerHTML = `
    <div class="resumo-item-topo">
      <p class="resumo-item-nome">${servicoNome}</p>
      <p class="resumo-item-preco">${precoValido === null ? pendente : formatarMoeda(precoValido)}</p>
    </div>
    <p class="resumo-item-meta">${tPagamento("payment.datetimeMeta", "Data/Hora")}: ${dataHora}</p>
    <p class="resumo-item-meta">${tPagamento("payment.modelMeta", "Modelo")}: ${modelo}</p>
    <p class="resumo-item-meta">${tPagamento("payment.plateMeta", "Matricula")}: ${matricula}</p>
  `;

  elementosPagamento.resumoItens.appendChild(itemResumo);
  definirTotaisResumo(precoValido, 0, precoValido);
}

// --- Preenchimento automatico e recolha de dados do formulario ---
function preencherFormularioSessao(utilizadorAtual) {
  if (!utilizadorAtual) return;

  if (elementosPagamento.nome && utilizadorAtual.nome) {
    elementosPagamento.nome.value = utilizadorAtual.nome;
  }

  if (elementosPagamento.telefone && utilizadorAtual.telefone) {
    elementosPagamento.telefone.value = utilizadorAtual.telefone;
  }

  if (elementosPagamento.email && utilizadorAtual.email) {
    elementosPagamento.email.value = utilizadorAtual.email;
  }
}

function preencherFormularioRascunhoMarcacao() {
  if (!rascunhoMarcacaoCache) return;

  if (elementosPagamento.nome && rascunhoMarcacaoCache.nome) {
    elementosPagamento.nome.value = rascunhoMarcacaoCache.nome;
  }

  if (elementosPagamento.telefone && rascunhoMarcacaoCache.telefone) {
    elementosPagamento.telefone.value = rascunhoMarcacaoCache.telefone;
  }

  if (elementosPagamento.email && rascunhoMarcacaoCache.email) {
    elementosPagamento.email.value = rascunhoMarcacaoCache.email;
  }

  if (elementosPagamento.notas && rascunhoMarcacaoCache.notas) {
    elementosPagamento.notas.value = rascunhoMarcacaoCache.notas;
  }
}

function recolherDadosFormulario() {
  return {
    nome: normalizarTexto(elementosPagamento.nome?.value),
    telefone: normalizarTexto(elementosPagamento.telefone?.value),
    email: normalizarTexto(elementosPagamento.email?.value),
    morada: normalizarTexto(elementosPagamento.morada?.value),
    codigoPostal: normalizarTexto(elementosPagamento.codigoPostal?.value).toUpperCase(),
    localidade: normalizarTexto(elementosPagamento.localidade?.value),
    metodoPagamento: obterMetodoSelecionado(),
    tipoEntrega: tipoFluxoAtual === TIPOS_FLUXO.CARRINHO ? obterTipoEntregaSelecionado() : "morada",
    mbway: normalizarNumeros(elementosPagamento.inputMbway?.value),
    notas: normalizarTexto(elementosPagamento.notas?.value),
    termosAceites: Boolean(elementosPagamento.termos?.checked)
  };
}

function validarFormularioPagamento(dadosFormulario) {
  if (!dadosFormulario.nome) return tPagamento("payment.validationName", "Preencha o nome completo.");
  if (!dadosFormulario.telefone) return tPagamento("payment.validationPhone", "Preencha o telemovel.");
  if (normalizarNumeros(dadosFormulario.telefone).length < 9) {
    return tPagamento("payment.validationPhoneInvalid", "Telemovel invalido.");
  }
  if (!dadosFormulario.metodoPagamento) {
    return tPagamento("payment.validationMethod", "Selecione um metodo de pagamento.");
  }

  if (dadosFormulario.metodoPagamento === "mbway" && dadosFormulario.mbway.length !== 9) {
    return tPagamento("payment.validationMbway", "Introduza um numero MB WAY valido (9 digitos).");
  }

  if (dadosFormulario.metodoPagamento === "cartao" && !stripeInstance) {
    return tPagamento("payment.cardUnavailable", "Pagamento com cartao nao disponivel. Escolha outro metodo.");
  }

  if (!dadosFormulario.termosAceites) {
    return tPagamento("payment.validationTerms", "Tem de confirmar os dados para continuar.");
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.CARRINHO) {
    if (!itensCarrinhoCache.length) {
      return tPagamento("payment.validationCartEmpty", "O carrinho esta vazio. Adicione servicos antes de pagar.");
    }
    if (dadosFormulario.tipoEntrega !== "oficina") {
      if (!dadosFormulario.morada) return tPagamento("payment.validationAddress", "Preencha a morada.");
      if (!dadosFormulario.codigoPostal) return tPagamento("payment.validationPostal", "Preencha o codigo postal.");
      if (!dadosFormulario.localidade) return tPagamento("payment.validationCity", "Preencha a localidade.");
    }
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    if (!rascunhoMarcacaoCache) {
      return tPagamento("payment.validationBookingMissing", "Nao existe uma marcacao pendente para pagamento.");
    }

    if (!rascunhoMarcacaoCache.servicoId || !rascunhoMarcacaoCache.data || !rascunhoMarcacaoCache.hora) {
      return tPagamento(
        "payment.validationBookingIncomplete",
        "Dados da marcacao incompletos. Volte ao formulario de marcacao."
      );
    }
  }

  return "";
}

// --- Montagem dos payloads enviados para a API ---
function mapearItensParaPedido() {
  const nomeServicoFallback = tPagamento("payment.serviceFallback", "Servico");

  return itensCarrinhoCache.map(itemCarrinho => ({
    produtoId: String(itemCarrinho.slug || ""),
    nome: String(itemCarrinho.title || nomeServicoFallback),
    quantidade: Math.max(1, Number(itemCarrinho.qty) || 1),
    preco: Math.max(0, Number(itemCarrinho.price) || 0)
  }));
}

function construirPayloadPedido(dadosFormulario) {
  const tipoEntrega = dadosFormulario.tipoEntrega === "oficina" ? "oficina" : "morada";

  return {
    itens: mapearItensParaPedido(),
    metodoPagamento: dadosFormulario.metodoPagamento,
    tipoEntrega,
    cliente: {
      nome: dadosFormulario.nome,
      telefone: dadosFormulario.telefone,
      email: dadosFormulario.email
    },
    endereco: {
      morada: tipoEntrega === "oficina" ? "" : dadosFormulario.morada,
      codigoPostal: tipoEntrega === "oficina" ? "" : dadosFormulario.codigoPostal,
      localidade: tipoEntrega === "oficina" ? "" : dadosFormulario.localidade
    },
    notas: dadosFormulario.notas
  };
}

function construirPayloadMarcacao(dadosFormulario) {
  return {
    servicoId: rascunhoMarcacaoCache.servicoId,
    nome: dadosFormulario.nome,
    telefone: dadosFormulario.telefone,
    email: dadosFormulario.email || normalizarTexto(rascunhoMarcacaoCache.email),
    matricula: normalizarTexto(rascunhoMarcacaoCache.matricula),
    modelo: normalizarTexto(rascunhoMarcacaoCache.modelo),
    data: rascunhoMarcacaoCache.data,
    hora: rascunhoMarcacaoCache.hora,
    notas: dadosFormulario.notas || normalizarTexto(rascunhoMarcacaoCache.notas),
    metodoPagamento: dadosFormulario.metodoPagamento
  };
}

// --- Stripe e config de pagamento ---

async function obterConfigPagamento() {
  try {
    const res = await fetch(`${URL_API_BASE}/api/pagamento/config`);
    if (res.ok) configPagamento = await res.json();
  } catch (e) {
    console.warn("[PitStop] Config de pagamento indisponivel:", e);
  }
}

async function inicializarStripe() {
  await obterConfigPagamento();

  const publishableKey = configPagamento?.publishableKey;
  if (!publishableKey || !window.Stripe) return;

  try {
    stripeInstance = Stripe(publishableKey);
    const elementos = stripeInstance.elements();

    cardElement = elementos.create("card", {
      style: {
        base: {
          color: "#ffffff",
          fontSize: "15px",
          fontFamily: "Poppins, system-ui, sans-serif",
          "::placeholder": { color: "rgba(255,255,255,0.4)" },
          iconColor: "#ff4d4d"
        },
        invalid: { color: "#ff6b6b", iconColor: "#ff6b6b" }
      },
      hidePostalCode: true
    });

    cardElement.on("change", function (evento) {
      const erros = document.getElementById("stripe-card-errors");
      if (erros) erros.textContent = evento.error ? evento.error.message : "";
    });
  } catch (e) {
    console.error("[Stripe] Erro ao inicializar:", e);
  }
}

// Mostra instrucoes pos-pagamento conforme o metodo escolhido.
function mostrarInstrucoesPosPayment(metodoPagamento, pedido) {
  const idCurto = String(pedido._id || "").slice(-6).toUpperCase() || "------";
  const totalFormatado = pedido.total ? `EUR ${Number(pedido.total).toFixed(2)}` : "";

  if (metodoPagamento === "cartao") {
    definirMensagem("sucesso", `Pagamento processado com sucesso! Pedido confirmado. A redirecionar...`);
    return;
  }

  if (metodoPagamento === "mbway") {
    const tel = configPagamento?.mbwayTelefone || "";
    const telTexto = tel ? ` para ${tel}` : "";
    definirMensagem("sucesso",
      `Pedido registado! Envie ${totalFormatado} via MB WAY${telTexto}. Na descricao indique a referencia: ${idCurto}. A redirecionar...`
    );
    return;
  }

  if (metodoPagamento === "transferencia" || metodoPagamento === "qrcode") {
    const iban = configPagamento?.ibanTransferencia || "";
    const ibanTexto = iban ? ` para IBAN ${iban}` : "";
    definirMensagem("sucesso",
      `Pedido registado! Transfira ${totalFormatado}${ibanTexto}. Na referencia indique: ${idCurto}. A redirecionar...`
    );
    return;
  }

  definirMensagemTraduzida("sucesso", "payment.orderSuccessRedirect", "Pedido confirmado com sucesso. A redirecionar para a sua conta...");
}

// Envia o pedido para a API e trata a resposta — partilhado por todos os metodos.
async function enviarPedidoParaApi(payloadPedido, tokenAutenticacao, metodoPagamento) {
  const respostaHttp = await fetch(`${URL_API_BASE}/api/pedidos`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${tokenAutenticacao}`
    },
    body: JSON.stringify(payloadPedido)
  });

  const textoResposta = await respostaHttp.text();
  let respostaApi = null;
  try { respostaApi = textoResposta ? JSON.parse(textoResposta) : null; } catch { respostaApi = null; }

  if (!respostaHttp.ok) {
    definirMensagem("erro", respostaApi?.erro || tPagamento("payment.orderError", "Nao foi possivel confirmar o pedido."));
    return false;
  }

  if (typeof clearCart === "function") clearCart();
  else localStorage.removeItem("pitstop_cart");

  localStorage.setItem("ultimoPedido", JSON.stringify(respostaApi || {}));
  localStorage.setItem("configPagamento", JSON.stringify(configPagamento || {}));

  window.location.href = "confirmacao.html?tipo=pedido";

  return true;
}

// Fluxo de pagamento com cartao via Stripe.
async function processarPagamentoStripe(dadosFormulario, tokenAutenticacao) {
  if (!stripeInstance || !cardElement) {
    definirMensagem("erro", "Pagamento com cartao nao disponivel. Escolha outro metodo.");
    return false;
  }

  // Passo 1: criar PaymentIntent no backend (precos validados la).
  const itensParaIntencao = itensCarrinhoCache.map(function (item) {
    return {
      produtoId: String(item.slug || ""),
      quantidade: Math.max(1, Number(item.qty) || 1)
    };
  });

  let clientSecret, paymentIntentId;

  try {
    const respostaIntencao = await fetch(`${URL_API_BASE}/api/pagamento/criar-intencao`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${tokenAutenticacao}`
      },
      body: JSON.stringify({ itens: itensParaIntencao })
    });

    if (!respostaIntencao.ok) {
      const erroApi = await respostaIntencao.json().catch(function () { return {}; });
      definirMensagem("erro", erroApi.erro || "Erro ao iniciar pagamento. Tente novamente.");
      return false;
    }

    const dados = await respostaIntencao.json();
    clientSecret = dados.clientSecret;
    paymentIntentId = dados.paymentIntentId;
  } catch (e) {
    definirMensagem("erro", "Erro de ligacao ao iniciar pagamento. Verifique a sua ligacao e tente novamente.");
    return false;
  }

  // Passo 2: confirmar o pagamento com o cartao via Stripe.js.
  definirMensagem("", "A processar pagamento com cartao...");

  const { error, paymentIntent } = await stripeInstance.confirmCardPayment(clientSecret, {
    payment_method: {
      card: cardElement,
      billing_details: {
        name: dadosFormulario.nome || undefined,
        email: dadosFormulario.email || undefined,
        phone: dadosFormulario.telefone || undefined
      }
    }
  });

  if (error) {
    definirMensagem("erro", error.message || "Pagamento recusado. Verifique os dados do cartao.");
    return false;
  }

  if (paymentIntent.status !== "succeeded") {
    definirMensagem("erro", "Pagamento nao concluido. Tente novamente.");
    return false;
  }

  // Passo 3: criar o pedido com o ID do PaymentIntent confirmado.
  const payloadPedido = Object.assign({}, construirPayloadPedido(dadosFormulario), {
    stripePaymentIntentId: paymentIntentId
  });

  return await enviarPedidoParaApi(payloadPedido, tokenAutenticacao, "cartao");
}

// --- Submissao final para pedidos e marcacoes com pagamento ---
function definirEstadoBotaoConfirmar(emCarregamento) {
  if (!elementosPagamento.botaoConfirmar) return;

  const estaBloqueado = elementosPagamento.botaoConfirmar.dataset.blocked === "true";
  elementosPagamento.botaoConfirmar.dataset.loading = emCarregamento ? "true" : "false";
  elementosPagamento.botaoConfirmar.disabled = emCarregamento || estaBloqueado;

  if (emCarregamento) {
    elementosPagamento.botaoConfirmar.textContent = tPagamento("payment.loading", "A processar...");
    return;
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    definirTextoTraduzido(elementosPagamento.botaoConfirmar, "payment.bookingSubmitBtn", "Pagar e confirmar marcacao");
    return;
  }

  definirTextoTraduzido(elementosPagamento.botaoConfirmar, "payment.submitBtn", "Confirmar pedido");
}

async function submeterPedidoCarrinho(dadosFormulario, tokenAutenticacao) {
  if (!tokenAutenticacao) {
    definirMensagemTraduzida("erro", "cart.invalidSession", "Sessao invalida. Faca login novamente.");
    return false;
  }

  // Cartao usa fluxo Stripe — os outros metodos sao manuais.
  if (dadosFormulario.metodoPagamento === "cartao") {
    return await processarPagamentoStripe(dadosFormulario, tokenAutenticacao);
  }

  return await enviarPedidoParaApi(
    construirPayloadPedido(dadosFormulario),
    tokenAutenticacao,
    dadosFormulario.metodoPagamento
  );
}

async function submeterMarcacaoComPagamento(dadosFormulario, tokenAutenticacao) {
  if (!tokenAutenticacao) {
    if (typeof requireLogin === "function") {
      requireLogin("pagamento.html?tipo=marcacao");
      return false;
    }

    definirMensagemTraduzida("erro", "cart.invalidSession", "Sessao invalida. Faca login novamente.");
    return false;
  }

  const payloadMarcacao = construirPayloadMarcacao(dadosFormulario);

  const respostaHttp = await fetch(`${URL_API_BASE}/api/marcacoes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${tokenAutenticacao}`
    },
    body: JSON.stringify(payloadMarcacao)
  });

  const textoResposta = await respostaHttp.text();
  let respostaApi = null;

  try {
    respostaApi = textoResposta ? JSON.parse(textoResposta) : null;
  } catch {
    respostaApi = null;
  }

  if (!respostaHttp.ok) {
    definirMensagem(
      "erro",
      respostaApi?.message || respostaApi?.erro || tPagamento("payment.bookingError", "Nao foi possivel confirmar a marcacao.")
    );
    return false;
  }

  limparRascunhoMarcacao();
  localStorage.setItem("ultimaMarcacao", JSON.stringify(respostaApi || {}));
  definirMensagemTraduzida(
    "sucesso",
    "payment.bookingSuccess",
    "Pagamento registado. Marcacao confirmada com sucesso."
  );

  setTimeout(function redirecionarConfirmacao() {
    window.location.href = "confirmacao.html";
  }, 650);

  return true;
}

async function submeterPagamento(eventoSubmit) {
  eventoSubmit.preventDefault();
  limparMensagem();

  const { utilizadorAtual, tokenAutenticacao } = obterSessaoAutenticacao();
  if (!utilizadorAtual || !tokenAutenticacao) {
    if (typeof requireLogin === "function") {
      requireLogin(`pagamento.html${window.location.search || ""}`);
      return;
    }

    definirMensagemTraduzida("erro", "payment.loginRequired", "Precisa de iniciar sessao para continuar.");
    return;
  }

  const dadosFormulario = recolherDadosFormulario();
  const erroValidacao = validarFormularioPagamento(dadosFormulario);
  if (erroValidacao) {
    definirMensagem("erro", erroValidacao);
    return;
  }

  definirEstadoBotaoConfirmar(true);

  try {
    if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
      await submeterMarcacaoComPagamento(dadosFormulario, tokenAutenticacao);
    } else {
      await submeterPedidoCarrinho(dadosFormulario, tokenAutenticacao);
    }
  } catch (erroPagamento) {
    console.error(erroPagamento);
    definirMensagemTraduzida(
      "erro",
      "payment.serverError",
      "Erro ao ligar ao servidor. Confirme se o backend esta ativo."
    );
  } finally {
    definirEstadoBotaoConfirmar(false);
  }
}

// --- Arranque da pagina e atualizacao de textos dinamicos ---
function bloquearFluxoComMensagem(chaveTraducao, fallbackTraducao) {
  if (elementosPagamento.botaoConfirmar) {
    elementosPagamento.botaoConfirmar.dataset.blocked = "true";
    elementosPagamento.botaoConfirmar.disabled = true;
  }

  definirMensagemTraduzida("erro", chaveTraducao, fallbackTraducao);
}

function atualizarTextosDinamicos() {
  if (!elementosPagamento.formulario) return;

  configurarPaginaPorFluxo();

  if (elementosPagamento.botaoConfirmar?.dataset.loading === "true") {
    elementosPagamento.botaoConfirmar.textContent = tPagamento("payment.loading", "A processar...");
  } else {
    definirEstadoBotaoConfirmar(false);
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    renderizarResumoMarcacao();
  } else {
    renderizarResumoCarrinho();
  }

  atualizarMensagemTraduzidaAtual();
}

function iniciarPaginaPagamento() {
  if (!elementosPagamento.formulario) return;

  if (elementosPagamento.botaoConfirmar) {
    elementosPagamento.botaoConfirmar.dataset.blocked = "false";
    elementosPagamento.botaoConfirmar.dataset.loading = "false";
  }

  const { utilizadorAtual, tokenAutenticacao } = obterSessaoAutenticacao();
  if (!utilizadorAtual || !tokenAutenticacao) {
    if (typeof requireLogin === "function") {
      requireLogin(`pagamento.html${window.location.search || ""}`);
    } else {
      definirMensagemTraduzida("erro", "payment.loginRequired", "Precisa de iniciar sessao para continuar.");
    }
    return;
  }

  configurarPaginaPorFluxo();
  preencherFormularioSessao(utilizadorAtual);

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    rascunhoMarcacaoCache = obterRascunhoMarcacao();

    if (!rascunhoMarcacaoCache) {
      bloquearFluxoComMensagem(
        "payment.bookingBlocked",
        "Nao ha uma marcacao pendente de pagamento. Volte ao formulario de marcacao."
      );
      renderizarResumoMarcacao();
      return;
    }

    preencherFormularioRascunhoMarcacao();
    renderizarResumoMarcacao();
  } else {
    itensCarrinhoCache = obterItensCarrinho();
    totalCarrinhoCache = calcularTotalCarrinho(itensCarrinhoCache);
    renderizarResumoCarrinho();

    if (!itensCarrinhoCache.length) {
      bloquearFluxoComMensagem(
        "payment.cartBlocked",
        "Carrinho vazio. Volte ao carrinho para adicionar servicos."
      );
      return;
    }
  }

  inicializarStripe();

  atualizarCamposMetodo();

  document.querySelectorAll("input[name='metodoPagamento']").forEach(radioMetodo => {
    radioMetodo.addEventListener("change", atualizarCamposMetodo);
  });

  document.querySelectorAll("input[name='tipoEntrega']").forEach(radioEntrega => {
    radioEntrega.addEventListener("change", atualizarCamposEntrega);
  });

  elementosPagamento.formulario.addEventListener("submit", submeterPagamento);
}

document.addEventListener("langchange", atualizarTextosDinamicos);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarPaginaPagamento);
} else {
  iniciarPaginaPagamento();
}
