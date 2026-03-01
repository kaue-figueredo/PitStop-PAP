// Middleware para garantir permissao de administrador.
const User = require("../models/User");
const { isUserAdmin, roleEfetivaUtilizador } = require("../utils/authRoles");

module.exports = async (requisicaoHttp, respostaHttp, proximo) => {
    try {
        const utilizador = await User.findById(requisicaoHttp.userId).select("nome email role");

        if (!utilizador) {
            return respostaHttp.status(401).json({ erro: "Utilizador invalido." });
        }

        if (!isUserAdmin(utilizador)) {
            return respostaHttp.status(403).json({ erro: "Acesso restrito a administradores." });
        }

        requisicaoHttp.userRole = roleEfetivaUtilizador(utilizador);
        requisicaoHttp.userAdmin = utilizador;
        return proximo();
    } catch (erroAdminMiddleware) {
        console.error("Erro no middleware admin:", erroAdminMiddleware);
        return respostaHttp.status(500).json({ erro: "Erro ao validar permissao de administrador." });
    }
};
