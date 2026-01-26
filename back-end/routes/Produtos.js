const router = require("express").Router();
const ctrl = require("../controllers/produtosController");

router.get("/", ctrl.listar);
router.post("/", ctrl.criar);

module.exports = router;
