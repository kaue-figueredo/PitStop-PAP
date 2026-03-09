const crypto = require("crypto");

function gerarTokenSeguro() {
    return crypto.randomBytes(32).toString("hex");
}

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
