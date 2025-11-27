const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

// ------------------ CONFIG BÁSICA ------------------
app.use(cors());
app.use(express.json());

// NÃO uses esta secret em produção
const JWT_SECRET = process.env.JWT_SECRET || "DEV_SECRET_SUPER_INSEGURO";

// ------------------ LIGAÇÃO AO MONGO ------------------
mongoose
  .connect("mongodb://127.0.0.1:27017/PITSTOP", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() =>
    console.log("✅ MongoDB conectado em mongodb://127.0.0.1:27017/PITSTOP")
  )
  .catch((err) => {
    console.error("❌ Erro ao conectar ao MongoDB:", err.message);
  });


// ------------------ MODELO USER ------------------
const userSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

// ------------------ ROTAS ------------------
app.get("/", (req, res) => {
  res.json({ message: "API PITSTOP OK" });
});

// REGISTO: POST /register
app.post("/register", async (req, res) => {
  try {
    const { nome, email, password } = req.body;

    if (!nome || !email || !password) {
      return res
        .status(400)
        .json({ message: "Preenche todos os campos." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Já existe uma conta com esse email." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({ nome, email, passwordHash });

    console.log("✅ User criado na BD:", user);

    return res.status(201).json({
      message: "Conta criada com sucesso.",
      user: {
        id: user._id,
        nome: user.nome,
        email: user.email,
      },
    });
  }  
  catch (err) {
    console.error("Erro em /register:", err);

    // caso clássico: email duplicado (erro 11000)
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "Já existe uma conta com esse email (erro 11000)." });
    }

    // TEMPORÁRIO: enviar o detalhe para aparecer na página
    return res.status(500).json({
      message: "Erro interno ao criar conta.",
      detalhe: err.message,
    });
  }
});


// LOGIN: POST /login
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email e password são obrigatórios." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Credenciais inválidas." });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: "Credenciais inválidas." });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), email: user.email },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.json({
      message: "Login efetuado com sucesso.",
      user: {
        id: user._id,
        nome: user.nome,
        email: user.email,
      },
      token,
    });
  } catch (err) {
    console.error("Erro em /login:", err);
    return res
      .status(500)
      .json({ message: "Erro interno ao fazer login." });
  }
});

// ------------------ INICIAR SERVIDOR ------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 API a correr em http://localhost:${PORT}`);
});
