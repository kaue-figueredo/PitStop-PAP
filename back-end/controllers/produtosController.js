// Controller de produtos (catalogo/loja).
const Produto = require("../models/Produto");

module.exports = {
    async listar(req, res) {
        try {
            const filtro = {};
            if (req.query.categoria) filtro.categoria = req.query.categoria;
            const produtos = await Produto.find(filtro).sort({ destaque: -1, createdAt: -1 });
            return res.json(produtos);
        } catch (err) {
            return res.status(500).json({ erro: "Erro ao listar produtos." });
        }
    }
};
