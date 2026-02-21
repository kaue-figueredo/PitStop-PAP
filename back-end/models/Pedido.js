// Model de pedidos realizados no carrinho.
const mongoose = require("mongoose");

const PedidoSchema = new mongoose.Schema({
    // Cliente associado ao pedido.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Lista de itens comprados.
    itens: [
        {
            produtoId: String,
            nome: String,
            quantidade: Number,
            preco: Number
        }
    ],

    // Resumo financeiro do pedido.
    total: Number,
    metodoPagamento: String,
    estado: { type: String, default: "pendente" },
    data: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Pedido", PedidoSchema);
