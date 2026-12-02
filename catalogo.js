/* Catálogo de itens para o novo templo (página /itens): o que o templo precisa e que cada pessoa pode doar.
   Todos os itens aparecem juntos, nesta ordem (os parecidos lado a lado: portas, janelas, pias, torneiras...). Cada item tem:
     id       identificador (não mudar depois que houver doações)
     nome     como aparece no catálogo
     local    onde o item vai (aparece no cartão); "" se não houver
     medida   medida ou detalhe (opcional, aparece embaixo do nome)
     unidade  como o item é contado ("unidade", "barra", "m²", "lata"...)
     preco    valor de UMA unidade, em centavos (ex.: 45000 = R$ 450,00). null = "valor a definir" (não dá para doar)
     precisa  quantas unidades o templo precisa. null = "quantidade a definir" (não dá para doar)
     foto     arquivo em fotos/itens (fundo branco, quadrado)
   Os itens marcados com "estimado" tiveram o preço e a quantidade estimados (não estavam na tabela do núcleo).
   O site conta sozinho quantas unidades já foram doadas (boleto registrado ou pagamento confirmado) e mostra quantas faltam. */

export const CATALOGO = {
  titulo: "Itens para os nossos espaços",
  pagamento: {
    // cartão pelo PagBank: até parcelasMax vezes; até parcelasSemJuros o núcleo assume os juros
    cartao: { parcelasMax: 10, parcelasSemJuros: 3 },
    // boleto só para sócios (mesma lista da camiseta): o valor vai no boleto do mês subsequente
    boleto: { parcelasMax: 3 },
  },
};

const item = (id, nome, local, preco, precisa, { foto, ...extra } = {}) =>
  ({ id, nome, local, preco, precisa, unidade: "unidade", medida: "", ...extra, foto: `fotos/itens/${foto || id + ".webp"}` });

