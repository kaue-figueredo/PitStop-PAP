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

// Upload de imagem de produto para Cloudinary (deve vir ANTES das rotas com :id)
const upload = require("../middleware/upload");
router.post("/produtos/upload-imagem", upload.single("imagem"), (req, res) => {
    if (!req.file) return res.status(400).json({ erro: "Nenhum ficheiro recebido." });
    return res.json({ url: req.file.path });
});

router.get("/produtos", adminController.listarProdutos);
router.post("/produtos", adminController.criarProduto);
router.patch("/produtos/:id", adminController.atualizarProduto);
router.delete("/produtos/:id", adminController.removerProduto);

module.exports = router;
