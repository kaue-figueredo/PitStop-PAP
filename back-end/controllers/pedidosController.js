// Controller de pedidos (checkout de carrinho).
const mongoose = require("mongoose");
const Stripe = require("stripe");
const Pedido = require("../models/Pedido");
const Produto = require("../models/Produto");
const User = require("../models/User");
const CONFIG = require("../config/env");
const { enviarConfirmacaoPedido } = require("../utils/notificacoesEmail");

// --- Helpers locais de normalizacao do payload vindo do checkout ---
function normalizarTexto(valorTexto) {
    return typeof valorTexto === "string" ? valorTexto.trim() : "";
}

function normalizarMetodoPagamento(valorMetodo) {
    const metodo = normalizarTexto(valorMetodo).toLowerCase();
    const metodosAceites = new Set(["balcao", "mbway", "cartao", "transferencia", "qrcode"]);
    if (metodo === "oficina") return "balcao";
    return metodosAceites.has(metodo) ? metodo : "balcao";
}

function normalizarTipoEntrega(valorTipoEntrega) {
    return normalizarTexto(valorTipoEntrega).toLowerCase() === "oficina" ? "oficina" : "morada";
}

function normalizarEnderecoPedido(enderecoBruto = {}, tipoEntrega = "morada") {
    if (tipoEntrega === "oficina") {
        return { morada: "", codigoPostal: "", localidade: "" };
    }

    return {
        morada: normalizarTexto(enderecoBruto?.morada),
        codigoPostal: normalizarTexto(enderecoBruto?.codigoPostal),
        localidade: normalizarTexto(enderecoBruto?.localidade)
    };
}

function calcularTotalItens(itensPedido) {
    return itensPedido.reduce((total, item) => total + item.preco * item.quantidade, 0);
}

async function enviarNotificacaoSegura(fnNotificacao, etiqueta) {
    try {
        return await fnNotificacao();
    } catch (erroNotificacao) {
        console.error(`[EMAIL] Falha na notificacao ${etiqueta}:`, erroNotificacao?.message || erroNotificacao);
        return { enviado: false, motivo: "erro_excecao" };
    }
}

// Valida cada item contra a base de dados: verifica existencia, stock e usa
// o preco real do MongoDB — o preco enviado pelo frontend e sempre ignorado.
async function validarItensContraDB(itensBrutos) {
    if (!Array.isArray(itensBrutos) || !itensBrutos.length) {
        return { erro: "Adicione pelo menos um item ao carrinho.", itens: null };
    }

    const itensValidados = [];

    for (const itemBruto of itensBrutos) {
        const produtoId = normalizarTexto(itemBruto.produtoId || itemBruto.slug);
        const quantidade = Math.max(1, Number(itemBruto.quantidade ?? itemBruto.qty ?? 1) || 1);

        if (!produtoId || !mongoose.Types.ObjectId.isValid(produtoId)) {
            return { erro: "ID de produto invalido no carrinho.", itens: null };
        }

        const produto = await Produto.findById(produtoId).select("nome preco emStock stock");

        if (!produto) {
            return { erro: "Um dos produtos do carrinho ja nao existe.", itens: null };
        }

        if (!produto.emStock || produto.stock === 0) {
            return { erro: `"${produto.nome}" esta atualmente sem stock.`, itens: null };
        }

        // Verifica se ha unidades suficientes para a quantidade pedida.
        if (produto.stock < quantidade) {
            return {
                erro: `Stock insuficiente para "${produto.nome}" (disponivel: ${produto.stock}).`,
                itens: null
            };
        }

        itensValidados.push({
            produtoId,
            nome: produto.nome,
            quantidade,
            preco: produto.preco
        });
    }

    return { erro: null, itens: itensValidados };
}

// Para pedidos com cartao, verifica junto da Stripe se o pagamento foi confirmado
// e se o valor cobrado corresponde ao total calculado na base de dados.
async function verificarPagamentoStripe(stripePaymentIntentId, totalEsperado) {
    if (!CONFIG.STRIPE_SECRET_KEY) {
        return { erro: "Pagamento por cartao nao esta configurado no servidor." };
    }

    const stripeId = normalizarTexto(stripePaymentIntentId);
    if (!stripeId) {
        return { erro: "ID de pagamento por cartao em falta." };
    }

    const stripeClient = Stripe(CONFIG.STRIPE_SECRET_KEY);
    let paymentIntent;

    try {
        paymentIntent = await stripeClient.paymentIntents.retrieve(stripeId);
    } catch (erroStripe) {
        console.error("[Stripe] Erro ao verificar PaymentIntent:", erroStripe);
        return { erro: "Nao foi possivel verificar o pagamento junto da Stripe." };
    }

    if (paymentIntent.status !== "succeeded") {
        return { erro: "O pagamento por cartao nao foi confirmado. Tente novamente." };
    }

    // Verifica se o valor cobrado corresponde ao total do pedido (tolerancia de 1 centimo).
    const totalEsperadoCentimos = Math.round(totalEsperado * 100);
    if (Math.abs(paymentIntent.amount - totalEsperadoCentimos) > 1) {
        console.error(`[Stripe] Discrepancia de valor: cobrado=${paymentIntent.amount}, esperado=${totalEsperadoCentimos}`);
        return { erro: "O valor cobrado nao corresponde ao total do pedido." };
    }

    return { erro: null };
}

