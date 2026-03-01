// Utilitarios de permissao por role.
const { ADMIN_EMAIL } = require("../config/env");

function normalizarEmail(emailOriginal) {
    return String(emailOriginal || "").trim().toLowerCase();
}

function isUserAdmin(utilizador) {
    if (!utilizador) return false;
    if (utilizador.role === "admin") return true;

    const emailUtilizador = normalizarEmail(utilizador.email);
    return Boolean(ADMIN_EMAIL && emailUtilizador === ADMIN_EMAIL);
}

function roleEfetivaUtilizador(utilizador) {
    return isUserAdmin(utilizador) ? "admin" : "cliente";
}

module.exports = {
    normalizarEmail,
    isUserAdmin,
    roleEfetivaUtilizador
};
