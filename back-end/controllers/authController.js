// Controller de autenticacao (registo e login).
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");

module.exports = {
    async register(requisicaoHttp, respostaHttp) {
        try {
            // Dados recebidos do formulario de registo.
            const { nome, email, password, telefone } = requisicaoHttp.body;

            // Impede registo duplicado pelo mesmo email.
            const utilizadorExistente = await User.findOne({ email });
            if (utilizadorExistente) {
                return respostaHttp.status(400).json({ erro: "Email ja registado" });
            }

            // Cria utilizador novo (password e encriptada no pre-save do model).
            await User.create({ nome, email, password, telefone });

            return respostaHttp.json({ msg: "Conta criada com sucesso" });
        } catch {
            return respostaHttp.status(500).json({ erro: "Erro ao criar conta" });
        }
    },

    async login(requisicaoHttp, respostaHttp) {
        try {
            // Credenciais de acesso enviadas pelo frontend.
            const { email, password } = requisicaoHttp.body;

            // Procura utilizador por email.
            const utilizador = await User.findOne({ email });
            if (!utilizador) {
                return respostaHttp.status(404).json({ erro: "Utilizador nao encontrado" });
            }

            // Compara password enviada com hash guardada na base.
            const passwordValida = await utilizador.validarPassword(password);
            if (!passwordValida) {
                return respostaHttp.status(401).json({ erro: "Password incorreta" });
            }

            // Gera JWT assinado com validade definida no .env.
            const tokenAutenticacao = jwt.sign(
                { id: utilizador._id },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN }
            );

            // Resposta de sessao enviada para o frontend.
            return respostaHttp.json({
                msg: "Login efetuado",
                token: tokenAutenticacao,
                user: {
                    id: utilizador._id,
                    nome: utilizador.nome,
                    email: utilizador.email,
                    telefone: utilizador.telefone
                }
            });
        } catch {
            return respostaHttp.status(500).json({ erro: "Erro no login" });
        }
    }
};
