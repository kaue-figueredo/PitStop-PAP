// Seletores
const dateInput = document.getElementById("date");
const servicoSelect = document.getElementById("service");
const horariosSelect = document.getElementById("time");


// -------------------------------
// 1. Carregar serviços
// -------------------------------
async function loadServices() {
    try {
        const res = await fetch("http://localhost:3000/api/servicos");
        const servicos = await res.json();

        servicoSelect.innerHTML = `<option value="">Selecione um serviço</option>`;

        servicos.forEach(s => {
            servicoSelect.innerHTML += `
                <option value="${s._id}">
                    ${s.nome} — €${s.preco}
                </option>`;
        });

    } catch (err) {
        console.error("Erro ao carregar serviços:", err);
        servicoSelect.innerHTML = `<option value="">Erro ao carregar</option>`;
    }
}


// -------------------------------
// 2. Carregar horários disponíveis
// -------------------------------
async function loadHorarios() {
    const data = dateInput.dataset.iso;  // <-- formato correto
    const servicoId = servicoSelect.value;

    if (!data || !servicoId) {
        horariosSelect.innerHTML = `<option value="">Escolha um horário</option>`;
        return;
    }

    try {
        const res = await fetch(
            `http://localhost:3000/api/marcacoes/disponibilidade?data=${data}&servicoId=${servicoId}`
        );

        const json = await res.json();

        horariosSelect.innerHTML = "";

        if (!json.horarios || json.horarios.length === 0) {
            horariosSelect.innerHTML = `<option value="">Sem horários disponíveis</option>`;
            return;
        }

        json.horarios.forEach(h => {
            horariosSelect.innerHTML += `
                <option value="${h.hora}" ${h.livre ? "" : "disabled"}>
                    ${h.hora} ${h.livre ? "" : "(ocupado)"}
                </option>`;
        });

    } catch (err) {
        console.error("Erro ao carregar horários:", err);
        horariosSelect.innerHTML = `<option value="">Erro ao carregar</option>`;
    }
}


// -------------------------------
// 3. Flatpickr — CORRIGIDO
// -------------------------------
flatpickr("#date", {
    dateFormat: "d/m/Y",
    altInput: true,
    altFormat: "d/m/Y",
    minDate: "today",
    locale: "pt",
    disable: [
        date => date.getDay() === 0
    ],
    onChange: function (selectedDates, dateStr) {
        if (selectedDates.length > 0) {
            const d = selectedDates[0];
            dateInput.dataset.iso = d.toISOString().split("T")[0];  // <-- formato certo
            loadHorarios();
        }
    }
});


// Eventos
servicoSelect.addEventListener("change", loadHorarios);


// -------------------------------
// 4. SUBMIT — agora funciona
// -------------------------------
document.getElementById("bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();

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
        data: dateInput.dataset.iso,   // <-- data REAL em YYYY-MM-DD
        hora: horariosSelect.value,
        notas: document.querySelector("[name='notes']").value
    };

    try {
        const res = await fetch("http://localhost:3000/api/marcacoes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const json = await res.json();

        if (!res.ok) {
            alert(json.message || "Erro ao enviar marcação.");
            return;
        }

        alert("Marcação enviada com sucesso!");
        e.target.reset();
        horariosSelect.innerHTML = `<option value="">Escolha um horário</option>`;

    } catch (err) {
        console.error(err);
        alert("Erro ao comunicar com o servidor.");
    }
});


// Inicializar
loadServices();
