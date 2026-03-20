// Gera e hasheia tokens para verificacao de email e reset de password.
const crypto = require("crypto");

// Cria um token aleatorio para links de verificacao ou reset.
function gerarTokenSeguro() {
    return crypto.randomBytes(32).toString("hex");
}

// Guarda apenas o hash do token em base de dados por seguranca.
function hashToken(tokenOriginal) {
    return crypto
        .createHash("sha256")
        .update(String(tokenOriginal || ""))
        .digest("hex");
}

module.exports = {
    gerarTokenSeguro,
    hashToken
};
