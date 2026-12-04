/* Catálogo de itens para o novo templo (página /itens) — lista oficial do núcleo ("Itens NEB – Compras").
   Todos os itens aparecem juntos, nesta ordem (os parecidos lado a lado). Cada item tem:
     id       identificador (não mudar depois que houver doações)
     nome     como aparece no catálogo
     local    onde o item vai (aparece no cartão); "" se não houver
     medida   detalhe opcional (aparece embaixo do nome)
     unidade  como o item é contado ("unidade", "m²"...)
     preco    valor de UMA unidade, em centavos (ex.: 45000 = R$ 450,00)
     precisa  quantas unidades o templo precisa. null = quantidade a definir
     doado    true quando o item já foi doado (aparece como "Doado" e não recebe mais doação)
     cota     valor de uma cota, em centavos (3000 = R$ 30, 10000 = R$ 100, 30000 = R$ 300, 50000 = R$ 500, 150000 = R$ 1.500). Com cota, o item é doado em cotas,
              como numa lista de casamento: o total do item (preço × quantidade) vira um número inteiro de cotas
              (arredondado para cima) e cada cota aparece como uma parte da barra do cartão.
     foto     arquivo em fotos/itens (quadrado, 640 × 640)
   O site conta sozinho quantas unidades já foram doadas pela página (boleto registrado ou pagamento confirmado). */

export const CATALOGO = {
  titulo: "Itens para os nossos espaços",
  pagamento: {
    // cartão pelo PagBank: até 12x sem juros para quem doa (os juros das parcelas ficam por conta do núcleo)
    cartao: { parcelasMax: 12, parcelasSemJuros: 12 },
    // boleto só para sócios (mesma lista da camiseta): o valor vai no boleto do mês subsequente
    boleto: { parcelasMax: 12 },
  },
};

const item = (id, nome, local, preco, precisa, extra = {}) =>
  ({ id, nome, local, preco, precisa, unidade: "unidade", medida: "", doado: false, ...extra, foto: `fotos/itens/${id}.webp` });

