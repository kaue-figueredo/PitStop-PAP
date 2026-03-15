// Rotas publicas de autenticacao.
const router = require("express").Router();
const ctrl = require("../controllers/authController");
const auth = require("../middleware/auth");

// Registo de nova conta.
router.post("/register", ctrl.register);

// Login e emissao de token JWT.
router.post("/login", ctrl.login);

// Confirmacao de email.
router.get("/verify-email", ctrl.verificarEmail);
router.post("/verify-email", ctrl.verificarEmail);
router.post("/resend-verification", ctrl.reenviarVerificacaoEmail);
router.post("/verification-status", ctrl.statusVerificacaoEmail);

// Recuperacao de password por email.
router.post("/forgot-password", ctrl.pedirResetPassword);
router.post("/reset-password", ctrl.resetPassword);

// Alteracao de password para utilizador autenticado.
router.patch("/password", auth, ctrl.alterarPassword);

module.exports = router;
