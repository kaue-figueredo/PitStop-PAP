const user = JSON.parse(localStorage.getItem("pitstop_user"));
const token = localStorage.getItem("pitstop_token");

if (!user || !token) window.location.href = "login.html";

document.getElementById("nome").textContent = user.nome;
document.getElementById("email").textContent = user.email;
document.getElementById("telefone").textContent = user.telefone;

async function api(url, method = "GET", body = null) {
    return fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
        },
        body: body ? JSON.stringify(body) : null
    }).then(r => r.json());
}

/* ----- Motos ----- */

async function carregarMotos() {
    const tabela = document.querySelector("#tabela-motos tbody");
    tabela.innerHTML = "<tr><td colspan='3'>A carregar...</td></tr>";

    const motos = await api(`http://localhost:3000/api/motos/minhas?id=${user.id}`);

    tabela.innerHTML = "";

    if (!motos || motos.length === 0) {
        tabela.innerHTML = "<tr><td colspan='3'>Nenhuma moto registada.</td></tr>";
        return;
    }

    motos.forEach(m => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${m.modelo}</td>
            <td>${m.matricula}</td>
            <td>${m.ano}</td>
        `;
        tabela.appendChild(tr);
    });
}

document.getElementById("btnExpandirMoto").addEventListener("click", () => {
    document.getElementById("areaAdicionarMoto").classList.toggle("esconder");
});

document.getElementById("btnGuardarMoto").addEventListener("click", async () => {
    const modelo = document.getElementById("motoModelo").value.trim();
    const matricula = document.getElementById("motoMatricula").value.trim();
    const ano = document.getElementById("motoAno").value.trim();

    if (!modelo || !matricula || !ano) {
        alert("Preenche todos os campos.");
        return;
    }

    await api("http://localhost:3000/api/motos/adicionar", "POST", {
        clienteId: user.id,
        modelo,
        matricula,
        ano
    });

    carregarMotos();
});

/* ----- Histórico ----- */
async function carregarHistorico() {
    const lista = document.getElementById("historico-lista");
    lista.innerHTML = "<li>A carregar...</li>";

    const dados = await api(`http://localhost:3000/api/marcacoes?clienteId=${user.id}`);

    lista.innerHTML = "";

    if (!dados.historico || dados.historico.length === 0) {
        lista.innerHTML = "<li>Nenhum serviço realizado.</li>";
        return;
    }

    dados.historico.forEach(m => {
        const li = document.createElement("li");
        li.innerHTML = `${m.servicoId.nome} — ${m.data}`;
        lista.appendChild(li);
    });
}

/* ----- Marcações ----- */
async function carregarMarcacoes() {
    const lista = document.getElementById("marcacoes-lista");
    lista.innerHTML = "<li>A carregar...</li>";

    const dados = await api(`http://localhost:3000/api/marcacoes?clienteId=${user.id}`);

    lista.innerHTML = "";

    if (!dados.futuras || dados.futuras.length === 0) {
        lista.innerHTML = "<li>Nenhuma marcação.</li>";
        return;
    }

    dados.futuras.forEach(m => {
        const li = document.createElement("li");
        li.innerHTML = `${m.servicoId.nome} — ${m.data} ${m.hora}`;
        lista.appendChild(li);
    });
}

/* ----- Logout ----- */
document.querySelector(".logout-btn").addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "login.html";
});

/* ----- Iniciar ----- */
carregarMotos();
carregarHistorico();
carregarMarcacoes();
