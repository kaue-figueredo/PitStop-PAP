function obterUrlApiBase() {
  const hostnameAtual = window.location.hostname;
  const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
  return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

const URL_API_BASE = obterUrlApiBase();
const CHAVE_RASCUNHO_MARCACAO = "pagamentoMarcacaoDraft";

const TIPOS_FLUXO = {
  CARRINHO: "carrinho",
  MARCACAO: "marcacao"
};

const tipoFluxoAtual = obterTipoFluxoAtual();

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
  termos: document.getElementById("paymentTerms"),
  notas: document.getElementById("paymentNotes"),
  metodoExtra: document.getElementById("metodoExtra"),
  campoMbway: document.getElementById("fieldMbway"),
  inputMbway: document.getElementById("paymentMbway"),
  campoCartao: document.getElementById("fieldCardLast4"),
  inputCartao: document.getElementById("paymentCardLast4"),
  campoQrCode: document.getElementById("fieldQrCode"),
  resumoItens: document.getElementById("summaryItems"),
  resumoSubtotal: document.getElementById("summarySubtotal"),
  resumoTaxa: document.getElementById("summaryFee"),
  resumoTotal: document.getElementById("summaryTotal")
};

let itensCarrinhoCache = [];
let totalCarrinhoCache = 0;
let rascunhoMarcacaoCache = null;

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

function formatarMoeda(valor) {
  return `EUR ${Number(valor || 0).toFixed(2)}`;
}

