// Carrega variaveis de ambiente do ficheiro .env.
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

function parseBoolean(valorOriginal, valorFallback = false) {
    if (valorOriginal === undefined || valorOriginal === null || valorOriginal === "") {
        return valorFallback;
    }

    const valorNormalizado = String(valorOriginal).trim().toLowerCase();
    if (["1", "true", "yes", "on", "sim"].includes(valorNormalizado)) return true;
    if (["0", "false", "no", "off", "nao", "não"].includes(valorNormalizado)) return false;
    return valorFallback;
}

// Config centralizada da aplicacao.
const CONFIG = {
    PORT: Number(process.env.PORT) || 3000,
    MONGO_URI: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oficina",
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
    ADMIN_EMAIL: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
    APP_BASE_URL: (process.env.APP_BASE_URL || "http://localhost:5500").trim(),
    AUTH_REQUIRE_EMAIL_VERIFIED: parseBoolean(process.env.AUTH_REQUIRE_EMAIL_VERIFIED, false),
    EMAIL_VERIFICATION_TOKEN_HOURS: Number(process.env.EMAIL_VERIFICATION_TOKEN_HOURS) || 24,
    PASSWORD_RESET_TOKEN_MINUTES: Number(process.env.PASSWORD_RESET_TOKEN_MINUTES) || 30,
    EMAIL_AUTOMATION_ENABLED: parseBoolean(process.env.EMAIL_AUTOMATION_ENABLED, true),
    EMAIL_REMINDER_WINDOW_HOURS: Number(process.env.EMAIL_REMINDER_WINDOW_HOURS) || 24,
    EMAIL_FEEDBACK_DELAY_HOURS: Number(process.env.EMAIL_FEEDBACK_DELAY_HOURS) || 2,
    EMAIL_AUTOMATION_INTERVAL_MINUTES: Number(process.env.EMAIL_AUTOMATION_INTERVAL_MINUTES) || 15,
    EMAIL_PROVIDER: (process.env.EMAIL_PROVIDER || "auto").trim().toLowerCase(),
    EMAIL_FROM_NAME: (process.env.EMAIL_FROM_NAME || "").trim(),
    EMAIL_FROM_EMAIL: (process.env.EMAIL_FROM_EMAIL || "").trim(),
    EMAIL_TEST_TO: (process.env.EMAIL_TEST_TO || "").trim(),
    BREVO_API_KEY: (process.env.BREVO_API_KEY || "").trim(),
    SMTP_HOST: (process.env.SMTP_HOST || "").trim(),
    SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
    SMTP_SECURE: parseBoolean(process.env.SMTP_SECURE, false),
    SMTP_USER: (process.env.SMTP_USER || "").trim(),
    SMTP_PASS: (process.env.SMTP_PASS || "").replace(/\s+/g, ""),
    SMTP_FROM_NAME: (process.env.SMTP_FROM_NAME || "PITSTOP Fast Service").trim(),
    SMTP_FROM_EMAIL: (process.env.SMTP_FROM_EMAIL || "").trim(),
    CLOUDINARY_CLOUD_NAME: (process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
    CLOUDINARY_API_KEY: (process.env.CLOUDINARY_API_KEY || "").trim(),
    CLOUDINARY_API_SECRET: (process.env.CLOUDINARY_API_SECRET || "").trim(),

    // Stripe (pagamento com cartao)
    STRIPE_SECRET_KEY: (process.env.STRIPE_SECRET_KEY || "").trim(),
    STRIPE_PUBLISHABLE_KEY: (process.env.STRIPE_PUBLISHABLE_KEY || "").trim(),
    STRIPE_WEBHOOK_SECRET: (process.env.STRIPE_WEBHOOK_SECRET || "").trim(),

    // Dados de pagamento manual (MB WAY e Transferencia)
    MBWAY_TELEFONE: (process.env.MBWAY_TELEFONE || "").trim(),
    IBAN_TRANSFERENCIA: (process.env.IBAN_TRANSFERENCIA || "").trim()
};

if (!CONFIG.JWT_SECRET) {
    throw new Error("[PITSTOP] JWT_SECRET nao definido no .env.");
}

module.exports = CONFIG;
