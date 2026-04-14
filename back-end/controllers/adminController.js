// Controller da area administrativa.
const User = require("../models/User");
const Servico = require("../models/Servico");
const Produto = require("../models/Produto");
const Marcacao = require("../models/Marcacao");
const Pedido = require("../models/Pedido");
const {
    enviarAtualizacaoMarcacao,
    enviarPagamentoMarcacao,
    enviarReciboMarcacao,
    enviarPecasChegaramOficina,
    enviarPagamentoPedido,
    enviarReciboPedido,
    enviarPedidoFeedback,
    enviarCancelamentoPedido
} = require("../utils/notificacoesEmail");

const STATUS_MARCACAO_VALIDOS = new Set(["pending", "confirmed", "cancelled"]);
const STATUS_PAGAMENTO_VALIDOS = new Set(["pendente", "pago", "falhou"]);
const STATUS_PEDIDO_VALIDOS = new Set(["pendente", "em_processamento", "concluido", "cancelado"]);

// --- Helpers locais de normalizacao, limites e destinatarios de notificacao ---
function limparTexto(valorOriginal) {
    return typeof valorOriginal === "string" ? valorOriginal.trim() : "";
}

function normalizarNumero(valorOriginal) {
    const numero = Number(valorOriginal);
    return Number.isFinite(numero) ? numero : NaN;
}

function inicioDoDia(dataRef = new Date()) {
    const data = new Date(dataRef);
    data.setHours(0, 0, 0, 0);
    return data;
}

function fimDoDia(dataRef = new Date()) {
    const data = new Date(dataRef);
    data.setHours(23, 59, 59, 999);
    return data;
}

function obterLimiteConsulta(req) {
    const limiteNumero = Number(req.query?.limite);
    if (!Number.isFinite(limiteNumero)) return 40;
    return Math.min(Math.max(Math.floor(limiteNumero), 1), 200);
}

function validarStatusMarcacao(statusMarcacao) {
    const status = limparTexto(statusMarcacao).toLowerCase();
    return STATUS_MARCACAO_VALIDOS.has(status) ? status : "";
}

function validarStatusPagamento(statusPagamento) {
    const status = limparTexto(statusPagamento).toLowerCase();
    return STATUS_PAGAMENTO_VALIDOS.has(status) ? status : "";
}

function validarStatusPedido(statusPedido) {
    const status = limparTexto(statusPedido).toLowerCase();
    return STATUS_PEDIDO_VALIDOS.has(status) ? status : "";
}

function normalizarBooleano(valorOriginal) {
    if (typeof valorOriginal === "boolean") return valorOriginal;
    const valorTexto = limparTexto(valorOriginal).toLowerCase();
    return valorTexto === "true" || valorTexto === "1" || valorTexto === "sim";
}

function normalizarServicoPayload(payloadBruto = {}) {
    const nome = limparTexto(payloadBruto.nome);
    const descricao = limparTexto(payloadBruto.descricao);
    const preco = normalizarNumero(payloadBruto.preco);
    const duracao = normalizarNumero(payloadBruto.duracao);

    if (!nome) return { erro: "Nome do servico e obrigatorio." };
    if (!Number.isFinite(preco) || preco < 0) return { erro: "Preco invalido." };
    if (!Number.isFinite(duracao) || duracao <= 0) return { erro: "Duracao invalida." };

    return {
        dados: {
            nome,
            descricao,
            preco: Number(preco.toFixed(2)),
            duracao: Math.round(duracao)
        }
    };
}

function obterEmailMarcacao(marcacao) {
    const emailMarcacao = limparTexto(marcacao?.email);
    if (emailMarcacao) return emailMarcacao;
    return limparTexto(marcacao?.clienteId?.email);
}

function obterNomeMarcacao(marcacao) {
    const nomeMarcacao = limparTexto(marcacao?.nome);
    if (nomeMarcacao) return nomeMarcacao;
    return limparTexto(marcacao?.clienteId?.nome) || "cliente";
}

function obterEmailPedido(pedido) {
    const emailCliente = limparTexto(pedido?.cliente?.email);
    if (emailCliente) return emailCliente;
    return limparTexto(pedido?.userId?.email);
}

function obterNomePedido(pedido) {
    const nomeCliente = limparTexto(pedido?.cliente?.nome);
    if (nomeCliente) return nomeCliente;
    return limparTexto(pedido?.userId?.nome) || "cliente";
}

