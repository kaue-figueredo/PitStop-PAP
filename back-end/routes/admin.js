// Rotas privadas do painel administrativo.
const router = require("express").Router();
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const adminController = require("../controllers/adminController");

// Protege todo o grupo de rotas com autenticacao e permissao admin.
router.use(auth, admin);

// Resumo agregado usado pelos cards do dashboard.
router.get("/resumo", adminController.resumo);

// Gestao administrativa das marcacoes.
router.get("/marcacoes", adminController.listarMarcacoes);
router.patch("/marcacoes/:id", adminController.atualizarMarcacao);

// Gestao administrativa dos pedidos da loja/checkout.
router.get("/pedidos", adminController.listarPedidos);
router.patch("/pedidos/:id", adminController.atualizarPedido);

// CRUD administrativo dos servicos.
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

// CRUD administrativo dos produtos.
router.get("/produtos", adminController.listarProdutos);
router.post("/produtos", adminController.criarProduto);
router.patch("/produtos/:id", adminController.atualizarProduto);
router.delete("/produtos/:id", adminController.removerProduto);

module.exports = router;
