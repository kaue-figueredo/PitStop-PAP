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
    listaHistorico: document.getElementById("historicoLista"),
    botaoAdminPainel: document.getElementById("botaoAdminPainel"),
    botaoLogout: document.getElementById("botaoLogout")
};

let dadosSessaoConta = null;
let listaMotosCache = [];
let listaMarcacoesFuturasCache = [];
let listaHistoricoCache = [];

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
        elementosConta.estatisticaHistorico.textContent = String(listaHistoricoCache.length);
    }
}

// Converte data YYYY-MM-DD para formato visual pt-PT.
function formatarDataVisual(dataTexto) {
    if (!dataTexto) return "-";

    const dataConvertida = new Date(`${dataTexto}T00:00:00`);
    if (Number.isNaN(dataConvertida.getTime())) {
        return dataTexto;
    }

    return dataConvertida.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

// Junta data + hora em formato legivel para o utilizador.
function formatarDataHoraVisual(dataTexto, horaTexto) {
    const dataFormatada = formatarDataVisual(dataTexto);
    const horaFormatada = horaTexto || "--:--";
    return `${dataFormatada} as ${horaFormatada}`;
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
        renderizarLinhaMensagemTabela("Nenhuma moto registada.");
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

// Traduz status tecnico para classe CSS visual.
function classeStatusMarcacao(statusMarcacao) {
    if (statusMarcacao === "pending") return "status-pending";
    if (statusMarcacao === "cancelled") return "status-cancelled";
    return "status-confirmed";
}

// Traduz status tecnico para texto apresentado ao cliente.
function textoStatusMarcacao(statusMarcacao) {
    if (statusMarcacao === "pending") return "Pendente";
    if (statusMarcacao === "cancelled") return "Cancelada";
    return "Confirmada";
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
    const servicoNome = marcacaoItem?.servicoId?.nome || "Serviço";
    const referenciaMarcacao = marcacaoItem?.referenceNumber || "Sem referência";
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
        "Remarcar",
        "conta-btn conta-btn-outline",
        function aoClicarRemarcar() {
            guardarDadosRemarcacao(marcacaoItem);
        }
    );

    const botaoCancelar = criarBotaoAcaoMarcacao(
        "Cancelar",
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
        renderizarEstadoLista(elementosConta.listaMarcacoes, "Não existem marcações ativas.");
        return;
    }

    listaMarcacoesFuturas.forEach(marcacaoItem => {
        elementosConta.listaMarcacoes.appendChild(criarCardMarcacao(marcacaoItem));
    });
}

// Cria item de historico de servico.
function criarItemHistorico(marcacaoHistorico) {
    const itemHistorico = document.createElement("div");
    itemHistorico.className = "item-historico";

    const servicoHistorico = document.createElement("p");
    servicoHistorico.className = "historico-servico";
    servicoHistorico.textContent = marcacaoHistorico?.servicoId?.nome || "Serviço";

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
        renderizarEstadoLista(elementosConta.listaHistorico, "Ainda não existem serviços concluídos.");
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
        atualizarEstatisticasConta();
    } catch (erroMarcacoes) {
        const redirecionado = lidarComErroApi(erroMarcacoes, "Não foi possível carregar marcações.");
        if (!redirecionado) {
            renderizarEstadoLista(elementosConta.listaMarcacoes, "Não foi possível carregar marcações.");
            renderizarEstadoLista(elementosConta.listaHistorico, "Não foi possível carregar histórico.");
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
    atualizarEstatisticasConta();
    limparMensagemConta();

    await Promise.all([
        carregarMotos(),
        carregarMarcacoes()
    ]);
}

// Inicializa no momento correto conforme estado do DOM.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarPaginaConta);
} else {
    iniciarPaginaConta();
}