function formatarDataVisual(dataTexto) {
  if (!dataTexto) return "-";

  const dataConvertida = new Date(`${dataTexto}T00:00:00`);
  if (Number.isNaN(dataConvertida.getTime())) return dataTexto;

  return dataConvertida.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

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

function definirMensagem(tipoMensagem, textoMensagem) {
  if (!elementosPagamento.mensagem) return;

  elementosPagamento.mensagem.classList.remove("is-error", "is-success");
  elementosPagamento.mensagem.textContent = textoMensagem || "";

  if (!textoMensagem) return;
  if (tipoMensagem === "erro") elementosPagamento.mensagem.classList.add("is-error");
  if (tipoMensagem === "sucesso") elementosPagamento.mensagem.classList.add("is-success");
}

function limparMensagem() {
  definirMensagem("", "");
}

function obterMetodoSelecionado() {
  const radioSelecionado = document.querySelector("input[name='metodoPagamento']:checked");
  return radioSelecionado ? radioSelecionado.value : "";
}

function setObrigatorioCampoEndereco(ativo) {
  if (elementosPagamento.morada) elementosPagamento.morada.required = ativo;
  if (elementosPagamento.codigoPostal) elementosPagamento.codigoPostal.required = ativo;
  if (elementosPagamento.localidade) elementosPagamento.localidade.required = ativo;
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

function configurarPaginaPorFluxo() {
  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    if (elementosPagamento.titulo) {
      elementosPagamento.titulo.textContent = "Pagamento da marcacao";
    }

    if (elementosPagamento.subtitulo) {
      elementosPagamento.subtitulo.textContent = "Confirme o metodo de pagamento para concluir a marcacao.";
    }

    if (elementosPagamento.resumoSubtitulo) {
      elementosPagamento.resumoSubtitulo.textContent = "Resumo da marcacao que acabou de preencher.";
    }

    if (elementosPagamento.botaoConfirmar) {
      elementosPagamento.botaoConfirmar.textContent = "Pagar e confirmar marcacao";
    }

    if (elementosPagamento.botaoVoltar) {
      elementosPagamento.botaoVoltar.href = "marcacao.html";
      elementosPagamento.botaoVoltar.textContent = "Voltar a marcacao";
    }

    mostrarCamposEndereco(false);
    return;
  }

  if (elementosPagamento.titulo) {
    elementosPagamento.titulo.textContent = "Pagamento do pedido";
  }

  if (elementosPagamento.subtitulo) {
    elementosPagamento.subtitulo.textContent = "Confirme os seus dados, selecione o metodo e finalize o pedido da oficina.";
  }

  if (elementosPagamento.resumoSubtitulo) {
    elementosPagamento.resumoSubtitulo.textContent = "Itens selecionados no carrinho.";
  }

  if (elementosPagamento.botaoConfirmar) {
    elementosPagamento.botaoConfirmar.textContent = "Confirmar pedido";
  }

  if (elementosPagamento.botaoVoltar) {
    elementosPagamento.botaoVoltar.href = "carrinho.html";
    elementosPagamento.botaoVoltar.textContent = "Voltar ao carrinho";
  }

  mostrarCamposEndereco(true);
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
  }

  if (elementosPagamento.campoQrCode) {
    elementosPagamento.campoQrCode.classList.toggle("escondido", !deveMostrarQr);
    if (deveMostrarQr) gerarQrCodePagamento();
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

  if (elementosPagamento.resumoSubtotal) {
    elementosPagamento.resumoSubtotal.textContent = subtotal === null ? "A confirmar" : formatarMoeda(subtotal);
  }

  if (elementosPagamento.resumoTaxa) {
    elementosPagamento.resumoTaxa.textContent = formatarMoeda(taxaServico);
  }

  if (elementosPagamento.resumoTotal) {
    elementosPagamento.resumoTotal.textContent = totalFinal === null ? "A confirmar" : formatarMoeda(totalFinal);
  }
}

function renderizarResumoCarrinho() {
  if (!elementosPagamento.resumoItens) return;

  elementosPagamento.resumoItens.innerHTML = "";

  if (!itensCarrinhoCache.length) {
    elementosPagamento.resumoItens.innerHTML = "<p class=\"resumo-empty\">O carrinho esta vazio.</p>";
    definirTotaisResumo(0);
    return;
  }

  itensCarrinhoCache.forEach(itemCarrinho => {
    const quantidade = Math.max(1, Number(itemCarrinho.qty) || 1);
    const precoUnitario = Number(itemCarrinho.price) || 0;
    const totalLinha = quantidade * precoUnitario;

    const itemResumo = document.createElement("article");
    itemResumo.className = "resumo-item";
    itemResumo.innerHTML = `
      <div class="resumo-item-topo">
        <p class="resumo-item-nome">${itemCarrinho.title || "Servico"}</p>
        <p class="resumo-item-preco">${formatarMoeda(totalLinha)}</p>
      </div>
      <p class="resumo-item-meta">Qtd: ${quantidade} x ${formatarMoeda(precoUnitario)}</p>
    `;

    elementosPagamento.resumoItens.appendChild(itemResumo);
  });

  definirTotaisResumo(totalCarrinhoCache, 0, totalCarrinhoCache);
}

function renderizarResumoMarcacao() {
  if (!elementosPagamento.resumoItens) return;

  elementosPagamento.resumoItens.innerHTML = "";

  if (!rascunhoMarcacaoCache) {
    elementosPagamento.resumoItens.innerHTML = "<p class=\"resumo-empty\">Nao foi encontrado um rascunho de marcacao.</p>";
    definirTotaisResumo(0);
    return;
  }

  const servicoNome = normalizarTexto(rascunhoMarcacaoCache.servicoNome) || "Servico";
  const dataHora = `${formatarDataVisual(rascunhoMarcacaoCache.data)} as ${normalizarTexto(rascunhoMarcacaoCache.hora) || "--:--"}`;
  const matricula = normalizarTexto(rascunhoMarcacaoCache.matricula) || "-";
  const modelo = normalizarTexto(rascunhoMarcacaoCache.modelo) || "-";

  const precoServico = Number(rascunhoMarcacaoCache.servicoPreco);
  const precoValido = Number.isFinite(precoServico) && precoServico >= 0 ? precoServico : null;

  const itemResumo = document.createElement("article");
  itemResumo.className = "resumo-item";
  itemResumo.innerHTML = `
    <div class="resumo-item-topo">
      <p class="resumo-item-nome">${servicoNome}</p>
      <p class="resumo-item-preco">${precoValido === null ? "A confirmar" : formatarMoeda(precoValido)}</p>
    </div>
    <p class="resumo-item-meta">Data/Hora: ${dataHora}</p>
    <p class="resumo-item-meta">Modelo: ${modelo}</p>
    <p class="resumo-item-meta">Matricula: ${matricula}</p>
  `;

  elementosPagamento.resumoItens.appendChild(itemResumo);
  definirTotaisResumo(precoValido, 0, precoValido);
}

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
    mbway: normalizarNumeros(elementosPagamento.inputMbway?.value),
    cartaoUltimos4: normalizarNumeros(elementosPagamento.inputCartao?.value),
    notas: normalizarTexto(elementosPagamento.notas?.value),
    termosAceites: Boolean(elementosPagamento.termos?.checked)
  };
}

