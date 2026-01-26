const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
    const token = req.headers["authorization"];

    if (!token)
        return res.status(401).json({ erro: "Token não fornecido" });

    try {
        const decoded = jwt.verify(token, "SEGREDO123");
        req.userId = decoded.id;
        next();
    } catch {
        return res.status(401).json({ erro: "Token inválido" });
    }
};
