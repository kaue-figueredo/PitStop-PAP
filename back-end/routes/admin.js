// Rotas privadas do painel administrativo.
const router = require("express").Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const adminController = require("../controllers/adminController");

router.use(auth, admin);

router.get("/resumo", adminController.resumo);

router.get("/marcacoes", adminController.listarMarcacoes);
router.patch("/marcacoes/:id", adminController.atualizarMarcacao);

router.get("/pedidos", adminController.listarPedidos);
router.patch("/pedidos/:id", adminController.atualizarPedido);

router.get("/servicos", adminController.listarServicos);
router.post("/servicos", adminController.criarServico);
router.patch("/servicos/:id", adminController.atualizarServico);
router.delete("/servicos/:id", adminController.removerServico);

module.exports = router;

router.get("/produtos", adminController.listarProdutos);
router.post("/produtos", adminController.criarProduto);
router.patch("/produtos/:id", adminController.atualizarProduto);
router.delete("/produtos/:id", adminController.removerProduto);
