// Catalogo publico de produtos com filtro por categoria.
// Carrega produtos da API com filtro por categoria.
function obterUrlApiBase() {
    const h = window.location.hostname;
    return (h === "localhost" || h === "127.0.0.1") ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

let categoriaAtiva = "";
let todosOsProdutos = [];
let estadoProdutos = "idle";

// --- Traducoes e renderizacao do catalogo ---
function tProdutos(chave, fallback) {
    try {
        if (window.i18n && typeof window.i18n.t === "function") {
            const traduzido = window.i18n.t(chave);
            if (traduzido && traduzido !== chave) return traduzido;
        }
    } catch {}

    return fallback;
}

function renderizarProdutos(lista) {
    const container = document.getElementById("produtosLista");
    if (!container) return;

    container.innerHTML = "";

    if (!lista.length) {
        container.innerHTML = `<p style="color:#aaa;grid-column:1/-1;text-align:center;padding:2rem;">${tProdutos("products.noResults", "Nenhum produto encontrado")}</p>`;
        return;
    }

    lista.forEach(p => {
        const semStock = !p.emStock || p.stock === 0;
        const badgeDestaque = p.destaque
            ? `<span class="produto-badge destaque">${tProdutos("products.featured", "Destaque")}</span>`
            : "";
        const badgeStock = semStock
            ? `<span class="produto-badge sem-stock">${tProdutos("products.outOfStock", "Esgotado")}</span>`
            : "";
        const compatHtml = p.compatibilidade ? `<p class="produto-compat small">${p.compatibilidade}</p>` : "";
        const refHtml = p.referencia
            ? `<p class="small" style="color:#666;">${tProdutos("products.refLabel", "Ref:")} ${p.referencia}</p>`
            : "";
        const btnHtml = semStock
            ? `<button class="btn btn-outline" disabled style="opacity:.5;cursor:not-allowed">${tProdutos("products.outOfStock", "Esgotado")}</button>`
            : `<button class="btn icon-btn" onclick="requireLoginAnd(addToCart,'carrinho.html')({slug:'${p._id}',title:'${p.nome.replace(/'/g, "\\'")}',price:${p.preco},qty:1})">${tProdutos("products.addToCart", "Adicionar ao Carrinho")}</button>`;

        container.innerHTML += `
            <div class="card produto-card${semStock ? " sem-stock-card" : ""}">
                ${p.imagem ? `
                <div class="produto-img-wrap">
                  <img src="${p.imagem}" alt="" class="produto-img-bg" aria-hidden="true">
                  <div class="produto-badges">${badgeDestaque}${badgeStock}</div>
                  <img src="${p.imagem}" alt="${p.nome}" class="produto-img" loading="lazy">
                </div>` : `
                <div class="produto-img-placeholder">
                  <div class="produto-badges">${badgeDestaque}${badgeStock}</div>
                  <img src="https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/package.svg" style="width:48px;height:48px;opacity:.3;filter:invert(1)">
                </div>`}
                <h3>${p.nome}</h3>
                ${compatHtml}
                ${p.descricao ? `<p class="small">${p.descricao}</p>` : ""}
                ${refHtml}
                <p class="produto-preco"><strong>€${Number(p.preco).toFixed(2)}</strong></p>
                ${btnHtml}
            </div>`;
    });
}

function renderizarMensagemProdutos(chave, fallback, cor = "#aaa") {
    const container = document.getElementById("produtosLista");
    if (!container) return;

    container.innerHTML = `<p style="color:${cor};grid-column:1/-1;text-align:center;padding:2rem;">${tProdutos(chave, fallback)}</p>`;
}

// --- Filtro local e carga inicial dos produtos ---
function filtrarEMostrar() {
    const texto = (document.getElementById("produtosSearch")?.value || "").toLowerCase().trim();
    const cat = categoriaAtiva;

    const filtrados = todosOsProdutos.filter(p => {
        const catOk = !cat || p.categoria === cat;
        const textoOk = !texto ||
            (p.nome || "").toLowerCase().includes(texto) ||
            (p.compatibilidade || "").toLowerCase().includes(texto) ||
            (p.descricao || "").toLowerCase().includes(texto) ||
            (p.referencia || "").toLowerCase().includes(texto);
        return catOk && textoOk;
    });

    renderizarProdutos(filtrados);
}

async function carregarProdutos() {
    const container = document.getElementById("produtosLista");
    if (!container) return;

    estadoProdutos = "loading";
    renderizarMensagemProdutos("products.loading", "A carregar produtos...");

    try {
        const resp = await fetch(`${obterUrlApiBase()}/api/produtos`);
        if (!resp.ok) throw new Error("Erro HTTP " + resp.status);
        const produtos = await resp.json();
        todosOsProdutos = produtos;
        estadoProdutos = "loaded";

        filtrarEMostrar();
    } catch (err) {
        estadoProdutos = "error";
        console.error("Erro ao carregar produtos:", err);
        renderizarMensagemProdutos("products.loadError", "Erro ao carregar produtos. Tenta recarregar a pagina.", "#ff4d4d");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const filtros = document.getElementById("produtosFiltros");
    if (filtros) {
        filtros.addEventListener("click", e => {
            const btn = e.target.closest(".filtro-btn");
            if (!btn) return;
            filtros.querySelectorAll(".filtro-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            categoriaAtiva = btn.dataset.cat;
            filtrarEMostrar();
        });
    }

    const search = document.getElementById("produtosSearch");
    if (search) {
        search.addEventListener("input", filtrarEMostrar);
    }

    carregarProdutos();
});

document.addEventListener("langchange", () => {
    if (estadoProdutos === "loading") {
        renderizarMensagemProdutos("products.loading", "A carregar produtos...");
        return;
    }

    if (estadoProdutos === "error") {
        renderizarMensagemProdutos("products.loadError", "Erro ao carregar produtos. Tenta recarregar a pagina.", "#ff4d4d");
        return;
    }

    if (estadoProdutos === "loaded") {
        filtrarEMostrar();
    }
});
