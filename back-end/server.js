// Servidor principal da API da aplicacao PITSTOP.
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const connectDB = require("./config/db");
const { PORT, APP_BASE_URL } = require("./config/env");
const { iniciarNotificacoesAgendadas } = require("./jobs/notificacoesAgendadas");

const app = express();

// --- Seguranca: cabecalhos HTTP ---
app.use(helmet());

// --- Seguranca: CORS restrito a origens conhecidas ---
const origensPermitidas = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:3000",
    APP_BASE_URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        // Permite pedidos sem origin (ex: Postman, mobile apps, servidor-para-servidor)
        if (!origin) return callback(null, true);
        if (origensPermitidas.includes(origin)) return callback(null, true);
        callback(new Error("CORS: origem nao permitida"));
    },
    credentials: true
}));

// --- Seguranca: rate limiting geral (100 pedidos/15min por IP) ---
app.use("/api/", rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { erro: "Demasiados pedidos. Tente novamente em 15 minutos." }
}));

// --- Seguranca: rate limiting restrito para autenticacao (20 tentativas/15min) ---
app.use("/api/auth/", rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { erro: "Demasiadas tentativas de autenticacao. Tente novamente em 15 minutos." }
}));

// Webhook da Stripe necessita do body em formato raw (Buffer).
// DEVE ficar antes do express.json() para nao consumir o stream primeiro.
app.use("/api/pagamento/webhook", express.raw({ type: "application/json" }));

// Middlewares globais.
app.use(express.json({ limit: "10kb" }));

// --- Seguranca: sanitizacao contra injeccao NoSQL ---
app.use(mongoSanitize());

// Liga a base de dados antes de expor rotas.
connectDB();
const motosRoutes = require("./routes/motos");

// Rotas da API.
app.use("/api/auth", require("./routes/auth"));
app.use("/api/produtos", require("./routes/Produtos"));
app.use("/api/servicos", require("./routes/servicos"));
app.use("/api/marcacoes", require("./routes/marcacoes1"));
app.use("/api/pedidos", require("./routes/pedidos"));
app.use("/api/pagamento", require("./routes/pagamento"));
app.use("/api/motos", motosRoutes);
app.use("/api/admin", require("./routes/admin"));

// Arranca servidor HTTP.
app.listen(PORT, () => {
    console.log(`Servidor ON | http://localhost:${PORT}`);
});

// Inicia tarefas agendadas de email (lembretes e feedback).
iniciarNotificacoesAgendadas();
