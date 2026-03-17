// URL base da API (local vs producao).
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

const URL_API_BASE = obterUrlApiBase();

// Mapa de elementos da UI para evitar querySelector repetido.
const elementosConta = {
    mensagem: document.getElementById("contaMensagem"),
    nomePerfil: document.getElementById("perfilNome"),
    emailPerfil: document.getElementById("perfilEmail"),
    telefonePerfil: document.getElementById("perfilTelefone"),
    estatisticaMotos: document.getElementById("estatisticaMotos"),
    estatisticaFuturas: document.getElementById("estatisticaFuturas"),
    estatisticaHistorico: document.getElementById("estatisticaHistorico"),
    corpoTabelaMotos: document.querySelector("#tabelaMotos tbody"),
    areaFormularioMoto: document.getElementById("areaFormularioMoto"),
    campoMotoModelo: document.getElementById("campoMotoModelo"),
    campoMotoMatricula: document.getElementById("campoMotoMatricula"),
    campoMotoAno: document.getElementById("campoMotoAno"),
    botaoToggleMoto: document.getElementById("botaoToggleMoto"),
    botaoGuardarMoto: document.getElementById("botaoGuardarMoto"),
    listaMarcacoes: document.getElementById("marcacoesLista"),
    listaCompras: document.getElementById("comprasLista"),
    listaHistorico: document.getElementById("historicoLista"),
    listaAtividade: document.getElementById("atividadeLista"),
    contadorCompras: document.getElementById("contadorCompras"),
    resumoMarcacaoData: document.getElementById("resumoMarcacaoData"),
    resumoMarcacaoMeta: document.getElementById("resumoMarcacaoMeta"),
    resumoCompraData: document.getElementById("resumoCompraData"),
    resumoCompraMeta: document.getElementById("resumoCompraMeta"),
    resumoOficinaData: document.getElementById("resumoOficinaData"),
    resumoOficinaMeta: document.getElementById("resumoOficinaMeta"),
    resumoPendenciasData: document.getElementById("resumoPendenciasData"),
    resumoPendenciasMeta: document.getElementById("resumoPendenciasMeta"),
    tabsConta: Array.from(document.querySelectorAll(".conta-tab")),
    paineisConta: Array.from(document.querySelectorAll("[data-account-panel]")),
    botaoAdminPainel: document.getElementById("botaoAdminPainel"),
    botaoLogout: document.getElementById("botaoLogout")
};

let dadosSessaoConta = null;
let listaMotosCache = [];
let listaMarcacoesFuturasCache = [];
let listaPedidosCache = [];
let listaHistoricoCache = [];
let painelContaAtual = "all";

// Lida com JSON guardado no localStorage de forma segura.
function lerObjetoStorage(chaveStorage) {
    try {
        const valorStorage = localStorage.getItem(chaveStorage);
        if (!valorStorage) return null;
        return JSON.parse(valorStorage);
    } catch {
        return null;
    }
}

// Normaliza token vindo do storage (remove aspas e prefixo Bearer).
function normalizarTokenAutenticacao(tokenBruto) {
    if (!tokenBruto) return null;

    let tokenNormalizado = String(tokenBruto).trim();
    if (!tokenNormalizado) return null;

    if (
        (tokenNormalizado.startsWith("\"") && tokenNormalizado.endsWith("\"")) ||
        (tokenNormalizado.startsWith("'") && tokenNormalizado.endsWith("'"))
    ) {
        tokenNormalizado = tokenNormalizado.slice(1, -1).trim();
    }

    while (tokenNormalizado.toLowerCase().startsWith("bearer ")) {
        tokenNormalizado = tokenNormalizado.slice(7).trim();
    }

    return tokenNormalizado || null;
}

// Recupera sessao atual e migra automaticamente chaves legadas.
function obterSessaoAutenticacao() {
    const usuarioPadrao = lerObjetoStorage("pitstop_user");
    const usuarioLegado = lerObjetoStorage("user");

    const tokenPadraoBruto = localStorage.getItem("pitstop_token");
    const tokenLegadoBruto = localStorage.getItem("token");

    const tokenPadrao = normalizarTokenAutenticacao(tokenPadraoBruto);
    const tokenLegado = normalizarTokenAutenticacao(tokenLegadoBruto);

    if (!usuarioPadrao && usuarioLegado) {
        localStorage.setItem("pitstop_user", JSON.stringify(usuarioLegado));
    }

    if (tokenPadraoBruto && tokenPadrao && tokenPadrao !== tokenPadraoBruto) {
        localStorage.setItem("pitstop_token", tokenPadrao);
    }

    if (!tokenPadrao && tokenLegado) {
        localStorage.setItem("pitstop_token", tokenLegado);
    }

    return {
        usuarioAtual: usuarioPadrao || usuarioLegado || null,
        tokenAutenticacao: tokenPadrao || tokenLegado || null
    };
}

// Limpa as chaves de autenticacao no logout.
function limparSessaoAutenticacao() {
    localStorage.removeItem("pitstop_user");
    localStorage.removeItem("pitstop_token");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
}

// Monta URL de login com retorno para a pagina de conta.
function criarUrlLoginComRedirect() {
    const urlLogin = new URL("login.html", window.location.href);
    urlLogin.searchParams.set("redirect", "conta.html");
    return urlLogin.toString();
}

// Redireciona para pagina de login.
function redirecionarParaLogin() {
    window.location.href = criarUrlLoginComRedirect();
}

// Define mensagem global da pagina (erro/sucesso).
function definirMensagemConta(tipoMensagem, textoMensagem) {
    if (!elementosConta.mensagem) return;

    elementosConta.mensagem.classList.remove("is-error", "is-success");
    elementosConta.mensagem.textContent = textoMensagem || "";

    if (!textoMensagem) return;

    if (tipoMensagem === "erro") {
        elementosConta.mensagem.classList.add("is-error");
    }

    if (tipoMensagem === "sucesso") {
        elementosConta.mensagem.classList.add("is-success");
    }
}

// Limpa mensagem global da pagina.
function limparMensagemConta() {
    definirMensagemConta("", "");
}

