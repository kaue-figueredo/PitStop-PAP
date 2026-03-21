// URL base da API (local vs producao).
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

const URL_API_BASE = obterUrlApiBase();
const INTERVALO_AUTO_REFRESH_MS = 60000;

const elementosAdmin = {
    mensagem: document.getElementById("adminMsg"),
    botaoLogout: document.getElementById("btnAdminLogout"),
    botaoAtualizarTudo: document.getElementById("btnAtualizarTudo"),
    botaoAtualizarDashboard: document.getElementById("btnAtualizarDashboard"),
    botaoAtualizarServicos: document.getElementById("btnAtualizarServicos"),
    botaoAtualizarMarcacoes: document.getElementById("btnAtualizarMarcacoes"),
    botaoAtualizarPedidos: document.getElementById("btnAtualizarPedidos"),
    botaoExportarMarcacoes: document.getElementById("btnExportarMarcacoesCSV"),
    botaoExportarPedidos: document.getElementById("btnExportarPedidosCSV"),
    botaoFiltroMarcacoesPendentes: document.getElementById("btnFiltroMarcacoesPendentes"),
    botaoFiltroPedidosPendentes: document.getElementById("btnFiltroPedidosPendentes"),
    botaoLimparFiltroMarcacoes: document.getElementById("btnLimparFiltroMarcacoes"),
    botaoLimparFiltroPedidos: document.getElementById("btnLimparFiltroPedidos"),
    etiquetaUltimaAtualizacao: document.getElementById("adminUltimaAtualizacao"),
    alternadorAutoRefresh: document.getElementById("adminAutoRefreshToggle"),
    opsMarcacoesPendentesCount: document.getElementById("opsMarcacoesPendentesCount"),
    opsPagamentosPendentesCount: document.getElementById("opsPagamentosPendentesCount"),
    opsPedidosEmCursoCount: document.getElementById("opsPedidosEmCursoCount"),
    opsMarcacoesPendentes: document.getElementById("opsMarcacoesPendentes"),
    opsPagamentosPendentes: document.getElementById("opsPagamentosPendentes"),
    opsPedidosEmCurso: document.getElementById("opsPedidosEmCurso"),
    opsActivityFeed: document.getElementById("opsActivityFeed"),
    botaoLimparAtividade: document.getElementById("btnLimparAtividadeAdmin"),
    toastStack: document.getElementById("adminToastStack"),
    formServico: document.getElementById("formServicoAdmin"),
    campoServicoNome: document.getElementById("servicoNome"),
    campoServicoPreco: document.getElementById("servicoPreco"),
    campoServicoDuracao: document.getElementById("servicoDuracao"),
    campoServicoDescricao: document.getElementById("servicoDescricao"),
    filtroServicosTexto: document.getElementById("filtroServicosTexto"),
    filtroMarcacoesTexto: document.getElementById("filtroMarcacoesTexto"),
    filtroMarcacoesStatus: document.getElementById("filtroMarcacoesStatus"),
    filtroMarcacoesPagamento: document.getElementById("filtroMarcacoesPagamento"),
    filtroMarcacoesDataDe: document.getElementById("filtroMarcacoesDataDe"),
    filtroMarcacoesDataAte: document.getElementById("filtroMarcacoesDataAte"),
    filtroPedidosTexto: document.getElementById("filtroPedidosTexto"),
    filtroPedidosEstado: document.getElementById("filtroPedidosEstado"),
    filtroPedidosPagamento: document.getElementById("filtroPedidosPagamento"),
    filtroPedidosTotalMin: document.getElementById("filtroPedidosTotalMin"),
    filtroPedidosTotalMax: document.getElementById("filtroPedidosTotalMax"),
    contadorServicos: document.getElementById("servicosContador"),
    contadorMarcacoes: document.getElementById("marcacoesContador"),
    contadorPedidos: document.getElementById("pedidosContador"),
    listaServicos: document.getElementById("listaServicosAdmin"),
    corpoMarcacoes: document.getElementById("corpoMarcacoesAdmin"),
    corpoPedidos: document.getElementById("corpoPedidosAdmin"),
    statUtilizadores: document.getElementById("statUtilizadores"),
    statServicos: document.getElementById("statServicos"),
    statMarcacoesHoje: document.getElementById("statMarcacoesHoje"),
    statPagamentosPendentes: document.getElementById("statPagamentosPendentes"),
    statPedidosPendentes: document.getElementById("statPedidosPendentes"),
    statReceitaTotal: document.getElementById("statReceitaTotal"),
    statReceitaDetalhe: document.getElementById("statReceitaDetalhe")
};

const estadoAdmin = {
    sessao: null,
    servicos: [],
    marcacoes: [],
    pedidos: [],
    temporizadorAutoRefresh: null,
    autoRefreshAtivo: false,
    emAtualizacaoGeral: false,
    ultimoRefreshEm: null,
    atividade: []
};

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

function limparSessaoAutenticacao() {
    localStorage.removeItem("pitstop_user");
    localStorage.removeItem("pitstop_token");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
}

function criarUrlLoginComRedirect() {
    const urlLogin = new URL("login.html", window.location.href);
    urlLogin.searchParams.set("redirect", "admin.html");
    return urlLogin.toString();
}

function redirecionarParaLogin() {
    window.location.href = criarUrlLoginComRedirect();
}

function normalizarTexto(valorTexto) {
    return typeof valorTexto === "string" ? valorTexto.trim() : "";
}

function normalizarNumero(valorNumero) {
    const valorLimpo = typeof valorNumero === "string" ? valorNumero.trim() : valorNumero;
    if (valorLimpo === "" || valorLimpo === null || typeof valorLimpo === "undefined") {
        return NaN;
    }

    const numero = Number(valorLimpo);
    return Number.isFinite(numero) ? numero : NaN;
}

function textoMinusculo(valorTexto) {
    return normalizarTexto(valorTexto).toLowerCase();
}

function escaparHtml(textoOriginal) {
    return String(textoOriginal || "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("\"", "&quot;")
        .replaceAll("'", "&#39;");
}

function formatarMoeda(valorNumero) {
    return `EUR ${Number(valorNumero || 0).toFixed(2)}`;
}

function formatarDataVisual(dataTexto) {
    if (!dataTexto) return "-";

    if (typeof dataTexto === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dataTexto)) {
        const [ano, mes, dia] = dataTexto.split("-");
        return `${dia}/${mes}/${ano}`;
    }

    const dataConvertida = new Date(dataTexto);
    if (Number.isNaN(dataConvertida.getTime())) return dataTexto;

    return dataConvertida.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

function formatarDataHoraVisual(dataTexto, horaTexto) {
    if (!dataTexto && !horaTexto) return "-";
    if (horaTexto) return `${formatarDataVisual(dataTexto)} as ${horaTexto}`;
    return formatarDataVisual(dataTexto);
}

