// Rotas de servicos da oficina.
const express = require("express");
const router = express.Router();
const Servico = require("../models/Servico");

// Endpoint publico para listar todos os servicos disponiveis.
router.get("/", async (requisicaoHttp, respostaHttp) => {
  try {
    const listaServicos = await Servico.find();
    return respostaHttp.json(listaServicos);
  } catch (erroServicos) {
    return respostaHttp.status(500).json({ message: "Erro ao buscar servicos" });
  }
});

module.exports = router;
