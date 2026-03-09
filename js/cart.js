// Chave unica usada para guardar o carrinho no localStorage.
const CART_KEY = "pitstop_cart";

// Le o carrinho atual do storage; se existir erro devolve carrinho vazio.
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

// Persiste carrinho no storage e atualiza o contador no header.
function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

// Adiciona item ao carrinho; se ja existir aumenta a quantidade.
function addToCart(item) {
  const items = getCart();
  const indexItemExistente = items.findIndex(itemExistente => itemExistente.slug === item.slug);

  if (indexItemExistente >= 0) {
    items[indexItemExistente].qty += item.qty || 1;
  } else {
    items.push({
      slug: item.slug,
      title: item.title,
      price: item.price || 0,
      qty: item.qty || 1
    });
  }

  saveCart(items);
}

// Remove um item do carrinho com base no slug.
function removeFromCart(slug) {
  saveCart(getCart().filter(itemCarrinho => itemCarrinho.slug !== slug));
}

// Atualiza quantidade minima de 1 para um item especifico.
function setQty(slug, qty) {
  const items = getCart();
  const indexItem = items.findIndex(itemCarrinho => itemCarrinho.slug === slug);

  if (indexItem >= 0) {
    items[indexItem].qty = Math.max(1, qty | 0);
    saveCart(items);
  }
}

// Limpa todos os itens do carrinho.
function clearCart() {
  saveCart([]);
}

// Atualiza o badge de quantidade total de itens no botao do carrinho.
function updateCartCount() {
  const elementoContador = document.getElementById("cartCount");
  if (!elementoContador) return;

  const totalItens = getCart().reduce((acumulador, itemCarrinho) => acumulador + (itemCarrinho.qty || 1), 0);
  elementoContador.textContent = totalItens;
}

document.addEventListener("DOMContentLoaded", updateCartCount);
