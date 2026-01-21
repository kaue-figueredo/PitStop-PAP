const express = require("express");
const router = express.Router();

const utilizadorCtrl = require("/controladores/utilizadorControlador");
const autenticar = require("../middleware/autenticarToken");

router.post("/registar", utilizadorCtrl.registar);
router.post("/login", utilizadorCtrl.login);
router.get("/eu", autenticar, utilizadorCtrl.eu);

module.exports = router;