// Escapa texto para prevenir insercao de HTML na renderizacao.
function escaparHtml(textoOriginal) {
    return String(textoOriginal || "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("\"", "&quot;")
        .replaceAll("'", "&#39;");
}

function traduzirConta(chaveTraducao, textoFallback, parametros = null) {
    const textoTraduzido = window.i18n?.t?.(chaveTraducao, parametros);
    if (!textoTraduzido || textoTraduzido === chaveTraducao) {
        return textoFallback;
    }
    return textoTraduzido;
}

function obterIdiomaConta() {
    return window.i18n?.getLang?.() || document.documentElement.lang || "pt";
}

function obterLocaleConta() {
    const idiomaAtual = obterIdiomaConta();
    if (idiomaAtual === "en") return "en-GB";
    if (idiomaAtual === "hi") return "hi-IN";
    return "pt-PT";
}

function obterDataMarcacao(marcacaoItem) {
    if (!marcacaoItem?.data) return null;

    const horaMarcacao = String(marcacaoItem?.hora || "00:00");
    const dataMarcacao = new Date(`${marcacaoItem.data}T${horaMarcacao}:00`);
    return Number.isNaN(dataMarcacao.getTime()) ? null : dataMarcacao;
}

function obterDataPedido(pedidoItem) {
    const dataPedido = new Date(pedidoItem?.data || "");
    return Number.isNaN(dataPedido.getTime()) ? null : dataPedido;
}

// Preenche cabecalho do perfil com dados da sessao.
function preencherDadosPerfil(usuarioAtual) {
    if (!usuarioAtual) return;

    if (elementosConta.nomePerfil) {
        elementosConta.nomePerfil.textContent = usuarioAtual.nome || "Cliente PITSTOP";
    }

    if (elementosConta.emailPerfil) {
        elementosConta.emailPerfil.textContent = usuarioAtual.email || "Email não definido";
    }

    if (elementosConta.telefonePerfil) {
        elementosConta.telefonePerfil.textContent = usuarioAtual.telefone || "Telemóvel não definido";
    }
}

// Mostra acesso ao painel admin apenas para perfis administradores.
function atualizarAcessoAdmin(usuarioAtual) {
    if (!elementosConta.botaoAdminPainel) return;

    const roleUtilizador = String(usuarioAtual?.role || "").toLowerCase();
    if (roleUtilizador === "admin") {
        elementosConta.botaoAdminPainel.classList.remove("escondido");
        return;
    }

    elementosConta.botaoAdminPainel.classList.add("escondido");
}

// Atualiza os indicadores numericos do painel lateral.
function atualizarEstatisticasConta() {
    if (elementosConta.estatisticaMotos) {
        elementosConta.estatisticaMotos.textContent = String(listaMotosCache.length);
    }

    if (elementosConta.estatisticaFuturas) {
        elementosConta.estatisticaFuturas.textContent = String(listaMarcacoesFuturasCache.length);
    }

    if (elementosConta.estatisticaHistorico) {
        elementosConta.estatisticaHistorico.textContent = String(listaHistoricoCache.length + listaPedidosCache.length);
    }
}

