// Rotas publicas de produtos da loja.
const router = require("express").Router();
const ctrl = require("../controllers/produtosController");

// Lista publica do catalogo de pecas.
router.get("/", ctrl.listar);

module.exports = router;
