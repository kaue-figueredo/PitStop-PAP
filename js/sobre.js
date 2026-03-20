// Efeitos visuais leves usados apenas na pagina Sobre.
(function () {
  // Encolhe o header quando o utilizador comeca a descer a pagina.
  function atualizarEstadoHeader() {
    const cabecalho = document.querySelector(".header");
    if (!cabecalho) return;
    cabecalho.classList.toggle("shrink", window.scrollY > 50);
  }

  // Revela elementos com animacao assim que entram no viewport.
  function iniciarReveal() {
    const elementosReveal = document.querySelectorAll(".reveal");
    if (!elementosReveal.length) return;

    if (!("IntersectionObserver" in window)) {
      elementosReveal.forEach(elemento => elemento.classList.add("visible"));
      return;
    }

    const observador = new IntersectionObserver((entradas, observer) => {
      entradas.forEach(entrada => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("visible");
        observer.unobserve(entrada.target);
      });
    }, { threshold: 0.18 });

    elementosReveal.forEach(elemento => observador.observe(elemento));
  }

  // Incrementa contadores numericos de forma progressiva.
  function animarContador(elemento) {
    const alvo = Number(elemento.dataset.counter || 0);
    if (!Number.isFinite(alvo) || alvo <= 0) return;

    const inicio = performance.now();
    const duracao = 1200;

    function passo(agora) {
      const progresso = Math.min((agora - inicio) / duracao, 1);
      const valorAtual = Math.round(alvo * progresso);
      elemento.textContent = String(valorAtual);
      if (progresso < 1) {
        requestAnimationFrame(passo);
      }
    }

    requestAnimationFrame(passo);
  }

  // Ativa os contadores apenas quando eles ficam visiveis.
  function iniciarContadores() {
    const contadores = document.querySelectorAll("[data-counter]");
    if (!contadores.length) return;

    if (!("IntersectionObserver" in window)) {
      contadores.forEach(animarContador);
      return;
    }

    const observador = new IntersectionObserver((entradas, observer) => {
      entradas.forEach(entrada => {
        if (!entrada.isIntersecting) return;
        animarContador(entrada.target);
        observer.unobserve(entrada.target);
      });
    }, { threshold: 0.7 });

    contadores.forEach(contador => observador.observe(contador));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      atualizarEstadoHeader();
      iniciarReveal();
      iniciarContadores();
    });
  } else {
    atualizarEstadoHeader();
    iniciarReveal();
    iniciarContadores();
  }

  window.addEventListener("scroll", atualizarEstadoHeader, { passive: true });
})();
