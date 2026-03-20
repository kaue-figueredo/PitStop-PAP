// Camada unica de envio de email da aplicacao.
// Resolve automaticamente o provider ativo entre Brevo e SMTP.
const https = require("https");

// O nodemailer e opcional em alguns ambientes, por isso o require e protegido.
let nodemailer = null;
try {
    nodemailer = require("nodemailer");
} catch {
    console.warn("[EMAIL] Pacote nodemailer nao encontrado. Envio de email desativado.");
}
const {
    EMAIL_PROVIDER,
    EMAIL_FROM_NAME,
    EMAIL_FROM_EMAIL,
    BREVO_API_KEY,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM_NAME,
    SMTP_FROM_EMAIL
} = require("../config/env");

// Reutiliza o transportador SMTP entre envios para reduzir overhead.
let transportadorCache = null;

function smtpAtivado() {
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

function obterRemetenteConfigurado() {
    const email = EMAIL_FROM_EMAIL || SMTP_FROM_EMAIL || SMTP_USER;
    const nome = EMAIL_FROM_NAME || SMTP_FROM_NAME || "PITSTOP Fast Service";
    return {
        nome,
        email
    };
}

function obterRemetentePadrao() {
    const remetente = obterRemetenteConfigurado();
    if (!remetente.email) return "";
    return remetente.nome ? `${remetente.nome} <${remetente.email}>` : remetente.email;
}

function brevoAtivado() {
    const remetente = obterRemetenteConfigurado();
    return Boolean(BREVO_API_KEY && remetente.email);
}

// Decide o provider final com base no .env e no que esta realmente configurado.
function obterProviderEmail() {
    if (EMAIL_PROVIDER === "brevo") return brevoAtivado() ? "brevo" : "none";
    if (EMAIL_PROVIDER === "smtp") return smtpAtivado() ? "smtp" : "none";
    if (brevoAtivado()) return "brevo";
    if (smtpAtivado()) return "smtp";
    return "none";
}

function obterEstadoEmail() {
    const remetente = obterRemetenteConfigurado();
    const provider = obterProviderEmail();
    return {
        ativo: provider !== "none",
        provider,
        fromEmail: remetente.email,
        fromName: remetente.nome
    };
}

// Helper minimo para POST JSON sem depender de fetch no runtime atual.
function pedidoJsonHttps(urlString, cabecalhos, payload) {
    return new Promise((resolve, reject) => {
        const url = new URL(urlString);
        const corpo = JSON.stringify(payload || {});

        const pedido = https.request({
            protocol: url.protocol,
            hostname: url.hostname,
            port: url.port || (url.protocol === "https:" ? 443 : 80),
            path: `${url.pathname}${url.search}`,
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(corpo),
                ...cabecalhos
            },
            timeout: 10000
        }, resposta => {
            let corpoResposta = "";

            resposta.setEncoding("utf8");
            resposta.on("data", pedaco => {
                corpoResposta += pedaco;
            });
            resposta.on("end", () => {
                let dadosResposta = null;
                try {
                    dadosResposta = corpoResposta ? JSON.parse(corpoResposta) : null;
                } catch {
                    dadosResposta = corpoResposta || null;
                }

                if (resposta.statusCode >= 200 && resposta.statusCode < 300) {
                    resolve({
                        statusCode: resposta.statusCode,
                        body: dadosResposta
                    });
                    return;
                }

                const erro = new Error(`HTTP ${resposta.statusCode}`);
                erro.statusCode = resposta.statusCode;
                erro.responseBody = dadosResposta;
                reject(erro);
            });
        });

        pedido.on("timeout", () => {
            pedido.destroy(new Error("connection_timeout"));
        });
        pedido.on("error", reject);
        pedido.write(corpo);
        pedido.end();
    });
}

async function enviarEmailBrevo({ para, assunto, texto, html }) {
    const remetente = obterRemetenteConfigurado();
    const destinatarios = Array.isArray(para) ? para : [para];
    const payload = {
        sender: {
            name: remetente.nome,
            email: remetente.email
        },
        to: destinatarios.filter(Boolean).map(emailDestino => ({ email: String(emailDestino).trim() })),
        subject: assunto
    };

    if (html) {
        payload.htmlContent = html;
    } else if (texto) {
        payload.textContent = texto;
    }

    if (!payload.to.length) {
        return { enviado: false, motivo: "destinatario_invalido" };
    }

    try {
        await pedidoJsonHttps("https://api.brevo.com/v3/smtp/email", {
            "accept": "application/json",
            "api-key": BREVO_API_KEY
        }, payload);
        return { enviado: true };
    } catch (erroBrevo) {
        const detalhe = erroBrevo?.responseBody
            ? JSON.stringify(erroBrevo.responseBody)
            : (erroBrevo?.message || erroBrevo);
        console.error("[EMAIL] Falha ao enviar email (Brevo):", detalhe);
        return { enviado: false, motivo: "erro_envio" };
    }
}

async function enviarEmail({ para, assunto, texto, html }) {
    const provider = obterProviderEmail();

    if (provider === "brevo") {
        return enviarEmailBrevo({ para, assunto, texto, html });
    }

    if (provider !== "smtp") {
        console.warn("[EMAIL] Nenhum provider de email configurado. Email nao enviado.");
        return {
            enviado: false,
            motivo: brevoAtivado() || smtpAtivado() ? "provider_invalido" : "email_nao_configurado"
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
    enviarEmail,
    obterEstadoEmail
};
