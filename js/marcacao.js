// Elementos principais da pagina de marcacao.
const elementInputData = document.getElementById("date");
const elementSelectServico = document.getElementById("service");
const elementSelectHorarios = document.getElementById("time");
const formularioMarcacao = document.getElementById("bookingForm");
const elementMensagemMarcacao = document.getElementById("bookingMsg");
const elementPeriodoCalendario = document.getElementById("calendarMonthYear");
const elementEstadoCalendario = document.getElementById("calendarStatus");

// URL base da API (local vs producao).
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

const URL_API_BASE = obterUrlApiBase();
const conjuntoDatasBloqueadas = new Set();
const cacheResumoMensal = new Map();
let idUltimoPedidoResumo = 0;
let instanciaCalendario = null;
let dadosModoRemarcacao = null;

const botaoSubmeter = formularioMarcacao
    ? formularioMarcacao.querySelector("button[type='submit']")
    : null;

const textoBotaoNormal = botaoSubmeter ? botaoSubmeter.textContent : "Marcar marcação";

// Le objeto JSON do localStorage com fallback seguro.
function lerObjetoStorage(chaveStorage) {
    try {
        const valorStorage = localStorage.getItem(chaveStorage);
        if (!valorStorage) return null;
        return JSON.parse(valorStorage);
    } catch {
        return null;
    }
}

// Recupera sessao (padrao atual + legado) para autenticar pedidos.
function obterSessaoAutenticacao() {
    const usuarioNovoPadrao = lerObjetoStorage("pitstop_user");
    const usuarioLegado = lerObjetoStorage("user");

    const tokenNovoPadrao = localStorage.getItem("pitstop_token");
    const tokenLegado = localStorage.getItem("token");

    const usuarioAtual = usuarioNovoPadrao || usuarioLegado || null;
    const tokenAutenticacao = tokenNovoPadrao || tokenLegado || null;

    if (!usuarioNovoPadrao && usuarioLegado) {
        localStorage.setItem("pitstop_user", JSON.stringify(usuarioLegado));
    }

    if (!tokenNovoPadrao && tokenLegado) {
        localStorage.setItem("pitstop_token", tokenLegado);
    }

    return { usuarioAtual, tokenAutenticacao };
}

// Mostra mensagem de estado no formulario (erro/sucesso).
function definirMensagem(tipoMensagem, textoMensagem) {
    if (!elementMensagemMarcacao) return;

    elementMensagemMarcacao.classList.remove("is-error", "is-success");
    elementMensagemMarcacao.textContent = textoMensagem || "";

    if (!textoMensagem) return;

    if (tipoMensagem === "erro") {
        elementMensagemMarcacao.classList.add("is-error");
    }

    if (tipoMensagem === "sucesso") {
        elementMensagemMarcacao.classList.add("is-success");
    }
}

// Mensagem dedicada ao calendario (carregamento, resumo, erro).
function definirEstadoCalendario(tipoEstado, textoEstado) {
    if (!elementEstadoCalendario) return;

    elementEstadoCalendario.classList.remove("is-loading", "is-ready", "is-error");
    elementEstadoCalendario.textContent = textoEstado || "";

    if (!textoEstado) return;

    if (tipoEstado === "loading") elementEstadoCalendario.classList.add("is-loading");
    if (tipoEstado === "ready") elementEstadoCalendario.classList.add("is-ready");
    if (tipoEstado === "error") elementEstadoCalendario.classList.add("is-error");
}

// Limpa mensagem de estado.
function limparMensagem() {
    definirMensagem("", "");
}

// Controla estado do botao submit durante envio da marcacao.
function definirEstadoBotaoSubmeter(emCarregamento) {
    if (!botaoSubmeter) return;

    botaoSubmeter.disabled = emCarregamento;
    botaoSubmeter.textContent = emCarregamento ? "A enviar..." : textoBotaoNormal;
}

