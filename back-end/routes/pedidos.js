// Rotas de pedidos (checkout).
const router = require("express").Router();
const ctrl = require("../controllers/pedidosController");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

// Lista pedidos (apenas administrador).
router.get("/", auth, admin, ctrl.listar);

// Lista pedidos do utilizador autenticado.
router.get("/minhas", auth, ctrl.listarMinhas);

// Cria pedido para utilizador autenticado.
router.post("/", auth, ctrl.criar);

module.exports = router;
