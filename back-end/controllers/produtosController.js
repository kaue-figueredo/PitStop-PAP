// Controller de produtos (catalogo/loja).
const Produto = require("../models/Produto");

module.exports = {
    async listar(requisicaoHttp, respostaHttp) {
        // Devolve todos os produtos disponiveis.
        const listaProdutos = await Produto.find();
        return respostaHttp.json(listaProdutos);
    },

    async criar(requisicaoHttp, respostaHttp) {
        // Cria novo produto no catalogo.
        const produtoCriado = await Produto.create(requisicaoHttp.body);
        return respostaHttp.json(produtoCriado);
    }
};