// Converte Date para string YYYY-MM-DD.
function formatarDataISO(dataSelecionada) {
    const ano = dataSelecionada.getFullYear();
    const mes = String(dataSelecionada.getMonth() + 1).padStart(2, "0");
    const dia = String(dataSelecionada.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

// Monta chave de data no formato YYYY-MM-DD.
function criarChaveData(ano, mes, dia) {
    const mesFormatado = String(mes).padStart(2, "0");
    const diaFormatado = String(dia).padStart(2, "0");
    return `${ano}-${mesFormatado}-${diaFormatado}`;
}

// Chave usada para cache de disponibilidade por servico/mes.
function criarChaveResumoMensal(ano, mes, servicoId) {
    return `${ano}-${String(mes).padStart(2, "0")}::${servicoId}`;
}

// Atualiza conjunto de datas bloqueadas (cheias + inativas).
function atualizarDatasBloqueadas(ano, mes, diasCheios = [], diasInativos = []) {
    conjuntoDatasBloqueadas.clear();

    [...diasCheios, ...diasInativos].forEach(numeroDia => {
        conjuntoDatasBloqueadas.add(criarChaveData(ano, mes, Number(numeroDia)));
    });
}

// Verifica se uma data esta bloqueada para selecao.
function dataBloqueadaNoCalendario(dataDia) {
    return conjuntoDatasBloqueadas.has(formatarDataISO(dataDia));
}

// Reseta select de horarios para estado inicial.
function limparHorarios() {
    elementSelectHorarios.innerHTML = `<option value="">Escolha um horário</option>`;
}

// Limpa data escolhida no campo e no flatpickr.
function limparDataSelecionada() {
    delete elementInputData.dataset.iso;
    if (instanciaCalendario) instanciaCalendario.clear();
}

// Remove classes de disponibilidade aplicadas nos dias.
function limparEstilosDiasCalendario() {
    document.querySelectorAll(".flatpickr-day").forEach(diaCalendario => {
        diaCalendario.classList.remove("disabled-day", "full-day", "available-day");
    });
}

// Ativa/desativa campo de data de forma consistente no input real e no altInput.
function definirInteracaoCampoData(permitirInteracao) {
    if (!elementInputData) return;

    elementInputData.disabled = !permitirInteracao;
    elementInputData.classList.toggle("is-disabled", !permitirInteracao);

    if (instanciaCalendario?.altInput) {
        instanciaCalendario.altInput.disabled = !permitirInteracao;
        instanciaCalendario.altInput.classList.toggle("is-disabled", !permitirInteracao);
    }
}

// Marca visualmente carregamento de disponibilidade no campo de data.
function definirCarregamentoCampoData(emCarregamento) {
    if (!elementInputData) return;

    elementInputData.classList.toggle("is-loading", emCarregamento);
    if (instanciaCalendario?.altInput) {
        instanciaCalendario.altInput.classList.toggle("is-loading", emCarregamento);
    }
}

// Remove espacos de texto para evitar valores sujos.
function normalizarTexto(textoOriginal) {
    return (textoOriginal || "").trim();
}

// Normaliza e deduplica lista de dias vinda da API.
function normalizarListaDias(listaDias) {
    if (!Array.isArray(listaDias)) return [];

    return [...new Set(
        listaDias
            .map(Number)
            .filter(numeroDia => Number.isInteger(numeroDia) && numeroDia > 0)
    )].sort((a, b) => a - b);
}

// Formata mes/ano para mensagens de estado do calendario.
function formatarMesAno(ano, mes) {
    const dataMes = new Date(ano, mes - 1, 1);
    const texto = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric" }).format(dataMes);
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Atualiza o texto de mes/ano na caixa informativa e no topo do popup.
function atualizarPeriodoCalendario(ano, mes) {
    const textoPeriodo = `Mes/Ano: ${formatarMesAno(ano, mes)}`;

    if (elementPeriodoCalendario) {
        elementPeriodoCalendario.textContent = textoPeriodo;
    }

    const containerCalendario = instanciaCalendario?.calendarContainer;
    if (!containerCalendario) return;

    let etiquetaPeriodoPopup = containerCalendario.querySelector(".flatpickr-month-year-pill");
    if (!etiquetaPeriodoPopup) {
        etiquetaPeriodoPopup = document.createElement("div");
        etiquetaPeriodoPopup.className = "flatpickr-month-year-pill";
        containerCalendario.prepend(etiquetaPeriodoPopup);
    }

    etiquetaPeriodoPopup.textContent = textoPeriodo;
}

// Devolve primeiro dia do mes visivel no calendario.
function obterMesVisivelCalendario() {
    if (!instanciaCalendario) {
        const hoje = new Date();
        return new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    }

    return new Date(instanciaCalendario.currentYear, instanciaCalendario.currentMonth, 1);
}

// Aplica classes no grid do calendario e devolve contagem visual do mes.
function aplicarResumoVisualCalendario(ano, mes, diasCheios = [], diasInativos = []) {
    limparEstilosDiasCalendario();

    const conjuntoDiasCheios = new Set(diasCheios);
    const conjuntoDiasInativos = new Set(diasInativos);
    const dataHoje = new Date();
    const mesAtual = ano === dataHoje.getFullYear() && mes === (dataHoje.getMonth() + 1);

    const contagem = {
        disponiveis: 0,
        cheios: 0,
        inativos: 0
    };

    document.querySelectorAll(".flatpickr-day").forEach(diaCalendario => {
        if (diaCalendario.classList.contains("prevMonthDay") || diaCalendario.classList.contains("nextMonthDay")) {
            return;
        }

        const numeroDia = Number.parseInt(diaCalendario.textContent, 10);
        if (!Number.isFinite(numeroDia)) return;

        if (mesAtual && numeroDia < dataHoje.getDate()) return;

        if (conjuntoDiasInativos.has(numeroDia)) {
            diaCalendario.classList.add("disabled-day");
            contagem.inativos += 1;
            return;
        }

        if (conjuntoDiasCheios.has(numeroDia)) {
            diaCalendario.classList.add("full-day");
            contagem.cheios += 1;
            return;
        }

        diaCalendario.classList.add("available-day");
        contagem.disponiveis += 1;
    });

    return contagem;
}

// Mostra resumo de disponibilidade do mes ao utilizador.
function mostrarResumoCalendario(contagemResumo, ano, mes) {
    const etiquetaMes = formatarMesAno(ano, mes);
    const { disponiveis, cheios, inativos } = contagemResumo;

    if (disponiveis > 0) {
        definirEstadoCalendario(
            "ready",
            `${etiquetaMes}: ${disponiveis} dia(s) com vagas, ${cheios} cheio(s) e ${inativos} fechado(s).`
        );
        return;
    }

    definirEstadoCalendario(
        "",
        `${etiquetaMes}: sem dias com vagas para este serviço.`
    );
}

// Obtem resumo mensal de disponibilidade com cache para evitar pedidos repetidos.
async function obterResumoDisponibilidade(ano, mes, servicoSelecionadoId) {
    const chaveResumo = criarChaveResumoMensal(ano, mes, servicoSelecionadoId);
    if (cacheResumoMensal.has(chaveResumo)) {
        return cacheResumoMensal.get(chaveResumo);
    }

    const respostaHttp = await fetch(
        `${URL_API_BASE}/api/marcacoes/resumo-disponibilidade?ano=${ano}&mes=${mes}&servicoId=${servicoSelecionadoId}`
    );

    if (!respostaHttp.ok) {
        throw new Error(`Erro ao obter resumo (HTTP ${respostaHttp.status})`);
    }

    const respostaResumo = await respostaHttp.json();
    const resumoNormalizado = {
        diasCheios: normalizarListaDias(respostaResumo.diasCheios),
        diasInativos: normalizarListaDias(respostaResumo.diasInativos)
    };

    cacheResumoMensal.set(chaveResumo, resumoNormalizado);
    return resumoNormalizado;
}

// Preenche dados do cliente no formulario de marcacao.
function carregarDadosUtilizadorFormulario() {
    const { usuarioAtual } = obterSessaoAutenticacao();

    if (!usuarioAtual) return;

    const campoNome = document.querySelector("[name='name']");
    const campoTelemovel = document.querySelector("[name='phone']");
    const campoEmail = document.querySelector("[name='email']");

    if (campoNome && usuarioAtual.nome) campoNome.value = usuarioAtual.nome;
    if (campoTelemovel && usuarioAtual.telefone) campoTelemovel.value = usuarioAtual.telefone;
    if (campoEmail && usuarioAtual.email) campoEmail.value = usuarioAtual.email;
}

// Ativa modo de remarcacao quando pagina recebe parametro ?remarcar.
function ativarModoRemarcacaoSeNecessario() {
    const parametrosPagina = new URLSearchParams(window.location.search);
    if (!parametrosPagina.has("remarcar")) return;

    const dadosRemarcacaoStorage = lerObjetoStorage("marcacaoRemarcar");
    if (!dadosRemarcacaoStorage) return;

    dadosModoRemarcacao = dadosRemarcacaoStorage;

    const tituloPagina = document.querySelector(".booking-title");
    if (tituloPagina) tituloPagina.textContent = "Atualizar marcação";

    if (botaoSubmeter) {
        botaoSubmeter.textContent = "Atualizar marcação";
    }
}

// Aplica cores/estados no calendario conforme disponibilidade do servico.
async function colorirCalendario(dataReferencia) {
    const dataBase = dataReferencia || obterMesVisivelCalendario();
    const anoReferencia = dataBase.getFullYear();
    const mesReferencia = dataBase.getMonth() + 1;
    atualizarPeriodoCalendario(anoReferencia, mesReferencia);

    const servicoSelecionadoId = elementSelectServico.value;

    if (!servicoSelecionadoId) {
        conjuntoDatasBloqueadas.clear();
        limparEstilosDiasCalendario();
        if (instanciaCalendario) instanciaCalendario.redraw();
        definirCarregamentoCampoData(false);
        definirEstadoCalendario("", "Escolha um serviço para desbloquear o calendário.");
        return;
    }

    const idPedidoAtual = ++idUltimoPedidoResumo;

    definirCarregamentoCampoData(true);
    definirEstadoCalendario("loading", "A carregar disponibilidade do mes...");

    try {
        const resumoDisponibilidade = await obterResumoDisponibilidade(anoReferencia, mesReferencia, servicoSelecionadoId);
        if (idPedidoAtual !== idUltimoPedidoResumo) return;

        atualizarDatasBloqueadas(
            anoReferencia,
            mesReferencia,
            resumoDisponibilidade.diasCheios,
            resumoDisponibilidade.diasInativos
        );

        if (instanciaCalendario) instanciaCalendario.redraw();

        const contagemResumo = aplicarResumoVisualCalendario(
            anoReferencia,
            mesReferencia,
            resumoDisponibilidade.diasCheios,
            resumoDisponibilidade.diasInativos
        );

        const dataSelecionada = instanciaCalendario?.selectedDates?.[0];
        if (dataSelecionada && dataBloqueadaNoCalendario(dataSelecionada)) {
            limparDataSelecionada();
            limparHorarios();
        }

        mostrarResumoCalendario(contagemResumo, anoReferencia, mesReferencia);
    } catch (erroCalendario) {
        if (idPedidoAtual !== idUltimoPedidoResumo) return;
        console.error("Erro ao atualizar calendario:", erroCalendario);
        definirEstadoCalendario("error", "Não foi possível carregar a disponibilidade do calendário.");
    } finally {
        if (idPedidoAtual === idUltimoPedidoResumo) {
            definirCarregamentoCampoData(false);
        }
    }
}

// Atualiza interacao do campo de data conforme servico selecionado.
async function atualizarEstadoCalendarioPorServico(opcoes = {}) {
    const limparDataAtual = Boolean(opcoes.limparData);
    const servicoSelecionadoId = elementSelectServico.value;

    if (!servicoSelecionadoId) {
        const dataBase = obterMesVisivelCalendario();
        atualizarPeriodoCalendario(dataBase.getFullYear(), dataBase.getMonth() + 1);

        if (limparDataAtual) limparDataSelecionada();
        limparHorarios();

        conjuntoDatasBloqueadas.clear();
        limparEstilosDiasCalendario();
        if (instanciaCalendario) instanciaCalendario.redraw();

        definirInteracaoCampoData(false);
        definirCarregamentoCampoData(false);
        definirEstadoCalendario("", "Escolha um serviço para desbloquear o calendário.");
        return;
    }

    definirInteracaoCampoData(true);

    if (limparDataAtual) {
        limparDataSelecionada();
        limparHorarios();
    }

    await colorirCalendario(obterMesVisivelCalendario());

    if (elementInputData.dataset.iso) {
        await carregarHorariosDisponiveis();
    }
}

// Carrega servicos da API e pre-seleciona quando aplicavel.
async function carregarServicos() {
    try {
        elementSelectServico.innerHTML = `<option value="">A carregar serviços...</option>`;
        const respostaHttp = await fetch(`${URL_API_BASE}/api/servicos`);

        if (!respostaHttp.ok) {
            throw new Error(`Erro ao carregar serviços (HTTP ${respostaHttp.status})`);
        }

        const listaServicos = await respostaHttp.json();

        if (!Array.isArray(listaServicos) || listaServicos.length === 0) {
            elementSelectServico.innerHTML = `<option value="">Sem serviços disponíveis</option>`;
            definirInteracaoCampoData(false);
            definirEstadoCalendario("error", "Sem serviços disponíveis para agendamento.");
            return;
        }

        elementSelectServico.innerHTML = `<option value="">Selecione um serviço</option>`;

        listaServicos.forEach(servicoItem => {
            elementSelectServico.innerHTML += `<option value="${servicoItem._id}">${servicoItem.nome} - EUR ${servicoItem.preco}</option>`;
        });

        const parametrosPagina = new URLSearchParams(window.location.search);
        const servicoNaUrl = parametrosPagina.get("servico");

        if (servicoNaUrl && listaServicos.some(servicoItem => servicoItem._id === servicoNaUrl)) {
            elementSelectServico.value = servicoNaUrl;
        }

        if (dadosModoRemarcacao?.servicoId && listaServicos.some(servicoItem => servicoItem._id === dadosModoRemarcacao.servicoId)) {
            elementSelectServico.value = dadosModoRemarcacao.servicoId;
        }

        await atualizarEstadoCalendarioPorServico({ limparData: false });
    } catch (erroCarregamento) {
        console.error(erroCarregamento);
        elementSelectServico.innerHTML = `<option value="">Erro ao carregar serviços</option>`;
        definirInteracaoCampoData(false);
        definirEstadoCalendario("error", "Não foi possível carregar serviços e disponibilidade.");
        definirMensagem("erro", "Não foi possível carregar os serviços neste momento.");
    }
}

// Carrega horarios livres para data e servico selecionados.
async function carregarHorariosDisponiveis() {
    const dataIsoSelecionada = elementInputData.dataset.iso;
    const servicoSelecionadoId = elementSelectServico.value;

    if (!dataIsoSelecionada || !servicoSelecionadoId) {
        limparHorarios();
        return;
    }

    try {
        const respostaHttp = await fetch(
            `${URL_API_BASE}/api/marcacoes/disponibilidade?data=${dataIsoSelecionada}&servicoId=${servicoSelecionadoId}`
        );

        if (!respostaHttp.ok) {
            throw new Error(`Erro ao obter horários (HTTP ${respostaHttp.status})`);
        }

        const respostaDisponibilidade = await respostaHttp.json();
        elementSelectHorarios.innerHTML = "";

        if (!Array.isArray(respostaDisponibilidade.horarios) || respostaDisponibilidade.horarios.length === 0) {
            elementSelectHorarios.innerHTML = `<option value="">Sem horários disponíveis</option>`;
            return;
        }

        respostaDisponibilidade.horarios.forEach(horarioItem => {
            const atributoDesativado = horarioItem.livre ? "" : "disabled";
            const etiquetaHorario = horarioItem.livre
                ? horarioItem.hora
                : `${horarioItem.hora} (indisponível)`;

            elementSelectHorarios.innerHTML += `<option value="${horarioItem.hora}" ${atributoDesativado}>${etiquetaHorario}</option>`;
        });

        if (dadosModoRemarcacao?.horaAtual) {
            const horaOriginal = dadosModoRemarcacao.horaAtual;
            const existeHoraOriginal = respostaDisponibilidade.horarios.some(
                horarioItem => horarioItem.hora === horaOriginal && horarioItem.livre
            );

            if (existeHoraOriginal) {
                elementSelectHorarios.value = horaOriginal;
            }

            dadosModoRemarcacao.horaAtual = null;
        }
    } catch (erroHorarios) {
        console.error("Erro ao carregar horários:", erroHorarios);
        elementSelectHorarios.innerHTML = `<option value="">Erro ao carregar horários</option>`;
    }
}

// Inicializa flatpickr com regras de bloqueio e eventos.
function iniciarFlatpickr() {
    instanciaCalendario = flatpickr("#date", {
        dateFormat: "d/m/Y",
        altInput: true,
        altFormat: "d/m/Y",
        minDate: "today",
        locale: flatpickr.l10ns.pt || "pt",
        disable: [
            function bloquearData(dataDia) {
                return dataDia.getDay() === 0 || dataBloqueadaNoCalendario(dataDia);
            }
        ],
        onReady: function onReadyCalendario(datasSelecionadas, dataTexto, instanciaFlatpickr) {
            atualizarPeriodoCalendario(instanciaFlatpickr.currentYear, instanciaFlatpickr.currentMonth + 1);
            definirInteracaoCampoData(false);
        },
        onChange: function onChangeCalendario(datasSelecionadas) {
            limparMensagem();

            if (!datasSelecionadas.length) {
                delete elementInputData.dataset.iso;
                limparHorarios();
                return;
            }

            elementInputData.dataset.iso = formatarDataISO(datasSelecionadas[0]);
            carregarHorariosDisponiveis();

            const primeiroDiaMesSelecionado = new Date(datasSelecionadas[0].getFullYear(), datasSelecionadas[0].getMonth(), 1);
            colorirCalendario(primeiroDiaMesSelecionado);
        },
        onMonthChange: function onMonthChangeCalendario(datasSelecionadas, dataTexto, instanciaFlatpickr) {
            const primeiroDiaMesAtual = new Date(instanciaFlatpickr.currentYear, instanciaFlatpickr.currentMonth, 1);
            colorirCalendario(primeiroDiaMesAtual);
        },
        onYearChange: function onYearChangeCalendario(datasSelecionadas, dataTexto, instanciaFlatpickr) {
            const primeiroDiaMesAtual = new Date(instanciaFlatpickr.currentYear, instanciaFlatpickr.currentMonth, 1);
            colorirCalendario(primeiroDiaMesAtual);
        }
    });

    if (dadosModoRemarcacao?.dataAtual) {
        const partesData = dadosModoRemarcacao.dataAtual.split("-").map(Number);
        if (partesData.length === 3) {
            const dataRemarcacao = new Date(partesData[0], partesData[1] - 1, partesData[2]);
            const hojeSemHoras = new Date();
            hojeSemHoras.setHours(0, 0, 0, 0);

            if (!Number.isNaN(dataRemarcacao.getTime()) && dataRemarcacao >= hojeSemHoras) {
                instanciaCalendario.setDate(dataRemarcacao, true);
            }
        }
    }
}

// Validacao minima obrigatoria antes de enviar marcacao.
function validarDadosMinimos(dadosMarcacao) {
    if (!dadosMarcacao.servicoId) return "Selecione um serviço.";
    if (!dadosMarcacao.nome) return "Preencha o nome.";
    if (!dadosMarcacao.telefone) return "Preencha o telemóvel.";
    if (!dadosMarcacao.data) return "Escolha uma data.";
    if (!dadosMarcacao.hora) return "Escolha um horário.";
    return "";
}

// Extrai nome/preco do servico selecionado para mostrar no pagamento.
function obterResumoServicoSelecionado() {
    const opcaoSelecionada = elementSelectServico?.selectedOptions?.[0];
    const textoOpcao = normalizarTexto(opcaoSelecionada?.textContent);

    if (!textoOpcao) {
        return { servicoNome: "Serviço", servicoPreco: null };
    }

    const matchPreco = textoOpcao.match(/^(.*?)-\s*EUR\s*([0-9]+(?:[.,][0-9]+)?)/i);
    if (!matchPreco) {
        return { servicoNome: textoOpcao, servicoPreco: null };
    }

    const nomeServico = normalizarTexto(matchPreco[1]) || "Serviço";
    const precoServico = Number(String(matchPreco[2]).replace(",", "."));

    return {
        servicoNome: nomeServico,
        servicoPreco: Number.isFinite(precoServico) ? precoServico : null
    };
}

// Guarda os dados da marcacao para o passo de pagamento.
function guardarMarcacaoParaPagamento(dadosMarcacao) {
    const resumoServico = obterResumoServicoSelecionado();

    localStorage.setItem("pagamentoMarcacaoDraft", JSON.stringify({
        ...dadosMarcacao,
        ...resumoServico,
        criadoEm: new Date().toISOString()
    }));
}

// Envia nova marcacao ou remarcacao para a API autenticada.
async function submeterFormulario(eventoSubmit) {
    eventoSubmit.preventDefault();
    limparMensagem();

    const { usuarioAtual, tokenAutenticacao } = obterSessaoAutenticacao();

    if (!usuarioAtual || !tokenAutenticacao) {
        definirMensagem("erro", "Precisa de fazer login para concluir a marcação.");
        return;
    }

    const dadosMarcacao = {
        servicoId: elementSelectServico.value,
        nome: normalizarTexto(document.querySelector("[name='name']")?.value),
        telefone: normalizarTexto(document.querySelector("[name='phone']")?.value),
        email: normalizarTexto(document.querySelector("[name='email']")?.value),
        matricula: normalizarTexto(document.querySelector("[name='plate']")?.value),
        modelo: normalizarTexto(document.querySelector("[name='model']")?.value),
        data: elementInputData.dataset.iso,
        hora: elementSelectHorarios.value,
        notas: normalizarTexto(document.querySelector("[name='notes']")?.value)
    };

    const erroValidacao = validarDadosMinimos(dadosMarcacao);
    if (erroValidacao) {
        definirMensagem("erro", erroValidacao);
        return;
    }

    // Nova marcacao: passa primeiro pela pagina de pagamento.
    if (!dadosModoRemarcacao) {
        guardarMarcacaoParaPagamento(dadosMarcacao);
        window.location.href = "/pagamento.html?tipo=marcacao";
        return;
    }

    definirEstadoBotaoSubmeter(true);

    try {
        let urlMarcacao = `${URL_API_BASE}/api/marcacoes`;
        let metodoHttp = "POST";

        if (dadosModoRemarcacao) {
            urlMarcacao += `/${dadosModoRemarcacao.id}`;
            metodoHttp = "PATCH";
        }

        const respostaHttp = await fetch(urlMarcacao, {
            method: metodoHttp,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${tokenAutenticacao}`
            },
            body: JSON.stringify(dadosMarcacao)
        });

        const textoResposta = await respostaHttp.text();
        let respostaApi = null;

        try {
            respostaApi = JSON.parse(textoResposta);
        } catch {
            respostaApi = null;
        }

        if (!respostaHttp.ok) {
            const mensagemErro = respostaApi?.message
                || respostaApi?.erro
                || textoResposta
                || `Erro ao enviar (HTTP ${respostaHttp.status}).`;

            definirMensagem("erro", mensagemErro);
            return;
        }

        definirMensagem("sucesso", dadosModoRemarcacao
            ? "Marcação atualizada com sucesso."
            : "Marcação criada com sucesso.");

        if (dadosModoRemarcacao) {
            localStorage.removeItem("marcacaoRemarcar");
            setTimeout(function redirecionarConta() {
                window.location.href = "/conta.html";
            }, 450);
        } else {
            localStorage.setItem("ultimaMarcacao", JSON.stringify(respostaApi || {}));
            setTimeout(function redirecionarConfirmacao() {
                window.location.href = "/confirmacao.html";
            }, 450);
        }
    } catch (erroSubmit) {
        console.error("Erro ao enviar marcação:", erroSubmit);
        definirMensagem("erro", `Erro de ligação ao servidor. Confirme se o backend está ativo em ${URL_API_BASE}.`);
    } finally {
        definirEstadoBotaoSubmeter(false);
    }
}

// Regista listeners de alteracao e submit do formulario.
function registrarEventosFormulario() {
    elementSelectServico.addEventListener("change", async function onServicoChange() {
        limparMensagem();
        await atualizarEstadoCalendarioPorServico({ limparData: true });
    });

    elementSelectHorarios.addEventListener("change", limparMensagem);
    elementInputData.addEventListener("input", limparMensagem);

    formularioMarcacao.addEventListener("submit", submeterFormulario);
}

// Fluxo principal de inicializacao da pagina de marcacao.
function iniciarPaginaMarcacao() {
    carregarDadosUtilizadorFormulario();
    ativarModoRemarcacaoSeNecessario();
    iniciarFlatpickr();
    registrarEventosFormulario();

    definirEstadoCalendario("loading", "A carregar serviços e disponibilidade...");
    carregarServicos();
}

// Arranque apenas quando elementos essenciais existem.
if (formularioMarcacao && elementInputData && elementSelectServico && elementSelectHorarios) {
    iniciarPaginaMarcacao();
}
