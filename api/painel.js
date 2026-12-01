/* Painel de pedidos: com a senha do painel, lista todos os pedidos e permite alterar os pedidos no boleto.
   Cada alteração pede de novo a senha e o nome de quem está alterando; o pedido guarda o histórico
   (quem, quando e o que mudou), e a planilha do admin passa a mostrar os valores novos na hora.
   Para trocar a senha sem mexer no código, defina a variável PAINEL_SENHA na Vercel.
   POST { acao: "listar", senha }                         -> { pedidos, cadastrados }
   POST { acao: "alterar", senha, ref, por, dados }       -> { pedido }
     dados: { nome, itens: [{ cor, modelo, tamanho, qtd }], entrega: "RETIRADA"|"PAC"|"SEDEX", endereco, parcelas, observacao }
   POST { acao: "cancelar", senha, ref, por, motivo }     -> { pedido }   (sai das somas da planilha)
   POST { acao: "reativar", senha, ref, por }             -> { pedido }   (desfaz um cancelamento)
   POST { acao: "confirmar-pix", senha, ref, por }        -> { pedido }   (Pix conferido no extrato: o pedido passa a valer)
   POST { acao: "forma", senha, ref, por, forma: "boleto"|"pix"|"pix-pago", parcelas } -> { pedido }   (troca a forma de pagamento)
   POST { acao: "bonificar", senha, ref, por, bonificar: true|false, motivo } -> { pedido }   (bonificado: vale, mas não é cobrado)
   Pedidos no Pix (QR Code do núcleo) podem ser confirmados, cancelados e reativados; só os no boleto podem ser alterados.
   Produção (api/_gestao.js): "criar-lote" { refs, nome, observacao, por }, "lote-status" { id, status, por },
     "desfazer-lote" { id, ref?, por }, "entrega" { ref, entregue, rastreio, por }.
   Exportar (Excel): "exportar" { tipo: "todos" | "boleto" }.
   Beta: "beta-listar", "beta-salvar" { colecao, item, por }, "beta-excluir" { colecao, id }. */
import { HttpError, json, rota, readJSON, bancoPronto, dentroDoLimite, redis, ipDe, listarPedidos, lerPedido, salvarPedido, confereSenha, linha, listarDoacoes, lerDoacao, salvarDoacao } from "./_lib.js";
import { lerItens, itensParaSalvar, lerEntrega, entregaParaSalvar, cadastroPorNome, nomesCadastrados, mesmoNome } from "./_pedido.js";
import { PRODUTO, PAGAMENTO, RETIRADA, parcelasDe } from "../produto.js";
import { pixCopiaECola, txidDoPedido } from "../pix.js";
import { exportarTodos, exportarBoleto, exportarDoacoes } from "./_exportar.js";
import { listarLotes, criarLote, mudarStatusLote, desfazerLote, marcarEntrega, listarBeta, salvarBeta, excluirBeta } from "./_gestao.js";

const HASH_SENHA = "SiCElJgKOvTJ3Ofr/88GXQ==:CIpHfa9Q/vSEU1G+j1N41NaXK7TAeVQHaotRfuOcc+8="; // hash da senha do painel
const ERROS_SENHA = 10, JANELA_SENHA = 15 * 60; // senhas erradas por endereço de internet

async function exigirSenha(req, senha) {
  if (!bancoPronto()) throw new HttpError(503, "O banco de dados ainda não foi configurado.");
  const chave = "cam:painel-erros:" + ipDe(req);
  if (Number(await redis("GET", chave)) >= ERROS_SENHA) throw new HttpError(429, "Muitas tentativas de senha. Espere 15 minutos e tente de novo.", { campo: "senha" });
  if (!confereSenha(senha, HASH_SENHA, "PAINEL_SENHA")) {
    await dentroDoLimite(chave, ERROS_SENHA, JANELA_SENHA);
    throw new HttpError(401, senha ? "Senha incorreta." : "Digite a senha do painel.", { campo: "senha" });
  }
}