function validarFormularioPagamento(dadosFormulario) {
  if (!dadosFormulario.nome) return "Preencha o nome completo.";
  if (!dadosFormulario.telefone) return "Preencha o telemovel.";
  if (normalizarNumeros(dadosFormulario.telefone).length < 9) return "Telemovel invalido.";
  if (!dadosFormulario.metodoPagamento) return "Selecione um metodo de pagamento.";

  if (dadosFormulario.metodoPagamento === "mbway" && dadosFormulario.mbway.length !== 9) {
    return "Introduza um numero MB WAY valido (9 digitos).";
  }

  if (dadosFormulario.metodoPagamento === "cartao" && dadosFormulario.cartaoUltimos4.length !== 4) {
    return "Introduza os ultimos 4 digitos do cartao.";
  }

  if (!dadosFormulario.termosAceites) {
    return "Tem de confirmar os dados para continuar.";
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.CARRINHO) {
    if (!itensCarrinhoCache.length) return "O carrinho esta vazio. Adicione servicos antes de pagar.";
    if (!dadosFormulario.morada) return "Preencha a morada.";
    if (!dadosFormulario.codigoPostal) return "Preencha o codigo postal.";
    if (!dadosFormulario.localidade) return "Preencha a localidade.";
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    if (!rascunhoMarcacaoCache) {
      return "Nao existe uma marcacao pendente para pagamento.";
    }

    if (!rascunhoMarcacaoCache.servicoId || !rascunhoMarcacaoCache.data || !rascunhoMarcacaoCache.hora) {
      return "Dados da marcacao incompletos. Volte ao formulario de marcacao.";
    }
  }

  return "";
}

function mapearItensParaPedido() {
  return itensCarrinhoCache.map(itemCarrinho => ({
    produtoId: String(itemCarrinho.slug || ""),
    nome: String(itemCarrinho.title || "Servico"),
    quantidade: Math.max(1, Number(itemCarrinho.qty) || 1),
    preco: Math.max(0, Number(itemCarrinho.price) || 0)
  }));
}