// Converte data YYYY-MM-DD para formato visual pt-PT.
function formatarDataVisual(dataTexto) {
    if (!dataTexto) return "-";

    let dataConvertida = null;

    if (dataTexto instanceof Date) {
        dataConvertida = dataTexto;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(dataTexto))) {
        dataConvertida = new Date(`${dataTexto}T00:00:00`);
    } else {
        dataConvertida = new Date(dataTexto);
    }

    if (Number.isNaN(dataConvertida.getTime())) {
        return String(dataTexto);
    }

    return dataConvertida.toLocaleDateString(obterLocaleConta(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

// Junta data + hora em formato legivel para o utilizador.
function formatarDataHoraVisual(dataTexto, horaTexto) {
    const dataFormatada = formatarDataVisual(dataTexto);
    const horaFormatada = horaTexto || "--:--";
    return `${dataFormatada} ${traduzirConta("account.atTime", "as")} ${horaFormatada}`;
}

function formatarMoeda(valorNumero) {
    return new Intl.NumberFormat(obterLocaleConta(), {
        style: "currency",
        currency: "EUR"
    }).format(Number(valorNumero || 0));
}

// Cliente HTTP privado com token Bearer e tratamento basico de erro.
async function chamarApiPrivada(endpointApi, metodoHttp = "GET", corpoRequisicao = null) {
    const cabecalhos = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${dadosSessaoConta.tokenAutenticacao}`
    };

    const configuracaoRequisicao = {
        method: metodoHttp,
        headers: cabecalhos
    };

    if (corpoRequisicao) {
        configuracaoRequisicao.body = JSON.stringify(corpoRequisicao);
    }

    const respostaHttp = await fetch(`${URL_API_BASE}${endpointApi}`, configuracaoRequisicao);
    const textoResposta = await respostaHttp.text();

    let respostaApi = null;
    try {
        respostaApi = textoResposta ? JSON.parse(textoResposta) : null;
    } catch {
        respostaApi = null;
    }

    if (respostaHttp.status === 401) {
        throw {
            tipo: "nao_autorizado",
            mensagem: respostaApi?.message || respostaApi?.erro || "Sessao invalida. Inicie login novamente."
        };
    }

    if (!respostaHttp.ok) {
        throw {
            tipo: "erro_api",
            mensagem: respostaApi?.message || respostaApi?.erro || `Erro no servidor (HTTP ${respostaHttp.status}).`
        };
    }

    return respostaApi;
}

// Centraliza mensagens de erro vindas da API.
function lidarComErroApi(erroApi, mensagemPadrao) {
    if (erroApi?.tipo === "nao_autorizado") {
        definirMensagemConta("erro", "Sessao invalida no servidor. Faca novo login para continuar.");
        return false;
    }

    definirMensagemConta("erro", erroApi?.mensagem || mensagemPadrao);
    return false;
}

// Renderiza uma linha unica na tabela de motos para estados temporarios.
function renderizarLinhaMensagemTabela(textoMensagem) {
    if (!elementosConta.corpoTabelaMotos) return;

    elementosConta.corpoTabelaMotos.innerHTML = "";
    const linhaTabela = document.createElement("tr");
    const colunaTabela = document.createElement("td");
    colunaTabela.colSpan = 3;
    colunaTabela.textContent = textoMensagem;
    linhaTabela.appendChild(colunaTabela);
    elementosConta.corpoTabelaMotos.appendChild(linhaTabela);
}

// Renderiza todas as motos do cliente na tabela.
function renderizarTabelaMotos(listaMotos) {
    if (!elementosConta.corpoTabelaMotos) return;

    elementosConta.corpoTabelaMotos.innerHTML = "";

    if (!Array.isArray(listaMotos) || listaMotos.length === 0) {
        renderizarLinhaMensagemTabela(traduzirConta("account.noBikes", "Nenhuma moto registada."));
        return;
    }

    listaMotos.forEach(motoItem => {
        const linhaTabela = document.createElement("tr");

        const colunaModelo = document.createElement("td");
        colunaModelo.textContent = motoItem.modelo || "-";

        const colunaMatricula = document.createElement("td");
        colunaMatricula.textContent = motoItem.matricula || "-";

        const colunaAno = document.createElement("td");
        colunaAno.textContent = String(motoItem.ano || "-");

        linhaTabela.appendChild(colunaModelo);
        linhaTabela.appendChild(colunaMatricula);
        linhaTabela.appendChild(colunaAno);
        elementosConta.corpoTabelaMotos.appendChild(linhaTabela);
    });
}

// Renderiza mensagem de estado em listas (vazio/carregar/erro).
function renderizarEstadoLista(elementoLista, textoMensagem) {
    if (!elementoLista) return;
    elementoLista.innerHTML = `<p class="estado-vazio">${escaparHtml(textoMensagem)}</p>`;
}

function aplicarPainelConta(nomePainel) {
    painelContaAtual = nomePainel || "all";

    elementosConta.tabsConta.forEach(tabConta => {
        tabConta.classList.toggle("is-active", tabConta.dataset.accountTab === painelContaAtual);
    });

    elementosConta.paineisConta.forEach(painelConta => {
        const nomePainelAtual = painelConta.dataset.accountPanel || "";
        const mostrarPainel =
            painelContaAtual === "all" ||
            nomePainelAtual === painelContaAtual ||
            (painelContaAtual === "history" && nomePainelAtual === "activity");

        painelConta.classList.toggle("escondido", !mostrarPainel);
    });
}

function contarItensPedido(pedidoItem) {
    if (!Array.isArray(pedidoItem?.itens)) return 0;
    return pedidoItem.itens.reduce((totalItens, itemPedido) => {
        return totalItens + Math.max(1, Number(itemPedido?.quantidade) || 1);
    }, 0);
}

function obterEstadoOficinaPedido(pedidoItem) {
    if (pedidoItem?.tipoEntrega !== "oficina") return "nao_aplicavel";
    return pedidoItem?.pecasRecebidasNaOficinaEm ? "pronto" : "em_transito";
}

function classeEstadoOficinaPedido(pedidoItem) {
    const estadoOficina = obterEstadoOficinaPedido(pedidoItem);
    if (estadoOficina === "pronto") return "status-confirmed";
    if (estadoOficina === "em_transito") return "status-processing";
    return "status-pending";
}

function textoEstadoOficinaPedido(pedidoItem) {
    const estadoOficina = obterEstadoOficinaPedido(pedidoItem);
    if (estadoOficina === "pronto") {
        return traduzirConta("account.orderWorkshopReady", "Pronto para montagem");
    }

    if (estadoOficina === "em_transito") {
        return traduzirConta("account.orderWorkshopTransit", "A caminho da oficina");
    }

    return "";
}

function criarUrlMarcacaoMontagem(pedidoItem) {
    const urlMarcacao = new URL("marcacao.html", window.location.href);
    if (pedidoItem?._id) {
        urlMarcacao.searchParams.set("pedido", pedidoItem._id);
        urlMarcacao.searchParams.set("origem", "oficina");
    }
    return urlMarcacao.toString();
}

function atualizarResumoConta() {
    const proximaMarcacao = [...listaMarcacoesFuturasCache]
        .sort((marcacaoA, marcacaoB) => {
            const dataA = obterDataMarcacao(marcacaoA)?.getTime() || 0;
            const dataB = obterDataMarcacao(marcacaoB)?.getTime() || 0;
            return dataA - dataB;
        })[0];

    if (elementosConta.resumoMarcacaoData) {
        elementosConta.resumoMarcacaoData.textContent = proximaMarcacao
            ? formatarDataHoraVisual(proximaMarcacao.data, proximaMarcacao.hora)
            : "--";
    }

    if (elementosConta.resumoMarcacaoMeta) {
        elementosConta.resumoMarcacaoMeta.textContent = proximaMarcacao
            ? `${proximaMarcacao?.servicoId?.nome || traduzirConta("account.serviceFallback", "Servico")} | ${proximaMarcacao?.referenceNumber || "--"}`
            : traduzirConta("account.summaryNextBookingEmpty", "Sem marcacoes ativas neste momento.");
    }

    const ultimoPedido = [...listaPedidosCache]
        .sort((pedidoA, pedidoB) => {
            const dataA = obterDataPedido(pedidoA)?.getTime() || 0;
            const dataB = obterDataPedido(pedidoB)?.getTime() || 0;
            return dataB - dataA;
        })[0];

    if (elementosConta.resumoCompraData) {
        elementosConta.resumoCompraData.textContent = ultimoPedido
            ? formatarMoeda(ultimoPedido.total || 0)
            : "--";
    }

    if (elementosConta.resumoCompraMeta) {
        elementosConta.resumoCompraMeta.textContent = ultimoPedido
            ? `${traduzirConta("account.orderRef", "Pedido")} #${obterReferenciaPedido(ultimoPedido)} | ${formatarDataVisual(ultimoPedido.data)}`
            : traduzirConta("account.summaryLastOrderEmpty", "Ainda sem compras registadas.");
    }

    const pedidosOficina = listaPedidosCache.filter(pedidoItem => pedidoItem?.tipoEntrega === "oficina");
    const pedidosOficinaProntos = pedidosOficina.filter(pedidoItem => pedidoItem?.pecasRecebidasNaOficinaEm);

    if (elementosConta.resumoOficinaData) {
        elementosConta.resumoOficinaData.textContent = String(pedidosOficina.length);
    }

    if (elementosConta.resumoOficinaMeta) {
        if (!pedidosOficina.length) {
            elementosConta.resumoOficinaMeta.textContent = traduzirConta(
                "account.summaryWorkshopEmpty",
                "Sem pecas pendentes para montagem."
            );
        } else if (pedidosOficinaProntos.length) {
            elementosConta.resumoOficinaMeta.textContent = traduzirConta(
                "account.summaryWorkshopReadyMeta",
                "{{count}} pronto(s) para marcar montagem.",
                { count: pedidosOficinaProntos.length }
            );
        } else {
            elementosConta.resumoOficinaMeta.textContent = traduzirConta(
                "account.summaryWorkshopTransitMeta",
                "{{count}} pedido(s) a caminho da oficina.",
                { count: pedidosOficina.length }
            );
        }
    }

    const pedidosPendentes = listaPedidosCache.filter(pedidoItem => pedidoItem?.estadoPagamento !== "pago").length;
    const marcacoesPendentes = listaMarcacoesFuturasCache.filter(marcacaoItem => marcacaoItem?.estadoPagamento !== "pago").length;
    const totalPendencias = pedidosPendentes + marcacoesPendentes;

    if (elementosConta.resumoPendenciasData) {
        elementosConta.resumoPendenciasData.textContent = String(totalPendencias);
    }

    if (elementosConta.resumoPendenciasMeta) {
        elementosConta.resumoPendenciasMeta.textContent = totalPendencias
            ? traduzirConta(
                "account.summaryPendingPaymentsMeta",
                "{{orders}} compra(s) e {{bookings}} marcacao(oes) com pagamento pendente.",
                { orders: pedidosPendentes, bookings: marcacoesPendentes }
            )
            : traduzirConta("account.summaryPendingPaymentsEmpty", "Tudo regularizado.");
    }
}

function construirAtividadesRecentes() {
    const atividadesPedidos = listaPedidosCache.map(pedidoItem => ({
        tipo: "order",
        chave: `pedido-${pedidoItem?._id || Math.random()}`,
        data: obterDataPedido(pedidoItem),
        titulo: `${traduzirConta("account.activityOrder", "Compra")} #${obterReferenciaPedido(pedidoItem)}`,
        detalhe: `${contarItensPedido(pedidoItem)} ${traduzirConta("account.activityItems", "itens")} | ${formatarMoeda(pedidoItem?.total || 0)}`,
        badge: pedidoItem?.tipoEntrega === "oficina"
            ? textoEstadoOficinaPedido(pedidoItem) || textoStatusPedido(pedidoItem?.estado)
            : textoStatusPedido(pedidoItem?.estado),
        badgeClasse: pedidoItem?.tipoEntrega === "oficina"
            ? classeEstadoOficinaPedido(pedidoItem)
            : classeStatusPedido(pedidoItem?.estado)
    }));

    const atividadesMarcacoes = listaMarcacoesFuturasCache.map(marcacaoItem => ({
        tipo: "booking",
        chave: `marcacao-${marcacaoItem?._id || Math.random()}`,
        data: obterDataMarcacao(marcacaoItem),
        titulo: traduzirConta("account.activityUpcomingBooking", "Marcacao agendada"),
        detalhe: `${marcacaoItem?.servicoId?.nome || traduzirConta("account.serviceFallback", "Servico")} | ${formatarDataHoraVisual(marcacaoItem?.data, marcacaoItem?.hora)}`,
        badge: textoStatusMarcacao(marcacaoItem?.status),
        badgeClasse: classeStatusMarcacao(marcacaoItem?.status)
    }));

    const atividadesHistorico = listaHistoricoCache.map(marcacaoItem => ({
        tipo: "history",
        chave: `historico-${marcacaoItem?._id || Math.random()}`,
        data: obterDataMarcacao(marcacaoItem),
        titulo: traduzirConta("account.activityCompletedService", "Servico concluido"),
        detalhe: `${marcacaoItem?.servicoId?.nome || traduzirConta("account.serviceFallback", "Servico")} | ${formatarDataHoraVisual(marcacaoItem?.data, marcacaoItem?.hora)}`,
        badge: traduzirConta("account.activityDone", "Concluido"),
        badgeClasse: "status-confirmed"
    }));

    return [...atividadesPedidos, ...atividadesMarcacoes, ...atividadesHistorico]
        .filter(atividadeItem => atividadeItem.data instanceof Date && !Number.isNaN(atividadeItem.data.getTime()))
        .sort((atividadeA, atividadeB) => atividadeB.data.getTime() - atividadeA.data.getTime())
        .slice(0, 6);
}

function criarItemAtividade(atividadeItem) {
    const itemAtividade = document.createElement("article");
    itemAtividade.className = `atividade-item atividade-${atividadeItem.tipo}`;
    itemAtividade.innerHTML = `
        <div class="atividade-conteudo">
            <p class="atividade-titulo">${escaparHtml(atividadeItem.titulo)}</p>
            <p class="atividade-detalhe">${escaparHtml(atividadeItem.detalhe)}</p>
        </div>
        <div class="atividade-lateral">
            <span class="status-pill ${escaparHtml(atividadeItem.badgeClasse)}">${escaparHtml(atividadeItem.badge)}</span>
            <p class="atividade-data">${escaparHtml(atividadeItem.data.toLocaleDateString(obterLocaleConta(), { day: "2-digit", month: "2-digit", year: "numeric" }))}</p>
        </div>
    `;
    return itemAtividade;
}

function renderizarAtividadeRecente() {
    if (!elementosConta.listaAtividade) return;

    const listaAtividade = construirAtividadesRecentes();
    elementosConta.listaAtividade.innerHTML = "";

    if (!listaAtividade.length) {
        renderizarEstadoLista(
            elementosConta.listaAtividade,
            traduzirConta("account.noActivity", "Ainda sem atividade recente na conta.")
        );
        return;
    }

    listaAtividade.forEach(atividadeItem => {
        elementosConta.listaAtividade.appendChild(criarItemAtividade(atividadeItem));
    });
}

// Traduz status tecnico para classe CSS visual.
function classeStatusMarcacao(statusMarcacao) {
    if (statusMarcacao === "pending") return "status-pending";
    if (statusMarcacao === "cancelled") return "status-cancelled";
    return "status-confirmed";
}

// Traduz status tecnico para texto apresentado ao cliente.
function textoStatusMarcacao(statusMarcacao) {
    if (statusMarcacao === "pending") return traduzirConta("account.bookingStatusPending", "Pendente");
    if (statusMarcacao === "cancelled") return traduzirConta("account.bookingStatusCancelled", "Cancelada");
    return traduzirConta("account.bookingStatusConfirmed", "Confirmada");
}

function classeStatusPedido(statusPedido) {
    if (statusPedido === "concluido") return "status-confirmed";
    if (statusPedido === "cancelado") return "status-cancelled";
    if (statusPedido === "em_processamento") return "status-processing";
    return "status-pending";
}

function textoStatusPedido(statusPedido) {
    if (statusPedido === "concluido") {
        return traduzirConta("account.orderStatusCompleted", "Concluido");
    }

    if (statusPedido === "cancelado") {
        return traduzirConta("account.orderStatusCancelled", "Cancelado");
    }

    if (statusPedido === "em_processamento") {
        return traduzirConta("account.orderStatusProcessing", "Em processamento");
    }

    return traduzirConta("account.orderStatusPending", "Pendente");
}

function classeStatusPagamento(statusPagamento) {
    if (statusPagamento === "pago") return "status-confirmed";
    if (statusPagamento === "falhou") return "status-cancelled";
    return "status-pending";
}

function textoStatusPagamento(statusPagamento) {
    if (statusPagamento === "pago") {
        return traduzirConta("account.paymentStatusPaid", "Pago");
    }

    if (statusPagamento === "falhou") {
        return traduzirConta("account.paymentStatusFailed", "Falhou");
    }

    return traduzirConta("account.paymentStatusPending", "Pendente");
}

function textoEntregaPedido(tipoEntrega) {
    return tipoEntrega === "oficina"
        ? traduzirConta("account.orderDeliveryWorkshop", "Oficina para montagem")
        : traduzirConta("account.orderDeliveryAddress", "Morada");
}

function textoMetodoPagamentoPedido(metodoPagamento) {
    if (metodoPagamento === "mbway") {
        return traduzirConta("account.orderPaymentMethodMbway", "MBWay");
    }

    if (metodoPagamento === "cartao") {
        return traduzirConta("account.orderPaymentMethodCard", "Cartao");
    }

    if (metodoPagamento === "transferencia") {
        return traduzirConta("account.orderPaymentMethodTransfer", "Transferencia");
    }

    return traduzirConta("account.orderPaymentMethodCounter", "Balcao");
}

function obterReferenciaPedido(pedidoItem) {
    return String(pedidoItem?._id || "").slice(-6).toUpperCase() || "PEDIDO";
}

// Fabrica botoes reutilizaveis das acoes das marcacoes.
function criarBotaoAcaoMarcacao(textoBotao, classeBotao, aoClicar) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = classeBotao;
    botao.textContent = textoBotao;
    botao.addEventListener("click", aoClicar);
    return botao;
}

