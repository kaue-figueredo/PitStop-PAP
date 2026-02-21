// Controller de servicos da oficina.
const Servico = require("../models/Servico");

module.exports = {
    async listar(requisicaoHttp, respostaHttp) {
        // Lista os servicos que podem ser marcados.
        const listaServicos = await Servico.find();
        return respostaHttp.json(listaServicos);
    },

    async criar(requisicaoHttp, respostaHttp) {
        // Cria novo servico no catalogo da oficina.
        const servicoCriado = await Servico.create(requisicaoHttp.body);
        return respostaHttp.json(servicoCriado);
    }
};