export const ITENS = [
  // ---------- portas ----------
  item("porta-dupla-madeira", "Porta dupla de madeira com vidro", "", 220000, 1, { estimado: true }),
  item("porta-vidro-madeira", "Porta de madeira com vidro", "", 95000, 2, { estimado: true }),
  item("porta-simples-madeira", "Porta de madeira lisa", "", 38000, 3, { estimado: true }),
  item("porta-branca", "Porta branca lisa", "", 42000, 2, { estimado: true }),

  // ---------- janelas ----------
  item("janela-capela", "Janela de madeira", "Capela", 65000, 4, { estimado: true }),
  item("janela-dorm", "Janela de correr de alumínio", "Dormitório", 48000, 2, { estimado: true }),
  item("janela-sl-veg", "Janela de alumínio com vidro", "Sala do Vegetal", 45000, 2, { estimado: true }),

  // ---------- pias, bancadas e cubas ----------
  item("pia-inox-copa", "Bancada inox com duas cubas", "", 240000, 1, { estimado: true }),
  item("pia-inox", "Pia inox com escorredor", "", 45000, 1, { estimado: true }),
  item("cuba-copa", "Cuba inox de embutir para cozinha", "Copa do Berçário", 12000, 1, { medida: "40 × 34 cm" }),
  item("cuba-embutir", "Cuba de louça de embutir para banheiro", "Banheiro do Berçário", 10000, 1, { medida: "30 × 40 cm" }),
  item("kit-copa", "Kit com válvula, sifão e engate", "Copa e Sala do Vegetal", 4000, 3),

  // ---------- torneiras ----------
  item("torneira-copa", "Torneira de mesa para cozinha, bica alta", "Copa do Berçário", 10000, 1),
  item("torneira-parede-sl-veg", "Torneira de parede para pia, bica alta", "Sala do Vegetal", 10000, 2),
  item("torneira-banheiro", "Torneira simples para lavatório", "Banheiro do Berçário", 10000, 1),

  // ---------- banheiro ----------
  item("caixa-celite", "Vaso sanitário com caixa acoplada e tampa", "Banheiro do Berçário", 45000, 1),
  item("kit-bacia", "Kit de instalação para bacia com caixa acoplada", "Banheiro do Berçário", 4000, 1),
  item("chuveiro", "Chuveiro elétrico de parede", "Banheiro do Berçário", 8000, 1),
  item("box-vidro", "Box de vidro de 2 folhas de correr", "Banheiro", 100000, 1, { medida: "1,73 × 1,90 m" }),
  item("ralo-banheiro", "Ralo sifonado", "", 3500, 4, { estimado: true }),
  item("ralo-linear", "Ralo linear", "", 18000, 2, { estimado: true }),

  // ---------- registros e acabamentos ----------
  item("rg", "Registro de gaveta", "", 7500, 4, { estimado: true }),
  item("acabamento-rg", "Acabamento de registro de gaveta", "Banheiro, Copa e Sala do Vegetal", 1589, 4, { foto: "acabamento.webp" }),
  item("rp", "Registro de pressão", "", 8500, 1, { estimado: true }),
  item("acabamento-rp", "Acabamento de registro de pressão", "Banheiro, Copa e Sala do Vegetal", 1589, 1, { foto: "acabamento.webp" }),

  // ---------- tubos ----------
  item("cano-af", "Tubo de água fria", "", 3500, 10, { unidade: "barra", medida: "Barra de 6 m", estimado: true }),
  item("cano-aq", "Tubo de água quente", "", 8500, 6, { unidade: "barra", medida: "Barra de 3 m", estimado: true }),
  item("cano-esgoto", "Tubo de esgoto", "", 9500, 6, { unidade: "barra", medida: "Barra de 6 m", estimado: true }),

  // ---------- eletrodutos e caixas ----------
  item("conduite-eletrico", "Eletroduto", "", 1200, 30, { unidade: "barra", medida: "Barra de 3 m", estimado: true }),
  item("curva-eletroduto", "Curva de eletroduto", "", 600, 20, { estimado: true }),
  item("caixa-conduite", "Caixa de sobrepor para eletroduto", "", 1500, 20, { estimado: true }),
  item("caixa-piso", "Caixa de tomada de piso", "", 18000, 2, { estimado: true }),

  // ---------- tomadas e interruptores ----------
  item("modulo", "Tomada de sobrepor", "", 1800, 20, { estimado: true }),
  item("modulo-interruptor", "Interruptor de sobrepor", "", 1800, 12, { estimado: true }),

  // ---------- iluminação ----------
  item("plafon-led", "Plafon LED de sobrepor branco", "Banheiro, Anexo e Sala do Vegetal", 3500, 12, {}),
  item("luminaria-saida", "Luminária de emergência", "", 6000, 6, { estimado: true }),

  // ---------- acabamento ----------
  item("ladrilho", "Ladrilho hidráulico", "", 18000, 20, { unidade: "m²", estimado: true }),
  item("selador", "Selador acrílico", "", 25000, 2, { unidade: "lata", medida: "Lata de 18 litros", estimado: true }),
  item("grelha", "Grelha de ventilação", "", 4500, 6, { estimado: true }),
];

export const itemDe = (id) => ITENS.find((i) => i.id === id) || null;
// só dá para doar quando o item tem preço e quantidade definidos
export const itemAberto = (i) => !!i && Number.isInteger(i.preco) && i.preco > 0 && Number.isInteger(i.precisa) && i.precisa > 0;

/* Conta como doado: boleto registrado (não cancelado), pagamento confirmado ou em análise, e um checkout do PagBank
   aberto há menos de 1 hora (segura as unidades enquanto a pessoa paga). Usado pelo site e pelo painel. */
export const RESERVA_MS = 60 * 60_000;
export const contaDoacao = (d, agora = Date.now()) => !["cancelado", "recusado"].includes(d.status)
  && (d.forma === "boleto" || ["pago", "em análise"].includes(d.status) || (d.status === "aguardando" && agora - d.criadoEm < RESERVA_MS));
// já garantido (sem contar a reserva de quem ainda está pagando)
export const doacaoFirme = (d) => !["cancelado", "recusado"].includes(d.status) && (d.forma === "boleto" || ["pago", "em análise"].includes(d.status));
