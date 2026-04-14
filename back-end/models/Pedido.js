// Model de pedidos realizados no carrinho.
const mongoose = require("mongoose");

const PedidoItemSchema = new mongoose.Schema(
    {
        produtoId: { type: String, trim: true },
        nome: { type: String, trim: true },
        quantidade: { type: Number, min: 1, default: 1 },
        preco: { type: Number, min: 0, default: 0 }
    },
    { _id: false }
);

const PedidoSchema = new mongoose.Schema({
    // Cliente associado ao pedido.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Lista de itens comprados.
    itens: { type: [PedidoItemSchema], default: [] },

    // Resumo financeiro do pedido.
    total: { type: Number, min: 0, default: 0 },
    metodoPagamento: {
        type: String,
        enum: ["balcao", "mbway", "cartao", "transferencia"],
        default: "balcao"
    },
    estadoPagamento: {
        type: String,
        enum: ["pendente", "pago", "falhou", "reembolsado"],
        default: "pendente"
    },
    stripePaymentIntentId: { type: String, default: "" },
    estado: { type: String, default: "pendente" },
    cliente: {
        nome: { type: String, trim: true, default: "" },
        telefone: { type: String, trim: true, default: "" },
        email: { type: String, trim: true, default: "" }
    },
    tipoEntrega: {
        type: String,
        enum: ["morada", "oficina"],
        default: "morada"
    },
    endereco: {
        morada: { type: String, trim: true, default: "" },
        codigoPostal: { type: String, trim: true, default: "" },
        localidade: { type: String, trim: true, default: "" }
    },
    notas: { type: String, trim: true, default: "" },
    confirmacaoEnviadaEm: Date,
    pagamentoConfirmadoEnviadoEm: Date,
    reciboEnviadoEm: Date,
    feedbackEnviadoEm: Date,
    pecasRecebidasNaOficinaEm: Date,
    avisoChegadaOficinaEnviadoEm: Date,
    data: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Pedido", PedidoSchema);