function formatarDataHoraCompleta(dataRef) {
    if (!(dataRef instanceof Date) || Number.isNaN(dataRef.getTime())) return "-";

    return dataRef.toLocaleString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function atualizarEtiquetaUltimaAtualizacao(dataRef) {
    if (!elementosAdmin.etiquetaUltimaAtualizacao) return;
    const textoData = formatarDataHoraCompleta(dataRef);
    elementosAdmin.etiquetaUltimaAtualizacao.textContent = `Última atualização: ${textoData}`;
}

function registarSincronizacaoAdmin() {
    estadoAdmin.ultimoRefreshEm = new Date();
    atualizarEtiquetaUltimaAtualizacao(estadoAdmin.ultimoRefreshEm);
}

function guardarPreferenciaAutoRefresh(ativo) {
    try {
        localStorage.setItem("pitstop_admin_auto_refresh", ativo ? "1" : "0");
    } catch {}
}

function lerPreferenciaAutoRefresh() {
    try {
        return localStorage.getItem("pitstop_admin_auto_refresh") === "1";
    } catch {
        return false;
    }
}

function mostrarToastAdmin(tipoToast, mensagemToast) {
    if (!elementosAdmin.toastStack || !mensagemToast) return;

    const toast = document.createElement("div");
    toast.className = `admin-toast ${tipoToast ? `is-${tipoToast}` : ""}`.trim();
    toast.textContent = mensagemToast;
    elementosAdmin.toastStack.appendChild(toast);

    setTimeout(function removerToastAdmin() {
        toast.remove();
    }, 3600);
}

function notificarAdmin(tipoMensagem, textoMensagem) {
    definirMensagemAdmin(tipoMensagem, textoMensagem);
    if (tipoMensagem === "erro") {
        mostrarToastAdmin("error", textoMensagem);
        return;
    }
    if (tipoMensagem === "sucesso") {
        mostrarToastAdmin("success", textoMensagem);
        return;
    }
    mostrarToastAdmin("info", textoMensagem);
}

function formatarHoraAtividade(dataEvento) {
    if (!(dataEvento instanceof Date) || Number.isNaN(dataEvento.getTime())) return "-";
    return dataEvento.toLocaleTimeString("pt-PT", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}

function renderizarAtividadeAdmin() {
    if (!elementosAdmin.opsActivityFeed) return;

    if (!estadoAdmin.atividade.length) {
        elementosAdmin.opsActivityFeed.innerHTML = "<li class=\"admin-activity-empty\">Ainda sem atividade registada.</li>";
        return;
    }

    elementosAdmin.opsActivityFeed.innerHTML = estadoAdmin.atividade
        .map(eventoAtividade => {
            const titulo = escaparHtml(eventoAtividade?.titulo || "Evento");
            const detalhe = escaparHtml(eventoAtividade?.detalhe || "");
            const hora = escaparHtml(formatarHoraAtividade(eventoAtividade?.data));

            return `
                <li class="admin-activity-item">
                    <strong>${titulo}</strong>
                    <span>${hora} - ${detalhe}</span>
                </li>
            `;
        })
        .join("");
}

function registarAtividadeAdmin(tituloEvento, detalheEvento) {
    estadoAdmin.atividade.unshift({
        titulo: normalizarTexto(tituloEvento) || "Evento",
        detalhe: normalizarTexto(detalheEvento) || "-",
        data: new Date()
    });
    estadoAdmin.atividade = estadoAdmin.atividade.slice(0, 15);
    renderizarAtividadeAdmin();
}

function limparAtividadeAdmin() {
    if (!estadoAdmin.atividade.length) {
        notificarAdmin("info", "Não existe atividade para limpar.");
        return;
    }

    const confirmouLimpeza = window.confirm("Pretende limpar todo o histórico de atividade administrativa?");
    if (!confirmouLimpeza) return;

    estadoAdmin.atividade = [];
    renderizarAtividadeAdmin();
    notificarAdmin("sucesso", "Atividade administrativa limpa.");
}

function definirMensagemAdmin(tipoMensagem, textoMensagem) {
    if (!elementosAdmin.mensagem) return;

    elementosAdmin.mensagem.classList.remove("is-error", "is-success");
    elementosAdmin.mensagem.textContent = textoMensagem || "";

    if (!textoMensagem) return;
    if (tipoMensagem === "erro") elementosAdmin.mensagem.classList.add("is-error");
    if (tipoMensagem === "sucesso") elementosAdmin.mensagem.classList.add("is-success");
}

function limparMensagemAdmin() {
    definirMensagemAdmin("", "");
}

function definirEstadoBotao(botao, emCarregamento, textoCarregamento = "A processar...") {
    if (!botao) return;
    if (!botao.dataset.labelOriginal) {
        botao.dataset.labelOriginal = botao.textContent;
    }

    botao.disabled = emCarregamento;
    botao.textContent = emCarregamento ? textoCarregamento : botao.dataset.labelOriginal;
}

function atualizarContador(elementoContador, quantidade, singular, plural) {
    if (!elementoContador) return;
    const label = quantidade === 1 ? singular : plural;
    elementoContador.textContent = `${quantidade} ${label}`;
}

async function chamarApiAdmin(endpointApi, metodoHttp = "GET", corpoRequisicao = null) {
    const cabecalhos = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${estadoAdmin.sessao.tokenAutenticacao}`
    };

    const configuracao = {
        method: metodoHttp,
        headers: cabecalhos
    };

    if (corpoRequisicao) {
        configuracao.body = JSON.stringify(corpoRequisicao);
    }

    const respostaHttp = await fetch(`${URL_API_BASE}${endpointApi}`, configuracao);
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
            mensagem: respostaApi?.erro || respostaApi?.message || "Sessao invalida."
        };
    }

    if (respostaHttp.status === 403) {
        throw {
            tipo: "acesso_negado",
            mensagem: respostaApi?.erro || respostaApi?.message || "Acesso restrito a administradores."
        };
    }

    if (!respostaHttp.ok) {
        throw {
            tipo: "erro_api",
            mensagem: respostaApi?.erro || respostaApi?.message || `Erro HTTP ${respostaHttp.status}.`
        };
    }

    return respostaApi;
}

function lidarErroAdmin(erroApi, mensagemPadrao) {
    if (erroApi?.tipo === "nao_autorizado") {
        pararAutoRefreshAdmin();
        definirMensagemAdmin("erro", "Sessao expirada. Faca login novamente.");
        setTimeout(redirecionarParaLogin, 700);
        return;
    }

    if (erroApi?.tipo === "acesso_negado") {
        pararAutoRefreshAdmin();
        definirMensagemAdmin("erro", "Acesso restrito ao administrador.");
        setTimeout(function redirecionarConta() {
            window.location.href = "conta.html";
        }, 900);
        return;
    }

    definirMensagemAdmin("erro", erroApi?.mensagem || mensagemPadrao);
}

function obterBadgeStatusPagamento(statusPagamento) {
    if (statusPagamento === "pago") return "admin-status-badge is-success";
    if (statusPagamento === "falhou") return "admin-status-badge is-error";
    return "admin-status-badge is-pending";
}

function obterBadgeStatusGeral(statusGeral) {
    if (statusGeral === "confirmed" || statusGeral === "concluido") return "admin-status-badge is-success";
    if (statusGeral === "cancelled" || statusGeral === "cancelado") return "admin-status-badge is-error";
    return "admin-status-badge is-pending";
}

function obterRotuloEstadoAdmin(valorEstado) {
    const estadoNormalizado = textoMinusculo(valorEstado);

    if (estadoNormalizado === "pending" || estadoNormalizado === "pendente") return "Pendente";
    if (estadoNormalizado === "confirmed") return "Confirmada";
    if (estadoNormalizado === "cancelled") return "Cancelada";
    if (estadoNormalizado === "concluido") return "Concluído";
    if (estadoNormalizado === "cancelado") return "Cancelado";
    if (estadoNormalizado === "em_processamento") return "Em processamento";
    if (estadoNormalizado === "pago") return "Pago";
    if (estadoNormalizado === "falhou") return "Falhou";

    return normalizarTexto(valorEstado) || "-";
}

function limparCamposFormularioServico() {
    if (elementosAdmin.campoServicoNome) elementosAdmin.campoServicoNome.value = "";
    if (elementosAdmin.campoServicoPreco) elementosAdmin.campoServicoPreco.value = "";
    if (elementosAdmin.campoServicoDuracao) elementosAdmin.campoServicoDuracao.value = "";
    if (elementosAdmin.campoServicoDescricao) elementosAdmin.campoServicoDescricao.value = "";
}

function limparFiltrosMarcacoes() {
    if (elementosAdmin.filtroMarcacoesTexto) elementosAdmin.filtroMarcacoesTexto.value = "";
    if (elementosAdmin.filtroMarcacoesStatus) elementosAdmin.filtroMarcacoesStatus.value = "";
    if (elementosAdmin.filtroMarcacoesPagamento) elementosAdmin.filtroMarcacoesPagamento.value = "";
    if (elementosAdmin.filtroMarcacoesDataDe) elementosAdmin.filtroMarcacoesDataDe.value = "";
    if (elementosAdmin.filtroMarcacoesDataAte) elementosAdmin.filtroMarcacoesDataAte.value = "";
}

function limparFiltrosPedidos() {
    if (elementosAdmin.filtroPedidosTexto) elementosAdmin.filtroPedidosTexto.value = "";
    if (elementosAdmin.filtroPedidosEstado) elementosAdmin.filtroPedidosEstado.value = "";
    if (elementosAdmin.filtroPedidosPagamento) elementosAdmin.filtroPedidosPagamento.value = "";
    if (elementosAdmin.filtroPedidosTotalMin) elementosAdmin.filtroPedidosTotalMin.value = "";
    if (elementosAdmin.filtroPedidosTotalMax) elementosAdmin.filtroPedidosTotalMax.value = "";
}

function pararAutoRefreshAdmin() {
    if (!estadoAdmin.temporizadorAutoRefresh) return;
    clearInterval(estadoAdmin.temporizadorAutoRefresh);
    estadoAdmin.temporizadorAutoRefresh = null;
}

function sincronizarIndicadorAutoRefresh() {
    if (!elementosAdmin.alternadorAutoRefresh) return;
    elementosAdmin.alternadorAutoRefresh.checked = estadoAdmin.autoRefreshAtivo;
}

function configurarAutoRefreshAdmin(ativar) {
    estadoAdmin.autoRefreshAtivo = Boolean(ativar);
    sincronizarIndicadorAutoRefresh();
    pararAutoRefreshAdmin();

    if (!estadoAdmin.autoRefreshAtivo) return;
    estadoAdmin.temporizadorAutoRefresh = setInterval(function aoAutoAtualizar() {
        carregarTudoAdmin({ silencioso: true });
    }, INTERVALO_AUTO_REFRESH_MS);
}

function sincronizarEstadoFiltrosRapidos() {
    const filtroMarcacoesAtivo = textoMinusculo(elementosAdmin.filtroMarcacoesStatus?.value) === "pending"
        && textoMinusculo(elementosAdmin.filtroMarcacoesPagamento?.value) === "pendente"
        && !normalizarTexto(elementosAdmin.filtroMarcacoesTexto?.value)
        && !normalizarTexto(elementosAdmin.filtroMarcacoesDataDe?.value)
        && !normalizarTexto(elementosAdmin.filtroMarcacoesDataAte?.value);

    const filtroPedidosAtivo = textoMinusculo(elementosAdmin.filtroPedidosEstado?.value) === "pendente"
        && textoMinusculo(elementosAdmin.filtroPedidosPagamento?.value) === "pendente"
        && !normalizarTexto(elementosAdmin.filtroPedidosTexto?.value)
        && Number.isNaN(normalizarNumero(elementosAdmin.filtroPedidosTotalMin?.value))
        && Number.isNaN(normalizarNumero(elementosAdmin.filtroPedidosTotalMax?.value));

    if (elementosAdmin.botaoFiltroMarcacoesPendentes) {
        elementosAdmin.botaoFiltroMarcacoesPendentes.classList.toggle("is-active", filtroMarcacoesAtivo);
    }

    if (elementosAdmin.botaoFiltroPedidosPendentes) {
        elementosAdmin.botaoFiltroPedidosPendentes.classList.toggle("is-active", filtroPedidosAtivo);
    }
}

function listaFiltradaServicos() {
    const textoPesquisa = textoMinusculo(elementosAdmin.filtroServicosTexto?.value);
    if (!textoPesquisa) return [...estadoAdmin.servicos];

    return estadoAdmin.servicos.filter(servico => {
        const nome = textoMinusculo(servico?.nome);
        const descricao = textoMinusculo(servico?.descricao);
        return nome.includes(textoPesquisa) || descricao.includes(textoPesquisa);
    });
}

function listaFiltradaMarcacoes() {
    const textoPesquisa = textoMinusculo(elementosAdmin.filtroMarcacoesTexto?.value);
    const filtroStatus = textoMinusculo(elementosAdmin.filtroMarcacoesStatus?.value);
    const filtroPagamento = textoMinusculo(elementosAdmin.filtroMarcacoesPagamento?.value);
    const filtroDataDe = normalizarTexto(elementosAdmin.filtroMarcacoesDataDe?.value);
    const filtroDataAte = normalizarTexto(elementosAdmin.filtroMarcacoesDataAte?.value);

    return estadoAdmin.marcacoes.filter(marcacao => {
        const referencia = textoMinusculo(marcacao?.referenceNumber);
        const clienteNome = textoMinusculo(marcacao?.nome || marcacao?.clienteId?.nome);
        const clienteTelefone = textoMinusculo(marcacao?.telefone || marcacao?.clienteId?.telefone);
        const servicoNome = textoMinusculo(marcacao?.servicoId?.nome);
        const bucketTexto = `${referencia} ${clienteNome} ${clienteTelefone} ${servicoNome}`;

        if (textoPesquisa && !bucketTexto.includes(textoPesquisa)) return false;
        if (filtroStatus && textoMinusculo(marcacao?.status) !== filtroStatus) return false;
        if (filtroPagamento && textoMinusculo(marcacao?.estadoPagamento) !== filtroPagamento) return false;

        const dataMarcacao = normalizarTexto(marcacao?.data);
        if (filtroDataDe && dataMarcacao && dataMarcacao < filtroDataDe) return false;
        if (filtroDataAte && dataMarcacao && dataMarcacao > filtroDataAte) return false;

        return true;
    });
}

function listaFiltradaPedidos() {
    const textoPesquisa = textoMinusculo(elementosAdmin.filtroPedidosTexto?.value);
    const filtroEstado = textoMinusculo(elementosAdmin.filtroPedidosEstado?.value);
    const filtroPagamento = textoMinusculo(elementosAdmin.filtroPedidosPagamento?.value);
    const totalMin = normalizarNumero(elementosAdmin.filtroPedidosTotalMin?.value);
    const totalMax = normalizarNumero(elementosAdmin.filtroPedidosTotalMax?.value);

    return estadoAdmin.pedidos.filter(pedido => {
        const clienteNome = textoMinusculo(pedido?.cliente?.nome || pedido?.userId?.nome);
        const clienteEmail = textoMinusculo(pedido?.cliente?.email || pedido?.userId?.email);
        const metodoPagamento = textoMinusculo(pedido?.metodoPagamento);
        const tipoEntrega = textoMinusculo(obterRotuloEntregaPedido(pedido));
        const itensTexto = Array.isArray(pedido?.itens)
            ? pedido.itens.map(item => textoMinusculo(item?.nome)).join(" ")
            : "";

        const bucketTexto = `${clienteNome} ${clienteEmail} ${metodoPagamento} ${tipoEntrega} ${itensTexto}`;
        if (textoPesquisa && !bucketTexto.includes(textoPesquisa)) return false;

        if (filtroEstado && textoMinusculo(pedido?.estado) !== filtroEstado) return false;
        if (filtroPagamento && textoMinusculo(pedido?.estadoPagamento) !== filtroPagamento) return false;

        const totalPedido = Number(pedido?.total || 0);
        if (Number.isFinite(totalMin) && totalPedido < totalMin) return false;
        if (Number.isFinite(totalMax) && totalPedido > totalMax) return false;

        return true;
    });
}

function alternarFiltroRapidoMarcacoesPendentes() {
    const filtroJaAtivo = elementosAdmin.botaoFiltroMarcacoesPendentes?.classList.contains("is-active");

    limparFiltrosMarcacoes();
    if (!filtroJaAtivo) {
        if (elementosAdmin.filtroMarcacoesStatus) elementosAdmin.filtroMarcacoesStatus.value = "pending";
        if (elementosAdmin.filtroMarcacoesPagamento) elementosAdmin.filtroMarcacoesPagamento.value = "pendente";
    }

    renderizarTabelaMarcacoes();
    sincronizarEstadoFiltrosRapidos();
}

function alternarFiltroRapidoPedidosPendentes() {
    const filtroJaAtivo = elementosAdmin.botaoFiltroPedidosPendentes?.classList.contains("is-active");

    limparFiltrosPedidos();
    if (!filtroJaAtivo) {
        if (elementosAdmin.filtroPedidosEstado) elementosAdmin.filtroPedidosEstado.value = "pendente";
        if (elementosAdmin.filtroPedidosPagamento) elementosAdmin.filtroPedidosPagamento.value = "pendente";
    }

    renderizarTabelaPedidos();
    sincronizarEstadoFiltrosRapidos();
}

function obterTimestampMarcacao(marcacao) {
    const inicioBruto = marcacao?.inicio ? new Date(marcacao.inicio) : null;
    if (inicioBruto && !Number.isNaN(inicioBruto.getTime())) {
        return inicioBruto.getTime();
    }

    const dataMarcacao = normalizarTexto(marcacao?.data);
    const horaMarcacao = normalizarTexto(marcacao?.hora);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataMarcacao)) return Number.MAX_SAFE_INTEGER;

    const horaNormalizada = /^\d{2}:\d{2}$/.test(horaMarcacao) ? horaMarcacao : "00:00";
    const dataHora = new Date(`${dataMarcacao}T${horaNormalizada}:00`);
    if (Number.isNaN(dataHora.getTime())) return Number.MAX_SAFE_INTEGER;
    return dataHora.getTime();
}

function obterTimestampPedido(pedido) {
    const dataPedido = pedido?.data ? new Date(pedido.data) : null;
    if (!dataPedido || Number.isNaN(dataPedido.getTime())) return Number.MAX_SAFE_INTEGER;
    return dataPedido.getTime();
}

function atualizarContadorOperacional(elementoContador, quantidade) {
    if (!elementoContador) return;
    elementoContador.textContent = `${quantidade} ${quantidade === 1 ? "item" : "itens"}`;
}

function encontrarMarcacaoPorId(idMarcacao) {
    const id = String(idMarcacao || "");
    return estadoAdmin.marcacoes.find(marcacao => String(marcacao?._id || "") === id) || null;
}

function encontrarPedidoPorId(idPedido) {
    const id = String(idPedido || "");
    return estadoAdmin.pedidos.find(pedido => String(pedido?._id || "") === id) || null;
}

function pedidoVaiParaOficina(pedido) {
    return textoMinusculo(pedido?.tipoEntrega) === "oficina";
}

function pedidoTemPecasRecebidasNaOficina(pedido) {
    return Boolean(pedido?.pecasRecebidasNaOficinaEm);
}

function obterRotuloEntregaPedido(pedido) {
    return pedidoVaiParaOficina(pedido) ? "Oficina" : "Morada";
}

function obterDetalheEntregaPedido(pedido) {
    if (pedidoVaiParaOficina(pedido)) {
        if (pedidoTemPecasRecebidasNaOficina(pedido)) {
            return `Peças recebidas em ${formatarDataVisual(pedido?.pecasRecebidasNaOficinaEm)}`;
        }
        return "A aguardar chegada das pecas";
    }

    const partesMorada = [
        normalizarTexto(pedido?.endereco?.morada),
        normalizarTexto(pedido?.endereco?.codigoPostal),
        normalizarTexto(pedido?.endereco?.localidade)
    ].filter(Boolean);

    return partesMorada.join(", ") || "Morada a confirmar";
}

function formatarResumoItensPedido(pedido) {
    if (!Array.isArray(pedido?.itens) || !pedido.itens.length) {
        return "Sem pecas associadas";
    }

    return pedido.itens
        .map(itemPedido => {
            const nome = normalizarTexto(itemPedido?.nome) || "Peca";
            const quantidade = Math.max(1, Number(itemPedido?.quantidade) || 1);
            return `${nome} x${quantidade}`;
        })
        .join(" | ");
}

function renderizarOpsMarcacoesPendentes() {
    if (!elementosAdmin.opsMarcacoesPendentes) return;

    const marcacoesPendentes = estadoAdmin.marcacoes
        .filter(marcacao => textoMinusculo(marcacao?.status) === "pending")
        .sort((a, b) => obterTimestampMarcacao(a) - obterTimestampMarcacao(b));

    atualizarContadorOperacional(elementosAdmin.opsMarcacoesPendentesCount, marcacoesPendentes.length);

    if (!marcacoesPendentes.length) {
        elementosAdmin.opsMarcacoesPendentes.innerHTML = "<p class=\"admin-empty-state\">Não existem marcações pendentes.</p>";
        return;
    }

    elementosAdmin.opsMarcacoesPendentes.innerHTML = marcacoesPendentes
        .slice(0, 6)
        .map(marcacao => {
            const idMarcacao = escaparHtml(marcacao?._id || "");
            const clienteNome = escaparHtml(marcacao?.nome || marcacao?.clienteId?.nome || "Cliente");
            const servicoNome = escaparHtml(marcacao?.servicoId?.nome || "Serviço");
            const dataHora = escaparHtml(formatarDataHoraVisual(marcacao?.data, marcacao?.hora));

            return `
                <article class="admin-ops-item">
                    <div class="admin-ops-topline">
                        <p class="admin-ops-title">${clienteNome}</p>
                        <span class="admin-ops-tag is-warning">Pendente</span>
                    </div>
                    <p class="admin-ops-meta">${servicoNome} - ${dataHora}</p>
                    <div class="admin-ops-actions">
                        <button type="button" class="admin-ops-btn is-success" data-ops-action="confirmar_marcacao" data-id="${idMarcacao}">Confirmar</button>
                        <button type="button" class="admin-ops-btn is-danger" data-ops-action="cancelar_marcacao" data-id="${idMarcacao}">Cancelar</button>
                    </div>
                </article>
            `;
        })
        .join("");
}

function renderizarOpsPagamentosPendentes() {
    if (!elementosAdmin.opsPagamentosPendentes) return;

    const pagamentosPendentesMarcacoes = estadoAdmin.marcacoes
        .filter(marcacao => textoMinusculo(marcacao?.estadoPagamento) === "pendente" && textoMinusculo(marcacao?.status) !== "cancelled")
        .map(marcacao => ({
            tipo: "marcacao",
            id: String(marcacao?._id || ""),
            titulo: marcacao?.nome || marcacao?.clienteId?.nome || "Cliente",
            detalhe: `${marcacao?.servicoId?.nome || "Serviço"} - ${formatarDataHoraVisual(marcacao?.data, marcacao?.hora)}`,
            ordem: obterTimestampMarcacao(marcacao)
        }));

    const pagamentosPendentesPedidos = estadoAdmin.pedidos
        .filter(pedido => textoMinusculo(pedido?.estadoPagamento) === "pendente" && textoMinusculo(pedido?.estado) !== "cancelado")
        .map(pedido => ({
            tipo: "pedido",
            id: String(pedido?._id || ""),
            titulo: pedido?.cliente?.nome || pedido?.userId?.nome || "Cliente",
            detalhe: `${formatarMoeda(pedido?.total || 0)} - ${formatarDataVisual(pedido?.data)}`,
            ordem: obterTimestampPedido(pedido)
        }));

    const pagamentosPendentes = [...pagamentosPendentesMarcacoes, ...pagamentosPendentesPedidos]
        .sort((a, b) => a.ordem - b.ordem);

    atualizarContadorOperacional(elementosAdmin.opsPagamentosPendentesCount, pagamentosPendentes.length);

    if (!pagamentosPendentes.length) {
        elementosAdmin.opsPagamentosPendentes.innerHTML = "<p class=\"admin-empty-state\">Não existem pagamentos pendentes.</p>";
        return;
    }

    elementosAdmin.opsPagamentosPendentes.innerHTML = pagamentosPendentes
        .slice(0, 6)
        .map(itemPendente => {
            const id = escaparHtml(itemPendente.id || "");
            const titulo = escaparHtml(itemPendente.titulo || "Cliente");
            const detalhe = escaparHtml(itemPendente.detalhe || "-");
            const ehMarcacao = itemPendente.tipo === "marcacao";
            const etiqueta = ehMarcacao ? "Marcação" : "Pedido";
            const acao = ehMarcacao ? "pagar_marcacao" : "pagar_pedido";

            return `
                <article class="admin-ops-item">
                    <div class="admin-ops-topline">
                        <p class="admin-ops-title">${titulo}</p>
                        <span class="admin-ops-tag is-danger">${etiqueta}</span>
                    </div>
                    <p class="admin-ops-meta">${detalhe}</p>
                    <div class="admin-ops-actions">
                        <button type="button" class="admin-ops-btn is-success" data-ops-action="${acao}" data-id="${id}">Marcar pago</button>
                    </div>
                </article>
            `;
        })
        .join("");
}

function renderizarOpsPedidosEmCurso() {
    if (!elementosAdmin.opsPedidosEmCurso) return;

    const pedidosEmCurso = estadoAdmin.pedidos
        .filter(pedido => {
            const estadoPedido = textoMinusculo(pedido?.estado);
            return estadoPedido === "pendente" || estadoPedido === "em_processamento";
        })
        .sort((a, b) => obterTimestampPedido(a) - obterTimestampPedido(b));

    atualizarContadorOperacional(elementosAdmin.opsPedidosEmCursoCount, pedidosEmCurso.length);

    if (!pedidosEmCurso.length) {
        elementosAdmin.opsPedidosEmCurso.innerHTML = "<p class=\"admin-empty-state\">Não existem pedidos em curso.</p>";
        return;
    }

    elementosAdmin.opsPedidosEmCurso.innerHTML = pedidosEmCurso
        .slice(0, 6)
        .map(pedido => {
            const idPedido = escaparHtml(pedido?._id || "");
            const clienteNome = escaparHtml(pedido?.cliente?.nome || pedido?.userId?.nome || "Cliente");
            const totalPedido = escaparHtml(formatarMoeda(pedido?.total || 0));
            const estadoPedido = textoMinusculo(pedido?.estado);
            const etiquetaEstado = estadoPedido === "em_processamento" ? "Em processamento" : "Pendente";
            const classeEtiqueta = estadoPedido === "em_processamento" ? "is-info" : "is-warning";
            const entregaPedido = obterRotuloEntregaPedido(pedido);
            const podeMarcarChegada = pedidoVaiParaOficina(pedido) && !pedidoTemPecasRecebidasNaOficina(pedido);

            return `
                <article class="admin-ops-item">
                    <div class="admin-ops-topline">
                        <p class="admin-ops-title">${clienteNome}</p>
                        <span class="admin-ops-tag ${classeEtiqueta}">${etiquetaEstado}</span>
                    </div>
                    <p class="admin-ops-meta">${totalPedido} - ${escaparHtml(formatarDataVisual(pedido?.data))} - ${escaparHtml(entregaPedido)}</p>
                    <div class="admin-ops-actions">
                        <button type="button" class="admin-ops-btn" data-ops-action="processar_pedido" data-id="${idPedido}">Processar</button>
                        <button type="button" class="admin-ops-btn is-success" data-ops-action="concluir_pedido" data-id="${idPedido}">Concluir</button>
                        ${podeMarcarChegada ? `<button type="button" class="admin-ops-btn" data-ops-action="receber_oficina" data-id="${idPedido}">Peças chegaram</button>` : ""}
                        <button type="button" class="admin-ops-btn is-danger" data-ops-action="cancelar_pedido" data-id="${idPedido}">Cancelar</button>
                    </div>
                </article>
            `;
        })
        .join("");
}

function renderizarCentroOperacional() {
    renderizarOpsMarcacoesPendentes();
    renderizarOpsPagamentosPendentes();
    renderizarOpsPedidosEmCurso();
}

function escaparCsv(valor) {
    const texto = String(valor ?? "");
    return `"${texto.replaceAll("\"", "\"\"")}"`;
}

