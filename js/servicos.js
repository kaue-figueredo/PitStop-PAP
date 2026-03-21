// Listagem publica de servicos com CTA direto para a marcacao.
// Carrega os servicos da API e renderiza cards na pagina de servicos.
function obterUrlApiBase() {
    const hostnameAtual = window.location.hostname;
    const emAmbienteLocal = hostnameAtual === "localhost" || hostnameAtual === "127.0.0.1";
    return emAmbienteLocal ? "http://localhost:3000" : "https://pitstop-pap.onrender.com";
}

function normalizarTextoServico(textoOriginal) {
    if (!textoOriginal) return "";

    const idiomaAtual = window.i18n?.getLang?.() || localStorage.getItem("pitstop_lang") || document.documentElement.lang || "pt";
    if (idiomaAtual !== "pt") return String(textoOriginal);

    const substituicoes = [
        [/\bPre-Inspecao\b/g, "Pré-Inspeção"],
        [/\bpre-inspecao\b/g, "pré-inspeção"],
        [/\bDiagnostico\b/g, "Diagnóstico"],
        [/\bdiagnostico\b/g, "diagnóstico"],
        [/\bEletrico\b/g, "Elétrico"],
        [/\beletrico\b/g, "elétrico"],
        [/\bRevisao\b/g, "Revisão"],
        [/\brevisao\b/g, "revisão"],
        [/\bManutencao\b/g, "Manutenção"],
        [/\bmanutencao\b/g, "manutenção"],
        [/\bTravoes\b/g, "Travões"],
        [/\btravoes\b/g, "travões"],
        [/\bSuspensao\b/g, "Suspensão"],
        [/\bsuspensao\b/g, "suspensão"],
        [/\bEquilibrio\b/g, "Equilíbrio"],
        [/\bequilibrio\b/g, "equilíbrio"],
        [/\bInspecao\b/g, "Inspeção"],
        [/\binspecao\b/g, "inspeção"],
        [/\bOleo\b/g, "Óleo"],
        [/\boleo\b/g, "óleo"],
        [/\bAfinacao\b/g, "Afinação"],
        [/\bafinacao\b/g, "afinação"],
        [/\bReparacao\b/g, "Reparação"],
        [/\breparacao\b/g, "reparação"]
    ];

    return substituicoes.reduce(
        (textoAtual, [padrao, substituicao]) => textoAtual.replace(padrao, substituicao),
        String(textoOriginal)
    );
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
                    <h3>${normalizarTextoServico(servicoItem.nome)}</h3>
                    <p>${normalizarTextoServico(servicoItem.descricao)}</p>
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
