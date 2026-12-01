/* Catálogo de itens para o novo templo (página /itens): o que o templo precisa e que cada pessoa pode doar.
   Cada item tem:
     id         identificador (não mudar depois que houver doações)
     nome       como aparece no catálogo
     categoria  um dos ids de CATEGORIAS
     foto       arquivo em fotos/itens (fundo branco, quadrado)
     unidade    como o item é contado ("unidade", "barra de 6 m", "m²"...)
     preco      valor de UMA unidade, em centavos (ex.: 120000 = R$ 1.200,00). null = "valor a definir" (não dá para doar ainda)
     precisa    quantas unidades o templo precisa. null = "quantidade a definir" (não dá para doar ainda)
   O site conta sozinho quantas já foram doadas (boleto registrado ou pagamento confirmado) e mostra quantas faltam. */

export const CATALOGO = {
  titulo: "Itens para o novo templo",
  pagamento: {
    // cartão pelo PagBank: até parcelasMax vezes; até parcelasSemJuros o núcleo assume os juros
    cartao: { parcelasMax: 10, parcelasSemJuros: 3 },
    // boleto só para sócios (mesma lista da camiseta): o valor vai no boleto do mês subsequente
    boleto: { parcelasMax: 3 },
  },
};

export const CATEGORIAS = [
  { id: "portas", nome: "Portas e janelas" },
  { id: "copa", nome: "Copa e cozinha" },
  { id: "banheiros", nome: "Banheiros" },
  { id: "hidraulica", nome: "Hidráulica" },
  { id: "eletrica", nome: "Elétrica e iluminação" },
  { id: "acabamento", nome: "Acabamento" },
];

const item = (id, nome, categoria, unidade = "unidade") => ({ id, nome, categoria, unidade, foto: `fotos/itens/${id}.webp`, preco: null, precisa: null });

export const ITENS = [
  item("porta-dupla-madeira", "Porta dupla de madeira com vidro", "portas"),
  item("porta-vidro-madeira", "Porta de madeira com vidro", "portas"),
  item("porta-simples-madeira", "Porta de madeira lisa", "portas"),
  item("porta-branca", "Porta branca lisa", "portas"),
  item("janela-capela", "Janela de madeira da capela", "portas"),
  item("janela-dorm", "Janela de correr do dormitório", "portas"),
  item("janela-sl-veg", "Janela de alumínio com vidro", "portas"),

  item("pia-inox-copa", "Bancada inox com duas cubas", "copa"),
  item("pia-inox", "Pia inox com escorredor", "copa"),
  item("cuba-copa", "Cuba inox", "copa"),
  item("torneira-copa", "Torneira de cozinha", "copa"),
  item("kit-copa", "Kit válvula e sifão para pia", "copa"),

  item("caixa-celite", "Vaso sanitário com caixa acoplada", "banheiros"),
  item("cuba-embutir", "Cuba de louça para lavatório", "banheiros"),
  item("torneira-banheiro", "Torneira de lavatório", "banheiros"),
  item("chuveiro", "Chuveiro elétrico", "banheiros"),
  item("ralo-banheiro", "Ralo sifonado", "banheiros"),
  item("ralo-linear", "Ralo linear", "banheiros"),

  item("cano-af", "Tubo de água fria", "hidraulica", "barra"),
  item("cano-aq", "Tubo de água quente", "hidraulica", "barra"),
  item("cano-esgoto", "Tubo de esgoto", "hidraulica", "barra"),
  item("rg", "Registro de gaveta", "hidraulica"),
  item("rp", "Registro de pressão", "hidraulica"),
  item("acabamento", "Acabamento de registro", "hidraulica"),
  item("torneira-parede-sl-veg", "Torneira de parede", "hidraulica"),

  item("conduite-eletrico", "Eletroduto", "eletrica", "barra"),
  item("curva-eletroduto", "Curva de eletroduto", "eletrica"),
  item("caixa-conduite", "Caixa de sobrepor para eletroduto", "eletrica"),
  item("caixa-piso", "Caixa de tomada de piso", "eletrica"),
  item("modulo", "Tomada de sobrepor", "eletrica"),
  item("modulo-interruptor", "Interruptor de sobrepor", "eletrica"),
  item("plafon", "Plafon com soquete", "eletrica"),
  item("luminaria-saida", "Luminária de emergência", "eletrica"),

  item("ladrilho", "Ladrilho hidráulico", "acabamento", "m²"),
  item("selador", "Selador acrílico", "acabamento", "lata"),
  item("grelha", "Grelha de ventilação", "acabamento"),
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
