const Moto = require("../models/Moto");

module.exports = {
    async minhas(req, res) {
        const { id } = req.query;
        const motos = await Moto.find({ clienteId: id });
        res.json(motos);
    },

    async adicionar(req, res) {
        const { clienteId, modelo, matricula, ano } = req.body;
        await Moto.create({ clienteId, modelo, matricula, ano });
        res.json({ msg: "Moto adicionada!" });
    }
};
