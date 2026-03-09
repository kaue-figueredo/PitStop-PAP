// Servidor principal da API da aplicacao PITSTOP.
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { PORT } = require("./config/env");
const { iniciarNotificacoesAgendadas } = require("./jobs/notificacoesAgendadas");

const app = express();

// Middlewares globais.
app.use(cors());
app.use(express.json());

// Liga a base de dados antes de expor rotas.
connectDB();
const motosRoutes = require("./routes/motos");

// Rotas da API.
app.use("/api/auth", require("./routes/auth"));
app.use("/api/produtos", require("./routes/Produtos"));
app.use("/api/servicos", require("./routes/servicos"));
app.use("/api/marcacoes", require("./routes/marcacoes1"));
app.use("/api/pedidos", require("./routes/pedidos"));
app.use("/api/motos", motosRoutes);
app.use("/api/admin", require("./routes/admin"));

// Arranca servidor HTTP.
app.listen(PORT, () => {
    console.log(`Servidor ON | http://localhost:${PORT}`);
});

// Inicia tarefas agendadas de email (lembretes e feedback).
iniciarNotificacoesAgendadas();
