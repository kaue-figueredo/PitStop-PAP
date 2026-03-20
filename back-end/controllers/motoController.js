// Controller para gestao das motos associadas ao cliente autenticado.
const Moto = require("../models/Motos");

module.exports = {
    // Lista as motos do cliente autenticado para a area de conta.
    async minhas(requisicaoHttp, respostaHttp) {
        try {
            // O userId e injetado pelo middleware de autenticacao.
            const clienteId = requisicaoHttp.userId;
            const listaMotos = await Moto.find({ clienteId });
            return respostaHttp.json(listaMotos);
        } catch (erroMotos) {
            console.error(erroMotos);
            return respostaHttp.status(500).json({ message: "Erro ao obter motos." });
        }
    },

    // Regista uma nova moto associada ao cliente autenticado.
    async adicionar(requisicaoHttp, respostaHttp) {
        try {
            const { modelo, matricula, ano } = requisicaoHttp.body;
            const clienteId = requisicaoHttp.userId;

            // Validacao minima dos campos obrigatorios.
            if (!modelo || !matricula || !ano) {
                return respostaHttp.status(400).json({ message: "Campos obrigatorios em falta." });
            }

            await Moto.create({ clienteId, modelo, matricula, ano });
            return respostaHttp.json({ msg: "Moto adicionada!" });
        } catch (erroAdicionarMoto) {
            console.error(erroAdicionarMoto);
            return respostaHttp.status(500).json({ message: "Erro ao adicionar moto." });
        }
    }
};
