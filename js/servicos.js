async function carregarServicos() {
    try {
        const res = await fetch("http://localhost:3000/api/servicos");
        const servicos = await res.json();

        const container = document.getElementById("servicosLista");
        container.innerHTML = "";

        servicos.forEach(serv => {
            container.innerHTML += `
                <div class="servico-card">
                    <h3>${serv.nome}</h3>
                    <p>${serv.descricao}</p>
                    <p><strong>Preço:</strong> ${serv.preco}€</p>
                    <p><strong>Duração:</strong> ${serv.duracao} min</p>
                    <a href="marcacao.html?servico=${serv._id}" class="btn">
                        Agendar
                    </a>
                </div>
            `;
        });

    } catch (err) {
        console.log(err);
        alert("Erro ao carregar serviços.");
    }
}

// Iniciar quando a página abrir
carregarServicos();
