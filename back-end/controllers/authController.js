// Controller de autenticacao e ciclo de vida de conta.
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
    JWT_SECRET,
    JWT_EXPIRES_IN,
    AUTH_REQUIRE_EMAIL_VERIFIED,
    EMAIL_VERIFICATION_TOKEN_HOURS,
    PASSWORD_RESET_TOKEN_MINUTES,
    APP_BASE_URL,
    PORT
} = require("../config/env");
const { normalizarEmail, roleEfetivaUtilizador } = require("../utils/authRoles");
const { gerarTokenSeguro, hashToken } = require("../utils/emailTokens");
const { enviarEmail } = require("../utils/emailService");

const DURACAO_TOKEN_VERIFICACAO_MS = Math.max(Number(EMAIL_VERIFICATION_TOKEN_HOURS) || 24, 1) * 60 * 60 * 1000;
const DURACAO_TOKEN_RESET_MS = Math.max(Number(PASSWORD_RESET_TOKEN_MINUTES) || 30, 1) * 60 * 1000;
const AMBIENTE_PRODUCAO = String(process.env.NODE_ENV || "").trim().toLowerCase() === "production";

// --- Helpers locais de validacao, serializacao e construcao de URLs ---
function limparTexto(valorOriginal) {
    return typeof valorOriginal === "string" ? valorOriginal.trim() : "";
}

function emailValido(emailOriginal) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(emailOriginal || ""));
}

function serializarUtilizadorPublico(utilizador) {
    return {
        id: String(utilizador?._id || ""),
        nome: utilizador?.nome || "",
        email: utilizador?.email || "",
        telefone: utilizador?.telefone || "",
        role: roleEfetivaUtilizador(utilizador),
        emailVerificado: Boolean(utilizador?.emailVerificado)
    };
}

