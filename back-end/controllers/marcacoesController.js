// Controller de marcacoes: criar, listar, cancelar, remarcar e disponibilidade.
const Marcacao = require("../models/Marcacao");
const Servico = require("../models/Servico");
const User = require("../models/User");
const {
    enviarConfirmacaoMarcacao,
    enviarAtualizacaoMarcacao
} = require("../utils/notificacoesEmail");

function gerarReferenceNumber() {
    // Gera referencia amigavel para cliente/oficina.
    const ano = new Date().getFullYear();
    const aleatorio = Math.floor(Math.random() * 9999).toString().padStart(4, "0");
    return `BOOK-${ano}-${aleatorio}`;
}

function limparTexto(valor) {
    // Normaliza strings recebidas do frontend.
    return typeof valor === "string" ? valor.trim() : "";
}

function normalizarMetodoPagamento(valorMetodo) {
    // Normaliza metodo de pagamento para os valores suportados.
    const metodo = limparTexto(valorMetodo).toLowerCase();
    const metodosAceites = new Set(["oficina", "mbway", "cartao", "transferencia"]);
    return metodosAceites.has(metodo) ? metodo : "oficina";
}

function criarDataHoraLocal(data, hora) {
    // Junta data e hora em objeto Date local.
    return new Date(`${data}T${hora}:00`);
}

function extrairEmailMarcacao(marcacao, clienteRegisto = null) {
    const emailMarcacao = limparTexto(marcacao?.email);
    if (emailMarcacao) return emailMarcacao;
    const emailClienteDaMarcacao = limparTexto(marcacao?.clienteId?.email);
    if (emailClienteDaMarcacao) return emailClienteDaMarcacao;
    return limparTexto(clienteRegisto?.email);
}

async function enviarNotificacaoSegura(fnNotificacao, etiqueta) {
    try {
        return await fnNotificacao();
    } catch (erroNotificacao) {
        console.error(`[EMAIL] Falha na notificacao ${etiqueta}:`, erroNotificacao?.message || erroNotificacao);
        return { enviado: false, motivo: "erro_excecao" };
    }
}

function periodosDoDia(diaSemana) {
    // Define horario de funcionamento da oficina por dia da semana.
    if (diaSemana === 0) return []; // Domingo
    if (diaSemana === 6) return [{ inicio: 9, fim: 13 }]; // Sabado
    return [
        { inicio: 9, fim: 13 },
        { inicio: 14, fim: 18 }
    ];
}

