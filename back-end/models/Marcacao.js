// Model de marcacoes da oficina.
const mongoose = require("mongoose");

const MarcacaoSchema = new mongoose.Schema({
    // Cliente que efetuou a marcacao.
    clienteId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Servico escolhido.
    servicoId: { type: mongoose.Schema.Types.ObjectId, ref: "Servico", required: true },

    // Dados de contacto registados no momento da marcacao.
    nome: String,
    telefone: String,
    email: String,
    matricula: String,
    modelo: String,

    // Dados de agenda em formato simples.
    data: String,   // yyyy-mm-dd
    hora: String,   // hh:mm
    notas: String,

    // Datas completas para calculo de conflitos por intervalo.
    inicio: Date,   // Data + hora combinadas
    fim: Date,      // Data + hora + duracao do servico

    // Referencia amigavel para cliente/oficina.
    referenceNumber: String,  // Ex: BOOK-2026-0042

    // Estado de vida da marcacao.
    status: {
        type: String,
        enum: ["pending", "confirmed", "cancelled"],
        default: "confirmed"
    },

    // Metodo de pagamento escolhido no checkout da marcacao.
    metodoPagamento: {
        type: String,
        enum: ["oficina", "mbway", "cartao", "transferencia"],
        default: "oficina"
    },
    // Valor cobrado no momento da marcacao (snapshot do servico).
    valorServico: {
        type: Number,
        min: 0,
        default: 0
    },
    estadoPagamento: {
        type: String,
        enum: ["pendente", "pago", "falhou"],
        default: "pendente"
    },
    confirmacaoEnviadaEm: Date,
    lembrete24hEnviadoEm: Date,
    feedbackEnviadoEm: Date,
    pagamentoConfirmadoEnviadoEm: Date,
    reciboEnviadoEm: Date,

    // Momento de criacao do registo.
    criadoEm: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Marcacao", MarcacaoSchema);
