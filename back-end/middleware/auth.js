// Middleware JWT para proteger endpoints privados.
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/env");

module.exports = (requisicaoHttp, respostaHttp, proximo) => {
    // Le cabecalho Authorization enviado pelo frontend.
    const cabecalhoAutorizacao = requisicaoHttp.headers.authorization;

    if (!cabecalhoAutorizacao) {
        return respostaHttp.status(401).json({ erro: "Token nao fornecido" });
    }

    // Aceita formato "Bearer <token>" e tambem token direto.
    const tokenAutenticacao = cabecalhoAutorizacao.startsWith("Bearer ")
        ? cabecalhoAutorizacao.slice(7).trim()
        : cabecalhoAutorizacao.trim();

    if (!tokenAutenticacao) {
        return respostaHttp.status(401).json({ erro: "Token nao fornecido" });
    }

    try {
        // Valida assinatura e expiração do token.
        const payloadToken = jwt.verify(tokenAutenticacao, JWT_SECRET);
        // Guarda o id do utilizador no request para uso nos controllers.
        requisicaoHttp.userId = payloadToken.id;
        return proximo();
    } catch {
        return respostaHttp.status(401).json({ erro: "Token invalido" });
    }
};
