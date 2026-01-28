const API_URL = "http://localhost:3000/api/user";

// Carregar dados
window.onload = async () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return (window.location.href = "login.html");

    const resp = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const user = await resp.json();

    document.getElementById("nomeUser").innerText = user.nome;
    document.getElementById("emailUser").innerText = user.email;
    document.getElementById("dataUser").innerText =
      new Date(user.createdAt).toLocaleDateString("pt-PT");

    document.getElementById("editNome").value = user.nome;
    document.getElementById("editEmail").value = user.email;
  } catch (err) {
    console.error(err);
  }
};

// Mostrar editor
document.getElementById("editarBtn").onclick = () => {
  document.getElementById("editarCard").classList.remove("hide");
};

// Guardar alterações
document.getElementById("editarForm").onsubmit = async (e) => {
  e.preventDefault();

  const token = localStorage.getItem("token");

  const formData = new FormData();
  formData.append("nome", document.getElementById("editNome").value);
  formData.append("email", document.getElementById("editEmail").value);

  const resp = await fetch(`${API_URL}/update`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });

  if (resp.ok) {
    alert("Perfil atualizado com sucesso!");
    location.reload();
  }
};

// Logout
document.getElementById("logoutBtn").onclick = () => {
  localStorage.removeItem("token");
  window.location.href = "login.html";
};

// Apagar conta
document.getElementById("deleteBtn").onclick = async () => {
  if (!confirm("Tens a certeza que queres apagar a conta?")) return;

  const token = localStorage.getItem("token");

  await fetch(`${API_URL}/delete`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` }
  });

  localStorage.removeItem("token");
  window.location.href = "index.html";
};