function construirPayloadPedido(dadosFormulario) {
  return {
    itens: mapearItensParaPedido(),
    metodoPagamento: dadosFormulario.metodoPagamento,
    cliente: {
      nome: dadosFormulario.nome,
      telefone: dadosFormulario.telefone,
      email: dadosFormulario.email
    },
    endereco: {
      morada: dadosFormulario.morada,
      codigoPostal: dadosFormulario.codigoPostal,
      localidade: dadosFormulario.localidade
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

function definirEstadoBotaoConfirmar(emCarregamento) {
  if (!elementosPagamento.botaoConfirmar) return;

  if (emCarregamento) {
    elementosPagamento.botaoConfirmar.disabled = true;
    elementosPagamento.botaoConfirmar.textContent = "A processar...";
    return;
  }

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    elementosPagamento.botaoConfirmar.disabled = false;
    elementosPagamento.botaoConfirmar.textContent = "Pagar e confirmar marcacao";
    return;
  }

  elementosPagamento.botaoConfirmar.disabled = false;
  elementosPagamento.botaoConfirmar.textContent = "Confirmar pedido";
}

async function submeterPedidoCarrinho(dadosFormulario, tokenAutenticacao) {
  if (!tokenAutenticacao) {
    definirMensagem("erro", "Sessao invalida. Faca login novamente.");
    return false;
  }

  const payloadPedido = construirPayloadPedido(dadosFormulario);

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

  try {
    respostaApi = textoResposta ? JSON.parse(textoResposta) : null;
  } catch {
    respostaApi = null;
  }

  if (!respostaHttp.ok) {
    definirMensagem("erro", respostaApi?.erro || "Nao foi possivel confirmar o pedido.");
    return false;
  }

  if (typeof clearCart === "function") {
    clearCart();
  } else {
    localStorage.removeItem("pitstop_cart");
  }

  localStorage.setItem("ultimoPedido", JSON.stringify(respostaApi || {}));
  definirMensagem("sucesso", "Pedido confirmado com sucesso. A redirecionar para a sua conta...");

  setTimeout(function redirecionarConta() {
    window.location.href = "conta.html";
  }, 900);

  return true;
}

async function submeterMarcacaoComPagamento(dadosFormulario, tokenAutenticacao) {
  if (!tokenAutenticacao) {
    if (typeof requireLogin === "function") {
      requireLogin("pagamento.html?tipo=marcacao");
      return false;
    }

    definirMensagem("erro", "Sessao invalida. Faca login novamente.");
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
    const mensagemErro = respostaApi?.message || respostaApi?.erro || "Nao foi possivel confirmar a marcacao.";
    definirMensagem("erro", mensagemErro);
    return false;
  }

  limparRascunhoMarcacao();
  localStorage.setItem("ultimaMarcacao", JSON.stringify(respostaApi || {}));
  definirMensagem("sucesso", "Pagamento registado. Marcacao confirmada com sucesso.");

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

    definirMensagem("erro", "Precisa de iniciar sessao para continuar.");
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
    definirMensagem("erro", "Erro ao ligar ao servidor. Confirme se o backend esta ativo.");
  } finally {
    definirEstadoBotaoConfirmar(false);
  }
}

function bloquearFluxoComMensagem(mensagem) {
  if (elementosPagamento.botaoConfirmar) {
    elementosPagamento.botaoConfirmar.disabled = true;
  }

  definirMensagem("erro", mensagem);
}

function iniciarPaginaPagamento() {
  if (!elementosPagamento.formulario) return;

  const { utilizadorAtual, tokenAutenticacao } = obterSessaoAutenticacao();
  if (!utilizadorAtual || !tokenAutenticacao) {
    if (typeof requireLogin === "function") {
      requireLogin(`pagamento.html${window.location.search || ""}`);
    } else {
      definirMensagem("erro", "Precisa de iniciar sessao para continuar.");
    }
    return;
  }

  configurarPaginaPorFluxo();
  preencherFormularioSessao(utilizadorAtual);

  if (tipoFluxoAtual === TIPOS_FLUXO.MARCACAO) {
    rascunhoMarcacaoCache = obterRascunhoMarcacao();

    if (!rascunhoMarcacaoCache) {
      bloquearFluxoComMensagem("Nao ha uma marcacao pendente de pagamento. Volte ao formulario de marcacao.");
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
      bloquearFluxoComMensagem("Carrinho vazio. Volte ao carrinho para adicionar servicos.");
      return;
    }
  }

  atualizarCamposMetodo();

  document.querySelectorAll("input[name='metodoPagamento']").forEach(radioMetodo => {
    radioMetodo.addEventListener("change", atualizarCamposMetodo);
  });

  elementosPagamento.formulario.addEventListener("submit", submeterPagamento);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarPaginaPagamento);
} else {
  iniciarPaginaPagamento();
}


// ── QR CODE ILUSTRATIVO ───────────────────────────────────────────
let qrCodeInstance = null;

function gerarQrCodePagamento() {
  const canvas = document.getElementById("qrCodeCanvas");
  const refTexto = document.getElementById("qrRefTexto");
  if (!canvas) return;

  // Gerar referência aleatória ilustrativa
  const ref = "PITSTOP-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  const total = document.getElementById("summaryTotal")?.textContent || "";
  const texto = "PITSTOP FAST SERVICE\nPagamento: " + ref + "\n" + total;

  if (refTexto) refTexto.textContent = "Ref: " + ref;

  // Limpar QR anterior
  canvas.innerHTML = "";
  qrCodeInstance = null;

  if (typeof QRCode === "undefined") return;

  qrCodeInstance = new QRCode(canvas, {
    text: texto,
    width: 180,
    height: 180,
    colorDark: "#ffffff",
    colorLight: "#1a1a1a",
    correctLevel: QRCode.CorrectLevel.M
  });
}
