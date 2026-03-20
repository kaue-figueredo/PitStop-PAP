// Model de servicos da oficina.
const mongoose = require("mongoose");

const ServicoSchema = new mongoose.Schema({
    // Estrutura minima exibida no site e reutilizada nas marcacoes.
    nome: String,
    descricao: String,
    preco: Number,
    duracao: Number // em minutos
});

module.exports = mongoose.model("Servico", ServicoSchema);
