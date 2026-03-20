// Utilitarios de permissao por role.
const { ADMIN_EMAIL } = require("../config/env");

// Normaliza emails antes de qualquer comparacao de permissao.
function normalizarEmail(emailOriginal) {
    return String(emailOriginal || "").trim().toLowerCase();
}

// Considera admin por role explicita ou por email configurado no ambiente.
function isUserAdmin(utilizador) {
    if (!utilizador) return false;
    if (utilizador.role === "admin") return true;

    const emailUtilizador = normalizarEmail(utilizador.email);
    return Boolean(ADMIN_EMAIL && emailUtilizador === ADMIN_EMAIL);
}

// Simplifica a role final consumida pelo restante back-end.
function roleEfetivaUtilizador(utilizador) {
    return isUserAdmin(utilizador) ? "admin" : "cliente";
}

module.exports = {
    normalizarEmail,
    isUserAdmin,
    roleEfetivaUtilizador
};