// Guarda contexto da marcacao e abre pagina de remarcar.
function guardarDadosRemarcacao(marcacaoSelecionada) {
    if (!marcacaoSelecionada?._id) return;

    localStorage.setItem("marcacaoRemarcar", JSON.stringify({
        id: marcacaoSelecionada._id,
        dataAtual: marcacaoSelecionada.data,
        horaAtual: marcacaoSelecionada.hora,
        servicoId: marcacaoSelecionada.servicoId?._id || ""
    }));

    window.location.href = `/marcacao.html?remarcar=${encodeURIComponent(marcacaoSelecionada._id)}`;
}

// Cancela marcacao apos confirmacao do utilizador.
async function cancelarMarcacao(idMarcacao, referenciaMarcacao) {
    const mensagemConfirmacao = `Tem a certeza que quer cancelar a marcação ${referenciaMarcacao || ""}?`;
    if (!window.confirm(mensagemConfirmacao)) return;

    try {
        limparMensagemConta();
        await chamarApiPrivada(`/api/marcacoes/${idMarcacao}`, "DELETE");
        definirMensagemConta("sucesso", "Marcacao cancelada com sucesso.");
        await carregarMarcacoes();
    } catch (erroCancelamento) {
        lidarComErroApi(erroCancelamento, "Não foi possível cancelar a marcação.");
    }
}

