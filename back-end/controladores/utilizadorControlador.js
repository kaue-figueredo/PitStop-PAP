const Utilizador = require("../modelos/Utilizador");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "DEV_SECRET_SUPER_INSEGURO";

exports.registar = async (req, res) => {
  try {
    const { nome, email, password } = req.body;

    if (!nome || !email || !password)
      return res.status(400).json({ message: "Preenche todos os campos." });

    const existe = await Utilizador.findOne({ email });
    if (existe)
      return res.status(400).json({ message: "Email já está registado." });

    const passwordHash = await bcrypt.hash(password, 10);

    const utilizador = await Utilizador.create({ nome, email, passwordHash });

    res.status(201).json({
      message: "Conta criada com sucesso.",
      utilizador: {
        id: utilizador._id,
        nome: utilizador.nome,
        email: utilizador.email
      }
    });

  } catch (err) {
    res.status(500).json({ message: "Erro interno.", detalhe: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const utilizador = await Utilizador.findOne({ email });
    if (!utilizador)
      return res.status(400).json({ message: "Credenciais inválidas." });

    const ok = await bcrypt.compare(password, utilizador.passwordHash);
    if (!ok)
      return res.status(400).json({ message: "Credenciais inválidas." });

    const token = jwt.sign({ sub: utilizador._id }, JWT_SECRET, {
      expiresIn: "2h"
    });

    res.json({
      message: "Login efetuado.",
      utilizador: {
        id: utilizador._id,
        nome: utilizador.nome,
        email: utilizador.email
      },
      token
    });

  } catch (err) {
    res.status(500).json({ message: "Erro interno." });
  }
};

exports.eu = async (req, res) => {
  const utilizador = await Utilizador.findById(req.userId).select("-passwordHash");
  res.json(utilizador);
};
