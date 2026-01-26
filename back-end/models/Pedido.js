const mongoose = require("mongoose");

const PedidoSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    itens: [
        {
            produtoId: String,
            nome: String,
            quantidade: Number,
            preco: Number
        }
    ],
    total: Number,
    metodoPagamento: String,
    estado: { type: String, default: "pendente" },
    data: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Pedido", PedidoSchema);
