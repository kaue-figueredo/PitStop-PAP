const nodemailer = require("nodemailer");
const env = require("../config/env");

async function main() {
    const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000
    });

    console.log("[EMAIL] A validar ligacao SMTP...");
    await transporter.verify();
    console.log("[EMAIL] SMTP OK.");
}

main().catch(erro => {
    console.error("[EMAIL] SMTP falhou:");
    console.error(erro?.stack || erro);
    process.exit(1);
});
