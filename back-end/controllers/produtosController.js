const Produto = require("../models/Produto");

module.exports = {
    async listar(req, res) {
        const produtos = await Produto.find();
        res.json(produtos);
    },

    async criar(req, res) {
        const produto = await Produto.create(req.body);
        res.json(produto);
    }
};
