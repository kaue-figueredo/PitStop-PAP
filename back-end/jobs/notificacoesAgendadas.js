// Job de notificacoes automaticas por email.
// Processa lembretes de marcacao e pedidos de feedback apos o servico.
const Marcacao = require("../models/Marcacao");
const {
    EMAIL_AUTOMATION_ENABLED,
    EMAIL_REMINDER_WINDOW_HOURS,
    EMAIL_FEEDBACK_DELAY_HOURS,
    EMAIL_AUTOMATION_INTERVAL_MINUTES
} = require("../config/env");
const {
    enviarLembreteMarcacao,
    enviarMarcacaoFeedback
} = require("../utils/notificacoesEmail");

// Janelas temporais derivadas da configuracao do projeto.
const INTERVALO_EXECUCAO_MS = Math.max(Number(EMAIL_AUTOMATION_INTERVAL_MINUTES) || 15, 1) * 60 * 1000;
const JANELA_LEMBRETE_MS = Math.max(Number(EMAIL_REMINDER_WINDOW_HOURS) || 24, 1) * 60 * 60 * 1000;
const ESPERA_FEEDBACK_MS = Math.max(Number(EMAIL_FEEDBACK_DELAY_HOURS) || 2, 1) * 60 * 60 * 1000;

// Evita ciclos concorrentes quando o setInterval dispara antes do fim do anterior.
let cicloEmExecucao = false;

function limparTexto(valorOriginal) {
    return typeof valorOriginal === "string" ? valorOriginal.trim() : "";
}

function obterEmailMarcacao(marcacao) {
    const emailMarcacao = limparTexto(marcacao?.email);
    if (emailMarcacao) return emailMarcacao;
    return limparTexto(marcacao?.clienteId?.email);
}

function obterNomeMarcacao(marcacao) {
    const nomeMarcacao = limparTexto(marcacao?.nome);
    if (nomeMarcacao) return nomeMarcacao;
    return limparTexto(marcacao?.clienteId?.nome) || "cliente";
}

// Procura marcacoes proximas que ainda nao receberam lembrete.
async function processarLembretesMarcacao() {
    const agora = new Date();
    const limiteLembrete = new Date(agora.getTime() + JANELA_LEMBRETE_MS);

    const marcacoes = await Marcacao.find({
        status: { $in: ["pending", "confirmed"] },
        inicio: { $gte: agora, $lte: limiteLembrete },
        $or: [
            { lembrete24hEnviadoEm: { $exists: false } },
            { lembrete24hEnviadoEm: null }
        ]
    })
        .populate("servicoId", "nome")
        .populate("clienteId", "nome email")
        .sort({ inicio: 1 })
        .limit(80);

    for (const marcacao of marcacoes) {
        const emailDestino = obterEmailMarcacao(marcacao);
        if (!emailDestino) {
            marcacao.lembrete24hEnviadoEm = new Date();
            await marcacao.save();
            continue;
        }

        const resultado = await enviarLembreteMarcacao({
            para: emailDestino,
            nome: obterNomeMarcacao(marcacao),
            referencia: marcacao.referenceNumber,
            servicoNome: marcacao?.servicoId?.nome,
            data: marcacao.data,
            hora: marcacao.hora
        });

        if (resultado?.enviado) {
            marcacao.lembrete24hEnviadoEm = new Date();
            await marcacao.save();
        }
    }
}

// Procura marcacoes antigas que ainda nao receberam pedido de feedback.
async function processarFeedbackMarcacao() {
    const agora = new Date();
    const limiteFeedback = new Date(agora.getTime() - ESPERA_FEEDBACK_MS);

    const marcacoes = await Marcacao.find({
        status: { $ne: "cancelled" },
        inicio: { $lte: limiteFeedback },
        $or: [
            { feedbackEnviadoEm: { $exists: false } },
            { feedbackEnviadoEm: null }
        ]
    })
        .populate("servicoId", "nome")
        .populate("clienteId", "nome email")
        .sort({ inicio: 1 })
        .limit(80);

    for (const marcacao of marcacoes) {
        const emailDestino = obterEmailMarcacao(marcacao);
        if (!emailDestino) {
            marcacao.feedbackEnviadoEm = new Date();
            await marcacao.save();
            continue;
        }

        const resultado = await enviarMarcacaoFeedback({
            para: emailDestino,
            nome: obterNomeMarcacao(marcacao),
            referencia: marcacao.referenceNumber,
            servicoNome: marcacao?.servicoId?.nome
        });

        if (resultado?.enviado) {
            marcacao.feedbackEnviadoEm = new Date();
            await marcacao.save();
        }
    }
}

async function executarCicloNotificacoes() {
    if (cicloEmExecucao) return;
    cicloEmExecucao = true;
    try {
        await processarLembretesMarcacao();
        await processarFeedbackMarcacao();
    } catch (erroCiclo) {
        console.error("[EMAIL] Erro no ciclo de notificacoes agendadas:", erroCiclo?.message || erroCiclo);
    } finally {
        cicloEmExecucao = false;
    }
}

function iniciarNotificacoesAgendadas() {
    if (!EMAIL_AUTOMATION_ENABLED) {
        console.log("[EMAIL] Automacao de notificacoes desativada por configuracao.");
        return;
    }

    executarCicloNotificacoes();
    const temporizador = setInterval(executarCicloNotificacoes, INTERVALO_EXECUCAO_MS);
    if (typeof temporizador.unref === "function") {
        temporizador.unref();
    }
}

module.exports = {
    iniciarNotificacoesAgendadas,
    executarCicloNotificacoes
};
