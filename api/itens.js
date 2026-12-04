/* Doações de itens para o novo templo (página /itens).
   GET                     -> { vendidos: { id: quantidade } }  (o que já foi doado ou está reservado, para a barra de progresso)
   POST { forma: "boleto", itens: [{ id, qtd }], cadastro, parcelas, confirmacao } -> { referencia, total, parcelas }
     Só para sócios (mesma lista do boleto da camiseta): o valor vai no boleto do mês subsequente.
   POST { forma: "pagbank", itens: [{ id, qtd }], cliente: { nome, email, celular, cpf } } -> { url, referencia }
     Pix ou cartão (parcelado) na página do PagBank; o aviso de pagamento chega em api/pagbank-webhook.js.
   Os preços e as quantidades vêm de catalogo.js: o que o navegador manda além do id e da quantidade é ignorado. */
import { randomBytes } from "node:crypto";
import { HttpError, json, rota, readJSON, bancoPronto, dentroDoLimite, ipDe, linha, semSegredos, salvarDoacao, listarDoacoes } from "./_lib.js";
import { lerCliente, cadastroPorId } from "./_pedido.js";
import { CATALOGO, ITENS, itemDe, itemAberto, contaDoacao } from "../catalogo.js";
import { LOJA, PAGAMENTO, parcelasDe } from "../produto.js";

const novaRef = () => "IT-" + Date.now().toString(36).toUpperCase() + randomBytes(2).toString("hex").toUpperCase();


async function vendidos() {
  const total = Object.fromEntries(ITENS.map((i) => [i.id, 0]));
  if (!bancoPronto()) return total;
  for (const d of await listarDoacoes()) if (contaDoacao(d)) for (const x of d.itens || []) if (x.id in total) total[x.id] += x.qtd;
  return total;
}

/* Confere a sacola contra o catálogo e contra o que ainda falta de cada item. */
async function lerSacola(lista) {
  if (!Array.isArray(lista) || !lista.length) throw new HttpError(400, "Sua lista está vazia.");
  const juntos = new Map();
  for (const x of lista.slice(0, 60)) {
    const it = itemDe(String(x?.id || "")), qtd = Number(x?.qtd);
    if (!it || !Number.isInteger(qtd) || qtd < 1) throw new HttpError(400, "Há um item inválido na lista.");
    if (!itemAberto(it)) throw new HttpError(400, `“${it.nome}” ainda não está disponível para doação.`);
    juntos.set(it.id, { it, qtd: (juntos.get(it.id)?.qtd || 0) + qtd });
  }
  const ja = await vendidos();
  for (const { it, qtd } of juntos.values()) {
    const falta = Math.max(0, it.precisa - (ja[it.id] || 0));
    if (!falta) throw new HttpError(409, `“${it.nome}” já foi todo doado. Obrigado! Tire-o da lista para continuar.`, { item: it.id, falta: 0 });
    if (qtd > falta) throw new HttpError(409, `De “${it.nome}” faltam só ${falta}. Ajuste a quantidade para continuar.`, { item: it.id, falta });
  }
  const itens = [...juntos.values()].map(({ it, qtd }) => ({ id: it.id, nome: it.nomeDoacao || it.nome, unidade: it.unidade, qtd, unitario: it.preco }));
  return { itens, total: itens.reduce((s, i) => s + i.unitario * i.qtd, 0), unidades: itens.reduce((s, i) => s + i.qtd, 0) };
}

const GET = async () => json({ vendidos: await vendidos() }, 200, { "Cache-Control": "no-store" });

const POST = async (req) => {
  if (!bancoPronto()) throw new HttpError(503, "Não conseguimos registrar a doação agora. Tente de novo mais tarde.");
  if (!(await dentroDoLimite("cam:itens:" + ipDe(req), 40, 3600))) throw new HttpError(429, "Muitas tentativas seguidas. Tente de novo mais tarde.");
  const body = await readJSON(req);
  const sacola = await lerSacola(body.itens);
  return body.forma === "boleto" ? viaBoleto(body, sacola) : body.forma === "pagbank" ? viaPagBank(req, body, sacola) : (() => { throw new HttpError(400, "Escolha a forma de pagamento."); })();
};