export const ITENS = [
  // ---------- portas e janelas ----------
  item("portas", "Porta de madeira", "Templo, Sala do Vegetal e Berçário", 328333, 6, { cota: 150000 }),
  item("janelas-templo", "Janela de madeira", "Templo", 50000, 4, { cota: 50000 }),
  item("janelas-bercario", "Janela de correr", "Berçário e Sala do Vegetal", 157533, 3, { cota: 50000 }),

  // ---------- móveis do Templo ----------
  item("cadeira-dirigente", "Cadeira do dirigente", "Templo", 150000, 1, { cota: 50000 }),
  item("cadeiras-mesa", "Cadeira para a mesa", "Templo", 30000, 6, { cota: 30000 }),
  item("mesa", "Mesa de madeira maciça", "Templo", 350000, 1, { doado: true }),

  // ---------- iluminação ----------
  item("plafon-led", "Luminária LED de sobrepor", "Berçário e Sala do Vegetal", 3500, 12),
  item("pendente", "Luminária pendente", "Templo", 65000, 3, { doado: true }),
  item("arandela", "Arandela", "Templo", 15000, 8, { doado: true }),
  item("trilho-spots", "Trilho de spots", "Templo", 15000, 4, { doado: true }),
  item("luminaria-quadro", "Luminária de parede para quadro", "Templo", 35000, 1, { doado: true }),
  item("high-bay", "Luminárias High Bay", "Templo", 80000, 1, { doado: true, medida: "Conjunto" }),

  // ---------- elétrica ----------
  item("tomadas-interruptores", "Tomadas e interruptores", "", 3000, 30, { cota: 3000 }),
  item("caixa-piso", "Caixa de tomada de piso", "Templo", 10000, 1),

  // ---------- bancadas, pias e cubas ----------
  item("bancada-banheiro", "Bancada de granito", "Banheiro do Berçário", 75000, 1, { cota: 10000 }),
  item("bancada-copa", "Bancada de granito", "Copa do Berçário", 80000, 1, { cota: 10000 }),
  item("pia-inox-sv", "Pia inox", "Sala do Vegetal", 200000, 2, { cota: 50000 }),
  item("cuba-copa", "Cuba inox de embutir", "Copa do Berçário", 12000, 1),
  item("cuba-embutir", "Cuba de louça de embutir", "Banheiro do Berçário", 10000, 1),

  // ---------- torneiras, registros e instalação ----------
  item("torneira-banheiro", "Torneira de lavatório", "Banheiro do Berçário", 10000, 1),
  item("torneira-pia", "Torneira para pia", "Sala do Vegetal e Berçário", 10000, 3),
  item("registros", "Registro de água", "Sala do Vegetal e Berçário", 13000, 4, { cota: 10000 }),
  item("acabamento-rp", "Acabamento de registro de pressão", "", 1589, 1),
  item("kit-instalacao", "Kit de instalação para pias e vaso", "", 4000, 4),

  // ---------- banheiro ----------
  item("caixa-celite", "Vaso sanitário", "Banheiro do Berçário", 45000, 1, { cota: 10000 }),
  item("chuveiro", "Chuveiro elétrico", "Banheiro do Berçário", 8000, 1),
  item("box-vidro", "Box de vidro de 2 folhas", "Banheiro do Berçário", 100000, 1, { cota: 50000 }),
  item("ralo-linear", "Ralo linear", "Sala do Vegetal", 12000, 1),
  item("ralo-quadrado", "Ralo quadrado", "Berçário", 3000, 2),
  item("kit-acessorios", "Kit de acessórios para banheiro", "", 6000, 1),
  item("lixeiras", "Lixeira", "", 3500, 3),

  // ---------- piso e revestimento ----------
  item("piso", "Piso", "Banheiro do Berçário e Sala do Vegetal", 8000, 86, { unidade: "m²", medida: "86,06 m² no total", cota: 50000 }),
  item("azulejo", "Azulejo cerâmico decorado", "Templo", 30000, 1, { doado: true }),

  // ---------- Berçário ----------
  item("frigobar", "Frigobar", "Berçário", 80000, 1, { cota: 10000 }),
  item("microondas", "Micro-ondas", "Berçário", 49900, 1, { cota: 10000 }),
  item("filtro", "Filtro de água", "Berçário", 28000, 1, { cota: 10000 }),
  item("poltronas", "Poltrona de amamentação", "Berçário", 32000, 2, { cota: 10000 }),
  item("trocador", "Trocador", "Berçário", 7000, 1),
];

/* Itens em cotas: daqui em diante preco/precisa contam cotas (é o que a página, o servidor e o painel usam);
   o preço e a quantidade originais do item ficam em precoItem/qtdItem para mostrar no cartão. */
for (const [i, it] of ITENS.entries()) {
  if (!it.cota || it.doado) continue;
  const total = it.preco * it.precisa;
  ITENS[i] = { ...it, precoItem: it.preco, qtdItem: it.precisa, unidadeItem: it.unidade, preco: it.cota, precisa: Math.ceil(total / it.cota), unidade: "cota",
    nomeDoacao: `${it.nome} (cota de R$ ${(it.cota / 100).toLocaleString("pt-BR")})` };
}

export const itemDe = (id) => ITENS.find((i) => i.id === id) || null;
// só dá para doar quando o item tem preço e quantidade e ainda não foi doado
export const itemAberto = (i) => !!i && !i.doado && Number.isInteger(i.preco) && i.preco > 0 && Number.isInteger(i.precisa) && i.precisa > 0;

/* Conta como doado: boleto registrado (não cancelado), pagamento confirmado ou em análise, e um checkout do PagBank
   aberto há menos de 1 hora (segura as unidades enquanto a pessoa paga). Usado pelo site e pelo painel. */
export const RESERVA_MS = 60 * 60_000;
export const contaDoacao = (d, agora = Date.now()) => !["cancelado", "recusado"].includes(d.status)
  && (d.forma === "boleto" || ["pago", "em análise"].includes(d.status) || (d.status === "aguardando" && agora - d.criadoEm < RESERVA_MS));
// já garantido (sem contar a reserva de quem ainda está pagando)
export const doacaoFirme = (d) => !["cancelado", "recusado"].includes(d.status) && (d.forma === "boleto" || ["pago", "em análise"].includes(d.status));
