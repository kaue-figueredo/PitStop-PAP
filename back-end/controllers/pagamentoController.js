// Controller de pagamentos — Stripe PaymentIntent e config publica.
const Stripe = require("stripe");
const mongoose = require("mongoose");
const CONFIG = require("../config/env");
const Produto = require("../models/Produto");
const Pedido = require("../models/Pedido");

// Devolve a chave publica da Stripe e dados de pagamento manual para o frontend.
// Nao expoe segredos — apenas informacao necessaria ao browser.
async function obterConfig(req, res) {
    return res.json({
        publishableKey: CONFIG.STRIPE_PUBLISHABLE_KEY || "",
        mbwayTelefone: CONFIG.MBWAY_TELEFONE || "",
        ibanTransferencia: CONFIG.IBAN_TRANSFERENCIA || ""
    });
}

// Cria um PaymentIntent na Stripe com os precos validados na base de dados.
// O frontend nunca envia precos — o backend consulta sempre o MongoDB.
async function criarIntencaoPagamento(req, res) {
    if (!CONFIG.STRIPE_SECRET_KEY) {
        return res.status(503).json({ erro: "Pagamento com cartao nao esta configurado." });
    }

    const stripeClient = Stripe(CONFIG.STRIPE_SECRET_KEY);

    try {
        const itensBrutos = req.body?.itens;

        if (!Array.isArray(itensBrutos) || !itensBrutos.length) {
            return res.status(400).json({ erro: "Lista de itens em falta." });
        }

        let totalCentimos = 0;

        for (const item of itensBrutos) {
            const produtoId = String(item.produtoId || "").trim();
            const quantidade = Math.max(1, Number(item.quantidade) || 1);

            if (!mongoose.Types.ObjectId.isValid(produtoId)) {
                return res.status(400).json({ erro: "ID de produto invalido." });
            }

            const produto = await Produto.findById(produtoId).select("nome preco emStock");

            if (!produto) {
                return res.status(400).json({ erro: "Produto nao encontrado." });
            }

            if (!produto.emStock) {
                return res.status(400).json({ erro: `"${produto.nome}" esta sem stock.` });
            }

            totalCentimos += Math.round(produto.preco * 100) * quantidade;
        }

        if (totalCentimos < 50) {
            return res.status(400).json({ erro: "O valor minimo para cartao e EUR 0.50." });
        }

        const paymentIntent = await stripeClient.paymentIntents.create({
            amount: totalCentimos,
            currency: "eur",
            payment_method_types: ["card"],
            metadata: {
                userId: String(req.userId),
                origem: "pitstop-carrinho"
            }
        });

        return res.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
            total: totalCentimos / 100
        });
    } catch (err) {
        console.error("[Stripe] Erro ao criar PaymentIntent:", err);
        return res.status(500).json({ erro: "Nao foi possivel iniciar o pagamento." });
    }
}

// Recebe eventos da Stripe via webhook e atualiza o estado do pedido.
// Requer o body em formato raw (Buffer) — ver server.js.
async function webhook(req, res) {
    if (!CONFIG.STRIPE_WEBHOOK_SECRET || !CONFIG.STRIPE_SECRET_KEY) {
        return res.json({ received: true, aviso: "Webhook nao configurado." });
    }

    const sig = req.headers["stripe-signature"];
    const stripeClient = Stripe(CONFIG.STRIPE_SECRET_KEY);
    let event;

    try {
        event = stripeClient.webhooks.constructEvent(
            req.body,
            sig,
            CONFIG.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error("[Stripe] Assinatura do webhook invalida:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
        if (event.type === "payment_intent.succeeded") {
            const pi = event.data.object;
            await Pedido.findOneAndUpdate(
                { stripePaymentIntentId: pi.id },
                { estadoPagamento: "pago" }
            );
            console.log(`[Stripe] Pedido pago via webhook: ${pi.id}`);
        }

        if (event.type === "payment_intent.payment_failed") {
            const pi = event.data.object;
            await Pedido.findOneAndUpdate(
                { stripePaymentIntentId: pi.id },
                { estadoPagamento: "falhou" }
            );
        }
    } catch (err) {
        console.error("[Stripe] Erro ao processar evento do webhook:", err);
    }

    return res.json({ received: true });
}

module.exports = { obterConfig, criarIntencaoPagamento, webhook };
