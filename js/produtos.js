// Carrega produtos da API com filtro por categoria.
function obterUrlApiBase() {
    const h = window.location.hostname;
    return (h === 'localhost' || h === '127.0.0.1') ? 'http://localhost:3000' : 'https://pitstop-pap.onrender.com';
}

let categoriaAtiva = '';

async function carregarProdutos(categoria) {
    const container = document.getElementById('produtosLista');
    if (!container) return;

    container.innerHTML = '<p style="color:#aaa;grid-column:1/-1;text-align:center;padding:2rem;">A carregar produtos...</p>';

    try {
        const url = categoria
            ? `${obterUrlApiBase()}/api/produtos?categoria=${encodeURIComponent(categoria)}`
            : `${obterUrlApiBase()}/api/produtos`;

        const resp = await fetch(url);
        if (!resp.ok) throw new Error('Erro HTTP ' + resp.status);
        const produtos = await resp.json();

        container.innerHTML = '';

        if (!produtos.length) {
            container.innerHTML = '<p style="color:#aaa;grid-column:1/-1;text-align:center;padding:2rem;">Nenhum produto encontrado.</p>';
            return;
        }

        produtos.forEach(p => {
            const semStock = !p.emStock;
            const badgeDestaque = p.destaque ? '<span class="produto-badge destaque">Destaque</span>' : '';
            const badgeStock = semStock ? '<span class="produto-badge sem-stock">Fora de stock</span>' : '';
            const imgHtml = p.imagem
                ? `<img src="${p.imagem}" alt="${p.nome}" class="produto-img" onerror="this.style.display='none'">`
                : `<div class="produto-img-placeholder"><img src="https://cdn.jsdelivr.net/npm/lucide-static@latest/icons/package.svg" style="width:48px;height:48px;opacity:.3;filter:invert(1)"></div>`;
            const compatHtml = p.compatibilidade ? `<p class="produto-compat small">${p.compatibilidade}</p>` : '';
            const refHtml = p.referencia ? `<p class="small" style="color:#666;">Ref: ${p.referencia}</p>` : '';
            const btnHtml = semStock
                ? '<button class="btn btn-outline" disabled style="opacity:.5;cursor:not-allowed">Fora de stock</button>'
                : `<button class="btn icon-btn" onclick="requireLoginAnd(addToCart,'carrinho.html')({slug:'${p._id}',title:'${p.nome.replace(/'/g,"\\'")}',price:${p.preco},qty:1})">Adicionar ao carrinho</button>`;

            container.innerHTML += `
                <div class="card produto-card${semStock ? ' sem-stock-card' : ''}">
                    <div class="produto-badges">${badgeDestaque}${badgeStock}</div>
                    ${imgHtml}
                    <h3>${p.nome}</h3>
                    ${compatHtml}
                    ${p.descricao ? `<p class="small">${p.descricao}</p>` : ''}
                    ${refHtml}
                    <p class="produto-preco"><strong>€${Number(p.preco).toFixed(2)}</strong></p>
                    ${btnHtml}
                </div>`;
        });
    } catch (err) {
        console.error('Erro ao carregar produtos:', err);
        container.innerHTML = '<p style="color:#ff4d4d;grid-column:1/-1;text-align:center;padding:2rem;">Erro ao carregar produtos. Tenta recarregar a página.</p>';
    }
}

// Filtros
document.addEventListener('DOMContentLoaded', () => {
    const filtros = document.getElementById('produtosFiltros');
    if (filtros) {
        filtros.addEventListener('click', e => {
            const btn = e.target.closest('.filtro-btn');
            if (!btn) return;
            filtros.querySelectorAll('.filtro-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            categoriaAtiva = btn.dataset.cat;
            carregarProdutos(categoriaAtiva);
        });
    }
    carregarProdutos('');
});
