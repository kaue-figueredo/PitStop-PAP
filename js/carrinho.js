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

function obterDestinoCarrinhoLogin() {
  // Mantem contexto da pagina para voltar apos login.
  const queryAtual = window.location.search || "";
  const hashAtual = window.location.hash || "";
  return `carrinho.html${queryAtual}${hashAtual}`;
}

function renderCart() {
  // Renderiza tabela do carrinho e handlers de quantidade/remocao.
  const listaItensCarrinho = getCart();
  const corpoTabelaCarrinho = document.querySelector("#cartTable tbody");
  const elementoMensagem = document.getElementById("cartMsg");

  corpoTabelaCarrinho.innerHTML = "";
  elementoMensagem.textContent = "";

  if (listaItensCarrinho.length === 0) {
    // Estado vazio do carrinho.
    corpoTabelaCarrinho.innerHTML = '<tr><td colspan="5" style="text-align:center;">O carrinho esta vazio.</td></tr>';
    document.getElementById("grandTotal").textContent = "0.00";
    return;
  }

  let totalCarrinho = 0;

  listaItensCarrinho.forEach(itemCarrinho => {
    // Monta linha visual para cada item do carrinho.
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
      <td><button class="btn btn-ghost" data-remove="${itemCarrinho.slug}">Remover</button></td>
    `;

    corpoTabelaCarrinho.appendChild(linhaTabela);
  });

  document.getElementById("grandTotal").textContent = totalCarrinho.toFixed(2);

  corpoTabelaCarrinho.querySelectorAll("input[type=number]").forEach(inputQuantidade => {
    // Atualiza quantidade em tempo real.
    inputQuantidade.addEventListener("change", eventoMudanca => {
      setQty(inputQuantidade.getAttribute("data-slug"), parseInt(eventoMudanca.target.value || "1", 10));
      renderCart();
    });
  });

  corpoTabelaCarrinho.querySelectorAll("button[data-remove]").forEach(botaoRemover => {
    // Remove item selecionado.
    botaoRemover.addEventListener("click", () => {
      removeFromCart(botaoRemover.getAttribute("data-remove"));
      renderCart();
    });
  });
}

async function checkout() {
  // Finaliza pedido enviando os itens do carrinho para a API.
  const utilizadorSessao = obterUtilizadorSessao();
  const listaItensCarrinho = getCart();
  const elementoMensagem = document.getElementById("cartMsg");

  if (!utilizadorSessao) {
    // Sem sessao: redireciona para login com retorno ao carrinho.
    const destinoLogin = encodeURIComponent(obterDestinoCarrinhoLogin());
    window.location.href = `login.html?redirect=${destinoLogin}`;
    return;
  }

  if (listaItensCarrinho.length === 0) {
    // Nao permite checkout sem itens.
    elementoMensagem.textContent = "O carrinho esta vazio.";
    return;
  }

  const utilizadorId = utilizadorSessao.id || utilizadorSessao._id || "";
  if (!utilizadorId) {
    // Protege contra sessao incompleta/corrompida.
    elementoMensagem.textContent = "Sessao invalida. Faca login novamente.";
    return;
  }

  try {
    const respostaHttp = await fetch("http://localhost:3000/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: utilizadorId,
        itens: listaItensCarrinho,
        total: listaItensCarrinho.reduce((acumuladorTotal, itemCarrinho) => {
          // Calcula total final no momento do checkout.
          return acumuladorTotal + itemCarrinho.price * itemCarrinho.qty;
        }, 0)
      })
    });

    const respostaApi = await respostaHttp.json();

    if (!respostaHttp.ok) {
      // Mostra erro devolvido pela API.
      elementoMensagem.textContent = respostaApi?.erro || "Erro ao finalizar pedido.";
      return;
    }

    elementoMensagem.textContent = "Pedido enviado com sucesso!";
    clearCart();

    setTimeout(function redirecionarConta() {
      window.location.href = "conta.html";
    }, 900);
  } catch (erroCheckout) {
    // Falha de ligacao ao backend.
    console.error(erroCheckout);
    elementoMensagem.textContent = "Erro ao ligar ao servidor.";
  }
}

// Eventos principais da pagina do carrinho.
document.getElementById("btnCheckout").addEventListener("click", checkout);
document.addEventListener("DOMContentLoaded", renderCart);
