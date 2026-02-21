function lerObjetoStorage(chaveStorage) {
  // Le e converte JSON do localStorage com fallback seguro.
  try {
    const valorStorage = localStorage.getItem(chaveStorage);
    return valorStorage ? JSON.parse(valorStorage) : null;
  } catch {
    return null;
  }
}

function normalizarTokenAutenticacao(tokenBruto) {
  // Normaliza valores de token (aspas, espacos e prefixo Bearer).
  if (!tokenBruto) return null;

  let tokenNormalizado = String(tokenBruto).trim();
  if (!tokenNormalizado) return null;

  if (
    (tokenNormalizado.startsWith("\"") && tokenNormalizado.endsWith("\"")) ||
    (tokenNormalizado.startsWith("'") && tokenNormalizado.endsWith("'"))
  ) {
    tokenNormalizado = tokenNormalizado.slice(1, -1).trim();
  }

  while (tokenNormalizado.toLowerCase().startsWith("bearer ")) {
    tokenNormalizado = tokenNormalizado.slice(7).trim();
  }

  return tokenNormalizado || null;
}

function getStoredUser() {
  // Prioriza chave nova e migra automaticamente chave antiga.
  const utilizadorPadrao = lerObjetoStorage("pitstop_user");
  const utilizadorLegado = lerObjetoStorage("user");

  if (!utilizadorPadrao && utilizadorLegado) {
    localStorage.setItem("pitstop_user", JSON.stringify(utilizadorLegado));
  }

  return utilizadorPadrao || utilizadorLegado || null;
}

function getAuthToken() {
  // Prioriza token novo e migra automaticamente token legado.
  const tokenPadraoBruto = localStorage.getItem("pitstop_token");
  const tokenLegadoBruto = localStorage.getItem("token");

  const tokenPadrao = normalizarTokenAutenticacao(tokenPadraoBruto);
  const tokenLegado = normalizarTokenAutenticacao(tokenLegadoBruto);

  if (tokenPadraoBruto && tokenPadrao && tokenPadrao !== tokenPadraoBruto) {
    localStorage.setItem("pitstop_token", tokenPadrao);
  }

  if (!tokenPadrao && tokenLegado) {
    localStorage.setItem("pitstop_token", tokenLegado);
  }

  return tokenPadrao || tokenLegado || null;
}

function isLoggedIn() {
  // Considera autenticado apenas quando existem user e token validos.
  return Boolean(getStoredUser() && getAuthToken());
}

function limparDestinoRedirect(destinoOriginal) {
  // Garante que o redirect e interno e seguro.
  if (!destinoOriginal) return null;

  const destinoTexto = String(destinoOriginal).trim();
  if (!destinoTexto) return null;
  if (destinoTexto.toLowerCase().startsWith("javascript:")) return null;

  try {
    const urlDestino = new URL(destinoTexto, window.location.origin);
    if (urlDestino.origin !== window.location.origin) return null;

    const caminhoRelativo = urlDestino.pathname.startsWith("/")
      ? urlDestino.pathname.slice(1)
      : urlDestino.pathname;

    if (!caminhoRelativo.endsWith(".html")) return null;
    return `${caminhoRelativo}${urlDestino.search}${urlDestino.hash}`;
  } catch {
    return null;
  }
}

function obterPaginaAtualComoDestino() {
  // Monta caminho relativo da pagina atual para voltar apos login.
  const caminhoAtual = window.location.pathname || "";
  const nomePagina = caminhoAtual.split("/").filter(Boolean).pop() || "index.html";
  const queryAtual = window.location.search || "";
  const hashAtual = window.location.hash || "";
  return `${nomePagina}${queryAtual}${hashAtual}`;
}

function requireLogin(redirectTo) {
  // Redireciona para login caso o utilizador nao esteja autenticado.
  if (isLoggedIn()) return true;

  const destinoSeguro = limparDestinoRedirect(redirectTo) || obterPaginaAtualComoDestino();
  const urlLogin = new URL("login.html", window.location.href);

  if (destinoSeguro) {
    urlLogin.searchParams.set("redirect", destinoSeguro);
  }

  window.location.href = urlLogin.toString();
  return false;
}

function requireLoginAnd(funcaoProtegida, redirectTo) {
  // Wrapper util para proteger callbacks que exigem login.
  return function (...argumentosFuncao) {
    if (!requireLogin(redirectTo)) return;
    funcaoProtegida.apply(null, argumentosFuncao);
  };
}
