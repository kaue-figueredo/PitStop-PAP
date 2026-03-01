// Rotas de produtos da loja.
const router = require("express").Router();
const ctrl = require("../controllers/produtosController");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

// Lista produtos.
router.get("/", ctrl.listar);

// Cria produto.
router.post("/", auth, admin, ctrl.criar);

module.exports = router;
