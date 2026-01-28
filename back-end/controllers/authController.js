const User = require("../models/User");
const jwt = require("jsonwebtoken");

module.exports = {
    async register(req, res) {
        try {
            const { nome, email, password, telefone } = req.body;

            const existe = await User.findOne({ email });
            if (existe) return res.status(400).json({ erro: "Email já registado" });

            await User.create({ nome, email, password, telefone });

            res.json({ msg: "Conta criada com sucesso" });
        } catch {
            res.status(500).json({ erro: "Erro ao criar conta" });
        }
    },

    async login(req, res) {
        try {
            const { email, password } = req.body;

            const user = await User.findOne({ email });
            if (!user) return res.status(404).json({ erro: "Utilizador não encontrado" });

            const valido = await user.validarPassword(password);
            if (!valido) return res.status(401).json({ erro: "Password incorreta" });

            const token = jwt.sign({ id: user._id }, "SEGREDO123", { expiresIn: "7d" });

            res.json({
                msg: "Login efetuado",
                token,
                user: {
                    id: user._id,
                    nome: user.nome,
                    email: user.email,
                    telefone: user.telefone
                }
            });
        } catch {
            res.status(500).json({ erro: "Erro no login" });
        }
    }
};
