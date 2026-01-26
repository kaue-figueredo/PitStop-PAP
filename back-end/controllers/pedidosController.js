const Pedido = require("../models/Pedido");

module.exports = {
    async criar(req, res) {
        const pedido = await Pedido.create(req.body);
        res.json(pedido);
    },

    async listar(req, res) {
        const pedidos = await Pedido.find();
        res.json(pedidos);
    }
};
