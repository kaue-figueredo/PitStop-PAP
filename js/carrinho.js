function renderCart(){
  const items = getCart();
  const tbody = document.querySelector('#cartTable tbody');
  const msg = document.getElementById('cartMsg');
  tbody.innerHTML='';
  msg.textContent='';

  if(items.length === 0){
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">O carrinho está vazio.</td></tr>';
    document.getElementById('grandTotal').textContent = "0.00";
    return;
  }

  let total=0;

  items.forEach(it => {
    const line = it.price * (it.qty||1);
    total += line;
    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td>${it.title}</td>
      <td>€ ${Number(it.price).toFixed(2)}</td>
      <td>
        <input type="number" min="1" value="${it.qty||1}" 
        style="width:70px" data-slug="${it.slug}"/>
      </td>
      <td>€ ${line.toFixed(2)}</td>
      <td><button class="btn btn-ghost" data-remove="${it.slug}">Remover</button></td>
    `;

    tbody.appendChild(tr);
  });

  document.getElementById('grandTotal').textContent = total.toFixed(2);

  tbody.querySelectorAll('input[type=number]').forEach(inp => {
    inp.addEventListener('change', e => {
      setQty(inp.getAttribute('data-slug'), parseInt(e.target.value||'1'));
      renderCart();
    });
  });

  tbody.querySelectorAll('button[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      removeFromCart(btn.getAttribute('data-remove'));
      renderCart();
    });
  });
}

async function checkout(){
  const user = JSON.parse(localStorage.getItem("user"));
  const cart = getCart();
  const msg = document.getElementById("cartMsg");

  if(!user){
    window.location.href = "login.html";
    return;
  }

  if(cart.length === 0){
    msg.textContent = "O carrinho está vazio.";
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user._id,
        itens: cart,
        total: cart.reduce((acc, i) => acc + i.price * i.qty, 0)
      })
    });

    const data = await res.json();

    if(!res.ok){
      msg.textContent = data.erro || "Erro ao finalizar pedido.";
      return;
    }

    msg.textContent = "Pedido enviado com sucesso!";
    clearCart();

    setTimeout(() => {
      window.location.href = "conta.html";
    }, 1000);

  } catch (err){
    console.error(err);
    msg.textContent = "Erro ao ligar ao servidor.";
  }
}

document.getElementById("btnCheckout").addEventListener("click", checkout);

document.addEventListener("DOMContentLoaded", renderCart);
