let nodemailer = null;
try {
    nodemailer = require("nodemailer");
} catch {
    console.warn("[EMAIL] Pacote nodemailer nao encontrado. Envio de email desativado.");
}
const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM_NAME,
    SMTP_FROM_EMAIL
} = require("../config/env");

let transportadorCache = null;

function emailAtivado() {
    return Boolean(nodemailer && SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS);
}

function obterTransportador() {
    if (transportadorCache) return transportadorCache;
    if (!nodemailer) {
        throw new Error("nodemailer_nao_instalado");
    }
    transportadorCache = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_SECURE,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000
    });
    return transportadorCache;
}

function obterRemetentePadrao() {
    const emailRemetente = SMTP_FROM_EMAIL || SMTP_USER;
    if (!emailRemetente) return "";
    return SMTP_FROM_NAME ? `${SMTP_FROM_NAME} <${emailRemetente}>` : emailRemetente;
}

async function enviarEmail({ para, assunto, texto, html }) {
    if (!emailAtivado()) {
        console.warn("[EMAIL] SMTP nao configurado. Email nao enviado.");
        return {
            enviado: false,
            motivo: nodemailer ? "smtp_nao_configurado" : "nodemailer_nao_instalado"
        };
    }

    try {
        await obterTransportador().sendMail({
            from: obterRemetentePadrao(),
            to: para,
            subject: assunto,
            text: texto,
            html
        });
        return { enviado: true };
    } catch (erroEmail) {
        console.error("[EMAIL] Falha ao enviar email:", erroEmail.message || erroEmail);
        return { enviado: false, motivo: "erro_envio" };
    }
}

module.exports = {
    emailAtivado,
    enviarEmail
};
