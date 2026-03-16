const { enviarEmail } = require("./emailService");

function limparTexto(valorOriginal) {
    return typeof valorOriginal === "string" ? valorOriginal.trim() : "";
}

function escaparHtml(valorOriginal) {
    return String(valorOriginal || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatarDataHora(dataTexto, horaTexto) {
    const data = limparTexto(dataTexto);
    const hora = limparTexto(horaTexto);
    if (!data && !hora) return "A confirmar";
    if (!data) return hora || "A confirmar";
    if (!hora) return data;
    return `${data} as ${hora}`;
}

function formatarMoeda(valor) {
    const numero = Number(valor || 0);
    return Number.isFinite(numero)
        ? numero.toLocaleString("pt-PT", { style: "currency", currency: "EUR" })
        : "EUR 0,00";
}

function traduzirMetodoPagamento(metodoOriginal) {
    const metodo = limparTexto(metodoOriginal).toLowerCase();
    if (metodo === "balcao" || metodo === "oficina") return "Pagamento na oficina";
    if (metodo === "mbway") return "MB WAY";
    if (metodo === "cartao") return "Cartao";
    if (metodo === "transferencia") return "Transferencia";
    return "Pagamento na oficina";
}

function gerarCodigoRecibo(prefixo, idEntidade, dataReferencia = new Date()) {
    const sufixo = String(idEntidade || "").slice(-6).toUpperCase() || "000000";
    const ano = dataReferencia.getFullYear();
    const mes = String(dataReferencia.getMonth() + 1).padStart(2, "0");
    const dia = String(dataReferencia.getDate()).padStart(2, "0");
    return `${prefixo}-${ano}${mes}${dia}-${sufixo}`;
}

function montarHtmlListaItens(itens = []) {
    if (!Array.isArray(itens) || !itens.length) {
        return "<p>Sem itens associados.</p>";
    }

    const linhas = itens.map(item => {
        const nome = limparTexto(item?.nome) || "Item";
        const quantidade = Math.max(1, Number(item?.quantidade) || 1);
        const preco = formatarMoeda(Number(item?.preco) || 0);
        return `<li>${escaparHtml(nome)} - ${quantidade} x ${escaparHtml(preco)}</li>`;
    });

    return `<ul>${linhas.join("")}</ul>`;
}

function montarLinhasClientePedido(cliente = {}, endereco = {}, notas = "") {
    const nome = limparTexto(cliente?.nome);
    const email = limparTexto(cliente?.email);
    const telefone = limparTexto(cliente?.telefone);
    const morada = limparTexto(endereco?.morada);
    const codigoPostal = limparTexto(endereco?.codigoPostal);
    const localidade = limparTexto(endereco?.localidade);
    const nota = limparTexto(notas);

    const linhas = [];
    if (nome) linhas.push({ label: "Nome", valor: nome });
    if (email) linhas.push({ label: "Email", valor: email });
    if (telefone) linhas.push({ label: "Telefone", valor: telefone });
    if (morada) linhas.push({ label: "Morada", valor: morada });
    if (codigoPostal || localidade) linhas.push({ label: "Localidade", valor: [codigoPostal, localidade].filter(Boolean).join(" ") });
    if (nota) linhas.push({ label: "Notas", valor: nota });

    return linhas;
}

function montarTextoDadosPedido(cliente = {}, endereco = {}, notas = "") {
    const linhas = montarLinhasClientePedido(cliente, endereco, notas);
    if (!linhas.length) return [];
    return [
        "Dados do cliente:",
        ...linhas.map(linha => `${linha.label}: ${linha.valor}`)
    ];
}

function montarHtmlDadosPedido(cliente = {}, endereco = {}, notas = "") {
    const linhas = montarLinhasClientePedido(cliente, endereco, notas);
    if (!linhas.length) return "";

    return `
        <p><strong>Dados do cliente:</strong></p>
        <ul>
            ${linhas.map(linha => `<li><strong>${escaparHtml(linha.label)}:</strong> ${escaparHtml(linha.valor)}</li>`).join("")}
        </ul>
    `;
}

async function enviarConfirmacaoMarcacao({
    para,
    nome,
    referencia,
    servicoNome,
    data,
    hora,
    metodoPagamento,
    valorServico
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const assunto = `Marcacao confirmada - ${referencia || "PITSTOP"}`;
    const dataHora = formatarDataHora(data, hora);
    const pagamento = traduzirMetodoPagamento(metodoPagamento);
    const valor = formatarMoeda(valorServico);
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "A sua marcacao foi confirmada com sucesso.",
        `Referencia: ${referencia || "-"}`,
        `Servico: ${servicoNome || "Servico PITSTOP"}`,
        `Data/Hora: ${dataHora}`,
        `Metodo de pagamento: ${pagamento}`,
        `Valor estimado: ${valor}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>A sua marcacao foi confirmada com sucesso.</p>
        <p><strong>Referencia:</strong> ${referencia || "-"}</p>
        <p><strong>Servico:</strong> ${servicoNome || "Servico PITSTOP"}</p>
        <p><strong>Data/Hora:</strong> ${dataHora}</p>
        <p><strong>Metodo de pagamento:</strong> ${pagamento}</p>
        <p><strong>Valor estimado:</strong> ${valor}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarLembreteMarcacao({
    para,
    nome,
    referencia,
    servicoNome,
    data,
    hora
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const assunto = `Lembrete da sua marcacao - ${referencia || "PITSTOP"}`;
    const dataHora = formatarDataHora(data, hora);
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Lembramos que tem uma marcacao agendada para as proximas 24 horas.",
        `Referencia: ${referencia || "-"}`,
        `Servico: ${servicoNome || "Servico PITSTOP"}`,
        `Data/Hora: ${dataHora}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Lembramos que tem uma marcacao agendada para as proximas 24 horas.</p>
        <p><strong>Referencia:</strong> ${referencia || "-"}</p>
        <p><strong>Servico:</strong> ${servicoNome || "Servico PITSTOP"}</p>
        <p><strong>Data/Hora:</strong> ${dataHora}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarAtualizacaoMarcacao({
    para,
    nome,
    referencia,
    status,
    servicoNome,
    data,
    hora,
    mensagemExtra
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const statusNormalizado = limparTexto(status).toLowerCase();
    const tituloStatus = statusNormalizado === "cancelled" ? "cancelada" : "atualizada";
    const assunto = `Marcacao ${tituloStatus} - ${referencia || "PITSTOP"}`;
    const dataHora = formatarDataHora(data, hora);
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        `A sua marcacao foi ${tituloStatus}.`,
        `Referencia: ${referencia || "-"}`,
        `Servico: ${servicoNome || "Servico PITSTOP"}`,
        `Data/Hora: ${dataHora}`,
        mensagemExtra ? `Detalhe: ${mensagemExtra}` : ""
    ].filter(Boolean).join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>A sua marcacao foi <strong>${tituloStatus}</strong>.</p>
        <p><strong>Referencia:</strong> ${referencia || "-"}</p>
        <p><strong>Servico:</strong> ${servicoNome || "Servico PITSTOP"}</p>
        <p><strong>Data/Hora:</strong> ${dataHora}</p>
        ${mensagemExtra ? `<p><strong>Detalhe:</strong> ${mensagemExtra}</p>` : ""}
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarPagamentoMarcacao({
    para,
    nome,
    referencia,
    servicoNome,
    valorServico,
    metodoPagamento
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const assunto = `Pagamento confirmado - Marcacao ${referencia || "PITSTOP"}`;
    const valor = formatarMoeda(valorServico);
    const pagamento = traduzirMetodoPagamento(metodoPagamento);
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Confirmamos o pagamento da sua marcacao.",
        `Referencia: ${referencia || "-"}`,
        `Servico: ${servicoNome || "Servico PITSTOP"}`,
        `Metodo: ${pagamento}`,
        `Valor: ${valor}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Confirmamos o pagamento da sua marcacao.</p>
        <p><strong>Referencia:</strong> ${referencia || "-"}</p>
        <p><strong>Servico:</strong> ${servicoNome || "Servico PITSTOP"}</p>
        <p><strong>Metodo:</strong> ${pagamento}</p>
        <p><strong>Valor:</strong> ${valor}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarReciboMarcacao({
    para,
    nome,
    referencia,
    idMarcacao,
    valorServico
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const codigoRecibo = gerarCodigoRecibo("RCM", idMarcacao);
    const valor = formatarMoeda(valorServico);
    const assunto = `Recibo da marcacao ${referencia || "PITSTOP"}`;
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Segue o recibo da sua marcacao.",
        `Numero de recibo: ${codigoRecibo}`,
        `Referencia da marcacao: ${referencia || "-"}`,
        `Total pago: ${valor}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Segue o recibo da sua marcacao.</p>
        <p><strong>Numero de recibo:</strong> ${codigoRecibo}</p>
        <p><strong>Referencia da marcacao:</strong> ${referencia || "-"}</p>
        <p><strong>Total pago:</strong> ${valor}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarConfirmacaoPedido({
    para,
    nome,
    idPedido,
    itens,
    total,
    metodoPagamento,
    cliente,
    endereco,
    notas
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const referencia = String(idPedido || "").slice(-6).toUpperCase() || "PEDIDO";
    const assunto = `Pedido recebido - ${referencia}`;
    const pagamento = traduzirMetodoPagamento(metodoPagamento);
    const totalFormatado = formatarMoeda(total);
    const itensTexto = (Array.isArray(itens) ? itens : []).map(item => {
        const nomeItem = limparTexto(item?.nome) || "Item";
        const quantidade = Math.max(1, Number(item?.quantidade) || 1);
        const preco = formatarMoeda(Number(item?.preco) || 0);
        return `- ${nomeItem} | ${quantidade} x ${preco}`;
    });

    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Recebemos o seu pedido com sucesso.",
        `Referencia: ${referencia}`,
        "Itens:",
        ...itensTexto,
        "",
        `Metodo de pagamento: ${pagamento}`,
        `Total: ${totalFormatado}`,
        "",
        ...montarTextoDadosPedido(cliente, endereco, notas)
    ].join("\n");

    const html = `
        <p>Ola ${escaparHtml(nome || "cliente")},</p>
        <p>Recebemos o seu pedido com sucesso.</p>
        <p><strong>Referencia:</strong> ${escaparHtml(referencia)}</p>
        <p><strong>Itens:</strong></p>
        ${montarHtmlListaItens(itens)}
        <p><strong>Metodo de pagamento:</strong> ${escaparHtml(pagamento)}</p>
        <p><strong>Total:</strong> ${escaparHtml(totalFormatado)}</p>
        ${montarHtmlDadosPedido(cliente, endereco, notas)}
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarPagamentoPedido({
    para,
    nome,
    idPedido,
    total,
    metodoPagamento
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const referencia = String(idPedido || "").slice(-6).toUpperCase() || "PEDIDO";
    const assunto = `Pagamento confirmado - Pedido ${referencia}`;
    const totalFormatado = formatarMoeda(total);
    const pagamento = traduzirMetodoPagamento(metodoPagamento);
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Confirmamos o pagamento do seu pedido.",
        `Referencia: ${referencia}`,
        `Metodo de pagamento: ${pagamento}`,
        `Total pago: ${totalFormatado}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Confirmamos o pagamento do seu pedido.</p>
        <p><strong>Referencia:</strong> ${referencia}</p>
        <p><strong>Metodo de pagamento:</strong> ${pagamento}</p>
        <p><strong>Total pago:</strong> ${totalFormatado}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarReciboPedido({
    para,
    nome,
    idPedido,
    itens,
    total
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const codigoRecibo = gerarCodigoRecibo("RCP", idPedido);
    const referencia = String(idPedido || "").slice(-6).toUpperCase() || "PEDIDO";
    const totalFormatado = formatarMoeda(total);
    const assunto = `Recibo do pedido ${referencia}`;
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Segue o recibo do seu pedido.",
        `Numero de recibo: ${codigoRecibo}`,
        `Referencia: ${referencia}`,
        `Total pago: ${totalFormatado}`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Segue o recibo do seu pedido.</p>
        <p><strong>Numero de recibo:</strong> ${codigoRecibo}</p>
        <p><strong>Referencia:</strong> ${referencia}</p>
        <p><strong>Itens:</strong></p>
        ${montarHtmlListaItens(itens)}
        <p><strong>Total pago:</strong> ${totalFormatado}</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarPedidoFeedback({
    para,
    nome,
    idPedido
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const referencia = String(idPedido || "").slice(-6).toUpperCase() || "PEDIDO";
    const assunto = `Como correu o seu pedido? - ${referencia}`;
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Obrigado por escolher a PITSTOP.",
        "Queremos melhorar continuamente e gostavamos de receber o seu feedback sobre o seu pedido."
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Obrigado por escolher a PITSTOP.</p>
        <p>Queremos melhorar continuamente e gostavamos de receber o seu feedback sobre o seu pedido.</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

async function enviarMarcacaoFeedback({
    para,
    nome,
    referencia,
    servicoNome
}) {
    const emailDestino = limparTexto(para);
    if (!emailDestino) return { enviado: false, motivo: "sem_destino" };

    const assunto = `Como correu o servico? - ${referencia || "PITSTOP"}`;
    const texto = [
        `Ola ${nome || "cliente"},`,
        "",
        "Obrigado por confiar na PITSTOP.",
        `Gostavamos de receber o seu feedback sobre o servico: ${servicoNome || "Servico PITSTOP"}.`
    ].join("\n");

    const html = `
        <p>Ola ${nome || "cliente"},</p>
        <p>Obrigado por confiar na PITSTOP.</p>
        <p>Gostavamos de receber o seu feedback sobre o servico: ${servicoNome || "Servico PITSTOP"}.</p>
    `;

    return enviarEmail({ para: emailDestino, assunto, texto, html });
}

module.exports = {
    enviarConfirmacaoMarcacao,
    enviarLembreteMarcacao,
    enviarAtualizacaoMarcacao,
    enviarPagamentoMarcacao,
    enviarReciboMarcacao,
    enviarConfirmacaoPedido,
    enviarPagamentoPedido,
    enviarReciboPedido,
    enviarPedidoFeedback,
    enviarMarcacaoFeedback
};