async function viaBoleto(body, { itens, total, unidades }) {
  const cfg = CATALOGO.pagamento.boleto;
  if (!cfg) throw new HttpError(403, "O boleto não está disponível para os itens.");
  const pessoa = cadastroPorId(body.cadastro);
  if (!pessoa) throw new HttpError(400, "Escolha o seu nome na lista de sócios.", { campo: "cadastro" });
  const confirmacao = linha(body.confirmacao, 120);
  if (confirmacao.split(" ").length < 2) throw new HttpError(400, "Confirme o seu nome e sobrenome.", { campo: "confirmacao" });
  const n = Number(body.parcelas);
  if (!Number.isInteger(n) || n < 1 || n > cfg.parcelasMax) throw new HttpError(400, `Escolha de 1 a ${cfg.parcelasMax} parcelas.`);
  const ref = novaRef(), agora = Date.now(), parcelas = parcelasDe(total, n);
  await salvarDoacao({
    ref, tipo: "itens", criadoEm: agora, status: "aguardando-boleto", forma: "boleto",
    cliente: { nome: pessoa.nome, cadastroId: pessoa.id, nomeConfirmado: confirmacao },
    itens, unidades, total, pagamento: { metodo: "BOLETO", parcelas: n, valores: parcelas },
    historico: [{ em: agora, status: "aguardando-boleto" }],
  });
  console.log("Doação no boleto:", ref, pessoa.nome, `${unidades} unidade(s)`, `${n}x`, total);
  return json({ referencia: ref, total, parcelas });
}

async function viaPagBank(req, body, { itens, total, unidades }) {
  if (!PAGAMENTO.pagbank?.ativo) throw new HttpError(403, "Pix e cartão não estão disponíveis agora.");
  const token = (process.env.PAGBANK_TOKEN || "").trim();
  if (!token) throw new HttpError(503, "O pagamento ainda não foi configurado. Fale com o núcleo.");
  const cliente = lerCliente(body.cliente);
  const cfg = CATALOGO.pagamento.cartao;
  const origem = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  const ref = novaRef();
  const corpo = {
    reference_id: ref,
    expiration_date: new Date(Date.now() + 2 * 86400_000 - 3 * 3600_000).toISOString().slice(0, 19) + "-03:00",
    customer: { name: cliente.nome, email: cliente.email, tax_id: cliente.cpf, phone: { country: "+55", area: cliente.area, number: cliente.numero } },
    customer_modifiable: true,
    items: itens.map((i) => ({ reference_id: `item-${i.id}`, name: `Doação · ${i.nome}`.slice(0, 100), quantity: i.qtd, unit_amount: i.unitario })),
    payment_methods: PAGAMENTO.pagbank.metodos.map((type) => ({ type })),
    payment_methods_configs: [{ type: "CREDIT_CARD", config_options: [
      { option: "INSTALLMENTS_LIMIT", value: String(cfg.parcelasMax) },
      { option: "INTEREST_FREE_INSTALLMENTS", value: String(cfg.parcelasSemJuros) },
    ] }],
    soft_descriptor: LOJA.descricaoFatura.slice(0, 17),
    redirect_url: `${origem}/obrigado?pedido=${ref}`,
    return_url: `${origem}/itens`,
  };
  if (origem.startsWith("https://")) corpo.notification_urls = corpo.payment_notification_urls = [`${origem}/api/pagbank-webhook`];
  const base = process.env.PAGBANK_AMBIENTE === "producao" ? "https://api.pagseguro.com" : "https://sandbox.api.pagseguro.com";
  let r;
  try {
    r = await fetch(`${base}/checkouts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(corpo), signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    console.error("PagBank fora do ar ou sem resposta:", semSegredos(e));
    throw new HttpError(502, "Não conseguimos abrir o pagamento agora. Tente de novo em instantes.");
  }
  const d = await r.json().catch(() => null);
  const pagar = d && Array.isArray(d.links) && d.links.find((l) => l.rel === "PAY");
  if (!r.ok || !pagar) {
    console.error("PagBank checkout (itens):", r.status, JSON.stringify(d).slice(0, 1000));
    throw new HttpError(502, `Não conseguimos abrir o pagamento agora. Tente de novo em instantes. (PagBank ${r.status})`);
  }
  const agora = Date.now();
  await salvarDoacao({
    ref, tipo: "itens", checkoutId: d.id, criadoEm: agora, status: "aguardando", forma: "pagbank",
    cliente: { nome: cliente.nome, email: cliente.email, cpf: cliente.cpf, celular: cliente.area + cliente.numero },
    itens, unidades, total, pagamento: null, historico: [{ em: agora, status: "aguardando" }],
  });
  console.log("Doação pelo PagBank:", ref, d.id, `${unidades} unidade(s)`, total);
  return json({ url: pagar.href, referencia: ref });
}

export default rota({ GET, POST });
