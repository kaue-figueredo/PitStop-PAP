document.querySelector("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value.trim();

    if (!email || !password) {
        alert("Preencha todos os campos.");
        return;
    }

    try {
        const req = await fetch("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const res = await req.json();

        if (res.token && res.user) {
            localStorage.setItem("pitstop_token", res.token);
            localStorage.setItem("pitstop_user", JSON.stringify(res.user));

            alert("Login efetuado com sucesso!");
            window.location.href = "index.html";
        } else {
            alert(res.erro || "Erro ao efetuar login.");
        }
    } catch (error) {
        alert("Erro de ligação ao servidor.");
        console.log(error);
    }
});
