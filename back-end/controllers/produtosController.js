// Controller de produtos (catalogo/loja).
const Produto = require("../models/Produto");

module.exports = {
    // Lista o catalogo publico, com filtro opcional por categoria.
    async listar(req, res) {
        try {
            // Permite filtrar por categoria sem precisar de outro endpoint.
            const filtro = {};
            if (req.query.categoria) filtro.categoria = req.query.categoria;
            const produtos = await Produto.find(filtro).sort({ destaque: -1, createdAt: -1 });
            return res.json(produtos);
        } catch (err) {
            return res.status(500).json({ erro: "Erro ao listar produtos." });
        }
    }
};
