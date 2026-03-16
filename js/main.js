// Interceta cliques em links marcados com data-requires-login
// e obriga autenticacao antes de navegar.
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

document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("js");
  atualizarBotaoLoginHeader();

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

  const toggle = document.querySelector(".nav-toggle");
  const header = document.querySelector(".header");
  const nav = document.getElementById("mainNav");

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

    window.addEventListener("resize", () => {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    });
  }
});

document.addEventListener("langchange", atualizarBotaoLoginHeader);
