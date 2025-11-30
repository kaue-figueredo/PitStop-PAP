// troca de páginas (tabs do menu)
const navButtons = document.querySelectorAll(".nav-item");
const pages = document.querySelectorAll(".admin-page");
const pageTitle = document.getElementById("pageTitle");

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;

    // ativa/desativa botão
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    // mostra/esconde secção
    pages.forEach((sec) => {
      if (sec.dataset.page === target) sec.classList.remove("hidden");
      else sec.classList.add("hidden");
    });

    // título da página
    pageTitle.textContent = btn.textContent.trim();
  });
});

// botão de logout (só redireciona por enquanto)
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    // se depois tiveres login com localStorage/session, limpas aqui
    // localStorage.removeItem("token"); etc...
    window.location.href = "login.html";
  });
}