// Cria card visual de uma marcacao futura com acoes.
function criarCardMarcacao(marcacaoItem) {
    const servicoNome = marcacaoItem?.servicoId?.nome || traduzirConta("account.serviceFallback", "Servico");
    const referenciaMarcacao = marcacaoItem?.referenceNumber || traduzirConta("account.noReference", "Sem referencia");
    const statusMarcacao = marcacaoItem?.status || "confirmed";

    const cartaoMarcacao = document.createElement("article");
    cartaoMarcacao.className = "marcacao-card";

    const topoMarcacao = document.createElement("div");
    topoMarcacao.className = "marcacao-topo";

    const textoServico = document.createElement("p");
    textoServico.className = "marcacao-servico";
    textoServico.textContent = servicoNome;

    const etiquetaStatus = document.createElement("span");
    etiquetaStatus.className = `status-pill ${classeStatusMarcacao(statusMarcacao)}`;
    etiquetaStatus.textContent = textoStatusMarcacao(statusMarcacao);

    topoMarcacao.appendChild(textoServico);
    topoMarcacao.appendChild(etiquetaStatus);

    const detalhesMarcacao = document.createElement("div");
    detalhesMarcacao.className = "marcacao-detalhes";

    const detalheReferencia = document.createElement("span");
    detalheReferencia.className = "marcacao-ref";
    detalheReferencia.textContent = referenciaMarcacao;

    const detalheDataHora = document.createElement("span");
    detalheDataHora.textContent = formatarDataHoraVisual(marcacaoItem?.data, marcacaoItem?.hora);

    detalhesMarcacao.appendChild(detalheReferencia);
    detalhesMarcacao.appendChild(detalheDataHora);

    const acoesMarcacao = document.createElement("div");
    acoesMarcacao.className = "marcacao-acoes";

    const botaoRemarcar = criarBotaoAcaoMarcacao(
        traduzirConta("account.bookingActionReschedule", "Remarcar"),
        "conta-btn conta-btn-outline",
        function aoClicarRemarcar() {
            guardarDadosRemarcacao(marcacaoItem);
        }
    );

    const botaoCancelar = criarBotaoAcaoMarcacao(
        traduzirConta("account.bookingActionCancel", "Cancelar"),
        "conta-btn conta-btn-primary",
        function aoClicarCancelar() {
            cancelarMarcacao(marcacaoItem?._id, referenciaMarcacao);
        }
    );

    acoesMarcacao.appendChild(botaoRemarcar);
    acoesMarcacao.appendChild(botaoCancelar);

    cartaoMarcacao.appendChild(topoMarcacao);
    cartaoMarcacao.appendChild(detalhesMarcacao);
    cartaoMarcacao.appendChild(acoesMarcacao);

    return cartaoMarcacao;
}

