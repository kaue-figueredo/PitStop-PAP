// Trata o envio do formulario de registo de cliente.
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

document.querySelector("#regForm").addEventListener("submit", async (eventoSubmit) => {
    eventoSubmit.preventDefault();

    // Recolhe e normaliza os dados do formulario.
    const nome = document.querySelector("#nome").value.trim();
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value.trim();
    const telefone = document.querySelector("#telefone").value.trim();

    // Validacao minima no frontend antes de enviar para a API.
    if (!nome || !email || !password) {
        alert("Preencha todos os campos obrigatorios.");
        return;
    }

    try {
        // Faz registo do utilizador no backend.
        const requisicaoHttp = await fetch(`${obterUrlApiBase()}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, email, password, telefone })
        });

        const respostaApi = await requisicaoHttp.json();

        if (respostaApi.msg) {
            alert("Conta criada com sucesso! Faca login.");
            window.location.href = "login.html";
        } else {
            alert(respostaApi.erro || "Erro ao criar conta.");
        }
    } catch (erroRegisto) {
        console.log(erroRegisto);
        alert("Erro ao conectar ao servidor.");
    }
});
