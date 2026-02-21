// Ligacao MongoDB da aplicacao.
const mongoose = require("mongoose");
const { MONGO_URI } = require("./env");

async function connectDB() {
    try {
        // Abre conexao com a base definida no .env.
        await mongoose.connect(MONGO_URI);
        console.log("MongoDB ligado com sucesso");
    } catch (erroConexao) {
        // Interrompe arranque caso a base nao esteja acessivel.
        console.error("Erro ao ligar a base de dados:", erroConexao);
        process.exit(1);
    }
}

module.exports = connectDB;
