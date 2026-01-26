const Servico = require("../models/Servico");

module.exports = {
    async listar(req, res) {
        const servicos = await Servico.find();
        res.json(servicos);
    },

    async criar(req, res) {
        const servico = await Servico.create(req.body);
        res.json(servico);
    }
};
