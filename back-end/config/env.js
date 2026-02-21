// Carrega variaveis de ambiente do ficheiro .env.
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

// Config centralizada da aplicacao.
const CONFIG = {
    PORT: Number(process.env.PORT) || 3000,
    MONGO_URI: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oficina",
    JWT_SECRET: process.env.JWT_SECRET || "SEGREDO123",
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d"
};

if (!process.env.JWT_SECRET) {
    // Aviso para ambiente de desenvolvimento.
    console.warn("[PITSTOP] JWT_SECRET nao definido no .env. A usar valor padrao (apenas desenvolvimento).");
}

module.exports = CONFIG;
