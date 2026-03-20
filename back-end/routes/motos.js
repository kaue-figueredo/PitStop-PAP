// Rotas de motos do cliente.
const express = require("express");
const router = express.Router();
const motoController = require("../controllers/motoController");
const auth = require("../middleware/auth");

// Lista motos associadas ao cliente logado para preencher a area de conta.
router.get("/minhas", auth, motoController.minhas);

// Adiciona nova moto a conta do cliente.
router.post("/adicionar", auth, motoController.adicionar);

module.exports = router;
