// Elementos principais da pagina de marcacao.
const elementInputData = document.getElementById("date");
const elementSelectServico = document.getElementById("service");
const elementSelectHorarios = document.getElementById("time");
const formularioMarcacao = document.getElementById("bookingForm");
const elementMensagemMarcacao = document.getElementById("bookingMsg");

// URL base da API.
const URL_API_BASE = "http://localhost:3000";
const conjuntoDatasBloqueadas = new Set();
let instanciaCalendario = null;
let dadosModoRemarcacao = null;

const botaoSubmeter = formularioMarcacao
    ? formularioMarcacao.querySelector("button[type='submit']")
    : null;

const textoBotaoNormal = botaoSubmeter ? botaoSubmeter.textContent : "Marcar marcacao";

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
    elementSelectHorarios.innerHTML = `<option value="">Escolha um horario</option>`;
}

// Remove espacos de texto para evitar valores sujos.
function normalizarTexto(textoOriginal) {
    return (textoOriginal || "").trim();
}

// Devolve primeiro dia do mes visivel no calendario.
function obterMesVisivelCalendario() {
    if (!instanciaCalendario) {
        const hoje = new Date();
        return new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    }

    return new Date(instanciaCalendario.currentYear, instanciaCalendario.currentMonth, 1);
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
    if (tituloPagina) tituloPagina.textContent = "Atualizar marcacao";

    if (botaoSubmeter) {
        botaoSubmeter.textContent = "Atualizar marcacao";
    }
}

// Carrega servicos da API e pre-seleciona quando aplicavel.
async function carregarServicos() {
    try {
        const respostaHttp = await fetch(`${URL_API_BASE}/api/servicos`);

        if (!respostaHttp.ok) {
            throw new Error(`Erro ao carregar servicos (HTTP ${respostaHttp.status})`);
        }

        const listaServicos = await respostaHttp.json();

        if (!Array.isArray(listaServicos) || listaServicos.length === 0) {
            elementSelectServico.innerHTML = `<option value="">Sem servicos disponiveis</option>`;
            return;
        }

        elementSelectServico.innerHTML = `<option value="">Selecione um servico</option>`;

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

        if (elementSelectServico.value) {
            await colorirCalendario(obterMesVisivelCalendario());
        }
    } catch (erroCarregamento) {
        console.error(erroCarregamento);
        elementSelectServico.innerHTML = `<option value="">Erro ao carregar servicos</option>`;
        definirMensagem("erro", "Nao foi possivel carregar os servicos neste momento.");
    }
}