// Endpoints do fluxo de checkout e historico de pedidos.
module.exports = {
    // Cria o pedido, valida entrega e envia a confirmacao por email.
    async criar(requisicaoHttp, respostaHttp) {
        try {
            if (!requisicaoHttp.userId) {
                return respostaHttp.status(401).json({ erro: "Utilizador nao autenticado." });
            }

            // Valida itens contra a base de dados — precos do frontend sao ignorados.
            const { erro: erroItens, itens: itensValidados } = await validarItensContraDB(
                requisicaoHttp.body?.itens
            );

            if (erroItens) {
                return respostaHttp.status(400).json({ erro: erroItens });
            }

            const totalFinal = calcularTotalItens(itensValidados);
            const metodoPagamento = normalizarMetodoPagamento(requisicaoHttp.body?.metodoPagamento);

            // Para pagamentos com cartao, verifica o PaymentIntent junto da Stripe.
            if (metodoPagamento === "cartao") {
                const { erro: erroStripe } = await verificarPagamentoStripe(
                    requisicaoHttp.body?.stripePaymentIntentId,
                    totalFinal
                );

                if (erroStripe) {
                    return respostaHttp.status(400).json({ erro: erroStripe });
                }
            }

            const tipoEntrega = normalizarTipoEntrega(requisicaoHttp.body?.tipoEntrega);
            const enderecoPedido = normalizarEnderecoPedido(requisicaoHttp.body?.endereco, tipoEntrega);

            if (tipoEntrega === "morada") {
                if (!enderecoPedido.morada || !enderecoPedido.codigoPostal || !enderecoPedido.localidade) {
                    return respostaHttp.status(400).json({
                        erro: "Indique a morada completa para entrega do pedido."
                    });
                }
            }

            const payloadPedido = {
                userId: requisicaoHttp.userId,
                itens: itensValidados,
                total: Number(totalFinal.toFixed(2)),
                metodoPagamento,
                tipoEntrega,
                cliente: {
                    nome: normalizarTexto(requisicaoHttp.body?.cliente?.nome),
                    telefone: normalizarTexto(requisicaoHttp.body?.cliente?.telefone),
                    email: normalizarTexto(requisicaoHttp.body?.cliente?.email)
                },
                endereco: enderecoPedido,
                notas: normalizarTexto(requisicaoHttp.body?.notas)
            };

            // Pagamentos por cartao ficam logo marcados como pagos (confirmados pela Stripe).
            if (metodoPagamento === "cartao") {
                payloadPedido.stripePaymentIntentId = normalizarTexto(requisicaoHttp.body?.stripePaymentIntentId);
                payloadPedido.estadoPagamento = "pago";
            }

            const pedidoCriado = await Pedido.create(payloadPedido);

            // Decrementar stock dos produtos encomendados.
            // Apenas atua quando o produto tem stock configurado (stock > 0).
            for (const item of itensValidados) {
                const produtoAtualizado = await Produto.findByIdAndUpdate(
                    item.produtoId,
                    { $inc: { stock: -item.quantidade } },
                    { new: true }
                ).select("stock");

                if (produtoAtualizado && produtoAtualizado.stock <= 0) {
                    await Produto.updateOne({ _id: item.produtoId }, { stock: 0, emStock: false });
                }
            }

            const utilizador = await User.findById(requisicaoHttp.userId).select("nome email");
            const emailDestino = normalizarTexto(pedidoCriado?.cliente?.email) || normalizarTexto(utilizador?.email);
            const nomeCliente = normalizarTexto(pedidoCriado?.cliente?.nome) || normalizarTexto(utilizador?.nome);

            const resultadoEmail = await enviarNotificacaoSegura(
                () => enviarConfirmacaoPedido({
                    para: emailDestino,
                    nome: nomeCliente,
                    idPedido: pedidoCriado._id,
                    itens: pedidoCriado.itens,
                    total: pedidoCriado.total,
                    metodoPagamento: pedidoCriado.metodoPagamento,
                    tipoEntrega: pedidoCriado.tipoEntrega,
                    cliente: pedidoCriado.cliente,
                    endereco: pedidoCriado.endereco,
                    notas: pedidoCriado.notas
                }),
                "confirmacao_pedido"
            );

            if (resultadoEmail?.enviado) {
                pedidoCriado.confirmacaoEnviadaEm = new Date();
                await pedidoCriado.save();
            }

            return respostaHttp.status(201).json({
                ...pedidoCriado.toObject(),
                emailConfirmacao: {
                    enviado: Boolean(resultadoEmail?.enviado),
                    motivo: resultadoEmail?.motivo || ""
                }
            });
        } catch (erroCriarPedido) {
            console.error("Erro ao criar pedido:", erroCriarPedido);
            return respostaHttp.status(500).json({
                erro: "Nao foi possivel criar o pedido neste momento."
            });
        }
    },

    // Lista apenas os pedidos do utilizador autenticado.
    async listarMinhas(requisicaoHttp, respostaHttp) {
        try {
            if (!requisicaoHttp.userId) {
                return respostaHttp.status(401).json({ erro: "Utilizador nao autenticado." });
            }

            const listaPedidos = await Pedido.find({ userId: requisicaoHttp.userId }).sort({ data: -1 });
            return respostaHttp.json(listaPedidos);
        } catch (erroListarPedidosCliente) {
            console.error("Erro ao listar pedidos do cliente:", erroListarPedidosCliente);
            return respostaHttp.status(500).json({
                erro: "Nao foi possivel carregar o historico de compras."
            });
        }
    },

    // Lista todos os pedidos para consulta administrativa.
    async listar(_req, respostaHttp) {
        try {
            const listaPedidos = await Pedido.find().sort({ data: -1 });
            return respostaHttp.json(listaPedidos);
        } catch (erroListarPedidos) {
            console.error("Erro ao listar pedidos:", erroListarPedidos);
            return respostaHttp.status(500).json({
                erro: "Nao foi possivel carregar os pedidos."
            });
        }
    }
};
