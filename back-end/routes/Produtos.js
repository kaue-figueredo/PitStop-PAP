// Rotas de produtos da loja.
const router = require("express").Router();
const ctrl = require("../controllers/produtosController");

// Lista produtos.
router.get("/", ctrl.listar);

// Cria produto.
router.post("/", ctrl.criar);

module.exports = router;
