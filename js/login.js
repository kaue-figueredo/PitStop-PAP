// Elementos principais da pagina de login.
const formularioLogin = document.getElementById("loginForm");
const elementoMensagemLogin = document.getElementById("loginMsg");
const URL_API_LOGIN = "http://localhost:3000/api/auth/login";

function definirMensagemLogin(textoMensagem, tipoMensagem = "") {
    // Atualiza mensagem visual com estado (erro/sucesso).
    if (!elementoMensagemLogin) return;
    elementoMensagemLogin.textContent = textoMensagem || "";
    elementoMensagemLogin.className = tipoMensagem;
}

function limparSessaoLegada() {
    // Remove chaves antigas para evitar conflito de sessao.
    localStorage.removeItem("user");
    localStorage.removeItem("token");
}

function limparDestinoRedirect(destinoOriginal) {
    // Sanitiza redirect para permitir apenas paginas locais ".html".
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

function obterDestinoPosLogin() {
    // Decide para onde o utilizador deve ir depois do login.
    const parametrosPagina = new URLSearchParams(window.location.search);
    const redirectNaUrl = parametrosPagina.get("redirect");
    return limparDestinoRedirect(redirectNaUrl) || "conta.html";
}

async function submeterLogin(eventoSubmit) {
    // Controla o fluxo completo de autenticacao no frontend.
    eventoSubmit.preventDefault();

    const campoEmail = document.getElementById("email");
    const campoPassword = document.getElementById("password");
    const botaoEntrar = formularioLogin?.querySelector("button[type='submit']");

    const emailLogin = (campoEmail?.value || "").trim();
    const passwordLogin = (campoPassword?.value || "").trim();

    definirMensagemLogin("", "");

    if (!emailLogin || !passwordLogin) {
        definirMensagemLogin("Preencha todos os campos.", "error");
        return;
    }

    if (botaoEntrar) {
        // Estado de carregamento para evitar multiplos cliques.
        botaoEntrar.disabled = true;
        botaoEntrar.textContent = "A entrar...";
    }

    try {
        // Envia credenciais para o backend.
        const respostaHttp = await fetch(URL_API_LOGIN, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: emailLogin, password: passwordLogin })
        });

        const respostaApi = await respostaHttp.json();

        if (!respostaHttp.ok || !respostaApi?.token || !respostaApi?.user) {
            definirMensagemLogin(respostaApi?.erro || "Erro ao efetuar login.", "error");
            return;
        }

        // Guarda sessao no novo padrao do projeto.
        localStorage.setItem("pitstop_token", respostaApi.token);
        localStorage.setItem("pitstop_user", JSON.stringify(respostaApi.user));
        limparSessaoLegada();

        definirMensagemLogin("Login efetuado com sucesso!", "success");

        const destinoPosLogin = obterDestinoPosLogin();
        setTimeout(function redirecionarPosLogin() {
            window.location.href = destinoPosLogin;
        }, 650);
    } catch (erroLogin) {
        // Falha de rede/servidor.
        console.error(erroLogin);
        definirMensagemLogin("Erro de ligacao ao servidor.", "error");
    } finally {
        if (botaoEntrar) {
            botaoEntrar.disabled = false;
            botaoEntrar.textContent = "Entrar";
        }
    }
}

if (formularioLogin) {
    // So regista o evento se o formulario existir na pagina.
    formularioLogin.addEventListener("submit", submeterLogin);
}