function criarTokenSessao(utilizadorId) {
    return jwt.sign({ id: utilizadorId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function obterBaseApi(req) {
    const host = req?.get?.("host");
    if (host) return `${req.protocol}://${host}`;
    return `http://localhost:${PORT || 3000}`;
}

function construirUrlFrontend(caminhoRelativo, parametros = {}) {
    const baseFrontend = String(APP_BASE_URL || "http://localhost:5500").trim();
    const url = new URL(caminhoRelativo, `${baseFrontend.replace(/\/+$/, "")}/`);

    Object.entries(parametros).forEach(([chave, valor]) => {
        if (valor === undefined || valor === null || valor === "") return;
        url.searchParams.set(chave, String(valor));
    });

    return url.toString();
}

function construirLinkVerificacaoEmail(req, tokenOriginal) {
    return `${obterBaseApi(req)}/api/auth/verify-email?token=${encodeURIComponent(tokenOriginal)}`;
}

function construirLinkResetPassword(tokenOriginal) {
    return construirUrlFrontend("/redefinirPassword.html", {
        token: tokenOriginal
    });
}

function pedidoPrefereHtml(req) {
    const accept = String(req.headers?.accept || "").toLowerCase();
    return accept.includes("text/html");
}

function respostaVerificacaoEmail(req, res, statusHttp, payloadJson = {}) {
    if (!pedidoPrefereHtml(req)) {
        return res.status(statusHttp).json(payloadJson);
    }

    const sucesso = statusHttp >= 200 && statusHttp < 300;
    const urlDestino = construirUrlFrontend("/login.html", {
        verify: sucesso ? "ok" : "erro",
        mensagem: payloadJson.msg || payloadJson.erro || ""
    });
    return res.redirect(urlDestino);
}

async function sincronizarRole(utilizador) {
    if (!utilizador) return;

    const roleEfetiva = roleEfetivaUtilizador(utilizador);
    if (utilizador.role === roleEfetiva) return;

    utilizador.role = roleEfetiva;
    await utilizador.save();
}

async function prepararTokenVerificacao(utilizador) {
    const tokenOriginal = gerarTokenSeguro();
    utilizador.emailVerificacaoTokenHash = hashToken(tokenOriginal);
    utilizador.emailVerificacaoExpiraEm = new Date(Date.now() + DURACAO_TOKEN_VERIFICACAO_MS);
    await utilizador.save();
    return tokenOriginal;
}

async function prepararTokenReset(utilizador) {
    const tokenOriginal = gerarTokenSeguro();
    utilizador.resetPasswordTokenHash = hashToken(tokenOriginal);
    utilizador.resetPasswordExpiraEm = new Date(Date.now() + DURACAO_TOKEN_RESET_MS);
    await utilizador.save();
    return tokenOriginal;
}

function limparTokenVerificacao(utilizador) {
    utilizador.emailVerificacaoTokenHash = undefined;
    utilizador.emailVerificacaoExpiraEm = undefined;
}

function limparTokenReset(utilizador) {
    utilizador.resetPasswordTokenHash = undefined;
    utilizador.resetPasswordExpiraEm = undefined;
}

async function enviarMensagemVerificacaoEmail(utilizador, linkVerificacao) {
    const assunto = "Confirme o seu email - PITSTOP";
    const horasExpiracao = Math.max(Number(EMAIL_VERIFICATION_TOKEN_HOURS) || 24, 1);
    const texto = [
        `Ola ${utilizador.nome || "cliente"},`,
        "",
        "Recebemos o seu registo na plataforma PITSTOP.",
        `Confirme o seu email neste link: ${linkVerificacao}`,
        `Este link expira em ${horasExpiracao} hora(s).`
    ].join("\n");

    const html = `
        <p>Ola ${utilizador.nome || "cliente"},</p>
        <p>Recebemos o seu registo na plataforma PITSTOP.</p>
        <p>Confirme o seu email no link abaixo:</p>
        <p><a href="${linkVerificacao}">${linkVerificacao}</a></p>
        <p>Este link expira em ${horasExpiracao} hora(s).</p>
    `;

    return enviarEmail({
        para: utilizador.email,
        assunto,
        texto,
        html
    });
}

async function enviarMensagemResetPassword(utilizador, linkResetPassword) {
    const minutosExpiracao = Math.max(Number(PASSWORD_RESET_TOKEN_MINUTES) || 30, 1);
    const assunto = "Recuperacao de password - PITSTOP";
    const texto = [
        `Ola ${utilizador.nome || "cliente"},`,
        "",
        "Recebemos um pedido para alterar a sua password.",
        `Aceda ao seguinte link para continuar: ${linkResetPassword}`,
        `Este link expira em ${minutosExpiracao} minuto(s).`,
        "Se nao pediu esta operacao, pode ignorar este email."
    ].join("\n");

    const html = `
        <p>Ola ${utilizador.nome || "cliente"},</p>
        <p>Recebemos um pedido para alterar a sua password.</p>
        <p>Aceda ao seguinte link para continuar:</p>
        <p><a href="${linkResetPassword}">${linkResetPassword}</a></p>
        <p>Este link expira em ${minutosExpiracao} minuto(s).</p>
        <p>Se nao pediu esta operacao, pode ignorar este email.</p>
    `;

    return enviarEmail({
        para: utilizador.email,
        assunto,
        texto,
        html
    });
}

async function enviarMensagemPasswordAlterada(utilizador) {
    return enviarEmail({
        para: utilizador.email,
        assunto: "Password alterada - PITSTOP",
        texto: "A sua password foi alterada com sucesso. Se nao reconhece esta acao, contacte a oficina de imediato.",
        html: "<p>A sua password foi alterada com sucesso.</p><p>Se nao reconhece esta acao, contacte a oficina de imediato.</p>"
    });
}

function criarRespostaEmail(resultadoEmail, mensagens = {}) {
    const emailEnviado = Boolean(resultadoEmail?.enviado);
    return {
        emailEnviado,
        emailErro: emailEnviado ? "" : (resultadoEmail?.motivo || "erro_envio"),
        msg: emailEnviado
            ? (mensagens.sucesso || "Email enviado com sucesso.")
            : (mensagens.falha || "Nao foi possivel enviar o email.")
    };
}

// Endpoints publicos/privados do ciclo de autenticacao e conta.
module.exports = {
    // Regista um novo utilizador e prepara o fluxo de verificacao por email.
    async register(req, res) {
        try {
            const nome = limparTexto(req.body?.nome);
            const email = normalizarEmail(req.body?.email);
            const password = limparTexto(req.body?.password);
            const telefone = limparTexto(req.body?.telefone);

            if (!nome || !email || !password) {
                return res.status(400).json({ erro: "Nome, email e password sao obrigatorios." });
            }

            if (!emailValido(email)) {
                return res.status(400).json({ erro: "Email invalido." });
            }

            if (password.length < 6) {
                return res.status(400).json({ erro: "A password deve ter pelo menos 6 caracteres." });
            }

            const utilizadorExistente = await User.findOne({ email }).select("_id");
            if (utilizadorExistente) {
                return res.status(409).json({ erro: "Ja existe uma conta com este email." });
            }

            const novoUtilizador = new User({
                nome,
                email,
                password,
                telefone,
                role: "cliente",
                emailVerificado: false
            });

            novoUtilizador.role = roleEfetivaUtilizador(novoUtilizador);

            const tokenVerificacao = gerarTokenSeguro();
            novoUtilizador.emailVerificacaoTokenHash = hashToken(tokenVerificacao);
            novoUtilizador.emailVerificacaoExpiraEm = new Date(Date.now() + DURACAO_TOKEN_VERIFICACAO_MS);
            await novoUtilizador.save();

            const linkVerificacao = construirLinkVerificacaoEmail(req, tokenVerificacao);

            const resultadoEmail = await enviarMensagemVerificacaoEmail(novoUtilizador, linkVerificacao);
            const resposta = {
                ...criarRespostaEmail(resultadoEmail, {
                    sucesso: "Conta criada com sucesso. Foi enviado um email de verificacao.",
                    falha: "Conta criada com sucesso, mas nao foi possivel enviar o email de verificacao."
                }),
                emailVerificacaoPendente: true
            };

            if (!AMBIENTE_PRODUCAO) {
                resposta.linkVerificacaoDev = linkVerificacao;
            }

            res.status(201).json(resposta);
        } catch (erroRegistoAuth) {
            console.error("Erro no registo:", erroRegistoAuth);

            if (erroRegistoAuth?.code === 11000) {
                return res.status(409).json({ erro: "Ja existe uma conta com este email." });
            }

            return res.status(500).json({ erro: "Nao foi possivel concluir o registo." });
        }
    },

    // Valida credenciais e devolve token JWT + perfil publico.
    async login(req, res) {
        try {
            const email = normalizarEmail(req.body?.email);
            const password = limparTexto(req.body?.password);

            if (!email || !password) {
                return res.status(400).json({ erro: "Email e password sao obrigatorios." });
            }

            const utilizador = await User.findOne({ email });
            if (!utilizador) {
                return res.status(401).json({ erro: "Credenciais invalidas." });
            }

            const passwordValida = await utilizador.validarPassword(password);
            if (!passwordValida) {
                return res.status(401).json({ erro: "Credenciais invalidas." });
            }

            if (AUTH_REQUIRE_EMAIL_VERIFIED && !utilizador.emailVerificado) {
                return res.status(403).json({
                    erro: "Email ainda nao verificado. Verifique a sua caixa de entrada.",
                    codigo: "email_nao_verificado"
                });
            }

            await sincronizarRole(utilizador);

            const token = criarTokenSessao(utilizador._id);
            const resposta = {
                token,
                user: serializarUtilizadorPublico(utilizador)
            };

            if (!utilizador.emailVerificado) {
                resposta.aviso = "Conta sem verificacao de email.";
            }

            return res.json(resposta);
        } catch (erroLoginAuth) {
            console.error("Erro no login:", erroLoginAuth);
            return res.status(500).json({ erro: "Nao foi possivel efetuar login." });
        }
    },

    // Permite ao utilizador autenticado trocar a propria password.
    async alterarPassword(req, res) {
        try {
            const passwordAtual = limparTexto(req.body?.passwordAtual);
            const novaPassword = limparTexto(req.body?.novaPassword);

            if (!passwordAtual || !novaPassword) {
                return res.status(400).json({ erro: "passwordAtual e novaPassword sao obrigatorios." });
            }

            if (novaPassword.length < 6) {
                return res.status(400).json({ erro: "A nova password deve ter pelo menos 6 caracteres." });
            }

            const utilizador = await User.findById(req.userId);
            if (!utilizador) {
                return res.status(404).json({ erro: "Utilizador nao encontrado." });
            }

            const passwordValida = await utilizador.validarPassword(passwordAtual);
            if (!passwordValida) {
                return res.status(401).json({ erro: "Password atual invalida." });
            }

            utilizador.password = novaPassword;
            limparTokenReset(utilizador);
            await utilizador.save();

            await enviarMensagemPasswordAlterada(utilizador);

            return res.json({ msg: "Password atualizada com sucesso." });
        } catch (erroAlterarPasswordAuth) {
            console.error("Erro ao alterar password:", erroAlterarPasswordAuth);
            return res.status(500).json({ erro: "Nao foi possivel alterar a password." });
        }
    },

    // Consome o token de verificacao e marca o email como confirmado.
    async verificarEmail(req, res) {
        try {
            const token = limparTexto(req.query?.token || req.body?.token);
            if (!token) {
                return respostaVerificacaoEmail(req, res, 400, { erro: "Token de verificacao nao fornecido." });
            }

            const tokenHash = hashToken(token);
            const utilizador = await User.findOne({
                emailVerificacaoTokenHash: tokenHash,
                emailVerificacaoExpiraEm: { $gt: new Date() }
            });

            if (!utilizador) {
                return respostaVerificacaoEmail(req, res, 400, {
                    erro: "Token invalido ou expirado. Peca novo link de verificacao."
                });
            }

            utilizador.emailVerificado = true;
            utilizador.emailVerificadoEm = new Date();
            limparTokenVerificacao(utilizador);
            await sincronizarRole(utilizador);
            await utilizador.save();

            return respostaVerificacaoEmail(req, res, 200, { msg: "Email verificado com sucesso." });
        } catch (erroVerificarEmailAuth) {
            console.error("Erro ao verificar email:", erroVerificarEmailAuth);
            return respostaVerificacaoEmail(req, res, 500, { erro: "Nao foi possivel verificar o email." });
        }
    },

    // Reemite um novo link de verificacao para contas pendentes.
    async reenviarVerificacaoEmail(req, res) {
        try {
            const email = normalizarEmail(req.body?.email);
            if (!email) {
                return res.status(400).json({ erro: "Email obrigatorio." });
            }

            const utilizador = await User.findOne({ email });
            if (!utilizador) {
                return res.json({ msg: "Se o email existir, foi enviado um novo link de verificacao." });
            }

            if (utilizador.emailVerificado) {
                return res.json({ msg: "Este email ja esta verificado." });
            }

            const tokenVerificacao = await prepararTokenVerificacao(utilizador);
            const linkVerificacao = construirLinkVerificacaoEmail(req, tokenVerificacao);

            const resultadoEmail = await enviarMensagemVerificacaoEmail(utilizador, linkVerificacao);
            const resposta = criarRespostaEmail(resultadoEmail, {
                sucesso: "Novo link de verificacao enviado com sucesso.",
                falha: "Nao foi possivel enviar um novo email de verificacao."
            });

            if (!AMBIENTE_PRODUCAO) {
                resposta.linkVerificacaoDev = linkVerificacao;
            }

            res.json(resposta);
        } catch (erroReenviarAuth) {
            console.error("Erro ao reenviar verificacao:", erroReenviarAuth);
            return res.status(500).json({ erro: "Nao foi possivel reenviar a verificacao." });
        }
    },

    // Endpoint de polling usado pelo frontend apos o registo.
    async statusVerificacaoEmail(req, res) {
        try {
            const email = normalizarEmail(req.body?.email || req.query?.email);
            if (!email) {
                return res.status(400).json({ erro: "Email obrigatorio." });
            }

            const utilizador = await User.findOne({ email }).select("emailVerificado");
            if (!utilizador) {
                return res.json({ verificado: false });
            }

            return res.json({ verificado: Boolean(utilizador.emailVerificado) });
        } catch (erroStatusVerificacao) {
            console.error("Erro ao obter estado de verificacao:", erroStatusVerificacao);
            return res.status(500).json({ erro: "Nao foi possivel obter o estado de verificacao." });
        }
    },

    // Gera um token temporario e envia o link de recuperacao de password.
    async pedirResetPassword(req, res) {
        try {
            const email = normalizarEmail(req.body?.email);
            if (!email) {
                return res.status(400).json({ erro: "Email obrigatorio." });
            }

            const utilizador = await User.findOne({ email });
            if (!utilizador) {
                return res.json({ msg: "Se o email existir, recebera instrucoes para recuperar a password." });
            }

            const tokenReset = await prepararTokenReset(utilizador);
            const linkResetPassword = construirLinkResetPassword(tokenReset);

            const resultadoEmail = await enviarMensagemResetPassword(utilizador, linkResetPassword);
            const resposta = criarRespostaEmail(resultadoEmail, {
                sucesso: "Se o email existir, foi enviado um link para recuperar a password.",
                falha: "Nao foi possivel enviar o email de recuperacao neste momento."
            });

            if (!AMBIENTE_PRODUCAO) {
                resposta.linkResetDev = linkResetPassword;
            }

            res.json(resposta);
        } catch (erroResetPedidoAuth) {
            console.error("Erro ao pedir reset de password:", erroResetPedidoAuth);
            return res.status(500).json({ erro: "Nao foi possivel processar o pedido de reset." });
        }
    },

    // Consome o token de reset e grava a nova password do utilizador.
    async resetPassword(req, res) {
        try {
            const token = limparTexto(req.body?.token);
            const novaPassword = limparTexto(req.body?.novaPassword);

            if (!token || !novaPassword) {
                return res.status(400).json({ erro: "Token e novaPassword sao obrigatorios." });
            }

            if (novaPassword.length < 6) {
                return res.status(400).json({ erro: "A nova password deve ter pelo menos 6 caracteres." });
            }

            const tokenHash = hashToken(token);
            const utilizador = await User.findOne({
                resetPasswordTokenHash: tokenHash,
                resetPasswordExpiraEm: { $gt: new Date() }
            });

            if (!utilizador) {
                return res.status(400).json({ erro: "Token de reset invalido ou expirado." });
            }

            utilizador.password = novaPassword;
            limparTokenReset(utilizador);
            await utilizador.save();

            await enviarMensagemPasswordAlterada(utilizador);

            return res.json({ msg: "Password redefinida com sucesso." });
        } catch (erroResetPasswordAuth) {
            console.error("Erro ao redefinir password:", erroResetPasswordAuth);
            return res.status(500).json({ erro: "Nao foi possivel redefinir a password." });
        }
    }
};
