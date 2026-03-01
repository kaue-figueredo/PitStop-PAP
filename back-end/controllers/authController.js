// Controller de autenticacao (registo e login).
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");
const { normalizarEmail, roleEfetivaUtilizador } = require("../utils/authRoles");

module.exports = {
    async register(requisicaoHttp, respostaHttp) {
        try {
            // Dados recebidos do formulario de registo.
            const { nome, email, password, telefone } = requisicaoHttp.body;
            const emailNormalizado = normalizarEmail(email);

            if (!nome || !emailNormalizado || !password) {
                return respostaHttp.status(400).json({ erro: "Nome, email e password sao obrigatorios." });
            }

            // Impede registo duplicado pelo mesmo email.
            const utilizadorExistente = await User.findOne({ email: emailNormalizado });
            if (utilizadorExistente) {
                return respostaHttp.status(400).json({ erro: "Email ja registado" });
            }

            // Cria utilizador novo (password e encriptada no pre-save do model).
            const roleUtilizador = roleEfetivaUtilizador({ email: emailNormalizado, role: "cliente" });
            await User.create({
                nome,
                email: emailNormalizado,
                password,
                telefone,
                role: roleUtilizador
            });

            return respostaHttp.json({ msg: "Conta criada com sucesso" });
        } catch {
            return respostaHttp.status(500).json({ erro: "Erro ao criar conta" });
        }
    },

    async login(requisicaoHttp, respostaHttp) {
        try {
            // Credenciais de acesso enviadas pelo frontend.
            const { email, password } = requisicaoHttp.body;
            const emailNormalizado = normalizarEmail(email);

            // Procura utilizador por email.
            const utilizador = await User.findOne({ email: emailNormalizado });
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
            const roleSessao = roleEfetivaUtilizador(utilizador);

            return respostaHttp.json({
                msg: "Login efetuado",
                token: tokenAutenticacao,
                user: {
                    id: utilizador._id,
                    nome: utilizador.nome,
                    email: utilizador.email,
                    telefone: utilizador.telefone,
                    role: roleSessao
                }
            });
        } catch {
            return respostaHttp.status(500).json({ erro: "Erro no login" });
        }
    },

    async alterarPassword(requisicaoHttp, respostaHttp) {
        try {
            const utilizadorId = requisicaoHttp.userId;
            const passwordAtual = String(requisicaoHttp.body?.passwordAtual || "");
            const novaPassword = String(requisicaoHttp.body?.novaPassword || "");

            if (!passwordAtual || !novaPassword) {
                return respostaHttp.status(400).json({ erro: "Password atual e nova password sao obrigatorias." });
            }

            if (novaPassword.length < 6) {
                return respostaHttp.status(400).json({ erro: "A nova password deve ter pelo menos 6 caracteres." });
            }

            const utilizador = await User.findById(utilizadorId);
            if (!utilizador) {
                return respostaHttp.status(404).json({ erro: "Utilizador nao encontrado." });
            }

            const passwordValida = await utilizador.validarPassword(passwordAtual);
            if (!passwordValida) {
                return respostaHttp.status(401).json({ erro: "Password atual incorreta." });
            }

            utilizador.password = novaPassword;
            await utilizador.save();

            return respostaHttp.json({ msg: "Password alterada com sucesso." });
        } catch {
            return respostaHttp.status(500).json({ erro: "Nao foi possivel alterar a password." });
        }
    }
};