// Criar marcacao -----------------------------------------------------
exports.criarMarcacao = async (req, res) => {
    try {
        const { servicoId, nome, telefone, email, matricula, modelo, data, hora, notas, metodoPagamento } = req.body;
        const clienteId = req.userId;

        const nomeLimpo = limparTexto(nome);
        const telefoneLimpo = limparTexto(telefone);
        const emailLimpo = limparTexto(email);
        const matriculaLimpa = limparTexto(matricula);
        const modeloLimpo = limparTexto(modelo);
        const notasLimpas = limparTexto(notas);
        const metodoPagamentoNormalizado = normalizarMetodoPagamento(metodoPagamento);

        // Obrigatorios reais
        if (!servicoId || !nomeLimpo || !telefoneLimpo || !data || !hora) {
            return res.status(400).json({
                message: "Campos obrigatorios em falta: servico, nome, telefone, data e hora."
            });
        }

        const servico = await Servico.findById(servicoId);
        if (!servico) return res.status(400).json({ message: "Servico invalido." });

        const inicio = criarDataHoraLocal(data, hora);
        if (Number.isNaN(inicio.getTime())) {
            return res.status(400).json({ message: "Data/hora invalida." });
        }

        const fim = new Date(inicio.getTime() + servico.duracao * 60000);

        if (inicio < new Date()) {
            return res.status(400).json({ message: "Nao pode agendar no passado." });
        }

        const conflito = await Marcacao.findOne({
            status: { $ne: "cancelled" },
            inicio: { $lt: fim },
            fim: { $gt: inicio }
        });

        if (conflito) {
            return res.status(400).json({ message: "Horario indisponivel." });
        }

        const referenceNumber = gerarReferenceNumber();

        const nova = await Marcacao.create({
            clienteId,
            servicoId,
            nome: nomeLimpo,
            telefone: telefoneLimpo,
            email: emailLimpo || null,
            matricula: matriculaLimpa || null,
            modelo: modeloLimpo || null,
            data,
            hora,
            inicio,
            fim,
            notas: notasLimpas || null,
            referenceNumber,
            status: "confirmed",
            metodoPagamento: metodoPagamentoNormalizado,
            valorServico: Number(servico.preco || 0),
            estadoPagamento: "pendente"
        });

        const cliente = await User.findById(clienteId).select("nome email");
        const emailDestino = extrairEmailMarcacao(nova, cliente);
        const resultadoEmail = await enviarNotificacaoSegura(
            () => enviarConfirmacaoMarcacao({
                para: emailDestino,
                nome: nomeLimpo || cliente?.nome,
                referencia: nova.referenceNumber,
                servicoNome: servico.nome,
                data: nova.data,
                hora: nova.hora,
                metodoPagamento: nova.metodoPagamento,
                valorServico: nova.valorServico,
                telefone: nova.telefone,
                email: nova.email || cliente?.email,
                matricula: nova.matricula,
                modelo: nova.modelo,
                notas: nova.notas
            }),
            "confirmacao_marcacao"
        );

        if (resultadoEmail?.enviado) {
            nova.confirmacaoEnviadaEm = new Date();
            await nova.save();
        }

        res.status(201).json({
            ...nova.toObject(),
            emailConfirmacao: {
                enviado: Boolean(resultadoEmail?.enviado),
                motivo: resultadoEmail?.motivo || ""
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao criar marcacao." });
    }
};

// Verificar disponibilidade -----------------------------------------
exports.getDisponibilidade = async (req, res) => {
    try {
        const { data, servicoId } = req.query;

        if (!data || !servicoId) {
            return res.status(400).json({ message: "Parametros invalidos." });
        }

        const servico = await Servico.findById(servicoId);
        if (!servico) return res.status(400).json({ message: "Servico invalido." });

        const duracao = servico.duracao;
        const [ano, mes, dia] = data.split("-").map(Number);
        const dataObj = new Date(ano, mes - 1, dia);
        const diaSemana = dataObj.getDay();
        const periodos = periodosDoDia(diaSemana);

        if (periodos.length === 0) {
            return res.json({ horarios: [] });
        }

        const agora = new Date();
        const horarios = [];

        for (const periodoTrabalho of periodos) {
            for (let horaInteira = periodoTrabalho.inicio; horaInteira < periodoTrabalho.fim; horaInteira++) {
                const horaStr = `${horaInteira.toString().padStart(2, "0")}:00`;
                const inicio = criarDataHoraLocal(data, horaStr);
                const fim = new Date(inicio.getTime() + duracao * 60000);

                // bloqueia slots que ja passaram
                if (inicio < agora) {
                    horarios.push({ hora: horaStr, livre: false });
                    continue;
                }

                const conflito = await Marcacao.findOne({
                    status: { $ne: "cancelled" },
                    inicio: { $lt: fim },
                    fim: { $gt: inicio }
                });

                horarios.push({
                    hora: horaStr,
                    livre: !conflito
                });
            }
        }

        res.json({ horarios });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao obter disponibilidade." });
    }
};

// Obtem todas as marcacoes do cliente --------------------------------
exports.getMarcacoesCliente = async (req, res) => {
    try {
        const clienteId = req.userId;

        const marcacoes = await Marcacao.find({
            clienteId,
            status: { $ne: "cancelled" }
        })
            .populate("servicoId")
            .sort({ inicio: 1 });

        const agora = new Date();
        const futuras = marcacoes.filter(marcacao => new Date(marcacao.inicio) > agora);
        const historico = marcacoes.filter(marcacao => new Date(marcacao.inicio) <= agora);

        res.json({ futuras, historico });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao carregar marcacoes." });
    }
};

// Cancelar marcacao --------------------------------------------------
exports.cancelarMarcacao = async (req, res) => {
    try {
        const { id } = req.params;
        const clienteId = req.userId;

        const marcacao = await Marcacao.findById(id)
            .populate("servicoId", "nome")
            .populate("clienteId", "nome email");
        if (!marcacao) {
            return res.status(404).json({ message: "Marcacao nao encontrada." });
        }

        const idDonoMarcacao = String(marcacao?.clienteId?._id || marcacao?.clienteId || "");
        if (idDonoMarcacao !== clienteId) {
            return res.status(403).json({ message: "Acesso negado." });
        }

        marcacao.status = "cancelled";
        await marcacao.save();

        const emailDestino = extrairEmailMarcacao(marcacao);
        await enviarNotificacaoSegura(
            () => enviarAtualizacaoMarcacao({
                para: emailDestino,
                nome: marcacao.nome || marcacao?.clienteId?.nome,
                referencia: marcacao.referenceNumber,
                status: "cancelled",
                servicoNome: marcacao?.servicoId?.nome,
                data: marcacao.data,
                hora: marcacao.hora,
                mensagemExtra: "Cancelamento efetuado pelo cliente."
            }),
            "cancelamento_marcacao_cliente"
        );

        res.json({ message: "Marcacao cancelada com sucesso.", marcacao });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao cancelar marcacao." });
    }
};

// Remarcar marcacao --------------------------------------------------
exports.remarcarMarcacao = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, hora, servicoId } = req.body;
        const clienteId = req.userId;

        if (!data || !hora) {
            return res.status(400).json({ message: "Data e hora obrigatorias." });
        }

        const marcacao = await Marcacao.findById(id)
            .populate("servicoId", "nome")
            .populate("clienteId", "nome email");
        if (!marcacao) {
            return res.status(404).json({ message: "Marcacao nao encontrada." });
        }

        const idDonoMarcacao = String(marcacao?.clienteId?._id || marcacao?.clienteId || "");
        if (idDonoMarcacao !== clienteId) {
            return res.status(403).json({ message: "Acesso negado." });
        }

        const dataAnterior = marcacao.data;
        const horaAnterior = marcacao.hora;
        const servicoAnteriorNome = marcacao?.servicoId?.nome || "";
        const novoServicoId = servicoId || marcacao.servicoId;
        const servico = await Servico.findById(novoServicoId);
        if (!servico) return res.status(400).json({ message: "Servico invalido." });

        const novoInicio = criarDataHoraLocal(data, hora);
        if (Number.isNaN(novoInicio.getTime())) {
            return res.status(400).json({ message: "Data/hora invalida." });
        }

        const novoFim = new Date(novoInicio.getTime() + servico.duracao * 60000);

        if (novoInicio < new Date()) {
            return res.status(400).json({ message: "Nao pode agendar no passado." });
        }

        const conflito = await Marcacao.findOne({
            _id: { $ne: id },
            status: { $ne: "cancelled" },
            inicio: { $lt: novoFim },
            fim: { $gt: novoInicio }
        });

        if (conflito) {
            return res.status(400).json({ message: "Horario indisponivel." });
        }

        marcacao.data = data;
        marcacao.hora = hora;
        marcacao.inicio = novoInicio;
        marcacao.fim = novoFim;
        if (servicoId) {
            marcacao.servicoId = servicoId;
            marcacao.valorServico = Number(servico.preco || 0);
        }

        await marcacao.save();

        const emailDestino = extrairEmailMarcacao(marcacao);
        await enviarNotificacaoSegura(
            () => enviarAtualizacaoMarcacao({
                para: emailDestino,
                nome: marcacao.nome || marcacao?.clienteId?.nome,
                referencia: marcacao.referenceNumber,
                status: marcacao.status,
                servicoNome: servico.nome,
                data: marcacao.data,
                hora: marcacao.hora,
                mensagemExtra: `Marcacao alterada de ${formatarDataAnterior(dataAnterior, horaAnterior, servicoAnteriorNome)} para ${formatarDataAnterior(marcacao.data, marcacao.hora, servico.nome)}.`
            }),
            "remarcacao_cliente"
        );

        res.json({ message: "Marcacao atualizada com sucesso.", marcacao });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao remarcar marcacao." });
    }
};