async function enviarNotificacaoSegura(fnNotificacao, etiqueta) {
    try {
        return await fnNotificacao();
    } catch (erroNotificacao) {
        console.error(`[EMAIL] Falha na notificacao ${etiqueta}:`, erroNotificacao?.message || erroNotificacao);
        return { enviado: false, motivo: "erro_excecao" };
    }
}

// Endpoints do painel administrativo usados pelo backoffice.
module.exports = {
    // Consolida indicadores principais do dashboard administrativo.
    async resumo(req, res) {
        try {
            const hojeInicio = inicioDoDia();
            const hojeFim = fimDoDia();

            const [
                totalUtilizadores,
                totalServicos,
                totalMarcacoesHoje,
                marcacoesPendentesPagamento,
                pedidosPendentes,
                receitaPedidosPagos,
                receitaMarcacoesPagas
            ] = await Promise.all([
                User.countDocuments(),
                Servico.countDocuments(),
                Marcacao.countDocuments({
                    inicio: { $gte: hojeInicio, $lte: hojeFim },
                    status: { $ne: "cancelled" }
                }),
                Marcacao.countDocuments({
                    status: { $ne: "cancelled" },
                    estadoPagamento: "pendente"
                }),
                Pedido.countDocuments({ estado: { $in: ["pendente", "em_processamento"] } }),
                Pedido.aggregate([
                    { $match: { estadoPagamento: "pago" } },
                    { $group: { _id: null, total: { $sum: "$total" } } }
                ]),
                Marcacao.aggregate([
                    { $match: { estadoPagamento: "pago", status: { $ne: "cancelled" } } },
                    {
                        $lookup: {
                            from: "servicos",
                            localField: "servicoId",
                            foreignField: "_id",
                            as: "servicoRef"
                        }
                    },
                    {
                        $addFields: {
                            valorServicoNormalizado: {
                                $convert: {
                                    input: "$valorServico",
                                    to: "double",
                                    onError: 0,
                                    onNull: 0
                                }
                            },
                            precoServicoNormalizado: {
                                $convert: {
                                    input: { $arrayElemAt: ["$servicoRef.preco", 0] },
                                    to: "double",
                                    onError: 0,
                                    onNull: 0
                                }
                            }
                        }
                    },
                    {
                        $addFields: {
                            valorReceita: {
                                $cond: [
                                    { $gt: ["$valorServicoNormalizado", 0] },
                                    "$valorServicoNormalizado",
                                    "$precoServicoNormalizado"
                                ]
                            }
                        }
                    },
                    { $group: { _id: null, total: { $sum: { $ifNull: ["$valorReceita", 0] } } } }
                ])
            ]);

            const totalReceitaPedidos = Number(receitaPedidosPagos?.[0]?.total || 0);
            const totalReceitaMarcacoes = Number(receitaMarcacoesPagas?.[0]?.total || 0);
            const receitaTotal = totalReceitaPedidos + totalReceitaMarcacoes;

            return res.json({
                totalUtilizadores,
                totalServicos,
                totalMarcacoesHoje,
                marcacoesPendentesPagamento,
                pedidosPendentes,
                receitaTotal,
                receitaPedidos: totalReceitaPedidos,
                receitaMarcacoes: totalReceitaMarcacoes
            });
        } catch (erroResumoAdmin) {
            console.error("Erro ao obter resumo admin:", erroResumoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel carregar o resumo administrativo." });
        }
    },

    // Lista marcacoes recentes com dados do servico e do cliente.
    async listarMarcacoes(req, res) {
        try {
            const limite = obterLimiteConsulta(req);
            const listaMarcacoes = await Marcacao.find()
                .populate("servicoId", "nome preco duracao")
                .populate("clienteId", "nome email telefone role")
                .sort({ inicio: -1, criadoEm: -1 })
                .limit(limite);

            return res.json(listaMarcacoes);
        } catch (erroListarMarcacoesAdmin) {
            console.error("Erro ao listar marcacoes (admin):", erroListarMarcacoesAdmin);
            return res.status(500).json({ erro: "Nao foi possivel carregar as marcacoes." });
        }
    },

    // Atualiza estado/pagamento de uma marcacao e dispara emails necessarios.
    async atualizarMarcacao(req, res) {
        try {
            const { id } = req.params;
            const statusMarcacao = validarStatusMarcacao(req.body?.status);
            const statusPagamento = validarStatusPagamento(req.body?.estadoPagamento);
            const marcacaoAntes = await Marcacao.findById(id)
                .populate("servicoId", "nome preco duracao")
                .populate("clienteId", "nome email telefone role");

            if (!marcacaoAntes) {
                return res.status(404).json({ erro: "Marcacao nao encontrada." });
            }

            const dadosAtualizar = {};
            if (statusMarcacao) dadosAtualizar.status = statusMarcacao;
            if (statusPagamento) dadosAtualizar.estadoPagamento = statusPagamento;

            if (!Object.keys(dadosAtualizar).length) {
                return res.status(400).json({ erro: "Nenhum campo valido para atualizar na marcacao." });
            }

            // Garante valorServico quando a marcacao passa para pago.
            if (statusPagamento === "pago") {
                const valorServicoAtual = normalizarNumero(marcacaoAntes.valorServico);
                if (!Number.isFinite(valorServicoAtual) || valorServicoAtual <= 0) {
                    const precoServicoAtual = normalizarNumero(marcacaoAntes?.servicoId?.preco);
                    if (Number.isFinite(precoServicoAtual) && precoServicoAtual > 0) {
                        dadosAtualizar.valorServico = Number(precoServicoAtual.toFixed(2));
                    }
                }
            }

            const marcacaoAtualizada = await Marcacao.findByIdAndUpdate(
                id,
                dadosAtualizar,
                { new: true }
            )
                .populate("servicoId", "nome preco duracao")
                .populate("clienteId", "nome email telefone role");

            if (!marcacaoAtualizada) {
                return res.status(404).json({ erro: "Marcacao nao encontrada." });
            }

            const statusAnterior = limparTexto(marcacaoAntes.status).toLowerCase();
            const statusAtual = limparTexto(marcacaoAtualizada.status).toLowerCase();
            const pagamentoAnterior = limparTexto(marcacaoAntes.estadoPagamento).toLowerCase();
            const pagamentoAtual = limparTexto(marcacaoAtualizada.estadoPagamento).toLowerCase();
            const emailDestinoMarcacao = obterEmailMarcacao(marcacaoAtualizada);
            const nomeDestinoMarcacao = obterNomeMarcacao(marcacaoAtualizada);

            if (statusAnterior !== statusAtual) {
                await enviarNotificacaoSegura(
                    () => enviarAtualizacaoMarcacao({
                        para: emailDestinoMarcacao,
                        nome: nomeDestinoMarcacao,
                        referencia: marcacaoAtualizada.referenceNumber,
                        status: statusAtual,
                        servicoNome: marcacaoAtualizada?.servicoId?.nome,
                        data: marcacaoAtualizada.data,
                        hora: marcacaoAtualizada.hora,
                        mensagemExtra: statusAtual === "cancelled"
                            ? "Marcacao cancelada pela equipa PITSTOP."
                            : "Estado da marcacao atualizado pela equipa PITSTOP."
                    }),
                    "atualizacao_marcacao_admin"
                );
            }

            let requerGravacaoMarcacao = false;
            if (
                pagamentoAtual === "pago" &&
                !marcacaoAtualizada.pagamentoConfirmadoEnviadoEm &&
                pagamentoAnterior !== "pago"
            ) {
                const resultadoPagamentoMarcacao = await enviarNotificacaoSegura(
                    () => enviarPagamentoMarcacao({
                        para: emailDestinoMarcacao,
                        nome: nomeDestinoMarcacao,
                        referencia: marcacaoAtualizada.referenceNumber,
                        servicoNome: marcacaoAtualizada?.servicoId?.nome,
                        valorServico: marcacaoAtualizada.valorServico,
                        metodoPagamento: marcacaoAtualizada.metodoPagamento
                    }),
                    "pagamento_marcacao"
                );

                if (resultadoPagamentoMarcacao?.enviado) {
                    marcacaoAtualizada.pagamentoConfirmadoEnviadoEm = new Date();
                    requerGravacaoMarcacao = true;
                }
            }

            if (
                pagamentoAtual === "pago" &&
                !marcacaoAtualizada.reciboEnviadoEm &&
                pagamentoAnterior !== "pago"
            ) {
                const resultadoReciboMarcacao = await enviarNotificacaoSegura(
                    () => enviarReciboMarcacao({
                        para: emailDestinoMarcacao,
                        nome: nomeDestinoMarcacao,
                        referencia: marcacaoAtualizada.referenceNumber,
                        idMarcacao: marcacaoAtualizada._id,
                        valorServico: marcacaoAtualizada.valorServico
                    }),
                    "recibo_marcacao"
                );

                if (resultadoReciboMarcacao?.enviado) {
                    marcacaoAtualizada.reciboEnviadoEm = new Date();
                    requerGravacaoMarcacao = true;
                }
            }

            if (requerGravacaoMarcacao) {
                await marcacaoAtualizada.save();
            }

            return res.json(marcacaoAtualizada);
        } catch (erroAtualizarMarcacaoAdmin) {
            console.error("Erro ao atualizar marcacao (admin):", erroAtualizarMarcacaoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel atualizar a marcacao." });
        }
    },

    // Lista pedidos recentes para a tabela do admin.
    async listarPedidos(req, res) {
        try {
            const limite = obterLimiteConsulta(req);
            const listaPedidos = await Pedido.find()
                .populate("userId", "nome email telefone role")
                .sort({ data: -1 })
                .limit(limite);

            return res.json(listaPedidos);
        } catch (erroListarPedidosAdmin) {
            console.error("Erro ao listar pedidos (admin):", erroListarPedidosAdmin);
            return res.status(500).json({ erro: "Nao foi possivel carregar os pedidos." });
        }
    },

    // Atualiza estado de pedidos e trata notificacoes associadas.
    async atualizarPedido(req, res) {
        try {
            const { id } = req.params;
            const statusPedido = validarStatusPedido(req.body?.estado);
            const statusPagamento = validarStatusPagamento(req.body?.estadoPagamento);
            const pecasRecebidasNaOficina = normalizarBooleano(req.body?.pecasRecebidasNaOficina);
            const pedidoAntes = await Pedido.findById(id)
                .populate("userId", "nome email telefone role");

            if (!pedidoAntes) {
                return res.status(404).json({ erro: "Pedido nao encontrado." });
            }

            const dadosAtualizar = {};
            if (statusPedido) dadosAtualizar.estado = statusPedido;
            if (statusPagamento) dadosAtualizar.estadoPagamento = statusPagamento;
            if (pecasRecebidasNaOficina && limparTexto(pedidoAntes.tipoEntrega).toLowerCase() !== "oficina") {
                return res.status(400).json({ erro: "Este pedido nao esta marcado para entrega na oficina." });
            }
            if (pecasRecebidasNaOficina && !pedidoAntes.pecasRecebidasNaOficinaEm) {
                dadosAtualizar.pecasRecebidasNaOficinaEm = new Date();
            }

            if (!Object.keys(dadosAtualizar).length) {
                return res.status(400).json({ erro: "Nenhum campo valido para atualizar no pedido." });
            }

            const pedidoAtualizado = await Pedido.findByIdAndUpdate(
                id,
                dadosAtualizar,
                { new: true }
            ).populate("userId", "nome email telefone role");

            if (!pedidoAtualizado) {
                return res.status(404).json({ erro: "Pedido nao encontrado." });
            }

            const estadoAnterior = limparTexto(pedidoAntes.estado).toLowerCase();
            const estadoAtual = limparTexto(pedidoAtualizado.estado).toLowerCase();
            const pagamentoAtual = limparTexto(pedidoAtualizado.estadoPagamento).toLowerCase();
            const emailDestinoPedido = obterEmailPedido(pedidoAtualizado);
            const nomeDestinoPedido = obterNomePedido(pedidoAtualizado);

            let requerGravacaoPedido = false;
            const pecasAcabaramDeChegar =
                !pedidoAntes.pecasRecebidasNaOficinaEm &&
                Boolean(pedidoAtualizado.pecasRecebidasNaOficinaEm) &&
                limparTexto(pedidoAtualizado.tipoEntrega).toLowerCase() === "oficina";

            if (pagamentoAtual === "pago" && !pedidoAtualizado.pagamentoConfirmadoEnviadoEm) {
                const resultadoPagamentoPedido = await enviarNotificacaoSegura(
                    () => enviarPagamentoPedido({
                        para: emailDestinoPedido,
                        nome: nomeDestinoPedido,
                        idPedido: pedidoAtualizado._id,
                        total: pedidoAtualizado.total,
                        metodoPagamento: pedidoAtualizado.metodoPagamento
                    }),
                    "pagamento_pedido"
                );

                if (resultadoPagamentoPedido?.enviado) {
                    pedidoAtualizado.pagamentoConfirmadoEnviadoEm = new Date();
                    requerGravacaoPedido = true;
                }
            }

            if (pagamentoAtual === "pago" && !pedidoAtualizado.reciboEnviadoEm) {
                const resultadoReciboPedido = await enviarNotificacaoSegura(
                    () => enviarReciboPedido({
                        para: emailDestinoPedido,
                        nome: nomeDestinoPedido,
                        idPedido: pedidoAtualizado._id,
                        itens: pedidoAtualizado.itens,
                        total: pedidoAtualizado.total
                    }),
                    "recibo_pedido"
                );

                if (resultadoReciboPedido?.enviado) {
                    pedidoAtualizado.reciboEnviadoEm = new Date();
                    requerGravacaoPedido = true;
                }
            }

            if (pecasAcabaramDeChegar && !pedidoAtualizado.avisoChegadaOficinaEnviadoEm) {
                const resultadoChegadaOficina = await enviarNotificacaoSegura(
                    () => enviarPecasChegaramOficina({
                        para: emailDestinoPedido,
                        nome: nomeDestinoPedido,
                        idPedido: pedidoAtualizado._id,
                        itens: pedidoAtualizado.itens
                    }),
                    "pecas_chegaram_oficina"
                );

                if (resultadoChegadaOficina?.enviado) {
                    pedidoAtualizado.avisoChegadaOficinaEnviadoEm = new Date();
                    requerGravacaoPedido = true;
                }
            }

            const mudouParaConcluido = estadoAnterior !== "concluido" && estadoAtual === "concluido";
            if (mudouParaConcluido && !pedidoAtualizado.feedbackEnviadoEm) {
                const resultadoFeedbackPedido = await enviarNotificacaoSegura(
                    () => enviarPedidoFeedback({
                        para: emailDestinoPedido,
                        nome: nomeDestinoPedido,
                        idPedido: pedidoAtualizado._id
                    }),
                    "feedback_pedido"
                );

                if (resultadoFeedbackPedido?.enviado) {
                    pedidoAtualizado.feedbackEnviadoEm = new Date();
                    requerGravacaoPedido = true;
                }
            }

            const mudouParaCancelado = estadoAnterior !== "cancelado" && estadoAtual === "cancelado";
            if (mudouParaCancelado) {
                // Restaurar o stock de cada produto do pedido cancelado.
                for (const item of pedidoAtualizado.itens) {
                    const produtoRestaurado = await Produto.findByIdAndUpdate(
                        item.produtoId,
                        { $inc: { stock: item.quantidade } },
                        { new: true }
                    ).select("stock");

                    // Reativa o produto se o stock voltou a ser positivo.
                    if (produtoRestaurado && produtoRestaurado.stock > 0 && !produtoRestaurado.emStock) {
                        await Produto.updateOne({ _id: item.produtoId }, { emStock: true });
                    }
                }

                // Notificar o cliente do cancelamento.
                await enviarNotificacaoSegura(
                    () => enviarCancelamentoPedido({
                        para: emailDestinoPedido,
                        nome: nomeDestinoPedido,
                        idPedido: pedidoAtualizado._id,
                        itens: pedidoAtualizado.itens,
                        total: pedidoAtualizado.total
                    }),
                    "cancelamento_pedido"
                );
            }

            if (requerGravacaoPedido) {
                await pedidoAtualizado.save();
            }

            return res.json(pedidoAtualizado);
        } catch (erroAtualizarPedidoAdmin) {
            console.error("Erro ao atualizar pedido (admin):", erroAtualizarPedidoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel atualizar o pedido." });
        }
    },

    // CRUD de servicos exibidos no site e usados nas marcacoes.
    async listarServicos(req, res) {
        try {
            const listaServicos = await Servico.find().sort({ nome: 1 });
            return res.json(listaServicos);
        } catch (erroListarServicosAdmin) {
            console.error("Erro ao listar servicos (admin):", erroListarServicosAdmin);
            return res.status(500).json({ erro: "Nao foi possivel carregar os servicos." });
        }
    },

    // Cria um novo servico com validacao minima do payload.
    async criarServico(req, res) {
        try {
            const { dados, erro } = normalizarServicoPayload(req.body);
            if (erro) return res.status(400).json({ erro });

            const servicoCriado = await Servico.create(dados);
            return res.status(201).json(servicoCriado);
        } catch (erroCriarServicoAdmin) {
            console.error("Erro ao criar servico (admin):", erroCriarServicoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel criar o servico." });
        }
    },

    // Atualiza nome, descricao, preco e duracao de um servico.
    async atualizarServico(req, res) {
        try {
            const { id } = req.params;
            const { dados, erro } = normalizarServicoPayload(req.body);
            if (erro) return res.status(400).json({ erro });

            const servicoAtualizado = await Servico.findByIdAndUpdate(id, dados, { new: true });
            if (!servicoAtualizado) return res.status(404).json({ erro: "Servico nao encontrado." });

            return res.json(servicoAtualizado);
        } catch (erroAtualizarServicoAdmin) {
            console.error("Erro ao atualizar servico (admin):", erroAtualizarServicoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel atualizar o servico." });
        }
    },

    // Remove um servico apenas quando nao ha marcacoes associadas.
    async removerServico(req, res) {
        try {
            const { id } = req.params;

            const marcacaoAtivaServico = await Marcacao.findOne({
                servicoId: id,
                status: { $ne: "cancelled" },
                inicio: { $gte: new Date() }
            }).select("_id");

            if (marcacaoAtivaServico) {
                return res.status(409).json({
                    erro: "Este servico tem marcacoes futuras ativas e nao pode ser removido."
                });
            }

            const servicoRemovido = await Servico.findByIdAndDelete(id);
            if (!servicoRemovido) return res.status(404).json({ erro: "Servico nao encontrado." });

            return res.json({ msg: "Servico removido com sucesso." });
        } catch (erroRemoverServicoAdmin) {
            console.error("Erro ao remover servico (admin):", erroRemoverServicoAdmin);
            return res.status(500).json({ erro: "Nao foi possivel remover o servico." });
        }
    },

    // ── PRODUTOS ──────────────────────────────────────────────────────────────

    // CRUD de produtos vendidos na loja e geridos no backoffice.
    async listarProdutos(req, res) {
        try {
            const produtos = await Produto.find().sort({ categoria: 1, nome: 1 });
            return res.json(produtos);
        } catch (err) {
            return res.status(500).json({ erro: "Nao foi possivel carregar os produtos." });
        }
    },

    // Cria um produto novo para o catalogo.
    async criarProduto(req, res) {
        try {
            const { nome, descricao, categoria, preco, compatibilidade, referencia, imagem, stock, destaque } = req.body;
            if (!nome || !categoria || preco == null) return res.status(400).json({ erro: "Nome, categoria e preco sao obrigatorios." });
            const stockFinal = Math.max(0, Number(stock) || 0);
            const produto = await Produto.create({
                nome, descricao, categoria, preco, compatibilidade, referencia, imagem,
                stock: stockFinal,
                emStock: stockFinal > 0,
                destaque: !!destaque
            });
            return res.status(201).json(produto);
        } catch (err) {
            console.error("Erro ao criar produto (admin):", err);
            return res.status(500).json({ erro: "Nao foi possivel criar o produto." });
        }
    },

    // Atualiza os dados de um produto existente.
    async atualizarProduto(req, res) {
        try {
            const { id } = req.params;
            const campos = ["nome", "descricao", "categoria", "preco", "compatibilidade", "referencia", "imagem", "stock", "destaque"];
            const update = {};
            campos.forEach(c => { if (req.body[c] !== undefined) update[c] = req.body[c]; });
            // emStock e calculado automaticamente pelo stock — nunca aceite do frontend.
            if (update.stock !== undefined) {
                update.stock = Math.max(0, Number(update.stock) || 0);
                update.emStock = update.stock > 0;
            }
            const produto = await Produto.findByIdAndUpdate(id, update, { new: true, runValidators: true });
            if (!produto) return res.status(404).json({ erro: "Produto nao encontrado." });
            return res.json(produto);
        } catch (err) {
            console.error("Erro ao atualizar produto (admin):", err);
            return res.status(500).json({ erro: "Nao foi possivel atualizar o produto." });
        }
    },

    // Remove definitivamente um produto do catalogo.
    async removerProduto(req, res) {
        try {
            const { id } = req.params;
            const produto = await Produto.findByIdAndDelete(id);
            if (!produto) return res.status(404).json({ erro: "Produto nao encontrado." });
            return res.json({ msg: "Produto removido com sucesso." });
        } catch (err) {
            console.error("Erro ao remover produto (admin):", err);
            return res.status(500).json({ erro: "Nao foi possivel remover o produto." });
        }
    }
};