function descarregarCsv(nomeArquivo, cabecalhos, linhas) {
    const conteudo = [
        cabecalhos.map(escaparCsv).join(";"),
        ...linhas.map(linha => linha.map(escaparCsv).join(";"))
    ].join("\n");

    const blobCsv = new Blob(["\ufeff", conteudo], { type: "text/csv;charset=utf-8;" });
    const urlBlob = URL.createObjectURL(blobCsv);
    const linkDescarga = document.createElement("a");
    linkDescarga.href = urlBlob;
    linkDescarga.download = nomeArquivo;
    document.body.appendChild(linkDescarga);
    linkDescarga.click();
    document.body.removeChild(linkDescarga);
    URL.revokeObjectURL(urlBlob);
}

function atualizarContadorComTotal(elementoContador, quantidadeFiltrada, quantidadeTotal, singular, plural) {
    if (!elementoContador) return;

    const labelFiltrado = quantidadeFiltrada === 1 ? singular : plural;
    if (quantidadeFiltrada === quantidadeTotal) {
        elementoContador.textContent = `${quantidadeFiltrada} ${labelFiltrado}`;
        return;
    }

    const labelTotal = quantidadeTotal === 1 ? singular : plural;
    elementoContador.textContent = `${quantidadeFiltrada} de ${quantidadeTotal} ${labelTotal}`;
}

function renderizarEstadoTabela(corpoTabela, totalColunas, mensagemEstado) {
    if (!corpoTabela) return;
    corpoTabela.innerHTML = `<tr><td colspan="${totalColunas}">${escaparHtml(mensagemEstado)}</td></tr>`;
}

function montarOpcoesSelect(valorAtual, opcoes) {
    const valorNormalizado = normalizarTexto(valorAtual);

    return opcoes
        .map(opcao => {
            const selecionado = valorNormalizado === opcao ? " selected" : "";
            return `<option value="${opcao}"${selecionado}>${escaparHtml(obterRotuloEstadoAdmin(opcao))}</option>`;
        })
        .join("");
}