/* ===================== textos para o histórico ===================== */
const brl = (c) => (Number(c || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const STATUS = { "aguardando-boleto": "Pedido registrado", "aguardando-pix": "Aguardando conferência do Pix", "pix-informado": "Pix informado pelo comprador", pago: "Pix confirmado", cancelado: "Cancelado" };
const textoItens = (itens = []) => itens.map((i) => `${i.qtd}× ${i.modelo || PRODUTO.modelos[0].nome} ${i.tamanho}`).join(", ");
function textoEntrega(e = {}) {
  if (e.tipo === "RETIRADA") return RETIRADA?.nome || "Retirada no núcleo";
  const end = e.endereco || {};
  const local = [end.rua && `${end.rua}, ${end.numero || "s/n"}`, end.cidade && `${end.cidade}/${end.uf}`, end.cep && `CEP ${String(end.cep).replace(/(\d{5})(\d{3})/, "$1-$2")}`].filter(Boolean).join(" · ");
  return `Correios ${e.tipo || ""}${local ? ` (${local})` : ""}`.trim();
}
function diferencas(antes, depois) {
  const lista = [];
  const compara = (campo, a, b) => { if ((a ?? "") !== (b ?? "")) lista.push({ campo, de: a || "—", para: b || "—" }); };
  compara("Comprador", antes.cliente?.nome, depois.cliente?.nome);
  compara("Itens", textoItens(antes.itens), textoItens(depois.itens));
  compara("Entrega", textoEntrega(antes.entrega), textoEntrega(depois.entrega));
  compara("Parcelamento", `${antes.pagamento?.parcelas || 1}x`, `${depois.pagamento?.parcelas || 1}x`);
  compara("Total", brl(antes.total), brl(depois.total));
  compara("Status", STATUS[antes.status] || antes.status, STATUS[depois.status] || depois.status);
  compara("Observação", antes.observacao, depois.observacao);
  return lista;
}

/* ===================== ações ===================== */
// pedido que existe (no boleto, ou também no Pix quando aceitaPix) e o nome de quem está mexendo nele
async function pedidoParaMexer(body, verbo, aceitaPix = false) {
  const pedido = await lerPedido(linha(body.ref, 60));
  if (!pedido) throw new HttpError(404, "Pedido não encontrado.");
  if (!(pedido.forma === "boleto" || (aceitaPix && pedido.forma === "pix"))) {
    throw new HttpError(400, `Só os pedidos no boleto${aceitaPix ? " ou no Pix" : ""} podem ser ${verbo} aqui.`);
  }
  const por = linha(body.por, 80);
  if (por.replace(/[^\p{L}]/gu, "").length < 2) throw new HttpError(400, "Informe o seu nome (quem está fazendo a mudança).", { campo: "por" });
  return { pedido, por };
}
async function registrar(pedido, novo, por, mudancas) {
  const agora = Date.now();
  novo.alteracoes = [...(pedido.alteracoes || []), { em: agora, por, mudancas }];
  if (novo.status !== pedido.status) novo.historico = [...(pedido.historico || []), { em: agora, status: novo.status }];
  await salvarPedido(novo);
  console.log("Pedido", novo.ref, "por", por, mudancas.map((m) => `${m.campo}: ${m.para}`).join("; "));
  return novo;
}

async function cancelar(body) {
  const { pedido, por } = await pedidoParaMexer(body, "cancelados", true);
  if (pedido.status === "cancelado") throw new HttpError(400, "Este pedido já está cancelado.");
  const motivo = linha(body.motivo, 300);
  const novo = { ...pedido, status: "cancelado", cancelamento: { em: Date.now(), por, motivo } };
  const mudancas = [{ campo: "Status", de: STATUS[pedido.status] || pedido.status, para: "Cancelado" }];
  if (motivo) mudancas.push({ campo: "Motivo do cancelamento", de: "—", para: motivo });
  return registrar(pedido, novo, por, mudancas);
}

async function reativar(body) {
  const { pedido, por } = await pedidoParaMexer(body, "reativados", true);
  if (pedido.status !== "cancelado") throw new HttpError(400, "Este pedido não está cancelado.");
  const { cancelamento, ...resto } = pedido;
  // no Pix, volta para "aguardando conferência" (a confirmação é feita de novo)
  const status = pedido.forma === "pix" ? "aguardando-pix" : "aguardando-boleto";
  const novo = { ...resto, status, ...(pedido.forma === "pix" ? { pagamento: { ...pedido.pagamento, confirmadoEm: null, confirmadoPor: null } } : {}) };
  return registrar(pedido, novo, por, [{ campo: "Status", de: "Cancelado", para: STATUS[status] }]);
}

async function confirmarPix(body) {
  const { pedido, por } = await pedidoParaMexer(body, "confirmados", true);
  if (pedido.forma !== "pix") throw new HttpError(400, "Só os pedidos no Pix são confirmados aqui.");
  if (pedido.bonificado) throw new HttpError(400, "Este pedido está bonificado: não há Pix a confirmar.");
  if (!["aguardando-pix", "pix-informado"].includes(pedido.status)) throw new HttpError(400, pedido.status === "pago" ? "Este Pix já foi confirmado." : "Reative o pedido antes de confirmar o Pix.");
  const novo = { ...pedido, status: "pago", pagamento: { ...pedido.pagamento, confirmadoEm: Date.now(), confirmadoPor: por } };
  return registrar(pedido, novo, por, [{ campo: "Status", de: STATUS[pedido.status], para: STATUS.pago }]);
}

async function alterar(body) {
  const cfg = PAGAMENTO.boleto;
  const { pedido, por } = await pedidoParaMexer(body, "alterados");
  if (pedido.status === "cancelado") throw new HttpError(400, "Este pedido está cancelado. Reative o pedido para poder alterar.");

  const d = body.dados || {};
  // comprador: o mesmo de antes ou um nome da lista de cadastrados
  let cliente = pedido.cliente || {};
  if (!mesmoNome(d.nome, cliente.nome)) {
    const pessoa = cadastroPorNome(d.nome);
    if (!pessoa) throw new HttpError(400, "Escolha um nome da lista de sócios.", { campo: "nome" });
    cliente = { ...cliente, nome: pessoa.nome, cadastroId: pessoa.id };
  }
  const { itens, total: pecas, subtotal } = lerItens(d.itens);
  const n = Number(d.parcelas);
  if (!Number.isInteger(n) || n < 1 || n > cfg.parcelasMax) throw new HttpError(400, `Escolha de 1 a ${cfg.parcelasMax} parcelas.`, { campo: "parcelas" });
  const entrega = lerEntrega({ frete: d.entrega, endereco: d.endereco }, pecas);
  if (d.entrega !== "RETIRADA" && !entrega.retirada && entrega.frete.id !== d.entrega) throw new HttpError(400, "Escolha a entrega: retirada, PAC ou SEDEX.", { campo: "entrega" });
  const total = subtotal + entrega.frete.valor;

  const novo = {
    ...pedido, cliente, itens: itensParaSalvar(itens), pecas, entrega: entregaParaSalvar(entrega), subtotal, total,
    pagamento: { ...pedido.pagamento, metodo: "BOLETO", parcelas: n, valores: parcelasDe(total, n) },
    observacao: linha(d.observacao, 300),
  };
  const mudancas = diferencas(pedido, novo);
  if (!mudancas.length) throw new HttpError(400, "Nada foi alterado neste pedido.");
  return registrar(pedido, novo, por, mudancas);
}

// forma de pagamento escrita para o histórico
const textoForma = (p) => (p.forma === "boleto" ? `Boleto ${p.pagamento?.parcelas || 1}x` : p.forma === "pix" ? "Pix" : "PagBank");

async function trocarForma(body) {
  const { pedido, por } = await pedidoParaMexer(body, "alterados", true);
  if (pedido.status === "cancelado") throw new HttpError(400, "Este pedido está cancelado. Reative o pedido para poder alterar.");
  const forma = String(body.forma || ""), agora = Date.now();
  let novo;
  if (forma === "boleto") {
    const max = PAGAMENTO.boleto?.parcelasMax || 1, n = Number(body.parcelas);
    if (!Number.isInteger(n) || n < 1 || n > max) throw new HttpError(400, `Escolha de 1 a ${max} parcelas.`, { campo: "parcelas" });
    if (pedido.forma === "boleto" && (pedido.pagamento?.parcelas || 1) === n) throw new HttpError(400, `Este pedido já está no boleto em ${n}x.`);
    // no boleto o comprador é um sócio da lista: liga ao cadastro quando o nome bate
    const pessoa = cadastroPorNome(pedido.cliente?.nome);
    const cliente = pessoa ? { ...pedido.cliente, nome: pessoa.nome, cadastroId: pessoa.id } : pedido.cliente;
    novo = { ...pedido, forma: "boleto", status: "aguardando-boleto", cliente, pagamento: { metodo: "BOLETO", parcelas: n, valores: parcelasDe(pedido.total, n) } };
  } else if (forma === "pix" || forma === "pix-pago") {
    const pago = forma === "pix-pago";
    if (pedido.forma === "pix" && (pedido.status === "pago") === pago) throw new HttpError(400, pago ? "Este Pix já está confirmado." : "Este pedido já está no Pix.");
    const cfg = PAGAMENTO.pix || {};
    const txid = pedido.forma === "pix" && pedido.pagamento?.txid ? pedido.pagamento.txid : txidDoPedido(pedido.ref);
    const copiaECola = cfg.recebedor ? pixCopiaECola({ recebedor: cfg.recebedor, valor: pedido.total, txid }) : undefined;
    novo = {
      ...pedido, forma: "pix", status: pago ? "pago" : "aguardando-pix",
      pagamento: { metodo: "PIX", txid, copiaECola, chave: cfg.recebedor?.chave, ...(pago ? { confirmadoEm: agora, confirmadoPor: por } : {}) },
    };
  } else throw new HttpError(400, "Escolha a nova forma de pagamento.", { campo: "forma" });
  const mudancas = [];
  if (textoForma(pedido) !== textoForma(novo)) mudancas.push({ campo: "Forma de pagamento", de: textoForma(pedido), para: textoForma(novo) });
  const st = (p) => (p.forma === "pix" && p.status === "pago" ? "Pix confirmado" : STATUS[p.status] || p.status);
  if (st(pedido) !== st(novo)) mudancas.push({ campo: "Status", de: st(pedido), para: st(novo) });
  return registrar(pedido, novo, por, mudancas);
}

async function bonificar(body) {
  const { pedido, por } = await pedidoParaMexer(body, "bonificados", true);
  if (pedido.status === "cancelado") throw new HttpError(400, "Este pedido está cancelado. Reative o pedido antes de bonificar.");
  if (body.bonificar === false) {
    if (!pedido.bonificado) throw new HttpError(400, "Este pedido não está bonificado.");
    const { bonificado, ...novo } = pedido;
    return registrar(pedido, novo, por, [{ campo: "Bonificação", de: "Bonificado", para: "Sem bonificação (volta a ser cobrado)" }]);
  }
  if (pedido.bonificado) throw new HttpError(400, "Este pedido já está bonificado.");
  const motivo = linha(body.motivo, 300);
  const novo = { ...pedido, bonificado: { em: Date.now(), por, motivo } };
  return registrar(pedido, novo, por, [{ campo: "Bonificação", de: "—", para: motivo ? `Bonificado · ${motivo}` : "Bonificado" }]);
}

/* Doações de itens: cancelar (sai das somas e libera as unidades) ou reativar. Valem para o boleto e para o PagBank
   ainda não pago (um pagamento confirmado no PagBank só é desfeito pelo estorno lá, que avisa sozinho). */
async function mexerDoacao(body, cancelar, por) {
  const d = await lerDoacao(linha(body.ref, 60));
  if (!d) throw new HttpError(404, "Doação não encontrada.");
  const agora = Date.now();
  if (cancelar) {
    if (d.status === "cancelado") throw new HttpError(400, "Esta doação já está cancelada.");
    if (["pago", "em análise"].includes(d.status)) throw new HttpError(400, "Pagamento já confirmado no PagBank: para cancelar, faça o estorno lá.");
    const motivo = linha(body.motivo, 300);
    const novo = { ...d, status: "cancelado", cancelamento: { em: agora, por, motivo }, statusAntes: d.status };
    novo.alteracoes = [...(d.alteracoes || []), { em: agora, por, mudancas: [{ campo: "Status", de: d.status, para: "Cancelado" }, ...(motivo ? [{ campo: "Motivo do cancelamento", de: "—", para: motivo }] : [])] }];
    novo.historico = [...(d.historico || []), { em: agora, status: "cancelado" }];
    await salvarDoacao(novo);
    return novo;
  }
  if (d.status !== "cancelado") throw new HttpError(400, "Esta doação não está cancelada.");
  const { cancelamento, statusAntes, ...resto } = d;
  const status = d.forma === "boleto" ? "aguardando-boleto" : statusAntes || "aguardando";
  const novo = { ...resto, status, alteracoes: [...(d.alteracoes || []), { em: agora, por, mudancas: [{ campo: "Status", de: "Cancelado", para: status }] }], historico: [...(d.historico || []), { em: agora, status }] };
  await salvarDoacao(novo);
  return novo;
}

const POST = async (req) => {
  const body = await readJSON(req, 20_000);
  await exigirSenha(req, body.senha);
  if (body.acao === "listar") {
    const pedidos = (await listarPedidos()).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
    return json({ pedidos, doacoes: await listarDoacoes(), cadastrados: nomesCadastrados(), lotes: await listarLotes(), agora: Date.now() });
  }
  // produção e beta: quem está mexendo (obrigatório nas ações que mudam algo)
  const quem = () => {
    const por = linha(body.por, 80);
    if (por.replace(/[^\p{L}]/gu, "").length < 2) throw new HttpError(400, "Informe o seu nome (quem está fazendo a mudança).", { campo: "por" });
    return por;
  };
  if (body.acao === "criar-lote") return json({ lote: await criarLote(body, quem()) });
  if (body.acao === "lote-status") return json({ lote: await mudarStatusLote(body, quem()) });
  if (body.acao === "desfazer-lote") return json({ lote: await desfazerLote(body, quem()) });
  if (body.acao === "entrega") return json({ pedido: await marcarEntrega(body, quem()) });
  if (body.acao === "exportar") {
    const pedidos = await listarPedidos();
    // o boleto do sócio junta a camiseta e os itens doados no boleto
    const { arquivo, nome, quantos } = body.tipo === "boleto" ? exportarBoleto([...pedidos, ...(await listarDoacoes())])
      : body.tipo === "itens" ? exportarDoacoes(await listarDoacoes()) : exportarTodos(pedidos, await listarLotes());
    return new Response(arquivo, { headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nome}"`, "Cache-Control": "no-store", "X-Linhas": String(quantos),
    } });
  }
  if (body.acao === "beta-listar") return json(await listarBeta());
  if (body.acao === "beta-salvar") return json({ item: await salvarBeta(body, quem()) });
  if (body.acao === "beta-excluir") return json({ ok: await excluirBeta(body) });
  if (body.acao === "alterar") return json({ pedido: await alterar(body) });
  if (body.acao === "cancelar") return json({ pedido: await cancelar(body) });
  if (body.acao === "reativar") return json({ pedido: await reativar(body) });
  if (body.acao === "confirmar-pix") return json({ pedido: await confirmarPix(body) });
  if (body.acao === "forma") return json({ pedido: await trocarForma(body) });
  if (body.acao === "doacao-cancelar" || body.acao === "doacao-reativar") return json({ doacao: await mexerDoacao(body, body.acao === "doacao-cancelar", quem()) });
  if (body.acao === "bonificar") return json({ pedido: await bonificar(body) });
  throw new HttpError(400, "Ação inválida.");
};

export default rota({ POST });