// Obter resumo de disponibilidade para o calendario -------------------
exports.getResumoDisponibilidade = async (req, res) => {
    try {
        const ano = Number(req.query.ano);
        const mes = Number(req.query.mes);
        const { servicoId } = req.query;

        if (!ano || !mes || !servicoId) {
            return res.status(400).json({ message: "Ano, mes e servicoId obrigatorios." });
        }

        const servico = await Servico.findById(servicoId);
        if (!servico) return res.status(400).json({ message: "Servico invalido." });

        const diasCheios = [];
        const diasInativos = [];
        const agora = new Date();

        const ultimoDia = new Date(ano, mes, 0).getDate();

        for (let dia = 1; dia <= ultimoDia; dia++) {
            const dataObj = new Date(ano, mes - 1, dia);
            const diaSemana = dataObj.getDay();
            const dataStr = criarChaveData(ano, mes, dia);

            if (diaSemana === 0) {
                diasInativos.push(dia);
                continue;
            }

            let temSlotLivre = false;
            const periodos = periodosDoDia(diaSemana);

            for (const periodoTrabalho of periodos) {
                for (let horaInteira = periodoTrabalho.inicio; horaInteira < periodoTrabalho.fim; horaInteira++) {
                    const horaStr = `${horaInteira.toString().padStart(2, "0")}:00`;
                    const inicio = criarDataHoraLocal(dataStr, horaStr);
                    const fim = new Date(inicio.getTime() + servico.duracao * 60000);

                    if (inicio < agora) {
                        continue;
                    }

                    const conflito = await Marcacao.findOne({
                        status: { $ne: "cancelled" },
                        inicio: { $lt: fim },
                        fim: { $gt: inicio }
                    });

                    if (!conflito) {
                        temSlotLivre = true;
                        break;
                    }
                }

                if (temSlotLivre) break;
            }

            if (!temSlotLivre) {
                diasCheios.push(dia);
            }
        }

        res.json({ diasCheios, diasInativos });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao obter resumo de disponibilidade." });
    }
};

function criarChaveData(ano, mes, dia) {
    // Util para montar chave YYYY-MM-DD.
    return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function formatarDataAnterior(data, hora, servicoNome) {
    const dataTexto = limparTexto(data) || "--";
    const horaTexto = limparTexto(hora) || "--:--";
    const servicoTexto = limparTexto(servicoNome) || "servico";
    return `${dataTexto} as ${horaTexto} (${servicoTexto})`;
}
