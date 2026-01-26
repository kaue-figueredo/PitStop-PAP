const express = require("express");
const router = express.Router();
const Servico = require("../models/Servico");

// Buscar todos os serviços
router.get("/", async (req, res) => {
  try {
    const servicos = await Servico.find();
    res.json(servicos);
  } catch (err) {
    res.status(500).json({ message: "Erro ao buscar serviços" });
  }
});

module.exports = router;
