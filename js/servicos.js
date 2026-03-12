// Carrega os servicos da API e renderiza cards na pagina de servicos.
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

async function carregarServicos() {
    try {
        const respostaHttp = await fetch(`${obterUrlApiBase()}/api/servicos`);
        if (!respostaHttp.ok) throw new Error("Erro HTTP " + respostaHttp.status);
        const listaServicos = await respostaHttp.json();

        const containerServicos = document.getElementById("servicosLista");
        if (!containerServicos) return;
        containerServicos.innerHTML = "";

        listaServicos.forEach(servicoItem => {
            const precoTexto = servicoItem.preco ? `<p class="small"><strong>Desde €${servicoItem.preco}</strong></p>` : "";
            const duracaoTexto = servicoItem.duracao ? `<p class="small">${servicoItem.duracao} min</p>` : "";

            containerServicos.innerHTML += `
                <div class="card">
                    <h3>${servicoItem.nome}</h3>
                    <p>${servicoItem.descricao || ""}</p>
                    ${precoTexto}
                    ${duracaoTexto}
                    <a href="marcacao.html?servico=${servicoItem._id}" class="btn">Agendar</a>
                </div>
            `;
        });
    } catch (erroServicos) {
        console.error("Erro ao carregar servicos:", erroServicos);
    }
}

// Arranque automatico ao abrir a pagina.
carregarServicos();
