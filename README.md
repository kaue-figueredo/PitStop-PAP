<p align="center">
  <img src="img/logo-pitstop-wide.png" alt="PitStop" width="420">
</p>

<h1 align="center">PitStop — Oficina de Motos</h1>

<p align="center">
  Aplicação web full-stack para uma oficina de motos: loja de peças, marcação de serviços, pagamentos e painel de administração.
  <br>
  Projeto desenvolvido no âmbito da <strong>Prova de Aptidão Profissional (PAP)</strong> do Curso Profissional Técnico de Informática – Sistemas.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/Stripe-635BFF?style=flat-square&logo=stripe&logoColor=white" alt="Stripe">
</p>

---

## ✨ Funcionalidades

- **Loja de peças** — catálogo de produtos com imagens, pesquisa e carrinho de compras.
- **Marcação de serviços** — agendamento na oficina com calendário de disponibilidade por serviço (criar, remarcar e cancelar).
- **Contas de cliente** — registo, login com JWT, verificação de email e recuperação/redefinição de password.
- **Pedidos e pagamentos** — checkout com carrinho, pagamento com cartão via **Stripe**, **MB WAY** ou **transferência bancária**.
- **Painel de administração** — gestão de produtos, serviços, marcações, pedidos e utilizadores.
- **Emails automáticos** — confirmações, lembretes de marcação e pedidos de feedback (Nodemailer / Brevo).
- **Multi-idioma** — interface em português, inglês e hindi (`locales/`).
- **Segurança** — password com hash (bcrypt), JWT, Helmet, CORS restrito, rate limiting e sanitização contra injeção NoSQL.

## 🧱 Arquitetura

```
.
├── *.html              # Páginas do front-end (HTML + CSS + JavaScript puro)
├── css/                # Estilos
├── js/                 # Lógica do front-end (fetch à API, i18n, carrinho, admin...)
├── img/  media/        # Imagens e vídeo
├── locales/            # Traduções (pt, en, hi)
└── back-end/
    ├── server.js       # Ponto de entrada da API Express
    ├── config/         # Ligação ao MongoDB e variáveis de ambiente
    ├── models/         # Modelos Mongoose (User, Produto, Servico, Marcacao, Pedido, Moto)
    ├── routes/         # Rotas REST (/api/auth, /api/produtos, /api/marcacoes, ...)
    ├── controllers/    # Lógica de negócio
    ├── middleware/     # Autenticação, admin, upload de imagens
    ├── jobs/           # Tarefas agendadas (lembretes e feedback por email)
    └── utils/          # Serviço de email, tokens, roles
```

O front-end é estático (HTML/CSS/JS sem framework) e comunica com a API REST em Node.js/Express. Em ambiente local, a API corre em `http://localhost:3000`; fora dele, o front-end usa a URL definida em `js/*.js` (`URL_API_BASE`).

## 🚀 Como correr localmente

### Pré-requisitos

- Node.js 18+
- MongoDB local ou uma conta **MongoDB Atlas**
- (Opcional) conta Stripe em modo de teste, chaves da Brevo/SMTP para emails

### 1. API (back-end)

```bash
cd back-end
npm install
cp .env.example .env
```

Preenche o `back-end/.env` — no mínimo `MONGO_URI` e `JWT_SECRET` (podes gerar um com `openssl rand -base64 48`). As restantes variáveis são opcionais e estão documentadas no `.env.example`.

```bash
npm start
# Servidor ON | http://localhost:3000
```

### 2. Front-end

Serve a raiz do projeto numa porta local (a configuração CORS da API permite `http://localhost:5500`) — por exemplo com a extensão **Live Server** do VS Code ou:

```bash
npx serve -l 5500 .
```

Depois abre `http://localhost:5500`.

### 3. Administração

Define `ADMIN_EMAIL` no `.env` com o email da conta que deve ter acesso ao painel de administração (`admin.html`).

## 🔐 Variáveis de ambiente

Todas as chaves ficam em `back-end/.env` (ignorado pelo Git — nunca commitar). O ficheiro `back-end/.env.example` documenta cada variável: base de dados, JWT, email (Brevo/SMTP), Stripe, pagamentos manuais (MB WAY/IBAN) e Cloudinary.

## 👥 Autores

- **Kauê Figueiredo Mateus de Souza**
- **Gui** (completa aqui o nome completo do teu colega de grupo)

## 📄 Licença

Projeto académico desenvolvido para a PAP. Todos os direitos reservados aos autores.
