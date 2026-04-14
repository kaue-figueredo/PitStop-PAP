// Rotas de pagamento — config publica, PaymentIntent e webhook Stripe.
const router = require("express").Router();
const ctrl = require("../controllers/pagamentoController");
const auth = require("../middleware/auth");

// Config publica (chave Stripe, MB WAY, IBAN) — sem autenticacao.
router.get("/config", ctrl.obterConfig);

// Cria PaymentIntent com precos validados na DB — requer sessao.
router.post("/criar-intencao", auth, ctrl.criarIntencaoPagamento);

// Webhook da Stripe — body raw aplicado em server.js antes do express.json().
router.post("/webhook", ctrl.webhook);

module.exports = router;
