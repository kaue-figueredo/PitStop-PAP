document.querySelector("#regForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.querySelector("#nome").value.trim();
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value.trim();
    const telefone = document.querySelector("#telefone").value.trim();

    if (!nome || !email || !password) {
        alert("Preencha todos os campos obrigatórios.");
        return;
    }

    try {
        const req = await fetch("http://localhost:3000/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nome, email, password, telefone })
        });

        const res = await req.json();

        if (res.msg) {
            alert("Conta criada com sucesso! Faça login.");
            window.location.href = "login.html";
        } else {
            alert(res.erro || "Erro ao criar conta.");
        }
    } catch (error) {
        console.log(error);
        alert("Erro ao conectar ao servidor.");
    }
});