// Aplica cores/estados no calendario conforme disponibilidade do servico.
async function colorirCalendario(dataReferencia) {
    document.querySelectorAll(".flatpickr-day").forEach(diaCalendario => {
        diaCalendario.classList.remove("disabled-day", "full-day", "available-day");
    });

    const servicoSelecionadoId = elementSelectServico.value;

    if (!servicoSelecionadoId) {
        conjuntoDatasBloqueadas.clear();
        if (instanciaCalendario) instanciaCalendario.redraw();
        return;
    }

    try {
        const anoReferencia = dataReferencia.getFullYear();
        const mesReferencia = dataReferencia.getMonth() + 1;

        const respostaHttp = await fetch(
            `${URL_API_BASE}/api/marcacoes/resumo-disponibilidade?ano=${anoReferencia}&mes=${mesReferencia}&servicoId=${servicoSelecionadoId}`
        );

        if (!respostaHttp.ok) return;

        const respostaResumo = await respostaHttp.json();

        const diasCheios = Array.isArray(respostaResumo.diasCheios)
            ? respostaResumo.diasCheios.map(Number).filter(Number.isFinite)
            : [];

        const diasInativos = Array.isArray(respostaResumo.diasInativos)
            ? respostaResumo.diasInativos.map(Number).filter(Number.isFinite)
            : [];

        atualizarDatasBloqueadas(anoReferencia, mesReferencia, diasCheios, diasInativos);
        if (instanciaCalendario) instanciaCalendario.redraw();

        const dataSelecionada = instanciaCalendario?.selectedDates?.[0];
        if (dataSelecionada && dataBloqueadaNoCalendario(dataSelecionada)) {
            instanciaCalendario.clear();
            delete elementInputData.dataset.iso;
            limparHorarios();
        }

        const conjuntoDiasCheios = new Set(diasCheios);
        const conjuntoDiasInativos = new Set(diasInativos);

        const dataHoje = new Date();
        const mesAtual = anoReferencia === dataHoje.getFullYear() && mesReferencia === (dataHoje.getMonth() + 1);

        document.querySelectorAll(".flatpickr-day").forEach(diaCalendario => {
            if (diaCalendario.classList.contains("prevMonthDay") || diaCalendario.classList.contains("nextMonthDay")) {
                return;
            }

            const numeroDia = parseInt(diaCalendario.textContent, 10);
            if (Number.isNaN(numeroDia)) return;

            if (mesAtual && numeroDia < dataHoje.getDate()) return;

            if (conjuntoDiasInativos.has(numeroDia)) {
                diaCalendario.classList.add("disabled-day");
            } else if (conjuntoDiasCheios.has(numeroDia)) {
                diaCalendario.classList.add("full-day");
            } else {
                diaCalendario.classList.add("available-day");
            }
        });
    } catch (erroCalendario) {
        console.error("Erro ao atualizar calendario:", erroCalendario);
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
            throw new Error(`Erro ao obter horarios (HTTP ${respostaHttp.status})`);
        }

        const respostaDisponibilidade = await respostaHttp.json();
        elementSelectHorarios.innerHTML = "";

        if (!Array.isArray(respostaDisponibilidade.horarios) || respostaDisponibilidade.horarios.length === 0) {
            elementSelectHorarios.innerHTML = `<option value="">Sem horarios disponiveis</option>`;
            return;
        }

        respostaDisponibilidade.horarios.forEach(horarioItem => {
            const atributoDesativado = horarioItem.livre ? "" : "disabled";
            const etiquetaHorario = horarioItem.livre
                ? horarioItem.hora
                : `${horarioItem.hora} (indisponivel)`;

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
        console.error("Erro ao carregar horarios:", erroHorarios);
        elementSelectHorarios.innerHTML = `<option value="">Erro ao carregar horarios</option>`;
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
            const primeiroDiaMesAtual = new Date(instanciaFlatpickr.currentYear, instanciaFlatpickr.currentMonth, 1);
            colorirCalendario(primeiroDiaMesAtual);
        },
        onChange: function onChangeCalendario(datasSelecionadas) {
            limparMensagem();

            if (!datasSelecionadas.length) return;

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
    if (!dadosMarcacao.servicoId) return "Selecione um servico.";
    if (!dadosMarcacao.nome) return "Preencha o nome.";
    if (!dadosMarcacao.telefone) return "Preencha o telemovel.";
    if (!dadosMarcacao.data) return "Escolha uma data.";
    if (!dadosMarcacao.hora) return "Escolha um horario.";
    return "";
}

// Envia nova marcacao ou remarcacao para a API autenticada.
async function submeterFormulario(eventoSubmit) {
    eventoSubmit.preventDefault();
    limparMensagem();

    const { usuarioAtual, tokenAutenticacao } = obterSessaoAutenticacao();

    if (!usuarioAtual || !tokenAutenticacao) {
        definirMensagem("erro", "Precisa de fazer login para concluir a marcacao.");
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
            ? "Marcacao atualizada com sucesso."
            : "Marcacao criada com sucesso.");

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
        console.error("Erro ao enviar marcacao:", erroSubmit);
        definirMensagem("erro", "Erro de ligacao ao servidor. Confirme se o backend esta ativo em http://localhost:3000.");
    } finally {
        definirEstadoBotaoSubmeter(false);
    }
}

// Regista listeners de alteracao e submit do formulario.
function registrarEventosFormulario() {
    elementSelectServico.addEventListener("change", async function onServicoChange() {
        limparMensagem();
        await carregarHorariosDisponiveis();
        await colorirCalendario(obterMesVisivelCalendario());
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
    carregarServicos();
}

// Arranque apenas quando elementos essenciais existem.
if (formularioMarcacao && elementInputData && elementSelectServico && elementSelectHorarios) {
    iniciarPaginaMarcacao();
}
