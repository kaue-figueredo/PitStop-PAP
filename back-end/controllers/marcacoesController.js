const Marcacao = require("../models/Marcacao");
const Servico = require("../models/Servico");

// Criar marcação -----------------------------------------------------
exports.criarMarcacao = async (req, res) => {
    try {
        const { clienteId, servicoId, nome, telefone, email, matricula, modelo, data, hora, notas } = req.body;

        const servico = await Servico.findById(servicoId);
        if (!servico) return res.status(400).json({ message: "Serviço inválido." });

        const inicio = new Date(`${data}T${hora}:00`);
        const fim = new Date(inicio.getTime() + servico.duracao * 60000);

        const conflito = await Marcacao.findOne({
            data,
            $or: [
                { inicio: { $lt: fim }, fim: { $gt: inicio } }
            ]
        });

        if (conflito) {
            return res.status(400).json({
                message: "Horário indisponível."
            });
        }

        const nova = await Marcacao.create({
            clienteId, servicoId, nome, telefone, email, matricula, modelo, data, hora, inicio, fim, notas
        });

        res.json(nova);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao criar marcação." });
    }
};


// Verificar disponibilidade -----------------------------------------
exports.getDisponibilidade = async (req, res) => {
    try {
        const { data, servicoId } = req.query;

        if (!data || !servicoId)
            return res.status(400).json({ message: "Parâmetros inválidos." });

        const servico = await Servico.findById(servicoId);
        if (!servico) return res.status(400).json({ message: "Serviço inválido." });

        const duracao = servico.duracao;
        const dia = new Date(data);
        const diaSemana = dia.getDay();

        let periodos = [];

        if (diaSemana === 0)
            return res.json({ horarios: [] }); // Domingo fechado

        if (diaSemana === 6)
            periodos = [{ inicio: 9, fim: 13 }];
        else
            periodos = [
                { inicio: 9, fim: 13 },
                { inicio: 14, fim: 18 }
            ];

        let horarios = [];

        for (const p of periodos) {
            for (let h = p.inicio; h < p.fim; h++) {

                const horaStr = h.toString().padStart(2, '0') + ":00";

                const inicio = new Date(`${data}T${horaStr}:00`);
                const fim = new Date(inicio.getTime() + duracao * 60000);

                const conflito = await Marcacao.findOne({
                    data,
                    $or: [
                        { inicio: { $lt: fim }, fim: { $gt: inicio } }
                    ]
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
