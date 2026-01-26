// SE O UTILIZADOR NÃO TIVER TOKEN, REDIRECIONA PARA LOGIN
const token = localStorage.getItem("token");
if (!token) {
    window.location.href = "login.html";
}

// BUSCAR DADOS DO UTILIZADOR
async function carregarUser() {
    try {
        const res = await fetch("http://localhost:3000/api/auth/me", {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": token
            }
        });

        const data = await res.json();

        // SE O TOKEN FOR INVÁLIDO → LOGOUT
        if (!res.ok) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "login.html";
            return;
        }

        // MOSTRAR DADOS NA PÁGINA
        document.getElementById("userInfo").innerHTML = `
            <h2>Bem-vindo, ${data.nome}</h2>
            <p><strong>Email:</strong> ${data.email}</p>
            <p><strong>Telefone:</strong> ${data.telefone || "Não definido"}</p>
            <p><strong>Conta criada em:</strong> ${new Date(data.dataRegisto).toLocaleDateString("pt-PT")}</p>
        `;

    } catch (err) {
        console.log(err);
        alert("Erro ao carregar os dados.");
    }
}

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
});

// INICIAR
carregarUser();