function exportarMarcacoesCsv() {
    const listaExportar = listaFiltradaMarcacoes();
    if (!listaExportar.length) {
        notificarAdmin("erro", "Não existem marcações para exportar.");
        return;
    }

    const cabecalhos = [
        "Referência",
        "Cliente",
        "Telefone",
        "Email",
        "Serviço",
        "Data",
        "Hora",
        "Status",
        "Método Pagamento",
        "Estado Pagamento"
    ];

    const linhas = listaExportar.map(marcacao => [
        marcacao?.referenceNumber || "",
        marcacao?.nome || marcacao?.clienteId?.nome || "",
        marcacao?.telefone || marcacao?.clienteId?.telefone || "",
        marcacao?.email || marcacao?.clienteId?.email || "",
        marcacao?.servicoId?.nome || "",
        marcacao?.data || "",
        marcacao?.hora || "",
        marcacao?.status || "",
        marcacao?.metodoPagamento || "",
        marcacao?.estadoPagamento || ""
    ]);

    const dataExportacao = new Date().toISOString().slice(0, 10);
    descarregarCsv(`marcacoes-${dataExportacao}.csv`, cabecalhos, linhas);
    notificarAdmin("sucesso", `CSV de marcações exportado (${linhas.length} registos).`);
    registarAtividadeAdmin("Exportação CSV", `Marcações exportadas (${linhas.length} registos).`);
}

function exportarPedidosCsv() {
    const listaExportar = listaFiltradaPedidos();
    if (!listaExportar.length) {
        notificarAdmin("erro", "Não existem pedidos para exportar.");
        return;
    }

    const cabecalhos = [
        "Data",
        "Cliente",
        "Email",
        "Telefone",
        "Itens",
        "Total",
        "Estado",
        "Método Pagamento",
        "Estado Pagamento"
    ];

    const linhas = listaExportar.map(pedido => {
        const itensPedido = Array.isArray(pedido?.itens)
            ? pedido.itens.map(item => `${item?.nome || "Item"} x${Number(item?.quantidade || 0)}`).join(" | ")
            : "";

        const dataBrutaPedido = pedido?.data || "";
        const dataConvertida = new Date(dataBrutaPedido);
        const dataPedido = Number.isNaN(dataConvertida.getTime()) ? "" : dataConvertida.toISOString();

        return [
            dataPedido,
            pedido?.cliente?.nome || pedido?.userId?.nome || "",
            pedido?.cliente?.email || pedido?.userId?.email || "",
            pedido?.cliente?.telefone || pedido?.userId?.telefone || "",
            itensPedido,
            Number(pedido?.total || 0).toFixed(2),
            pedido?.estado || "",
            pedido?.metodoPagamento || "",
            pedido?.estadoPagamento || ""
        ];
    });

    const dataExportacao = new Date().toISOString().slice(0, 10);
    descarregarCsv(`pedidos-${dataExportacao}.csv`, cabecalhos, linhas);
    notificarAdmin("sucesso", `CSV de pedidos exportado (${linhas.length} registos).`);
    registarAtividadeAdmin("Exportação CSV", `Pedidos exportados (${linhas.length} registos).`);
}

function renderizarResumoAdmin(resumoAdmin = {}) {
    if (elementosAdmin.statUtilizadores) {
        elementosAdmin.statUtilizadores.textContent = String(Number(resumoAdmin?.totalUtilizadores || 0));
    }

    if (elementosAdmin.statServicos) {
        elementosAdmin.statServicos.textContent = String(Number(resumoAdmin?.totalServicos || 0));
    }

    if (elementosAdmin.statMarcacoesHoje) {
        elementosAdmin.statMarcacoesHoje.textContent = String(Number(resumoAdmin?.totalMarcacoesHoje || 0));
    }

    if (elementosAdmin.statPagamentosPendentes) {
        elementosAdmin.statPagamentosPendentes.textContent = String(Number(resumoAdmin?.marcacoesPendentesPagamento || 0));
    }

    if (elementosAdmin.statPedidosPendentes) {
        elementosAdmin.statPedidosPendentes.textContent = String(Number(resumoAdmin?.pedidosPendentes || 0));
    }

    if (elementosAdmin.statReceitaTotal) {
        elementosAdmin.statReceitaTotal.textContent = formatarMoeda(resumoAdmin?.receitaTotal || 0);
    }

    if (elementosAdmin.statReceitaDetalhe) {
        const receitaPedidos = formatarMoeda(resumoAdmin?.receitaPedidos || 0);
        const receitaMarcacoes = formatarMoeda(resumoAdmin?.receitaMarcacoes || 0);
        elementosAdmin.statReceitaDetalhe.textContent = `Pedidos ${receitaPedidos} | Marcacoes ${receitaMarcacoes}`;
    }
}

function renderizarServicosAdmin() {
    if (!elementosAdmin.listaServicos) return;

    const servicosFiltrados = listaFiltradaServicos();
    atualizarContadorComTotal(
        elementosAdmin.contadorServicos,
        servicosFiltrados.length,
        estadoAdmin.servicos.length,
        "servico",
        "servicos"
    );

    elementosAdmin.listaServicos.innerHTML = "";
    if (!servicosFiltrados.length) {
        elementosAdmin.listaServicos.innerHTML = "<p class=\"admin-empty-state\">Nenhum serviço encontrado.</p>";
        return;
    }

    servicosFiltrados.forEach(servico => {
        const cartaoServico = document.createElement("article");
        cartaoServico.className = "admin-service-item";
        cartaoServico.dataset.servicoId = servico?._id || "";

        const nomeServico = escaparHtml(servico?.nome || "");
        const precoServico = Number(servico?.preco || 0).toFixed(2);
        const duracaoServico = String(Number(servico?.duracao || 0));
        const descricaoServico = escaparHtml(servico?.descricao || "");

        cartaoServico.innerHTML = `
            <div class="admin-service-grid">
                <input type="text" class="admin-input" data-campo="nome" value="${nomeServico}" placeholder="Nome"/>
                <input type="number" class="admin-input" data-campo="preco" min="0" step="0.01" value="${precoServico}" placeholder="Preço"/>
                <input type="number" class="admin-input" data-campo="duracao" min="1" step="1" value="${duracaoServico}" placeholder="Duração"/>
            </div>
            <input type="text" class="admin-service-desc" data-campo="descricao" value="${descricaoServico}" placeholder="Descrição"/>
            <div class="admin-service-actions">
                <button type="button" class="btn btn-outline" data-acao-servico="guardar" data-id="${escaparHtml(servico?._id || "")}">Guardar</button>
                <button type="button" class="btn btn-ghost" data-acao-servico="remover" data-id="${escaparHtml(servico?._id || "")}">Remover</button>
            </div>
        `;

        elementosAdmin.listaServicos.appendChild(cartaoServico);
    });
}