// Renderiza lista de marcacoes futuras.
function renderizarMarcacoesFuturas(listaMarcacoesFuturas) {
    if (!elementosConta.listaMarcacoes) return;

    elementosConta.listaMarcacoes.innerHTML = "";

    if (!Array.isArray(listaMarcacoesFuturas) || listaMarcacoesFuturas.length === 0) {
        renderizarEstadoLista(
            elementosConta.listaMarcacoes,
            traduzirConta("account.noActiveBookings", "Nao existem marcacoes ativas.")
        );
        return;
    }

    listaMarcacoesFuturas.forEach(marcacaoItem => {
        elementosConta.listaMarcacoes.appendChild(criarCardMarcacao(marcacaoItem));
    });
}

function criarCardPedido(pedidoItem) {
    const cartaoPedido = document.createElement("article");
    cartaoPedido.className = "pedido-card";

    const topoPedido = document.createElement("div");
    topoPedido.className = "pedido-topo";

    const tituloPedido = document.createElement("div");
    tituloPedido.className = "pedido-titulo";
    tituloPedido.innerHTML = `
        <p class="pedido-ref">${escaparHtml(traduzirConta("account.orderRef", "Pedido"))} #${escaparHtml(obterReferenciaPedido(pedidoItem))}</p>
        <p class="pedido-data">${escaparHtml(formatarDataVisual(pedidoItem?.data))}</p>
    `;

    const badgesPedido = document.createElement("div");
    badgesPedido.className = "pedido-badges";
    badgesPedido.innerHTML = `
        <span class="status-pill ${classeStatusPedido(pedidoItem?.estado)}">${escaparHtml(textoStatusPedido(pedidoItem?.estado))}</span>
        <span class="status-pill ${classeStatusPagamento(pedidoItem?.estadoPagamento)}">${escaparHtml(textoStatusPagamento(pedidoItem?.estadoPagamento))}</span>
    `;

    topoPedido.appendChild(tituloPedido);
    topoPedido.appendChild(badgesPedido);

    const metaPedido = document.createElement("div");
    metaPedido.className = "pedido-meta";
    metaPedido.innerHTML = `
        <span><strong>${escaparHtml(traduzirConta("account.orderMetaTotal", "Total"))}:</strong> ${escaparHtml(formatarMoeda(pedidoItem?.total || 0))}</span>
        <span><strong>${escaparHtml(traduzirConta("account.orderMetaPayment", "Pagamento"))}:</strong> ${escaparHtml(textoMetodoPagamentoPedido(pedidoItem?.metodoPagamento))}</span>
        <span><strong>${escaparHtml(traduzirConta("account.orderMetaDelivery", "Entrega"))}:</strong> ${escaparHtml(textoEntregaPedido(pedidoItem?.tipoEntrega))}</span>
    `;

    const listaItens = document.createElement("div");
    listaItens.className = "pedido-itens";

    if (Array.isArray(pedidoItem?.itens) && pedidoItem.itens.length) {
        pedidoItem.itens.forEach(itemPedido => {
            const linhaItem = document.createElement("div");
            linhaItem.className = "pedido-item";
            const quantidadeItem = Math.max(1, Number(itemPedido?.quantidade) || 1);
            const precoItem = Number(itemPedido?.preco || 0);
            linhaItem.innerHTML = `
                <div>
                    <span>${escaparHtml(itemPedido?.nome || traduzirConta("account.orderFallbackItem", "Peca"))}</span>
                    <small class="pedido-item-meta">${escaparHtml(`${quantidadeItem} x ${formatarMoeda(precoItem)}`)}</small>
                </div>
                <strong>${escaparHtml(formatarMoeda(quantidadeItem * precoItem))}</strong>
            `;
            listaItens.appendChild(linhaItem);
        });
    } else {
        listaItens.innerHTML = `<p class="estado-vazio">${escaparHtml(traduzirConta("account.orderEmptyItems", "Sem produtos registados neste pedido."))}</p>`;
    }

    const notaPedido = document.createElement("p");
    notaPedido.className = "pedido-nota";
    if (pedidoItem?.tipoEntrega === "oficina") {
        notaPedido.textContent = pedidoItem?.pecasRecebidasNaOficinaEm
            ? traduzirConta(
                "account.orderWorkshopReceived",
                "Pecas recebidas na oficina em {{date}}.",
                { date: formatarDataVisual(pedidoItem.pecasRecebidasNaOficinaEm) }
            )
            : traduzirConta(
                "account.orderWorkshopPending",
                "As pecas seguem para a oficina. Vais receber um email quando chegarem."
            );
    } else {
        notaPedido.textContent = traduzirConta(
            "account.orderAddressNote",
            "Entrega para a morada indicada no checkout."
        );
    }

    cartaoPedido.appendChild(topoPedido);
    cartaoPedido.appendChild(metaPedido);

    if (pedidoItem?.tipoEntrega === "oficina") {
        const badgeOficina = document.createElement("div");
        badgeOficina.className = "pedido-oficina";
        badgeOficina.innerHTML = `
            <span class="status-pill ${classeEstadoOficinaPedido(pedidoItem)}">${escaparHtml(textoEstadoOficinaPedido(pedidoItem))}</span>
        `;
        cartaoPedido.appendChild(badgeOficina);
    }

    cartaoPedido.appendChild(listaItens);
    cartaoPedido.appendChild(notaPedido);

    const acoesPedido = document.createElement("div");
    acoesPedido.className = "pedido-acoes";

    if (pedidoItem?.tipoEntrega === "oficina" && pedidoItem?.pecasRecebidasNaOficinaEm) {
        const botaoMontagem = document.createElement("a");
        botaoMontagem.className = "conta-btn conta-btn-primary";
        botaoMontagem.href = criarUrlMarcacaoMontagem(pedidoItem);
        botaoMontagem.textContent = traduzirConta("account.orderActionBookFitting", "Marcar montagem");
        acoesPedido.appendChild(botaoMontagem);
    }

    const botaoVerPecas = document.createElement("a");
    botaoVerPecas.className = "conta-btn conta-btn-outline";
    botaoVerPecas.href = "produtos.html";
    botaoVerPecas.textContent = traduzirConta("account.orderActionViewParts", "Ver mais pecas");
    acoesPedido.appendChild(botaoVerPecas);

    cartaoPedido.appendChild(acoesPedido);

    return cartaoPedido;
}

