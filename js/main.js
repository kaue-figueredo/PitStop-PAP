// Interceta cliques em links marcados com data-requires-login
// e obriga autenticacao antes de navegar.
document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("js");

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
