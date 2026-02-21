// Rotas de marcacoes (agenda da oficina).
const express = require("express");
const router = express.Router();
const marcacoesController = require("../controllers/marcacoesController");
const auth = require("../middleware/auth");

// Cria nova marcacao (cliente autenticado).
router.post("/", auth, marcacoesController.criarMarcacao);

// Lista horarios livres para uma data/servico.
router.get("/disponibilidade", marcacoesController.getDisponibilidade);

// Resumo mensal de disponibilidade para colorir calendario.
router.get("/resumo-disponibilidade", marcacoesController.getResumoDisponibilidade);

// Lista marcacoes do cliente autenticado (futuras + historico).
router.get("/", auth, marcacoesController.getMarcacoesCliente);

// Cancela marcacao existente.
router.delete("/:id", auth, marcacoesController.cancelarMarcacao);

// Remarca data/hora de marcacao existente.
router.patch("/:id", auth, marcacoesController.remarcarMarcacao);

module.exports = router;