function renderizarPedidos(listaPedidos) {
    if (!elementosConta.listaCompras) return;

    elementosConta.listaCompras.innerHTML = "";

    if (elementosConta.contadorCompras) {
        elementosConta.contadorCompras.textContent = `${Array.isArray(listaPedidos) ? listaPedidos.length : 0}`;
    }

    if (!Array.isArray(listaPedidos) || listaPedidos.length === 0) {
        renderizarEstadoLista(
            elementosConta.listaCompras,
            traduzirConta("account.noOrdersHistory", "Ainda nao existem compras registadas.")
        );
        return;
    }

    listaPedidos.forEach(pedidoItem => {
        elementosConta.listaCompras.appendChild(criarCardPedido(pedidoItem));
    });
}

// Cria item de historico de servico.
function criarItemHistorico(marcacaoHistorico) {
    const itemHistorico = document.createElement("div");
    itemHistorico.className = "item-historico";

    const servicoHistorico = document.createElement("p");
    servicoHistorico.className = "historico-servico";
    servicoHistorico.textContent = marcacaoHistorico?.servicoId?.nome || traduzirConta("account.serviceFallback", "Servico");

    const dataHistorico = document.createElement("p");
    dataHistorico.className = "historico-data";
    dataHistorico.textContent = formatarDataHoraVisual(marcacaoHistorico?.data, marcacaoHistorico?.hora);

    itemHistorico.appendChild(servicoHistorico);
    itemHistorico.appendChild(dataHistorico);

    return itemHistorico;
}

// Renderiza historico completo de servicos.
function renderizarHistorico(listaHistorico) {
    if (!elementosConta.listaHistorico) return;

    elementosConta.listaHistorico.innerHTML = "";

    if (!Array.isArray(listaHistorico) || listaHistorico.length === 0) {
        renderizarEstadoLista(
            elementosConta.listaHistorico,
            traduzirConta("account.noCompletedServices", "Ainda nao existem servicos concluidos.")
        );
        return;
    }

    listaHistorico.forEach(marcacaoHistorico => {
        elementosConta.listaHistorico.appendChild(criarItemHistorico(marcacaoHistorico));
    });
}

// Busca motos do cliente na API e atualiza tabela + estatisticas.
async function carregarMotos() {
    renderizarLinhaMensagemTabela("A carregar motos...");

    try {
        const respostaMotos = await chamarApiPrivada("/api/motos/minhas");
        listaMotosCache = Array.isArray(respostaMotos) ? respostaMotos : [];
        renderizarTabelaMotos(listaMotosCache);
        atualizarEstatisticasConta();
    } catch (erroMotos) {
        const redirecionado = lidarComErroApi(erroMotos, "Não foi possível carregar motos.");
        if (!redirecionado) {
            renderizarLinhaMensagemTabela("Não foi possível carregar motos.");
        }
    }
}

// Busca marcacoes futuras e historico do cliente.
async function carregarMarcacoes() {
    renderizarEstadoLista(elementosConta.listaMarcacoes, "A carregar marcacoes...");
    renderizarEstadoLista(elementosConta.listaHistorico, "A carregar histórico...");

    try {
        const respostaMarcacoes = await chamarApiPrivada("/api/marcacoes");

        listaMarcacoesFuturasCache = Array.isArray(respostaMarcacoes?.futuras)
            ? respostaMarcacoes.futuras
            : [];

        listaHistoricoCache = Array.isArray(respostaMarcacoes?.historico)
            ? respostaMarcacoes.historico
            : [];

        renderizarMarcacoesFuturas(listaMarcacoesFuturasCache);
        renderizarHistorico(listaHistoricoCache);
        atualizarResumoConta();
        renderizarAtividadeRecente();
        atualizarEstatisticasConta();
    } catch (erroMarcacoes) {
        const redirecionado = lidarComErroApi(erroMarcacoes, "Não foi possível carregar marcações.");
        if (!redirecionado) {
            renderizarEstadoLista(elementosConta.listaMarcacoes, "Não foi possível carregar marcações.");
            renderizarEstadoLista(elementosConta.listaHistorico, "Não foi possível carregar histórico.");
        }
    }
}

