const express = require("express");
const router = express.Router();

const Cliente = require("../models/Cliente");
const Marcacao = require("../models/Marcacao");

// CRIAR MARCAÇÃO
router.post("/", async (req, res) => {
  try {
    const {
      nome,
      telefone,
      email,
      matricula,
      modelo,
      servico,
      data,
      hora,
      observacoes
    } = req.body;

    if (!nome || !telefone || !servico || !data || !hora) {
      return res.status(400).json({ erro: "Dados obrigatórios em falta" });
    }

    let cliente = await Cliente.findOne({ telefone });

    if (!cliente) {
      cliente = await Cliente.create({ nome, telefone, email });
    }

    const marcacao = await Marcacao.create({
      cliente: cliente._id,
      matricula,
      modelo,
      servico,
      data,
      hora,
      observacoes
    });

    res.status(201).json(marcacao);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao criar marcação" });
  }
});

// LISTAR TODAS AS MARCAÇÕES
router.get("/", async (req, res) => {
  const marcacoes = await Marcacao.find().populate("cliente");
  res.json(marcacoes);
});

// LISTAR MARCAÇÕES DE UM CLIENTE
router.get("/cliente/:telefone", async (req, res) => {
  const cliente = await Cliente.findOne({ telefone: req.params.telefone });

  if (!cliente) {
    return res.status(404).json({ erro: "Cliente não encontrado" });
  }

  const marcacoes = await Marcacao.find({ cliente: cliente._id });
  res.json(marcacoes);
});

module.exports = router;
