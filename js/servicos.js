// Listagem publica de servicos com CTA direto para a marcacao.
// Carrega os servicos da API e renderiza cards na pagina de servicos.
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

// Busca servicos na API e desenha os cards publicos da pagina.
// --- Carga e renderizacao da listagem publica ---
async function carregarServicos() {
    const containerServicos = document.getElementById("servicosLista");
    if (!containerServicos) return;

    // Mostrar loading enquanto espera
    containerServicos.innerHTML = `<p style="color:#aaa;grid-column:1/-1;text-align:center;padding:2rem;">A carregar serviços...</p>`;

    try {
        const respostaHttp = await fetch(`${obterUrlApiBase()}/api/servicos`);
        if (!respostaHttp.ok) throw new Error("Erro HTTP " + respostaHttp.status);
        const listaServicos = await respostaHttp.json();

        containerServicos.innerHTML = "";

        if (!listaServicos.length) {
            containerServicos.innerHTML = `<p style="color:#aaa;grid-column:1/-1;text-align:center;padding:2rem;">Nenhum serviço disponível.</p>`;
            return;
        }

        // Monta cada card publico com CTA direto para a marcacao.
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
        containerServicos.innerHTML = `<p style="color:#ff4d4d;grid-column:1/-1;text-align:center;padding:2rem;">Erro ao carregar serviços. Tenta recarregar a página.</p>`;
    }
}

// Arranque automatico ao abrir a pagina.
carregarServicos();
