const express = require("express");
const router = express.Router();
const marcacoesController = require("../controllers/marcacoesController");

// Criar marcação
router.post("/", marcacoesController.criarMarcacao);

// Obter horários disponíveis
router.get("/disponibilidade", marcacoesController.getDisponibilidade);

router.get("/", marcacoesController.getMarcacoesCliente); 
module.exports = router;
