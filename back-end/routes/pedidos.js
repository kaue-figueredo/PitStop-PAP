// Rotas de pedidos (checkout).
const router = require("express").Router();
const ctrl = require("../controllers/pedidosController");

// Lista pedidos.
router.get("/", ctrl.listar);

// Cria pedido.
router.post("/", ctrl.criar);

module.exports = router;
