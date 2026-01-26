const mongoose = require("mongoose");

const MarcacaoSchema = new mongoose.Schema({
    clienteId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    servicoId: { type: mongoose.Schema.Types.ObjectId, ref: "Servico", required: true },
    nome: String,
    telefone: String,
    email: String,
    matricula: String,
    modelo: String,
    data: String,   // yyyy-mm-dd
    hora: String,   // hh:mm
    notas: String,
    duracao: Number // minutos
});

module.exports = mongoose.model("Marcacao", MarcacaoSchema);
