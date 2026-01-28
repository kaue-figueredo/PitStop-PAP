console.log("SCRIPT MARCACAO.JS CARREGADO");  // debug

// =============================
// SELETORES
// =============================
const dateInput = document.getElementById("date");
const servicoSelect = document.getElementById("service");
const horariosSelect = document.getElementById("time");


// =============================
// 1. CARREGAR SERVIÇOS
// =============================
async function loadServices() {
    console.log("Carregando serviços...");
    try {
        const res = await fetch("http://localhost:3000/api/servicos");
        const servicos = await res.json();
        console.log("SERVICOS ->", servicos);

        servicoSelect.innerHTML = `<option value="">Selecione um serviço</option>`;
        servicos.forEach(s => {
            servicoSelect.innerHTML += `<option value="${s._id}">${s.nome} — €${s.preco}</option>`;
        });

    } catch (err) {
        console.error("Erro ao carregar serviços:", err);
    }
}


// =============================
// 2. CARREGAR HORÁRIOS
// =============================
async function loadHorarios() {
    const data = dateInput.dataset.iso;
    const servicoId = servicoSelect.value;

    console.log("Carregar horários:", data, servicoId);

    if (!data || !servicoId) {
        horariosSelect.innerHTML = `<option value="">Escolha um horário</option>`;
        return;
    }

    try {
        const res = await fetch(`http://localhost:3000/api/marcacoes/disponibilidade?data=${data}&servicoId=${servicoId}`);
        const json = await res.json();

        console.log("HORARIOS ->", json);

        horariosSelect.innerHTML = "";

        if (!json.horarios?.length) {
            horariosSelect.innerHTML = `<option value="">Sem horários disponíveis</option>`;
            return;
        }

        json.horarios.forEach(h => {
            horariosSelect.innerHTML += `<option value="${h.hora}" ${h.livre ? "" : "disabled"}>${h.hora}</option>`;
        });

    } catch (err) {
        console.error("Erro ao obter horários:", err);
    }
}


// =============================
// 3. FLATPICKR
// =============================
flatpickr("#date", {
    dateFormat: "d/m/Y",
    altInput: true,
    altFormat: "d/m/Y",
    minDate: "today",
    locale: "pt",
    disable: [d => d.getDay() === 0],
    onChange: function (selected) {
        if (!selected.length) return;
        dateInput.dataset.iso = selected[0].toISOString().split("T")[0];
        console.log("DATA ISO:", dateInput.dataset.iso);
        loadHorarios();
    }
});

servicoSelect.addEventListener("change", loadHorarios);


// =============================
// 4. SUBMIT FORM
// =============================
document.getElementById("bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    console.log("SUBMIT DISPARADO");

    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return alert("Precisa de fazer login!");

    const payload = {
        clienteId: user.id,
        servicoId: servicoSelect.value,
        nome: document.querySelector("[name='name']").value,
        telefone: document.querySelector("[name='phone']").value,
        email: document.querySelector("[name='email']").value,
        matricula: document.querySelector("[name='plate']").value,
        modelo: document.querySelector("[name='model']").value,
        data: dateInput.dataset.iso,
        hora: horariosSelect.value,
        notas: document.querySelector("[name='notes']").value
    };

    console.log("PAYLOAD ->", payload);

    try {
        const res = await fetch("http://localhost:3000/api/marcacoes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const text = await res.text();
        console.log("RAW RESPONSE:", text);

        let json;
        try { json = JSON.parse(text); }
        catch { console.warn("Resposta NÃO é JSON!", text); }

        if (!res.ok) {
            alert(json?.message || "Erro ao enviar.");
            return;
        }

        alert("Marcação enviada com sucesso!");
        e.target.reset();
        horariosSelect.innerHTML = `<option value="">Escolha um horário</option>`;

    } catch (err) {
        console.error("ERRO FETCH:", err);
    }
});

// =============================
// INICIAR
// =============================
loadServices();
