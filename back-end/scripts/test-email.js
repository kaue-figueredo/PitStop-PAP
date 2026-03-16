const env = require("../config/env");
const { enviarEmail, obterEstadoEmail } = require("../utils/emailService");

async function main() {
    const estadoEmail = obterEstadoEmail();

    console.log("[EMAIL] Provider ativo:", estadoEmail.provider || "nenhum");
    console.log("[EMAIL] Remetente:", estadoEmail.fromEmail || "(nao definido)");

    if (!estadoEmail.ativo) {
        console.error("[EMAIL] Nenhum provider de email esta configurado.");
        process.exit(1);
    }

    if (!env.EMAIL_TEST_TO) {
        console.log("[EMAIL] Configuracao detetada.");
        console.log("[EMAIL] Para enviar um teste real, defina EMAIL_TEST_TO no ambiente.");
        return;
    }

    console.log("[EMAIL] A enviar email de teste para:", env.EMAIL_TEST_TO);
    const resultado = await enviarEmail({
        para: env.EMAIL_TEST_TO,
        assunto: "Teste de email - PITSTOP",
        texto: "Este e um email de teste enviado pela configuracao atual da PITSTOP.",
        html: "<p>Este e um email de teste enviado pela configuracao atual da <strong>PITSTOP</strong>.</p>"
    });

    if (!resultado?.enviado) {
        console.error("[EMAIL] Teste falhou:", resultado?.motivo || "erro_envio");
        process.exit(1);
    }

    console.log("[EMAIL] Teste enviado com sucesso.");
}

main().catch(erro => {
    console.error("[EMAIL] Teste falhou:");
    console.error(erro?.stack || erro);
    process.exit(1);
});
