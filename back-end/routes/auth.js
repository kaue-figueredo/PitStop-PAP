// Rotas publicas de autenticacao.
const router = require("express").Router();
const ctrl = require("../controllers/authController");

// Registo de nova conta.
router.post("/register", ctrl.register);

// Login e emissao de token JWT.
router.post("/login", ctrl.login);

module.exports = router;
