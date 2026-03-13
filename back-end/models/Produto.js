// Model de produtos para a loja.
const mongoose = require("mongoose");

const CATEGORIAS_VALIDAS = ["Travões", "Motor", "Suspensão", "Elétrica", "Carroçaria", "Outros"];

const ProdutoSchema = new mongoose.Schema({
    nome:            { type: String, required: true, trim: true },
    descricao:       { type: String, default: "" },
    categoria:       { type: String, enum: CATEGORIAS_VALIDAS, required: true },
    preco:           { type: Number, required: true, min: 0 },
    compatibilidade: { type: String, default: "" },
    referencia:      { type: String, default: "" },
    imagem:          { type: String, default: "" },
    emStock:         { type: Boolean, default: true },
    destaque:        { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model("Produto", ProdutoSchema);
