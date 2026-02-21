// Controller de pedidos (checkout de carrinho).
const Pedido = require("../models/Pedido");

module.exports = {
    async criar(requisicaoHttp, respostaHttp) {
        // Cria novo pedido com dados enviados pelo frontend.
        const pedidoCriado = await Pedido.create(requisicaoHttp.body);
        return respostaHttp.json(pedidoCriado);
    },

    async listar(requisicaoHttp, respostaHttp) {
        // Lista todos os pedidos guardados na base.
        const listaPedidos = await Pedido.find();
        return respostaHttp.json(listaPedidos);
    }
};
