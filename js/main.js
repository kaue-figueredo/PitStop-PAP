// Interceta cliques em links marcados com data-requires-login
// e obriga autenticacao antes de navegar.
document.addEventListener("DOMContentLoaded", () => {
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
});