async function carregarPedidos() {
    renderizarEstadoLista(
        elementosConta.listaCompras,
        traduzirConta("account.loadingOrders", "A carregar compras...")
    );

    try {
        const respostaPedidos = await chamarApiPrivada("/api/pedidos/minhas");
        listaPedidosCache = Array.isArray(respostaPedidos) ? respostaPedidos : [];
        renderizarPedidos(listaPedidosCache);
        atualizarResumoConta();
        renderizarAtividadeRecente();
        atualizarEstatisticasConta();
    } catch (erroPedidos) {
        const redirecionado = lidarComErroApi(
            erroPedidos,
            traduzirConta("account.ordersLoadError", "Nao foi possivel carregar as compras.")
        );
        if (!redirecionado) {
            renderizarEstadoLista(
                elementosConta.listaCompras,
                traduzirConta("account.ordersLoadError", "Nao foi possivel carregar as compras.")
            );
        }
    }
}

// Mostra/esconde formulario de adicionar moto.
function alternarFormularioMoto() {
    if (!elementosConta.areaFormularioMoto) return;

    elementosConta.areaFormularioMoto.classList.toggle("escondido");

    const formularioEstaAberto = !elementosConta.areaFormularioMoto.classList.contains("escondido");
    if (formularioEstaAberto && elementosConta.campoMotoModelo) {
        elementosConta.campoMotoModelo.focus();
    }
}

// Limpa os campos do formulario de moto.
function limparCamposFormularioMoto() {
    if (elementosConta.campoMotoModelo) elementosConta.campoMotoModelo.value = "";
    if (elementosConta.campoMotoMatricula) elementosConta.campoMotoMatricula.value = "";
    if (elementosConta.campoMotoAno) elementosConta.campoMotoAno.value = "";
}

// Validacao minima do formulario de moto.
function validarFormularioMoto(dadosMoto) {
    if (!dadosMoto.modelo) return "Preencha o modelo da moto.";
    if (!dadosMoto.matricula) return "Preencha a matrícula da moto.";
    if (!dadosMoto.ano) return "Preencha o ano da moto.";

    const anoNumerico = Number(dadosMoto.ano);
    const anoAtual = new Date().getFullYear() + 1;

    if (!Number.isInteger(anoNumerico) || anoNumerico < 1950 || anoNumerico > anoAtual) {
        return "Ano inválido. Use um ano entre 1950 e o ano atual.";
    }

    return "";
}

// Envia nova moto para API e recarrega a lista.
async function guardarMoto() {
    limparMensagemConta();

    const dadosMoto = {
        modelo: (elementosConta.campoMotoModelo?.value || "").trim(),
        matricula: (elementosConta.campoMotoMatricula?.value || "").trim().toUpperCase(),
        ano: (elementosConta.campoMotoAno?.value || "").trim()
    };

    const erroValidacao = validarFormularioMoto(dadosMoto);
    if (erroValidacao) {
        definirMensagemConta("erro", erroValidacao);
        return;
    }

    if (elementosConta.botaoGuardarMoto) {
        elementosConta.botaoGuardarMoto.disabled = true;
        elementosConta.botaoGuardarMoto.textContent = "A guardar...";
    }

    try {
        await chamarApiPrivada("/api/motos/adicionar", "POST", dadosMoto);
        definirMensagemConta("sucesso", "Moto adicionada com sucesso.");
        limparCamposFormularioMoto();

        if (elementosConta.areaFormularioMoto) {
            elementosConta.areaFormularioMoto.classList.add("escondido");
        }

        await carregarMotos();
    } catch (erroGuardarMoto) {
        lidarComErroApi(erroGuardarMoto, "Não foi possível guardar a moto.");
    } finally {
        if (elementosConta.botaoGuardarMoto) {
            elementosConta.botaoGuardarMoto.disabled = false;
            elementosConta.botaoGuardarMoto.textContent = "Guardar moto";
        }
    }
}

// Encerra sessao do utilizador no frontend.
function terminarSessao() {
    limparSessaoAutenticacao();
    window.location.href = "login.html";
}

// Regista eventos de botoes e acoes da pagina.
function registarEventosPagina() {
    if (elementosConta.botaoToggleMoto) {
        elementosConta.botaoToggleMoto.addEventListener("click", alternarFormularioMoto);
    }

    if (elementosConta.botaoGuardarMoto) {
        elementosConta.botaoGuardarMoto.addEventListener("click", guardarMoto);
    }

    if (elementosConta.botaoLogout) {
        elementosConta.botaoLogout.addEventListener("click", terminarSessao);
    }

    elementosConta.tabsConta.forEach(tabConta => {
        tabConta.addEventListener("click", function aoClicarTabConta() {
            aplicarPainelConta(tabConta.dataset.accountTab || "all");
        });
    });

    document.addEventListener("langchange", function aoMudarIdioma() {
        renderizarTabelaMotos(listaMotosCache);
        renderizarMarcacoesFuturas(listaMarcacoesFuturasCache);
        renderizarHistorico(listaHistoricoCache);
        renderizarPedidos(listaPedidosCache);
        renderizarAtividadeRecente();
        atualizarResumoConta();
    });
}

// Confere sessao antes de carregar dados privados.
function validarSessaoInicial() {
    dadosSessaoConta = obterSessaoAutenticacao();

    if (!dadosSessaoConta.usuarioAtual || !dadosSessaoConta.tokenAutenticacao) {
        definirMensagemConta("erro", "Precisa de iniciar sessão para ver esta página.");
        setTimeout(redirecionarParaLogin, 800);
        return false;
    }

    preencherDadosPerfil(dadosSessaoConta.usuarioAtual);
    atualizarAcessoAdmin(dadosSessaoConta.usuarioAtual);
    return true;
}

// Arranque principal da pagina de conta.
async function iniciarPaginaConta() {
    if (!validarSessaoInicial()) return;

    registarEventosPagina();
    aplicarPainelConta("all");
    atualizarEstatisticasConta();
    atualizarResumoConta();
    renderizarAtividadeRecente();
    limparMensagemConta();

    await Promise.all([
        carregarMotos(),
        carregarMarcacoes(),
        carregarPedidos()
    ]);
}

// Inicializa no momento correto conforme estado do DOM.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarPaginaConta);
} else {
    iniciarPaginaConta();
}
