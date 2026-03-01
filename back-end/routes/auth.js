// Rotas publicas de autenticacao.
const router = require("express").Router();
const ctrl = require("../controllers/authController");
const auth = require("../middleware/auth");

// Registo de nova conta.
router.post("/register", ctrl.register);

// Login e emissao de token JWT.
router.post("/login", ctrl.login);

// Alteracao de password para utilizador autenticado.
router.patch("/password", auth, ctrl.alterarPassword);

module.exports = router;
