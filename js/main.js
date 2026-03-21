// Comportamentos globais reutilizados no cabecalho das paginas publicas.
// Interceta cliques em links marcados com data-requires-login
// e obriga autenticacao antes de navegar.
// --- Estado do botao de login/conta no cabecalho ---
function atualizarBotaoLoginHeader() {
  const botaoLogin = document.getElementById("btnLogin");
  if (!botaoLogin || typeof isLoggedIn !== "function" || typeof getStoredUser !== "function") return;

  const sessaoAtiva = isLoggedIn();
  const utilizadorAtual = getStoredUser();
  const roleUtilizador = String(utilizadorAtual?.role || "").trim().toLowerCase();

  if (sessaoAtiva) {
    botaoLogin.innerHTML = '<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXVzZXItcm91bmQtaWNvbiBsdWNpZGUtdXNlci1yb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSI4IiByPSI1Ii8+PHBhdGggZD0iTTIwIDIxYTggOCAwIDAgMC0xNiAwIi8+PC9zdmc+" alt="Conta" style="width:24px;height:24px;vertical-align:middle;filter:invert(1)">';
    botaoLogin.href = roleUtilizador === "admin" ? "admin.html" : "conta.html";
    botaoLogin.removeAttribute("data-i18n");
    botaoLogin.setAttribute("aria-label", roleUtilizador === "admin" ? "Painel admin" : "Conta");
    botaoLogin.title = roleUtilizador === "admin" ? "Painel admin" : "Conta";
    return;
  }

  botaoLogin.textContent = "Login";
  botaoLogin.href = "login.html";
  botaoLogin.setAttribute("data-i18n", "nav.login");
  botaoLogin.setAttribute("aria-label", "Login");
  botaoLogin.title = "Login";
}

function normalizarNomePagina(caminho = "") {
  const pagina = String(caminho || "").split("/").pop() || "index.html";
  return pagina.toLowerCase();
}

function obterPaginaAtivaNoMenu() {
  const paginaAtual = normalizarNomePagina(window.location.pathname);
  const aliasPaginas = {
    "": "index.html",
    "index.html": "index.html",
    "servicos.html": "servicos.html",
    "produtos.html": "produtos.html",
    "carrinho.html": "produtos.html",
    "sobre.html": "sobre.html",
    "contactos.html": "contactos.html",
    "marcacao.html": "marcacao.html",
    "admin.html": "admin.html"
  };

  return aliasPaginas[paginaAtual] || paginaAtual;
}

function destacarPaginaAtualNoMenu() {
  const paginaAtiva = obterPaginaAtivaNoMenu();

  document.querySelectorAll("header nav a").forEach(linkNavegacao => {
    const paginaLink = normalizarNomePagina(linkNavegacao.getAttribute("href"));
    const estaAtivo = paginaLink === paginaAtiva;

    linkNavegacao.classList.toggle("active", estaAtivo);

    if (estaAtivo) {
      linkNavegacao.setAttribute("aria-current", "page");
    } else {
      linkNavegacao.removeAttribute("aria-current");
    }
  });
}

// --- Preparacao do menu mobile/hamburger ---
function prepararMenuHamburger() {
  const header = document.querySelector(".header");
  const row = header?.querySelector(".row");
  const nav = header?.querySelector("nav");
  if (!header || !row || !nav) {
    return { header, nav, toggle: null };
  }

  if (!nav.id) {
    nav.id = "mainNav";
  }

  let toggle = header.querySelector(".nav-toggle");
  if (!toggle) {
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-toggle";
    toggle.setAttribute("aria-controls", nav.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menu");
    toggle.innerHTML = [
      '<span class="nav-toggle-line"></span>',
      '<span class="nav-toggle-line"></span>',
      '<span class="nav-toggle-line"></span>'
    ].join("");
    row.insertBefore(toggle, nav);
  }

  return { header, nav, toggle };
}

// --- Arranque global das paginas publicas ---
document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("js");
  atualizarBotaoLoginHeader();
  destacarPaginaAtualNoMenu();

  // Interceta elementos marcados como protegidos e leva para login quando preciso.
  document.querySelectorAll('[data-requires-login="true"]').forEach(elementoProtegido => {
    elementoProtegido.addEventListener("click", eventoClique => {
      if (!isLoggedIn()) {
        eventoClique.preventDefault();

        const destino = elementoProtegido.getAttribute("href")
          || window.location.pathname.split("/").pop();

        requireLogin(destino);
      }
    });
  });

  const { toggle, header, nav } = prepararMenuHamburger();

  // Controla abertura/fecho do menu mobile e respetivos atalhos de acessibilidade.
  if (toggle && header && nav) {
    const setMenuOpen = (open) => {
      header.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    };

    toggle.addEventListener("click", () => {
      const isOpen = header.classList.contains("nav-open");
      setMenuOpen(!isOpen);
    });

    nav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("click", eventoClique => {
      if (!header.classList.contains("nav-open")) return;
      if (header.contains(eventoClique.target)) return;
      setMenuOpen(false);
    });

    document.addEventListener("keydown", eventoTeclado => {
      if (eventoTeclado.key === "Escape") {
        setMenuOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    });
  }
});

// Reaplica o estado do cabecalho quando o idioma muda.
document.addEventListener("langchange", atualizarBotaoLoginHeader);
