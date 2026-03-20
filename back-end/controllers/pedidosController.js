// Controller de pedidos (checkout de carrinho).
const Pedido = require("../models/Pedido");
const User = require("../models/User");
const { enviarConfirmacaoPedido } = require("../utils/notificacoesEmail");

// --- Helpers locais de normalizacao do payload vindo do checkout ---
function normalizarTexto(valorTexto) {
    return typeof valorTexto === "string" ? valorTexto.trim() : "";
}

function normalizarMetodoPagamento(valorMetodo) {
    const metodo = normalizarTexto(valorMetodo).toLowerCase();
    const metodosAceites = new Set(["balcao", "mbway", "cartao", "transferencia"]);
    if (metodo === "oficina") return "balcao";
    return metodosAceites.has(metodo) ? metodo : "balcao";
}

function normalizarTipoEntrega(valorTipoEntrega) {
    return normalizarTexto(valorTipoEntrega).toLowerCase() === "oficina" ? "oficina" : "morada";
}

function normalizarEnderecoPedido(enderecoBruto = {}, tipoEntrega = "morada") {
    if (tipoEntrega === "oficina") {
        return {
            morada: "",
            codigoPostal: "",
            localidade: ""
        };
    }

    return {
        morada: normalizarTexto(enderecoBruto?.morada),
        codigoPostal: normalizarTexto(enderecoBruto?.codigoPostal),
        localidade: normalizarTexto(enderecoBruto?.localidade)
    };
}

function normalizarItemPedido(itemBruto = {}) {
    const produtoId = normalizarTexto(itemBruto.produtoId || itemBruto.slug);
    const nome = normalizarTexto(itemBruto.nome || itemBruto.title) || "Servico";
    const quantidade = Math.max(1, Number(itemBruto.quantidade ?? itemBruto.qty ?? 1) || 1);
    const preco = Math.max(0, Number(itemBruto.preco ?? itemBruto.price ?? 0) || 0);

    return { produtoId, nome, quantidade, preco };
}

function normalizarItensPedido(itensBrutos) {
    if (!Array.isArray(itensBrutos)) return [];

    return itensBrutos
        .map(normalizarItemPedido)
        .filter(itemNormalizado => itemNormalizado.nome && itemNormalizado.quantidade > 0);
}

function calcularTotalItens(itensPedido) {
    return itensPedido.reduce((total, itemPedido) => {
        return total + itemPedido.preco * itemPedido.quantidade;
    }, 0);
}

async function enviarNotificacaoSegura(fnNotificacao, etiqueta) {
    try {
        return await fnNotificacao();
    } catch (erroNotificacao) {
        console.error(`[EMAIL] Falha na notificacao ${etiqueta}:`, erroNotificacao?.message || erroNotificacao);
        return { enviado: false, motivo: "erro_excecao" };
    }
}

// Endpoints do fluxo de checkout e historico de pedidos.
module.exports = {
    // Cria o pedido, valida entrega e envia a confirmacao por email.
    async criar(requisicaoHttp, respostaHttp) {
        try {
            if (!requisicaoHttp.userId) {
                return respostaHttp.status(401).json({ erro: "Utilizador nao autenticado." });
            }

            // Cria novo pedido com dados enviados pelo frontend.
            const itensPedido = normalizarItensPedido(requisicaoHttp.body?.itens);

            if (!itensPedido.length) {
                return respostaHttp.status(400).json({
                    erro: "Pedido invalido. Adicione pelo menos um item ao carrinho."
                });
            }

            const totalFinal = calcularTotalItens(itensPedido);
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
                itens: itensPedido,
                total: Number(totalFinal.toFixed(2)),
                metodoPagamento: normalizarMetodoPagamento(requisicaoHttp.body?.metodoPagamento),
                tipoEntrega,
                cliente: {
                    nome: normalizarTexto(requisicaoHttp.body?.cliente?.nome),
                    telefone: normalizarTexto(requisicaoHttp.body?.cliente?.telefone),
                    email: normalizarTexto(requisicaoHttp.body?.cliente?.email)
                },
                endereco: enderecoPedido,
                notas: normalizarTexto(requisicaoHttp.body?.notas)
            };

            const pedidoCriado = await Pedido.create(payloadPedido);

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
    async listar(requisicaoHttp, respostaHttp) {
        try {
            // Lista todos os pedidos guardados na base.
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