function renderizarTabelaMarcacoes() {
    if (!elementosAdmin.corpoMarcacoes) return;

    const marcacoesFiltradas = listaFiltradaMarcacoes();
    atualizarContadorComTotal(
        elementosAdmin.contadorMarcacoes,
        marcacoesFiltradas.length,
        estadoAdmin.marcacoes.length,
        "resultado",
        "resultados"
    );

    if (!marcacoesFiltradas.length) {
        renderizarEstadoTabela(elementosAdmin.corpoMarcacoes, 8, "Nenhuma marcação encontrada.");
        sincronizarEstadoFiltrosRapidos();
        renderizarCentroOperacional();
        return;
    }

    elementosAdmin.corpoMarcacoes.innerHTML = marcacoesFiltradas
        .map(marcacao => {
            const idMarcacao = escaparHtml(marcacao?._id || "");
            const referencia = escaparHtml(marcacao?.referenceNumber || "-");

            const clienteNome = escaparHtml(marcacao?.nome || marcacao?.clienteId?.nome || "-");
            const clienteTelefone = escaparHtml(marcacao?.telefone || marcacao?.clienteId?.telefone || "-");
            const clienteEmail = escaparHtml(marcacao?.email || marcacao?.clienteId?.email || "-");

            const servicoNome = escaparHtml(marcacao?.servicoId?.nome || "-");
            const valorSnapshot = Number(marcacao?.valorServico || 0);
            const valorServicoRef = Number(marcacao?.servicoId?.preco || 0);
            const valorFinalServico = valorSnapshot > 0 ? valorSnapshot : valorServicoRef;
            const valorServico = formatarMoeda(valorFinalServico);
            const dataHora = formatarDataHoraVisual(marcacao?.data, marcacao?.hora);
            const statusMarcacao = normalizarTexto(marcacao?.status || "pending");
            const statusPagamento = normalizarTexto(marcacao?.estadoPagamento || "pendente");
            const metodoPagamento = escaparHtml(marcacao?.metodoPagamento || "-");

            const desativarConfirmar = statusMarcacao === "confirmed";
            const desativarPagar = statusPagamento === "pago" || statusMarcacao === "cancelled";
            const desativarCancelar = statusMarcacao === "cancelled";

            const labelConfirmar = desativarConfirmar ? "Confirmada" : "Confirmar";
            const labelPagar = statusPagamento === "pago" ? "Pago" : "Marcar pago";
            const labelCancelar = desativarCancelar ? "Cancelada" : "Cancelar";

            return `
                <tr data-id="${idMarcacao}">
                    <td>${referencia}</td>
                    <td>
                        <strong>${clienteNome}</strong><br/>
                        <small>${clienteTelefone} | ${clienteEmail}</small>
                    </td>
                    <td>${servicoNome}</td>
                    <td>${escaparHtml(valorServico)}</td>
                    <td>
                        ${escaparHtml(dataHora)}<br/>
                        <small>${metodoPagamento}</small>
                    </td>
                    <td><span class="${obterBadgeStatusGeral(statusMarcacao)}">${escaparHtml(obterRotuloEstadoAdmin(statusMarcacao))}</span></td>
                    <td><span class="${obterBadgeStatusPagamento(statusPagamento)}">${escaparHtml(obterRotuloEstadoAdmin(statusPagamento))}</span></td>
                    <td>
                        <div class="admin-row-actions">
                            <div class="admin-quick-actions">
                                <button type="button" class="admin-quick-btn" data-acao-marcacao="confirmar" data-id="${idMarcacao}" ${desativarConfirmar ? "disabled" : ""}>
                                    ${labelConfirmar}
                                </button>
                                <button type="button" class="admin-quick-btn is-success" data-acao-marcacao="marcar_pago" data-id="${idMarcacao}" ${desativarPagar ? "disabled" : ""}>
                                    ${labelPagar}
                                </button>
                                <button type="button" class="admin-quick-btn is-danger" data-acao-marcacao="cancelar" data-id="${idMarcacao}" ${desativarCancelar ? "disabled" : ""}>
                                    ${labelCancelar}
                                </button>
                            </div>
                            <select class="admin-select admin-select-sm" data-campo="status">
                                ${montarOpcoesSelect(statusMarcacao, ["pending", "confirmed", "cancelled"])}
                            </select>
                            <select class="admin-select admin-select-sm" data-campo="pagamento">
                                ${montarOpcoesSelect(statusPagamento, ["pendente", "pago", "falhou"])}
                            </select>
                            <button type="button" class="admin-action-btn" data-acao-marcacao="guardar" data-id="${idMarcacao}">Guardar</button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");

    sincronizarEstadoFiltrosRapidos();
    renderizarCentroOperacional();
}

function renderizarTabelaPedidos() {
    if (!elementosAdmin.corpoPedidos) return;

    const pedidosFiltrados = listaFiltradaPedidos();
    atualizarContadorComTotal(
        elementosAdmin.contadorPedidos,
        pedidosFiltrados.length,
        estadoAdmin.pedidos.length,
        "resultado",
        "resultados"
    );

    if (!pedidosFiltrados.length) {
        renderizarEstadoTabela(elementosAdmin.corpoPedidos, 7, "Nenhum pedido encontrado.");
        sincronizarEstadoFiltrosRapidos();
        renderizarCentroOperacional();
        return;
    }

    elementosAdmin.corpoPedidos.innerHTML = pedidosFiltrados
        .map(pedido => {
            const idPedido = escaparHtml(pedido?._id || "");
            const dataPedido = formatarDataVisual(pedido?.data);
            const clienteNome = escaparHtml(pedido?.cliente?.nome || pedido?.userId?.nome || "-");
            const clienteEmail = escaparHtml(pedido?.cliente?.email || pedido?.userId?.email || "-");
            const clienteTelefone = escaparHtml(pedido?.cliente?.telefone || pedido?.userId?.telefone || "-");
            const resumoItens = escaparHtml(formatarResumoItensPedido(pedido));
            const totalPedido = formatarMoeda(pedido?.total || 0);
            const estadoPedido = normalizarTexto(pedido?.estado || "pendente");
            const estadoPagamento = normalizarTexto(pedido?.estadoPagamento || "pendente");
            const metodoPagamento = escaparHtml(pedido?.metodoPagamento || "-");
            const entregaPedido = escaparHtml(obterRotuloEntregaPedido(pedido));
            const detalheEntrega = escaparHtml(obterDetalheEntregaPedido(pedido));
            const podeMarcarChegada = pedidoVaiParaOficina(pedido) && !pedidoTemPecasRecebidasNaOficina(pedido);

            return `
                <tr data-id="${idPedido}">
                    <td>${escaparHtml(dataPedido)}</td>
                    <td>
                        <strong>${clienteNome}</strong><br/>
                        <small>${clienteEmail} | ${clienteTelefone}</small><br/>
                        <small class="admin-order-items">Peças: ${resumoItens}</small>
                    </td>
                    <td>${escaparHtml(totalPedido)}</td>
                    <td><span class="${obterBadgeStatusGeral(estadoPedido)}">${escaparHtml(obterRotuloEstadoAdmin(estadoPedido))}</span></td>
                    <td>
                        <span class="${obterBadgeStatusPagamento(estadoPagamento)}">${escaparHtml(obterRotuloEstadoAdmin(estadoPagamento))}</span><br/>
                        <small>${metodoPagamento}</small>
                    </td>
                    <td>
                        <strong>${entregaPedido}</strong><br/>
                        <small>${detalheEntrega}</small>
                    </td>
                    <td>
                        <div class="admin-row-actions">
                            <div class="admin-quick-actions">
                                <button type="button" class="admin-quick-btn" data-acao-pedido="concluir_pagar" data-id="${idPedido}">
                                    Concluir + Pago
                                </button>
                                ${podeMarcarChegada ? `<button type="button" class="admin-quick-btn" data-acao-pedido="receber_oficina" data-id="${idPedido}">Peças chegaram</button>` : ""}
                                <button type="button" class="admin-quick-btn is-danger" data-acao-pedido="cancelar" data-id="${idPedido}">
                                    Cancelar
                                </button>
                            </div>
                            <select class="admin-select admin-select-sm" data-campo="estado">
                                ${montarOpcoesSelect(estadoPedido, ["pendente", "em_processamento", "concluido", "cancelado"])}
                            </select>
                            <select class="admin-select admin-select-sm" data-campo="pagamento">
                                ${montarOpcoesSelect(estadoPagamento, ["pendente", "pago", "falhou"])}
                            </select>
                            <button type="button" class="admin-action-btn" data-acao-pedido="guardar" data-id="${idPedido}">Guardar</button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");

    sincronizarEstadoFiltrosRapidos();
    renderizarCentroOperacional();
}

async function carregarResumoAdmin() {
    try {
        const resumoAdmin = await chamarApiAdmin("/api/admin/resumo");
        renderizarResumoAdmin(resumoAdmin || {});
        return true;
    } catch (erroResumo) {
        lidarErroAdmin(erroResumo, "Não foi possível carregar o resumo do admin.");
        return false;
    }
}

async function carregarServicosAdmin() {
    if (elementosAdmin.listaServicos) {
        elementosAdmin.listaServicos.innerHTML = "<p class=\"admin-empty-state\">A carregar serviços...</p>";
    }

    try {
        const respostaServicos = await chamarApiAdmin("/api/admin/servicos");
        estadoAdmin.servicos = Array.isArray(respostaServicos) ? respostaServicos : [];
        renderizarServicosAdmin();
        return true;
    } catch (erroServicos) {
        estadoAdmin.servicos = [];
        renderizarServicosAdmin();
        lidarErroAdmin(erroServicos, "Não foi possível carregar os serviços.");
        return false;
    }
}

async function carregarMarcacoesAdmin() {
    renderizarEstadoTabela(elementosAdmin.corpoMarcacoes, 8, "A carregar marcações...");

    try {
        const respostaMarcacoes = await chamarApiAdmin("/api/admin/marcacoes?limite=200");
        estadoAdmin.marcacoes = Array.isArray(respostaMarcacoes) ? respostaMarcacoes : [];
        renderizarTabelaMarcacoes();
        return true;
    } catch (erroMarcacoes) {
        estadoAdmin.marcacoes = [];
        renderizarTabelaMarcacoes();
        lidarErroAdmin(erroMarcacoes, "Não foi possível carregar as marcações.");
        return false;
    }
}

async function carregarPedidosAdmin() {
    renderizarEstadoTabela(elementosAdmin.corpoPedidos, 6, "A carregar pedidos...");

    try {
        const respostaPedidos = await chamarApiAdmin("/api/admin/pedidos?limite=200");
        estadoAdmin.pedidos = Array.isArray(respostaPedidos) ? respostaPedidos : [];
        renderizarTabelaPedidos();
        return true;
    } catch (erroPedidos) {
        estadoAdmin.pedidos = [];
        renderizarTabelaPedidos();
        lidarErroAdmin(erroPedidos, "Não foi possível carregar os pedidos.");
        return false;
    }
}

async function carregarTudoAdmin(opcoes = {}) {
    if (estadoAdmin.emAtualizacaoGeral) return;

    const silencioso = Boolean(opcoes.silencioso);
    estadoAdmin.emAtualizacaoGeral = true;
    definirEstadoBotao(elementosAdmin.botaoAtualizarTudo, true, "A atualizar...");

    const [okResumo, okServicos, okMarcacoes, okPedidos] = await Promise.all([
        carregarResumoAdmin(),
        carregarServicosAdmin(),
        carregarMarcacoesAdmin(),
        carregarPedidosAdmin()
    ]);

    const houveFalha = !(okResumo && okServicos && okMarcacoes && okPedidos);
    if (!houveFalha) {
        registarSincronizacaoAdmin();
        if (!silencioso) {
            notificarAdmin("sucesso", "Painel atualizado.");
            registarAtividadeAdmin("Sincronização manual", "Dados principais recarregados.");
        }
    } else if (!silencioso) {
        notificarAdmin("erro", "Não foi possível atualizar todo o painel.");
        registarAtividadeAdmin("Falha de sincronização", "Alguns módulos não responderam.");
    }

    definirEstadoBotao(elementosAdmin.botaoAtualizarTudo, false);
    estadoAdmin.emAtualizacaoGeral = false;
    atualizarBadgesTabs();
}

function validarDadosServico(dadosServico) {
    const nomeServico = normalizarTexto(dadosServico?.nome);
    const descricaoServico = normalizarTexto(dadosServico?.descricao);
    const precoServico = normalizarNumero(dadosServico?.preco);
    const duracaoServico = normalizarNumero(dadosServico?.duracao);

    if (!nomeServico) return { erro: "Indique o nome do serviço." };
    if (!Number.isFinite(precoServico) || precoServico < 0) return { erro: "Preço inválido." };
    if (!Number.isFinite(duracaoServico) || duracaoServico <= 0) return { erro: "Duração inválida." };

    return {
        dados: {
            nome: nomeServico,
            descricao: descricaoServico,
            preco: Number(precoServico.toFixed(2)),
            duracao: Math.round(duracaoServico)
        }
    };
}

async function criarServicoAdmin(eventoSubmit) {
    eventoSubmit.preventDefault();
    limparMensagemAdmin();

    const botaoSubmit = elementosAdmin.formServico?.querySelector("button[type='submit']");
    const { dados, erro } = validarDadosServico({
        nome: elementosAdmin.campoServicoNome?.value,
        preco: elementosAdmin.campoServicoPreco?.value,
        duracao: elementosAdmin.campoServicoDuracao?.value,
        descricao: elementosAdmin.campoServicoDescricao?.value
    });

    if (erro) {
        notificarAdmin("erro", erro);
        return;
    }

    definirEstadoBotao(botaoSubmit, true, "A adicionar...");
    try {
        await chamarApiAdmin("/api/admin/servicos", "POST", dados);
        notificarAdmin("sucesso", "Serviço criado com sucesso.");
        limparCamposFormularioServico();
        await Promise.all([carregarServicosAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        registarAtividadeAdmin("Serviço criado", dados.nome);
    } catch (erroCriarServico) {
        lidarErroAdmin(erroCriarServico, "Não foi possível criar o serviço.");
    } finally {
        definirEstadoBotao(botaoSubmit, false);
    }
}

function obterDadosDoCartaoServico(cartaoServico) {
    return {
        nome: cartaoServico?.querySelector("[data-campo='nome']")?.value || "",
        preco: cartaoServico?.querySelector("[data-campo='preco']")?.value || "",
        duracao: cartaoServico?.querySelector("[data-campo='duracao']")?.value || "",
        descricao: cartaoServico?.querySelector("[data-campo='descricao']")?.value || ""
    };
}

async function guardarAlteracoesServico(idServico, cartaoServico, botaoAcao) {
    const { dados, erro } = validarDadosServico(obterDadosDoCartaoServico(cartaoServico));
    if (erro) {
        notificarAdmin("erro", erro);
        return;
    }

    definirEstadoBotao(botaoAcao, true, "A guardar...");
    try {
        await chamarApiAdmin(`/api/admin/servicos/${idServico}`, "PATCH", dados);
        notificarAdmin("sucesso", "Serviço atualizado.");
        await Promise.all([carregarServicosAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        registarAtividadeAdmin("Serviço atualizado", `ID ${idServico.slice(-6)}`);
    } catch (erroAtualizarServico) {
        lidarErroAdmin(erroAtualizarServico, "Não foi possível atualizar o serviço.");
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function removerServicoAdmin(idServico, botaoAcao) {
    const confirmou = window.confirm("Tem a certeza que quer remover este serviço?");
    if (!confirmou) return;

    definirEstadoBotao(botaoAcao, true, "A remover...");
    try {
        await chamarApiAdmin(`/api/admin/servicos/${idServico}`, "DELETE");
        notificarAdmin("sucesso", "Serviço removido.");
        await Promise.all([carregarServicosAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        registarAtividadeAdmin("Serviço removido", `ID ${idServico.slice(-6)}`);
    } catch (erroRemoverServico) {
        lidarErroAdmin(erroRemoverServico, "Não foi possível remover o serviço.");
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function guardarAlteracoesMarcacao(idMarcacao, linhaTabela, botaoAcao) {
    const campoStatus = linhaTabela?.querySelector("[data-campo='status']");
    const campoPagamento = linhaTabela?.querySelector("[data-campo='pagamento']");

    const dadosAtualizar = {
        status: campoStatus?.value || "",
        estadoPagamento: campoPagamento?.value || ""
    };

    definirEstadoBotao(botaoAcao, true, "A guardar...");
    try {
        await chamarApiAdmin(`/api/admin/marcacoes/${idMarcacao}`, "PATCH", dadosAtualizar);
        notificarAdmin("sucesso", "Marcação atualizada.");
        await Promise.all([carregarMarcacoesAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        registarAtividadeAdmin("Marcação atualizada", `ID ${idMarcacao.slice(-6)}`);
    } catch (erroAtualizarMarcacao) {
        lidarErroAdmin(erroAtualizarMarcacao, "Não foi possível atualizar a marcação.");
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function guardarAlteracoesPedido(idPedido, linhaTabela, botaoAcao) {
    const campoEstado = linhaTabela?.querySelector("[data-campo='estado']");
    const campoPagamento = linhaTabela?.querySelector("[data-campo='pagamento']");

    const dadosAtualizar = {
        estado: campoEstado?.value || "",
        estadoPagamento: campoPagamento?.value || ""
    };

    definirEstadoBotao(botaoAcao, true, "A guardar...");
    try {
        await chamarApiAdmin(`/api/admin/pedidos/${idPedido}`, "PATCH", dadosAtualizar);
        notificarAdmin("sucesso", "Pedido atualizado.");
        await Promise.all([carregarPedidosAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        registarAtividadeAdmin("Pedido atualizado", `ID ${idPedido.slice(-6)}`);
    } catch (erroAtualizarPedido) {
        lidarErroAdmin(erroAtualizarPedido, "Não foi possível atualizar o pedido.");
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function atualizarRapidaMarcacao(idMarcacao, botaoAcao, status, estadoPagamento, mensagemSucesso) {
    definirEstadoBotao(botaoAcao, true, "A aplicar...");
    try {
        await chamarApiAdmin(`/api/admin/marcacoes/${idMarcacao}`, "PATCH", {
            status,
            estadoPagamento
        });
        notificarAdmin("sucesso", mensagemSucesso);
        await Promise.all([carregarMarcacoesAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        return true;
    } catch (erroAtualizarMarcacaoRapida) {
        lidarErroAdmin(erroAtualizarMarcacaoRapida, "Não foi possível atualizar a marcação.");
        return false;
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function atualizarRapidoPedido(idPedido, botaoAcao, estado, estadoPagamento, mensagemSucesso, extras = {}) {
    definirEstadoBotao(botaoAcao, true, "A aplicar...");
    try {
        await chamarApiAdmin(`/api/admin/pedidos/${idPedido}`, "PATCH", {
            estado,
            estadoPagamento,
            ...extras
        });
        notificarAdmin("sucesso", mensagemSucesso);
        await Promise.all([carregarPedidosAdmin(), carregarResumoAdmin()]);
        registarSincronizacaoAdmin();
        return true;
    } catch (erroAtualizarPedidoRapido) {
        lidarErroAdmin(erroAtualizarPedidoRapido, "Não foi possível atualizar o pedido.");
        return false;
    } finally {
        definirEstadoBotao(botaoAcao, false);
    }
}

async function tratarAcaoCentroOperacional(acaoOperacional, idRegisto, botaoAcao) {
    const acao = normalizarTexto(acaoOperacional);
    const id = normalizarTexto(idRegisto);
    if (!acao || !id || !botaoAcao) return;

    if (acao === "confirmar_marcacao") {
        const marcacao = encontrarMarcacaoPorId(id);
        const estadoPagamentoAtual = normalizarTexto(marcacao?.estadoPagamento || "pendente");
        const ok = await atualizarRapidaMarcacao(
            id,
            botaoAcao,
            "confirmed",
            estadoPagamentoAtual,
            "Marcação confirmada pela fila operacional."
        );
        if (ok) registarAtividadeAdmin("Marcação confirmada", `Registo ${id.slice(-6)} atualizado.`);
        return;
    }

    if (acao === "cancelar_marcacao") {
        const marcacao = encontrarMarcacaoPorId(id);
        const estadoPagamentoAtual = normalizarTexto(marcacao?.estadoPagamento || "pendente");
        const proximoEstadoPagamento = estadoPagamentoAtual === "pago" ? "pago" : "falhou";
        const ok = await atualizarRapidaMarcacao(
            id,
            botaoAcao,
            "cancelled",
            proximoEstadoPagamento,
            "Marcação cancelada pela fila operacional."
        );
        if (ok) registarAtividadeAdmin("Marcação cancelada", `Registo ${id.slice(-6)} atualizado.`);
        return;
    }

    if (acao === "pagar_marcacao") {
        const marcacao = encontrarMarcacaoPorId(id);
        const statusAtual = normalizarTexto(marcacao?.status || "confirmed");
        const ok = await atualizarRapidaMarcacao(
            id,
            botaoAcao,
            statusAtual || "confirmed",
            "pago",
            "Pagamento da marcação regularizado."
        );
        if (ok) registarAtividadeAdmin("Pagamento marcação", `Marcação ${id.slice(-6)} marcada como paga.`);
        return;
    }

    if (acao === "processar_pedido") {
        const pedido = encontrarPedidoPorId(id);
        const estadoPagamentoAtual = normalizarTexto(pedido?.estadoPagamento || "pendente");
        const ok = await atualizarRapidoPedido(
            id,
            botaoAcao,
            "em_processamento",
            estadoPagamentoAtual || "pendente",
            "Pedido colocado em processamento."
        );
        if (ok) registarAtividadeAdmin("Pedido em processamento", `Pedido ${id.slice(-6)} em curso.`);
        return;
    }

    if (acao === "receber_oficina") {
        const pedido = encontrarPedidoPorId(id);
        const estadoAtual = normalizarTexto(pedido?.estado || "pendente");
        const estadoPagamentoAtual = normalizarTexto(pedido?.estadoPagamento || "pendente");
        const ok = await atualizarRapidoPedido(
            id,
            botaoAcao,
            estadoAtual || "pendente",
            estadoPagamentoAtual || "pendente",
            "Cliente avisado de que as pecas chegaram a oficina.",
            { pecasRecebidasNaOficina: true }
        );
        if (ok) registarAtividadeAdmin("Chegada a oficina", `Pedido ${id.slice(-6)} com pecas recebidas.`);
        return;
    }

    if (acao === "concluir_pedido") {
        const ok = await atualizarRapidoPedido(
            id,
            botaoAcao,
            "concluido",
            "pago",
            "Pedido concluido e pago pela fila operacional."
        );
        if (ok) registarAtividadeAdmin("Pedido concluido", `Pedido ${id.slice(-6)} fechado.`);
        return;
    }

    if (acao === "cancelar_pedido") {
        const ok = await atualizarRapidoPedido(
            id,
            botaoAcao,
            "cancelado",
            "falhou",
            "Pedido cancelado pela fila operacional."
        );
        if (ok) registarAtividadeAdmin("Pedido cancelado", `Pedido ${id.slice(-6)} cancelado.`);
        return;
    }

    if (acao === "pagar_pedido") {
        const pedido = encontrarPedidoPorId(id);
        const estadoAtual = normalizarTexto(pedido?.estado || "pendente");
        const ok = await atualizarRapidoPedido(
            id,
            botaoAcao,
            estadoAtual || "pendente",
            "pago",
            "Pagamento do pedido regularizado."
        );
        if (ok) registarAtividadeAdmin("Pagamento pedido", `Pedido ${id.slice(-6)} marcado como pago.`);
    }
}

function terminarSessaoAdmin() {
    pararAutoRefreshAdmin();
    limparSessaoAutenticacao();
    window.location.href = "login.html";
}

function registarEventosFiltros() {
    if (elementosAdmin.filtroServicosTexto) {
        elementosAdmin.filtroServicosTexto.addEventListener("input", renderizarServicosAdmin);
    }

    const filtrosMarcacoes = [
        elementosAdmin.filtroMarcacoesTexto,
        elementosAdmin.filtroMarcacoesStatus,
        elementosAdmin.filtroMarcacoesPagamento,
        elementosAdmin.filtroMarcacoesDataDe,
        elementosAdmin.filtroMarcacoesDataAte
    ];

    filtrosMarcacoes.forEach(filtro => {
        if (!filtro) return;
        filtro.addEventListener("input", renderizarTabelaMarcacoes);
        filtro.addEventListener("change", renderizarTabelaMarcacoes);
    });

    const filtrosPedidos = [
        elementosAdmin.filtroPedidosTexto,
        elementosAdmin.filtroPedidosEstado,
        elementosAdmin.filtroPedidosPagamento,
        elementosAdmin.filtroPedidosTotalMin,
        elementosAdmin.filtroPedidosTotalMax
    ];

    filtrosPedidos.forEach(filtro => {
        if (!filtro) return;
        filtro.addEventListener("input", renderizarTabelaPedidos);
        filtro.addEventListener("change", renderizarTabelaPedidos);
    });
}

function registarEventosPagina() {
    if (elementosAdmin.botaoLogout) {
        elementosAdmin.botaoLogout.addEventListener("click", terminarSessaoAdmin);
    }

    if (elementosAdmin.botaoAtualizarTudo) {
        elementosAdmin.botaoAtualizarTudo.addEventListener("click", function aoAtualizarTudo() {
            carregarTudoAdmin();
        });
    }

    if (elementosAdmin.botaoAtualizarDashboard) {
        elementosAdmin.botaoAtualizarDashboard.addEventListener("click", async function aoAtualizarResumo() {
            const okResumo = await carregarResumoAdmin();
            if (okResumo) registarSincronizacaoAdmin();
        });
    }

    if (elementosAdmin.botaoAtualizarServicos) {
        elementosAdmin.botaoAtualizarServicos.addEventListener("click", async function aoAtualizarServicos() {
            const okServicos = await carregarServicosAdmin();
            if (okServicos) registarSincronizacaoAdmin();
        });
    }

    if (elementosAdmin.botaoAtualizarMarcacoes) {
        elementosAdmin.botaoAtualizarMarcacoes.addEventListener("click", async function aoAtualizarMarcacoes() {
            const okMarcacoes = await carregarMarcacoesAdmin();
            if (okMarcacoes) registarSincronizacaoAdmin();
        });
    }

    if (elementosAdmin.botaoAtualizarPedidos) {
        elementosAdmin.botaoAtualizarPedidos.addEventListener("click", async function aoAtualizarPedidos() {
            const okPedidos = await carregarPedidosAdmin();
            if (okPedidos) registarSincronizacaoAdmin();
        });
    }

    if (elementosAdmin.botaoExportarMarcacoes) {
        elementosAdmin.botaoExportarMarcacoes.addEventListener("click", exportarMarcacoesCsv);
    }

    if (elementosAdmin.botaoExportarPedidos) {
        elementosAdmin.botaoExportarPedidos.addEventListener("click", exportarPedidosCsv);
    }

    // Botoes PDF
    const btnMarcacoesPdf = document.getElementById("btnExportarMarcacoesPDF");
    if (btnMarcacoesPdf) {
        btnMarcacoesPdf.addEventListener("click", exportarMarcacoesPdf);
    }

    const btnPedidosPdf = document.getElementById("btnExportarPedidosPDF");
    if (btnPedidosPdf) {
        btnPedidosPdf.addEventListener("click", exportarPedidosPdf);
    }

    if (elementosAdmin.botaoLimparFiltroMarcacoes) {
        elementosAdmin.botaoLimparFiltroMarcacoes.addEventListener("click", function aoLimparMarcacoes() {
            limparFiltrosMarcacoes();
            renderizarTabelaMarcacoes();
            sincronizarEstadoFiltrosRapidos();
        });
    }

    if (elementosAdmin.botaoLimparFiltroPedidos) {
        elementosAdmin.botaoLimparFiltroPedidos.addEventListener("click", function aoLimparPedidos() {
            limparFiltrosPedidos();
            renderizarTabelaPedidos();
            sincronizarEstadoFiltrosRapidos();
        });
    }

    if (elementosAdmin.botaoFiltroMarcacoesPendentes) {
        elementosAdmin.botaoFiltroMarcacoesPendentes.addEventListener("click", function() {
            alternarFiltroRapidoMarcacoesPendentes();
            navegarParaTabComFiltro("marcacoes");
        });
    }

    if (elementosAdmin.botaoFiltroPedidosPendentes) {
        elementosAdmin.botaoFiltroPedidosPendentes.addEventListener("click", function() {
            alternarFiltroRapidoPedidosPendentes();
            navegarParaTabComFiltro("pedidos");
        });
    }

    if (elementosAdmin.alternadorAutoRefresh) {
        elementosAdmin.alternadorAutoRefresh.addEventListener("change", function aoMudarAutoRefresh(evento) {
            const ativar = Boolean(evento.target?.checked);
            configurarAutoRefreshAdmin(ativar);
            guardarPreferenciaAutoRefresh(ativar);
            notificarAdmin("sucesso", ativar ? "Auto-refresh ativo (60s)." : "Auto-refresh desativado.");
            registarAtividadeAdmin("Auto-refresh", ativar ? "Atualização automática ativada." : "Atualização automática desativada.");
        });
    }

    if (elementosAdmin.botaoLimparAtividade) {
        elementosAdmin.botaoLimparAtividade.addEventListener("click", limparAtividadeAdmin);
    }

    if (elementosAdmin.formServico) {
        elementosAdmin.formServico.addEventListener("submit", criarServicoAdmin);
    }

    if (elementosAdmin.listaServicos) {
        elementosAdmin.listaServicos.addEventListener("click", function aoClicarServico(evento) {
            const botaoAcao = evento.target.closest("button[data-acao-servico]");
            if (!botaoAcao) return;

            const idServico = botaoAcao.dataset.id;
            const acaoServico = botaoAcao.dataset.acaoServico;
            const cartaoServico = botaoAcao.closest(".admin-service-item");
            if (!idServico || !acaoServico || !cartaoServico) return;

            if (acaoServico === "guardar") {
                guardarAlteracoesServico(idServico, cartaoServico, botaoAcao);
                return;
            }

            if (acaoServico === "remover") {
                removerServicoAdmin(idServico, botaoAcao);
            }
        });
    }

    if (elementosAdmin.corpoMarcacoes) {
        elementosAdmin.corpoMarcacoes.addEventListener("click", async function aoClicarMarcacao(evento) {
            const botaoAcao = evento.target.closest("button[data-acao-marcacao]");
            if (!botaoAcao) return;

            const acaoMarcacao = botaoAcao.dataset.acaoMarcacao;
            const idMarcacao = botaoAcao.dataset.id;
            const linhaTabela = botaoAcao.closest("tr");
            if (!idMarcacao) return;

            if (acaoMarcacao === "guardar") {
                if (!linhaTabela) return;
                guardarAlteracoesMarcacao(idMarcacao, linhaTabela, botaoAcao);
                return;
            }

            if (acaoMarcacao === "confirmar") {
                const ok = await atualizarRapidaMarcacao(
                    idMarcacao,
                    botaoAcao,
                    "confirmed",
                    linhaTabela?.querySelector("[data-campo='pagamento']")?.value || "pendente",
                    "Marcação confirmada."
                );
                if (ok) registarAtividadeAdmin("Marcação confirmada", `Registo ${idMarcacao.slice(-6)} concluído.`);
                return;
            }

            if (acaoMarcacao === "marcar_pago") {
                const statusAtual = linhaTabela?.querySelector("[data-campo='status']")?.value || "confirmed";
                const ok = await atualizarRapidaMarcacao(
                    idMarcacao,
                    botaoAcao,
                    statusAtual,
                    "pago",
                    "Marcação marcada como paga."
                );
                if (ok) registarAtividadeAdmin("Pagamento marcação", `Registo ${idMarcacao.slice(-6)} marcado como pago.`);
                return;
            }

            if (acaoMarcacao === "cancelar") {
                const estadoPagamentoAtual = linhaTabela?.querySelector("[data-campo='pagamento']")?.value || "pendente";
                const proximoEstadoPagamento = estadoPagamentoAtual === "pago" ? "pago" : "falhou";
                const ok = await atualizarRapidaMarcacao(
                    idMarcacao,
                    botaoAcao,
                    "cancelled",
                    proximoEstadoPagamento,
                    "Marcação cancelada."
                );
                if (ok) registarAtividadeAdmin("Marcação cancelada", `Registo ${idMarcacao.slice(-6)} cancelado.`);
            }
        });
    }

    if (elementosAdmin.corpoPedidos) {
        elementosAdmin.corpoPedidos.addEventListener("click", async function aoClicarPedido(evento) {
            const botaoAcao = evento.target.closest("button[data-acao-pedido]");
            if (!botaoAcao) return;

            const acaoPedido = botaoAcao.dataset.acaoPedido;
            const idPedido = botaoAcao.dataset.id;
            const linhaTabela = botaoAcao.closest("tr");
            if (!idPedido) return;

            if (acaoPedido === "guardar") {
                if (!linhaTabela) return;
                guardarAlteracoesPedido(idPedido, linhaTabela, botaoAcao);
                return;
            }

            if (acaoPedido === "concluir_pagar") {
                const ok = await atualizarRapidoPedido(
                    idPedido,
                    botaoAcao,
                    "concluido",
                    "pago",
                    "Pedido concluido e pago."
                );
                if (ok) registarAtividadeAdmin("Pedido concluido", `Pedido ${idPedido.slice(-6)} fechado.`);
                return;
            }

            if (acaoPedido === "receber_oficina") {
                const pedido = encontrarPedidoPorId(idPedido);
                const estadoAtual = normalizarTexto(pedido?.estado || "pendente");
                const estadoPagamentoAtual = normalizarTexto(pedido?.estadoPagamento || "pendente");
                const ok = await atualizarRapidoPedido(
                    idPedido,
                    botaoAcao,
                    estadoAtual || "pendente",
                    estadoPagamentoAtual || "pendente",
                    "Cliente avisado de que as pecas chegaram a oficina.",
                    { pecasRecebidasNaOficina: true }
                );
                if (ok) registarAtividadeAdmin("Chegada a oficina", `Pedido ${idPedido.slice(-6)} com pecas recebidas.`);
                return;
            }

            if (acaoPedido === "cancelar") {
                const ok = await atualizarRapidoPedido(
                    idPedido,
                    botaoAcao,
                    "cancelado",
                    "falhou",
                    "Pedido cancelado."
                );
                if (ok) registarAtividadeAdmin("Pedido cancelado", `Pedido ${idPedido.slice(-6)} cancelado.`);
            }
        });
    }

    const listasOperacionais = [
        elementosAdmin.opsMarcacoesPendentes,
        elementosAdmin.opsPagamentosPendentes,
        elementosAdmin.opsPedidosEmCurso
    ];

    listasOperacionais.forEach(lista => {
        if (!lista) return;
        lista.addEventListener("click", function aoClicarCentroOperacional(evento) {
            const botaoAcao = evento.target.closest("button[data-ops-action]");
            if (!botaoAcao) return;

            const acao = botaoAcao.dataset.opsAction;
            const id = botaoAcao.dataset.id;
            tratarAcaoCentroOperacional(acao, id, botaoAcao);
        });
    });

    registarEventosFiltros();
}

// ══════════════════════════════════════════════════════════
//  SISTEMA DE TABS
// ══════════════════════════════════════════════════════════

const TABS_DISPONIVEIS = ["dashboard", "produtos", "servicos", "marcacoes", "pedidos"];

function obterTabAtiva() {
    try {
        return sessionStorage.getItem("admin_tab_ativa") || "dashboard";
    } catch { return "dashboard"; }
}

function guardarTabAtiva(tabId) {
    try { sessionStorage.setItem("admin_tab_ativa", tabId); } catch {}
}

function ativarTab(tabId) {
    if (!TABS_DISPONIVEIS.includes(tabId)) tabId = "dashboard";

    TABS_DISPONIVEIS.forEach(function(id) {
        const painel = document.getElementById("tab-" + id);
        const botao = document.querySelector(".admin-tab-btn[data-tab='" + id + "']");
        if (painel) painel.style.display = (id === tabId) ? "" : "none";
        if (botao) {
            botao.classList.toggle("is-active", id === tabId);
            botao.setAttribute("aria-selected", id === tabId ? "true" : "false");
        }
    });

    guardarTabAtiva(tabId);
}

function registarEventosTabs() {
    document.querySelectorAll(".admin-tab-btn[data-tab]").forEach(function(botao) {
        botao.addEventListener("click", function() {
            const tab = botao.getAttribute("data-tab");
            ativarTab(tab);
        });
    });
}

function atualizarBadgesTabs() {
    const badgeMarcacoes = document.getElementById("tabBadgeMarcacoes");
    const badgePedidos   = document.getElementById("tabBadgePedidos");

    if (badgeMarcacoes) {
        const pendentes = estadoAdmin.marcacoes.filter(function(m) {
            return (m.status || "").toLowerCase() === "pending";
        }).length;
        badgeMarcacoes.textContent = pendentes;
        badgeMarcacoes.style.display = pendentes > 0 ? "inline-flex" : "none";
    }

    if (badgePedidos) {
        const pendentes = estadoAdmin.pedidos.filter(function(p) {
            return (p.estado || "").toLowerCase() === "pendente";
        }).length;
        badgePedidos.textContent = pendentes;
        badgePedidos.style.display = pendentes > 0 ? "inline-flex" : "none";
    }
}

// Suporte para filtros rápidos do dashboard mudarem para o tab certo
function navegarParaTabComFiltro(tab) {
    ativarTab(tab);
}

// ══════════════════════════════════════════════════════════
//  EXPORTAÇÃO PDF
// ══════════════════════════════════════════════════════════

function obterCabecalhoPdf(titulo) {
    const agora = new Date();
    const dataStr = agora.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" });
    const horaStr = agora.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
    return { titulo, dataStr, horaStr };
}

function adicionarRodapePdf(doc) {
    const totalPaginas = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i);
        const largura = doc.internal.pageSize.getWidth();
        const altura = doc.internal.pageSize.getHeight();
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text("PITSTOP Fast Service - Painel Admin", 14, altura - 8);
        doc.text("Pagina " + i + " / " + totalPaginas, largura - 14, altura - 8, { align: "right" });
    }
}

function exportarMarcacoesPdf() {
    if (typeof window.jspdf === "undefined" && typeof window.jsPDF === "undefined") {
        mostrarToastAdmin("erro", "Biblioteca PDF não disponível. Verifique a ligação.");
        return;
    }

    const lista = listaFiltradaMarcacoes();
    if (!lista.length) {
        mostrarToastAdmin("info", "Sem marcações para exportar com os filtros atuais.");
        return;
    }

    const { jsPDF } = window.jspdf || window;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const { titulo, dataStr, horaStr } = obterCabecalhoPdf("Relatorio de Marcacoes");

    // Cabecalho
    doc.setFillColor(18, 20, 35);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, "F");
    doc.setFontSize(16);
    doc.setTextColor(255, 77, 77);
    doc.setFont("helvetica", "bold");
    doc.text("PITSTOP Fast Service", 14, 12);
    doc.setFontSize(10);
    doc.setTextColor(200, 200, 220);
    doc.setFont("helvetica", "normal");
    doc.text(titulo, 14, 18);
    doc.text("Gerado em: " + dataStr + " às " + horaStr, doc.internal.pageSize.getWidth() - 14, 18, { align: "right" });

    // Tabela
    const cabecalhos = [["Referência", "Cliente", "Serviço", "Valor (EUR)", "Data / Hora", "Status", "Pagamento"]];
    const linhas = lista.map(function(m) {
        return [
            String(m.referencia || m._id || "").slice(-8).toUpperCase(),
            String(m.clienteNome || m.cliente?.nome || "N/D"),
            String(m.servicoNome || m.servico?.nome || "N/D"),
            formatarMoeda(m.preco || m.total || 0).replace("€", "").trim(),
            formatarDataHoraVisual(m.data, m.hora) || formatarDataHoraCompleta(m.criadoEm),
            String(m.status || "").toUpperCase(),
            String(m.estadoPagamento || m.pagamento || "").toUpperCase()
        ];
    });

    doc.autoTable({
        head: cabecalhos,
        body: linhas,
        startY: 26,
        styles: { fontSize: 8, cellPadding: 3, textColor: [230, 235, 255] },
        headStyles: { fillColor: [255, 77, 77], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
        alternateRowStyles: { fillColor: [22, 25, 42] },
        bodyStyles: { fillColor: [14, 16, 28] },
        tableLineColor: [50, 55, 80],
        tableLineWidth: 0.1,
        margin: { left: 14, right: 14 }
    });

    adicionarRodapePdf(doc);

    const nomeArquivo = "marcacoes-pitstop-" + dataStr.replace(/\//g, "-") + ".pdf";
    doc.save(nomeArquivo);
    mostrarToastAdmin("sucesso", "PDF de marcações gerado com " + lista.length + " registos.");
}

function exportarPedidosPdf() {
    if (typeof window.jspdf === "undefined" && typeof window.jsPDF === "undefined") {
        mostrarToastAdmin("erro", "Biblioteca PDF não disponível. Verifique a ligação.");
        return;
    }

    const lista = listaFiltradaPedidos();
    if (!lista.length) {
        mostrarToastAdmin("info", "Sem pedidos para exportar com os filtros atuais.");
        return;
    }

    const { jsPDF } = window.jspdf || window;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const { titulo, dataStr, horaStr } = obterCabecalhoPdf("Relatorio de Pedidos");

    // Cabecalho
    doc.setFillColor(18, 20, 35);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, "F");
    doc.setFontSize(16);
    doc.setTextColor(255, 77, 77);
    doc.setFont("helvetica", "bold");
    doc.text("PITSTOP Fast Service", 14, 12);
    doc.setFontSize(10);
    doc.setTextColor(200, 200, 220);
    doc.setFont("helvetica", "normal");
    doc.text(titulo, 14, 18);
    doc.text("Gerado em: " + dataStr + " às " + horaStr, doc.internal.pageSize.getWidth() - 14, 18, { align: "right" });

    // Tabela
    const cabecalhos = [["Data", "Cliente", "Email", "Total (EUR)", "Estado", "Pagamento", "Itens"]];
    const linhas = lista.map(function(p) {
        const itens = Array.isArray(p.itens)
            ? p.itens.map(function(it) { return (it.nome || it.produtoNome || "?") + " x" + (it.quantidade || 1); }).join("; ")
            : "";
        return [
            formatarDataHoraCompleta(p.criadoEm || p.data),
            String(p.clienteNome || p.cliente?.nome || "N/D"),
            String(p.clienteEmail || p.cliente?.email || ""),
            formatarMoeda(p.total || 0).replace("€", "").trim(),
            String(p.estado || "").toUpperCase(),
            String(p.estadoPagamento || p.pagamento || "").toUpperCase(),
            itens
        ];
    });

    doc.autoTable({
        head: cabecalhos,
        body: linhas,
        startY: 26,
        styles: { fontSize: 7.5, cellPadding: 3, textColor: [230, 235, 255] },
        headStyles: { fillColor: [255, 77, 77], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
        alternateRowStyles: { fillColor: [22, 25, 42] },
        bodyStyles: { fillColor: [14, 16, 28] },
        tableLineColor: [50, 55, 80],
        tableLineWidth: 0.1,
        margin: { left: 14, right: 14 },
        columnStyles: { 6: { cellWidth: 55 } }
    });

    adicionarRodapePdf(doc);

    const nomeArquivo = "pedidos-pitstop-" + dataStr.replace(/\//g, "-") + ".pdf";
    doc.save(nomeArquivo);
    mostrarToastAdmin("sucesso", "PDF de pedidos gerado com " + lista.length + " registos.");
}

function validarSessaoInicialAdmin() {
    estadoAdmin.sessao = obterSessaoAutenticacao();

    if (!estadoAdmin.sessao?.utilizadorAtual || !estadoAdmin.sessao?.tokenAutenticacao) {
        definirMensagemAdmin("erro", "Precisa de fazer login para aceder ao admin.");
        setTimeout(redirecionarParaLogin, 700);
        return false;
    }

    const roleUtilizador = textoMinusculo(estadoAdmin.sessao.utilizadorAtual.role);
    if (roleUtilizador && roleUtilizador !== "admin") {
        definirMensagemAdmin("erro", "Acesso reservado a administradores.");
        setTimeout(function redirecionarConta() {
            window.location.href = "conta.html";
        }, 900);
        return false;
    }

    return true;
}

async function iniciarPaginaAdmin() {
    if (!validarSessaoInicialAdmin()) return;

    // Inicializar tabs
    registarEventosTabs();
    ativarTab(obterTabAtiva());

    limparMensagemAdmin();
    renderizarAtividadeAdmin();
    registarEventosPagina();
    configurarAutoRefreshAdmin(lerPreferenciaAutoRefresh());
    sincronizarEstadoFiltrosRapidos();
    renderizarCentroOperacional();
    registarAtividadeAdmin("Sessao administrativa", "Painel iniciado com sucesso.");

    await carregarTudoAdmin({ silencioso: true });
    atualizarBadgesTabs();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarPaginaAdmin);
} else {
    iniciarPaginaAdmin();
}

// ══════════════════════════════════════════════════════════
//  GESTÃO DE PRODUTOS
// ══════════════════════════════════════════════════════════

let estadoProdutos = { lista: [] };

async function carregarProdutosAdmin() {
    try {
        const dados = await chamarApiAdmin("/api/admin/produtos");
        estadoProdutos.lista = Array.isArray(dados) ? dados : [];
        renderizarProdutosAdmin();
    } catch (err) {
        console.error("Erro ao carregar produtos:", err);
    }
}

function renderizarProdutosAdmin() {
    const container = document.getElementById("listaProdutosAdmin");
    const contador = document.getElementById("produtosContador");
    if (!container) return;

    const texto = (document.getElementById("filtroProdutosTexto")?.value || "").toLowerCase();
    const cat = document.getElementById("filtroProdutosCategoria")?.value || "";

    const lista = estadoProdutos.lista.filter(p => {
        const nomeOk = !texto || (p.nome || "").toLowerCase().includes(texto);
        const catOk = !cat || p.categoria === cat;
        return nomeOk && catOk;
    });

    if (contador) contador.textContent = `${lista.length} produto(s)`;

    if (!lista.length) {
        container.innerHTML = '<p class="admin-empty-state">Nenhum produto encontrado.</p>';
        return;
    }

    container.innerHTML = lista.map(p => `
        <div class="admin-service-item" data-id="${p._id}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap">
                <div style="flex:1;min-width:200px">
                    <input data-campo="nome" class="admin-input" value="${escaparHtml(p.nome)}" placeholder="Nome"/>
                    <div style="display:flex;gap:.4rem;margin-top:.4rem;flex-wrap:wrap">
                        <input data-campo="preco" type="number" class="admin-input" style="width:90px" value="${p.preco}" placeholder="Preço"/>
                        <select data-campo="categoria" class="admin-select admin-input" style="flex:1">
                            ${["Travões","Motor","Suspensão","Elétrica","Carroçaria","Outros"].map(c =>
                                `<option value="${c}"${p.categoria===c?" selected":""}>${c}</option>`).join("")}
                        </select>
                    </div>
                    <input data-campo="compatibilidade" class="admin-input" style="margin-top:.4rem;width:100%" value="${escaparHtml(p.compatibilidade||"")}" placeholder="Compatibilidade"/>
                    <input data-campo="imagem" class="admin-input" style="margin-top:.4rem;width:100%" value="${escaparHtml(p.imagem||"")}" placeholder="URL imagem"/>
                    <div style="display:flex;gap:1rem;margin-top:.4rem;align-items:center">
                        <label style="display:flex;align-items:center;gap:.3rem;font-size:.85rem;color:#aaa">
                            <input type="checkbox" data-campo="emStock" ${p.emStock!==false?"checked":""}> Em stock
                        </label>
                        <label style="display:flex;align-items:center;gap:.3rem;font-size:.85rem;color:#aaa">
                            <input type="checkbox" data-campo="destaque" ${p.destaque?"checked":""}> Destaque
                        </label>
                    </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:.4rem">
                    <button class="btn btn-outline" data-acao-produto="guardar" data-id="${p._id}">Guardar</button>
                    <button class="btn" style="background:#c0392b" data-acao-produto="remover" data-id="${p._id}">Remover</button>
                </div>
            </div>
        </div>`).join("");
}

async function criarProdutoAdmin(e) {
    e.preventDefault();
    const btn = document.querySelector('#formProdutoAdmin button[type="submit"]');
    definirEstadoBotao(btn, true, "A adicionar...");
    try {
        const nome = document.getElementById("produtoNome")?.value?.trim();
        const categoria = document.getElementById("produtoCategoria")?.value;
        const preco = parseFloat(document.getElementById("produtoPreco")?.value);
        if (!nome || !categoria || isNaN(preco)) {
            notificarAdmin("erro", "Nome, categoria e preço são obrigatórios.");
            return;
        }
        // Fazer upload da imagem se foi selecionada
        definirEstadoBotao(btn, true, "A carregar imagem...");
        const imagemUrl = await uploadImagemProduto();

        const body = {
            nome,
            preco,
            categoria,
            compatibilidade: document.getElementById("produtoCompatibilidade")?.value?.trim(),
            referencia: document.getElementById("produtoReferencia")?.value?.trim(),
            imagem: imagemUrl || "",
            descricao: document.getElementById("produtoDescricao")?.value?.trim(),
            destaque: document.getElementById("produtoDestaque")?.checked || false,
            emStock: true
        };
        definirEstadoBotao(btn, true, "A guardar...");
        await chamarApiAdmin("/api/admin/produtos", "POST", body);
        notificarAdmin("sucesso", "Produto criado com sucesso.");
        document.getElementById("formProdutoAdmin")?.reset();
        document.getElementById("produtoImagemNome").textContent = "Nenhum ficheiro selecionado";
        document.getElementById("produtoImagemPreview").style.display = "none";
        await carregarProdutosAdmin();
    } catch (err) {
        notificarAdmin("erro", "Erro ao criar produto.");
    } finally {
        definirEstadoBotao(btn, false);
    }
}

async function guardarAlteracoesProduto(id, item, btn) {
    definirEstadoBotao(btn, true, "A guardar...");
    try {
        const update = {
            nome: item.querySelector("[data-campo='nome']")?.value?.trim(),
            preco: parseFloat(item.querySelector("[data-campo='preco']")?.value),
            categoria: item.querySelector("[data-campo='categoria']")?.value,
            compatibilidade: item.querySelector("[data-campo='compatibilidade']")?.value?.trim(),
            imagem: item.querySelector("[data-campo='imagem']")?.value?.trim(),
            emStock: item.querySelector("[data-campo='emStock']")?.checked,
            destaque: item.querySelector("[data-campo='destaque']")?.checked
        };
        await chamarApiAdmin(`/api/admin/produtos/${id}`, "PATCH", update);
        notificarAdmin("sucesso", "Produto atualizado.");
        await carregarProdutosAdmin();
    } catch (err) {
        notificarAdmin("erro", "Erro ao guardar produto.");
    } finally {
        definirEstadoBotao(btn, false);
    }
}

async function removerProdutoAdmin(id, btn) {
    if (!confirm("Tens a certeza que queres remover este produto?")) return;
    definirEstadoBotao(btn, true, "A remover...");
    try {
        await chamarApiAdmin(`/api/admin/produtos/${id}`, "DELETE");
        notificarAdmin("sucesso", "Produto removido.");
        await carregarProdutosAdmin();
    } catch (err) {
        notificarAdmin("erro", "Erro ao remover produto.");
    } finally {
        definirEstadoBotao(btn, false);
    }
}

// Eventos de produtos — registar após DOM pronto
document.addEventListener("DOMContentLoaded", () => {
    const formProduto = document.getElementById("formProdutoAdmin");
    if (formProduto) formProduto.addEventListener("submit", criarProdutoAdmin);

    const btnAtualizar = document.getElementById("btnAtualizarProdutos");
    if (btnAtualizar) btnAtualizar.addEventListener("click", carregarProdutosAdmin);

    const filtroTexto = document.getElementById("filtroProdutosTexto");
    if (filtroTexto) filtroTexto.addEventListener("input", renderizarProdutosAdmin);

    const filtroCat = document.getElementById("filtroProdutosCategoria");
    if (filtroCat) filtroCat.addEventListener("change", renderizarProdutosAdmin);

    const listaProdutos = document.getElementById("listaProdutosAdmin");
    if (listaProdutos) {
        listaProdutos.addEventListener("click", e => {
            const btn = e.target.closest("button[data-acao-produto]");
            if (!btn) return;
            const id = btn.dataset.id;
            const acao = btn.dataset.acaoProduto;
            const item = btn.closest(".admin-service-item");
            if (acao === "guardar") guardarAlteracoesProduto(id, item, btn);
            if (acao === "remover") removerProdutoAdmin(id, btn);
        });
    }

    // Carregar produtos ao iniciar
    carregarProdutosAdmin();
});

// ── UPLOAD DE IMAGEM DE PRODUTO ────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    const inputFicheiro = document.getElementById("produtoImagemFicheiro");
    const labelNome = document.getElementById("produtoImagemNome");
    const preview = document.getElementById("produtoImagemPreview");
    const previewImg = document.getElementById("produtoImagemPreviewImg");

    if (!inputFicheiro) return;

    // Mostrar preview ao selecionar ficheiro
    inputFicheiro.addEventListener("change", () => {
        const ficheiro = inputFicheiro.files[0];
        if (!ficheiro) return;
        labelNome.textContent = ficheiro.name;
        const leitor = new FileReader();
        leitor.onload = e => {
            previewImg.src = e.target.result;
            preview.style.display = "block";
        };
        leitor.readAsDataURL(ficheiro);
    });
});

// Faz upload da imagem para Cloudinary via back-end e devolve o URL
async function uploadImagemProduto() {
    const inputFicheiro = document.getElementById("produtoImagemFicheiro");
    if (!inputFicheiro?.files?.[0]) return null;

    const formData = new FormData();
    formData.append("imagem", inputFicheiro.files[0]);

    const token = estadoAdmin.sessao?.tokenAutenticacao;
    const resp = await fetch(`${URL_API_BASE}/api/admin/produtos/upload-imagem`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
    });

    if (!resp.ok) throw new Error("Erro no upload da imagem.");
    const { url } = await resp.json();
    return url;
}
