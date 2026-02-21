// Model de produtos para a loja.
const mongoose = require("mongoose");

const ProdutoSchema = new mongoose.Schema({
    nome: String,
    descricao: String,
    preco: Number,
    imagem: String,
    categoria: String,
    stock: Number
});

module.exports = mongoose.model("Produto", ProdutoSchema);
