const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Ligar ao MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/PITSTOP")
  .then(() => console.log("MongoDB ligado"))
  .catch(err => console.log("Erro MongoDB:", err));

// Rotas
app.use("/auth", require("./routes/rotasAutenticacao"));
app.use("/marcacoes", require("./routes/rotasMarcacoes"));

app.get("/", (req, res) => res.json({ message: "API PITSTOP ONLINE" }));

// Iniciar servidor
app.listen(3000, () =>
  console.log("Servidor a correr em http://localhost:3000")
);

