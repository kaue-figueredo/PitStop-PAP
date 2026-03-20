// Controla a pagina do carrinho e a passagem para o checkout.
// --- Sessao e traducoes auxiliares ---
function obterUtilizadorSessao() {
  // Recupera utilizador autenticado, com suporte a formato legado.
  try {
    const utilizadorPadrao = localStorage.getItem("pitstop_user");
    if (utilizadorPadrao) return JSON.parse(utilizadorPadrao);

    const utilizadorLegado = localStorage.getItem("user");
    if (!utilizadorLegado) return null;

    const utilizadorConvertido = JSON.parse(utilizadorLegado);
    localStorage.setItem("pitstop_user", JSON.stringify(utilizadorConvertido));
    return utilizadorConvertido;
  } catch {
    return null;
  }
}

// Resolve traducoes sem quebrar a pagina caso o i18n ainda nao esteja pronto.
function tCarrinho(chave, fallback) {
  try {
    if (window.i18n && typeof window.i18n.t === "function") {
      const traduzido = window.i18n.t(chave);
      if (traduzido && traduzido !== chave) return traduzido;
    }
  } catch {}

  return fallback;
}

// Ajusta o CTA secundario para apontar para a pagina de pecas.
function configurarBotaoContinuarCompras() {
  const botaoContinuar = document.querySelector('[data-i18n="cart.continueServices"], [data-i18n="cart.continueProducts"]');
  if (!botaoContinuar) return;

  const idiomaAtual = window.i18n?.getLang?.() || localStorage.getItem("pitstop_lang") || document.documentElement.lang || "pt";
  const textosBotao = {
    pt: "Continuar a ver pecas",
    en: "Continue viewing parts",
    hi: "पुर्जे देखते रहें"
  };

  botaoContinuar.href = "produtos.html";
  botaoContinuar.removeAttribute("data-i18n");
  botaoContinuar.textContent = textosBotao[idiomaAtual] || textosBotao.pt;
}

// --- Renderizacao do carrinho e interacoes da tabela ---
function renderCart() {
  // Renderiza tabela do carrinho e handlers de quantidade/remocao.
  const listaItensCarrinho = getCart();
  const corpoTabelaCarrinho = document.querySelector("#cartTable tbody");
  const elementoMensagem = document.getElementById("cartMsg");

  corpoTabelaCarrinho.innerHTML = "";
  elementoMensagem.textContent = "";

  if (listaItensCarrinho.length === 0) {
    corpoTabelaCarrinho.innerHTML = `<tr><td colspan="5" style="text-align:center;">${tCarrinho("cart.empty", "O carrinho esta vazio")}</td></tr>`;
    document.getElementById("grandTotal").textContent = "0.00";
    return;
  }

  let totalCarrinho = 0;

  listaItensCarrinho.forEach(itemCarrinho => {
    const totalLinha = itemCarrinho.price * (itemCarrinho.qty || 1);
    totalCarrinho += totalLinha;

    const linhaTabela = document.createElement("tr");
    linhaTabela.innerHTML = `
      <td>${itemCarrinho.title}</td>
      <td>EUR ${Number(itemCarrinho.price).toFixed(2)}</td>
      <td>
        <input type="number" min="1" value="${itemCarrinho.qty || 1}"
        style="width:70px" data-slug="${itemCarrinho.slug}"/>
      </td>
      <td>EUR ${totalLinha.toFixed(2)}</td>
      <td><button class="btn btn-ghost" data-remove="${itemCarrinho.slug}">${tCarrinho("cart.removeBtn", "Remover")}</button></td>
    `;

    corpoTabelaCarrinho.appendChild(linhaTabela);
  });

  document.getElementById("grandTotal").textContent = totalCarrinho.toFixed(2);

  corpoTabelaCarrinho.querySelectorAll("input[type=number]").forEach(inputQuantidade => {
    inputQuantidade.addEventListener("change", eventoMudanca => {
      setQty(inputQuantidade.getAttribute("data-slug"), parseInt(eventoMudanca.target.value || "1", 10));
      renderCart();
    });
  });

  corpoTabelaCarrinho.querySelectorAll("button[data-remove]").forEach(botaoRemover => {
    botaoRemover.addEventListener("click", () => {
      removeFromCart(botaoRemover.getAttribute("data-remove"));
      renderCart();
    });
  });
}

// --- Validacao final antes de entrar no checkout ---
async function checkout() {
  // Valida sessao/carrinho e envia utilizador para pagina de pagamento.
  const utilizadorSessao = obterUtilizadorSessao();
  const listaItensCarrinho = getCart();
  const elementoMensagem = document.getElementById("cartMsg");

  if (!utilizadorSessao) {
    const destinoLogin = encodeURIComponent("pagamento.html");
    window.location.href = `login.html?redirect=${destinoLogin}`;
    return;
  }

  if (listaItensCarrinho.length === 0) {
    elementoMensagem.textContent = tCarrinho("cart.empty", "O carrinho esta vazio");
    return;
  }

  const utilizadorId = utilizadorSessao.id || utilizadorSessao._id || "";
  if (!utilizadorId) {
    elementoMensagem.textContent = tCarrinho("cart.invalidSession", "Sessao invalida. Faca login novamente.");
    return;
  }

  window.location.href = "pagamento.html";
}

// --- Arranque e atualizacao da pagina ---
document.getElementById("btnCheckout").addEventListener("click", checkout);
document.addEventListener("DOMContentLoaded", () => {
  configurarBotaoContinuarCompras();
  renderCart();
});
document.addEventListener("langchange", () => {
  configurarBotaoContinuarCompras();
  renderCart();
});
