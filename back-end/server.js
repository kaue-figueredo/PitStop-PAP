const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();
app.use(cors());
app.use(express.json());

connectDB();
const motosRoutes = require("./routes/motos");
// rotas
app.use("/api/auth", require("./routes/auth"));
app.use("/api/produtos", require("./routes/produtos"));
app.use("/api/servicos", require("./routes/servicos"));
app.use("/api/marcacoes", require("./routes/marcacoes1"));
app.use("/api/pedidos", require("./routes/pedidos"));
app.use("/api/motos", motosRoutes);

app.listen(3000, () => console.log("🚀 Servidor ON | http://localhost:3000"));
