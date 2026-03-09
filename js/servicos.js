// Carrega os servicos da API e renderiza cards na pagina de servicos.
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

async function carregarServicos() {
    try {
        const respostaHttp = await fetch(`${obterUrlApiBase()}/api/servicos`);
        const listaServicos = await respostaHttp.json();

        const containerServicos = document.getElementById("servicosLista");
        containerServicos.innerHTML = "";

        // Renderiza cada servico com link direto para agendamento.
        listaServicos.forEach(servicoItem => {
            containerServicos.innerHTML += `
                <div class="servico-card">
                    <h3>${servicoItem.nome}</h3>
                    <p>${servicoItem.descricao}</p>
                    <p><strong>Preco:</strong> ${servicoItem.preco} EUR</p>
                    <p><strong>Duracao:</strong> ${servicoItem.duracao} min</p>
                    <a href="marcacao.html?servico=${servicoItem._id}" class="btn">
                        Agendar
                    </a>
                </div>
            `;
        });
    } catch (erroServicos) {
        console.log(erroServicos);
        alert("Erro ao carregar servicos.");
    }
}

// Arranque automatico ao abrir a pagina.
carregarServicos();
