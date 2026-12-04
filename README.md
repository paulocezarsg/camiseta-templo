# Loja da camiseta · Inauguração do Templo do Núcleo Estrela Bonita

Landing page de venda da camiseta comemorativa da inauguração do templo do **Núcleo Estrela Bonita** (2027), publicada em **camiseta.cruzeirogestao.com.br**. O rodapé traz "Desenvolvido por Paulo Gonçalves" (`LOJA.desenvolvedor` em `produto.js`).

- A camiseta é **amarela** (cor única), em dois modelos: **Básica** (adulto, PP ao G5) e **Infantil** (2 a 10 anos). A pessoa escolhe **modelo, tamanho e quantidade**, pode juntar modelos e tamanhos diferentes na **sacola** e escolhe a **retirada grátis no núcleo** (já marcada) ou o **frete dos Correios** (PAC e SEDEX, com valor e prazo, digitando o CEP).
- Formas de pagamento:
  - **Pix ou cartão em até 3x sem juros, pelo PagBank**, para **qualquer pessoa**. A pessoa informa nome, e-mail, celular e CPF e paga na página segura do PagBank; o pedido passa a "pago" sozinho quando o PagBank confirma.
  - **Boleto em até 3x**, só para os **sócios do Núcleo Estrela Bonita** (a lista de cadastrados do núcleo): a pessoa acha o próprio nome, escolhe as parcelas e, na hora de confirmar, digita o nome e sobrenome.
- O **acesso admin** pede a senha e baixa na hora uma **planilha Excel** com todos os pedidos.

Detalhes técnicos (rotas da API, formato dos pedidos, banco e regras) para quem for manter ou integrar o código: [`DESENVOLVEDOR.md`](DESENVOLVEDOR.md).

## Como publicar (GitHub + Vercel)

Esta pasta é o site inteiro: páginas, fotos e as funções do servidor (`api/`). Não há nada para instalar nem compilar.

### 1. GitHub

- **Repositório novo só para a loja:** crie o repositório no GitHub e envie **o conteúdo desta pasta** (o `index.html`, o `package.json` e a pasta `api` ficam na raiz do repositório).
- **Ou** use este mesmo repositório (`Concursos`), onde a loja está na pasta `camiseta`.

### 2. Vercel: criar o projeto

1. Na Vercel, **Add New → Project** e importe o repositório.
2. **Framework Preset:** *Other*. Não mexa em Build Command, Output Directory nem Install Command (deixe em branco).
3. **Root Directory:** deixe em branco se o site está na raiz do repositório; se usar o repositório `Concursos`, escolha `camiseta`.
4. Clique em **Deploy**. A loja já abre, mas **o pedido no boleto e o admin só funcionam depois do passo 3**.

### 3. Vercel: banco de dados (obrigatório)

Os pedidos ficam guardados num banco Redis. Sem ele, o boleto avisa a pessoa para tentar mais tarde e não registra nada.

1. No projeto, abra a aba **Storage → Create Database** e escolha **Upstash for Redis** (o plano **Free** é suficiente).
2. Conecte o banco ao projeto (Production, Preview e Development). As variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` são criadas sozinhas. Se a tela pedir um prefixo para as variáveis, pode usar qualquer um: a loja encontra as variáveis com ou sem prefixo.
3. Vá em **Deployments**, abra o último deploy e clique em **Redeploy** (as variáveis só valem para deploys feitos depois delas).

### 4. Domínio

Em **Settings → Domains**, adicione `camiseta.cruzeirogestao.com.br`. No DNS do domínio `cruzeirogestao.com.br`, crie o registro que a Vercel pedir (normalmente um `CNAME` de `camiseta` para o endereço indicado pela Vercel).

### 5. Conferir antes de divulgar

1. Abra a loja, escolha uma camiseta, finalize com o seu nome da lista e confirme o pedido (uma vez com retirada e outra pelos Correios).
2. Abra `/admin` (botão **Acesso admin** no rodapé), digite a senha do admin e confira os pedidos na planilha.
3. Confira o estado de postagem (`ORIGEM_UF`) e a tabela de frete em `correios.js`.

Os pedidos de teste ficam na planilha (marcados com a data e o nome). Para apagar, use o painel do Upstash (aba **Data Browser**) ou crie um banco novo antes de abrir as vendas.

## Como funciona a compra no boleto

1. Na finalização, a pessoa digita pelo menos 3 letras do nome e escolhe o seu na lista (acentos e maiúsculas não importam; "marcelo mart" acha "Marcelo Martinatti").
2. Escolhe em quantas vezes: **1x, 2x ou 3x**. Cada opção mostra o valor do boleto; quando o centavo não divide, ele vai na primeira parcela (R$ 100,00 em 3x = R$ 33,34 + R$ 33,33 + R$ 33,33).
3. Com a **retirada no núcleo** (já marcada), não preenche endereço. Se preferir **Correios**, digita o CEP e completa o endereço.
4. Na hora de confirmar, aparece o campo **Confirme o seu nome e sobrenome**. É pedido a cada pedido e precisa de pelo menos duas palavras; **não há conferência** com o nome escolhido na lista: o que a pessoa digitou vai para a planilha, na coluna **Nome confirmado**.
5. Clica em **Confirmar pedido**: o pedido fica registrado e a pessoa vê a página de pedido recebido, com o número do pedido e o valor de cada parcela.

O valor vai no **boleto do mês subsequente** da pessoa (parcelado, cada parcela no boleto de um mês); o núcleo lança a partir da planilha do admin. O site não gera boleto bancário. A página de pedido recebido mostra a estampa da camiseta, o número do pedido, as parcelas e esse aviso.

**Lista de cadastrados (sócios do Núcleo Estrela Bonita):** fica em `api/_cadastrados.js`, com o **nome completo** de cada pessoa, um por linha (110 nomes, da planilha do núcleo). Para incluir alguém, acrescente uma linha; para corrigir um nome, edite a linha e faça o deploy de novo (no GitHub, basta salvar a alteração). A lista não é publicada como arquivo: a busca devolve no máximo 8 nomes por vez, só para quem digitou pelo menos 3 letras.

```js
export const CADASTRADOS = [
  "Christian Santos de Santana",
  "Luis Carlos",
  // ...
];
```

**Configuração:** o bloco `PAGAMENTO` em `produto.js` liga e desliga as formas de pagamento e guarda os textos (`publico`, `aviso`, `semNome`) e o máximo de parcelas (`parcelasMax: 3`).

## Acesso admin

No rodapé da loja há o botão **Acesso admin**, que abre `/admin`. A tela só pede a **senha** (a combinada com o núcleo; maiúsculas e minúsculas contam); com a senha certa, a planilha **Excel** (`pedidos-camiseta-AAAA-MM-DD-HHhMM.xlsx`) é baixada na hora.

Entram na planilha os pedidos no **boleto** (fora os cancelados) e os de **Pix ou cartão já pagos** no PagBank. Quem abriu o pagamento do PagBank e não concluiu não entra; esses pedidos aparecem só no painel de pedidos, como "Aguardando pagamento".

A planilha tem cinco abas:

- **Painel** (a primeira): os números principais em cartões — pedidos, compradores, camisetas, valor total, camisetas de cada modelo, retiradas e envios, valor médio, peças por pedido, frete e a hora do último pedido — e tabelas com barras: quanto entra no boleto de cada mês, parcelamento no boleto, **forma de pagamento** (boleto, Pix, cartão de crédito e de débito), entrega, camisetas por modelo e tamanho (das mais pedidas para as menos), pedidos por dia e quem mais comprou.

As três abas seguintes têm o cabeçalho fixo e filtro em cada coluna:

- **Pedidos:** um pedido por linha — data e hora (de Brasília), número do pedido, forma de pagamento (boleto ou PagBank, com Pix ou cartão), status, **nome** (no boleto, o escolhido na lista), **nome confirmado** (como a pessoa digitou), CPF, celular e e-mail (só nos pedidos pelo PagBank), peças, itens, valor das camisetas, entrega (retirada ou Correios PAC/SEDEX), frete, total, número de parcelas, o valor de cada parcela, prazo, CEP, endereço completo e a data do pagamento no PagBank. No fim, a linha de totais.
- **Itens:** uma linha por item (modelo, tamanho, cor, quantidade e valores), para separar as camisetas.
- **Tamanhos:** quantas camisetas há de cada modelo e tamanho, para a produção.
- **Por pessoa** (a última): junta todos os pedidos no boleto de cada pessoa (uma pessoa pode comprar mais de uma vez) — nome, nome(s) confirmado(s), quantidade de pedidos, peças, valor total, o parcelamento de cada pedido e **quanto vai no boleto de cada mês** (a 1ª parcela entra no mês seguinte ao pedido e as demais nos meses depois), com o total de cada mês no rodapé.

**Senha:** fica guardada no servidor como hash (nunca vai para a página). Para trocar, defina a variável `ADMIN_SENHA` na Vercel (**Settings → Environment Variables**) com a senha nova e faça um redeploy. São permitidas 10 tentativas a cada 15 minutos por endereço de internet.

### Painel de pedidos

Na mesma tela do admin, abaixo de **Baixar planilha**, o botão **Painel de pedidos** pede a **senha do painel** (outra senha, combinada com o núcleo) e abre um painel no estilo CRM, com menu lateral (no celular, menu embaixo) e quatro telas:

- **Visão geral:** faturamento, camisetas (por modelo), compradores e ticket médio, **Pix a conferir** (com o valor a achar no extrato), o próximo boleto e as entregas; gráficos de camisetas vendidas por dia (14 dias), forma de pagamento, tamanhos mais pedidos e boleto a receber por mês; a lista **Precisa de atenção** (Pix a conferir) e a **Atividade recente** (pedidos, avisos de "Já paguei" e mudanças feitas no painel, com quem fez).
- **Pedidos:** tabela com busca (nome, número do pedido, e-mail, celular ou TXID), filtros (todos, boleto, Pix, Pix a conferir, alterados, cancelados), filtro de entrega e ordem (recentes, antigos, maior valor, nome).
- **Exportar** (botão na tela Pedidos), duas opções em Excel:
  - **Todos os pedidos:** um pedido por linha (também cancelados e pagamentos não concluídos), com status, forma de pagamento, contato, itens, valores, entrega, endereço, TXID, lote e se foi entregue.
  - **Para o boleto:** só o **nome** e o **valor de cada mês**. Junta todos os pedidos no boleto da mesma pessoa (fora os cancelados); a 1ª parcela vai no boleto do mês seguinte ao pedido e as demais nos meses depois. A primeira aba traz todos os meses lado a lado (com o total), e há uma aba por mês só com nome e valor.
- **Clientes:** os compradores agrupados (quem comprou mais de uma vez aparece uma vez só), com pedidos, peças, total e contato.
- **Produção (lotes de fabricação):** os pedidos que já valem (boleto, Pix informado ou confirmado, PagBank pago) ficam em **Aguardando lote**, com a grade por modelo e tamanho. Dá para abrir um lote com todos ou marcar só alguns. Cada lote passa por **Aberto → Em produção → Pronto → Entregue** (com quem e quando), tem a grade do que fabricar, a lista de pedidos com a marcação de entregue por pedido e o botão **Ordem de fabricação** para imprimir. Um lote aberto pode ser desfeito ou ter pedidos tirados; os pedidos voltam para "Aguardando lote".
- **Em beta** (menu que abre as subcategorias): **Produtos**, **Serviços** e **Fornecedores** (cadastros), **Financeiro** (lançar as notas do que foi comprado: custo de produção, despesas e taxas, com fornecedor, nº da nota, quantidade, lote e se já foi pago) e **DRE** (receita, taxas, custo das camisetas vendidas, despesas e resultado, por mês ou no período todo). O custo por camiseta é a soma dos custos de produção ÷ camisetas dos lotes enviados para produção; ele entra no DRE conforme as camisetas são vendidas.

A visão geral mostra também o **% de compras de sócios** (quem está na lista de cadastrados, pague no boleto ou no Pix), sócios x não sócios em camisetas e valor, o ticket médio de cada um, quantos sócios da lista já compraram, o que já foi recebido x a receber e a produção por etapa. O nome de quem usa o painel é pedido uma vez por aparelho e fica registrado nas mudanças de lotes, entregas e cadastros (no banco: `cam:lotes` e `cam:beta:*`).

Clicando num pedido abre a **ficha do pedido**: comprador (com botões de WhatsApp e e-mail), camisetas, entrega e endereço, pagamento (parcelas com o mês de cada boleto; no Pix, o TXID e o copia e cola), observação e a **linha do tempo** (pedido feito, "Já paguei", confirmações, alterações e cancelamento, com quem e quando). Na ficha ficam os botões **Alterar pedido**, **Cancelar pedido**, **Reativar pedido** e **Confirmar Pix recebido**. Clicando num cliente abre a ficha dele, com todos os pedidos.

Os detalhes de cada ação estão abaixo.

Em cada pedido no boleto há o botão **Alterar**, que permite mudar:

- o **comprador** (escolhido da lista de cadastrados);
- as **camisetas** (modelo, tamanho e quantidade; dá para acrescentar e tirar itens);
- a **entrega** (retirada no núcleo, Correios PAC ou SEDEX, com o endereço);
- o **parcelamento** (1x, 2x ou 3x);
- uma **observação**.

O valor das camisetas, o frete, o total e as parcelas são recalculados no servidor, e um resumo mostra os valores novos antes de salvar. Para salvar, o painel pede **o nome de quem está alterando** e **a senha do painel de novo**, a cada alteração.

**Cancelar pedido:** cada pedido no boleto tem também o botão vermelho **Cancelar pedido**. Ele abre uma confirmação com o pedido (nome, número e valor), um campo para o **motivo** (opcional), **o nome de quem está cancelando** e **a senha do painel**. O pedido cancelado fica riscado, com a faixa "Cancelado por (nome) em (data) · Motivo: …", e ganha o botão **Reativar pedido** (que também pede nome e senha), para desfazer um cancelamento por engano. Pedido cancelado não pode ser alterado; para alterar, reative antes.

**Trocar pagamento:** na ficha de qualquer pedido no boleto ou no Pix, o botão **Trocar pagamento** muda a forma de pagamento: **Boleto** (escolhendo as parcelas), **Pix a conferir** (gera o TXID e o copia e cola do pedido e vai para o filtro Pix a conferir) ou **Pix recebido** (já entra como pago). Pede o nome de quem está trocando e a senha do painel, e a troca fica no histórico.

**Bonificar:** o botão **Bonificar** marca o pedido como cortesia, com um motivo opcional. O pedido bonificado continua valendo (entra na produção e na entrega), mas **não é cobrado**: sai da exportação "Para o boleto", da aba "Por pessoa" e das parcelas na planilha do admin, do "Pix a conferir" e do faturamento; nas planilhas aparece com status **Bonificado** e valor zero. O filtro **Bonificados** lista esses pedidos, e o botão **Tirar bonificação** desfaz.

O pedido alterado ganha o selo **"Alterado por (nome) · data e hora"** e um **histórico** com cada alteração: quem, quando e o que mudou (de → para). O que a pessoa digitou ao confirmar o pedido continua guardado.

A planilha do admin mostra as alterações na hora, sem nada a fazer: os valores novos em todas as abas; na aba **Pedidos**, as colunas **Observação**, **Alterado**, **Última alteração**, **Alterado por** e **Alterações** (o histórico completo); no **Painel**, a tabela das alterações mais recentes. Pedidos **cancelados não vão para a planilha** (nenhuma aba); continuam no painel de pedidos, no filtro **Cancelados**, e voltam para a planilha se forem reativados.

Os pedidos de Pix e cartão (PagBank) aparecem no painel com a forma de pagamento, o e-mail e o celular da pessoa e o status (**Aguardando pagamento**, **Pago**, **Pagamento em análise** ou **Recusado**), mas não podem ser alterados nem cancelados por ali: estorno e cancelamento são feitos no próprio PagBank. O resumo do topo soma só o que vale (boleto e pagamentos confirmados). São permitidas 10 senhas erradas a cada 15 minutos por endereço de internet. Para trocar a senha do painel sem mexer no código, defina a variável `PAINEL_SENHA` na Vercel.

## Textos e vídeo

Tudo em `produto.js`:

- **`TEXTOS`**: um bloco para Marcelo Martinatti e outro para Christian Santana, na seção "Palavras". Em cada um: `paragrafos` (um item por parágrafo), `titulo` (opcional) e `papel` (opcional, aparece abaixo do nome).
- **`VIDEO`**: hoje com o vídeo `https://youtu.be/Acw1NEagnQA`. Para trocar, cole outro link do YouTube em `youtube` **ou** o caminho de um arquivo em `arquivo` (ex.: `fotos/video.mp4`). O vídeo só carrega quando a pessoa toca no play e toca dentro da própria página.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `produto.js` | **Tudo o que se edita no dia a dia**: evento, preço, parcelas, formas de pagamento, retirada, cores, tamanhos, medidas e textos. A página e o servidor leem este mesmo arquivo. |
| `correios.js` | Calculadora de frete: estado de origem, tabela de preços e prazos do PAC e do SEDEX. Usada pela página (valor na hora) e pelo servidor (valor cobrado), então os dois sempre batem. |
| `index.html` | A loja (capa, compra, templo, vídeo, estampa, palavras, tabela de medidas, como comprar — só no computador —, sacola e finalização). No celular, uma barra de compra fixa aparece a partir da escolha do modelo e do tamanho, com a escolha, o valor e o botão **Comprar**, que leva direto à sacola. |
| `obrigado.html` | Página de pedido recebido, com as parcelas e os próximos passos. |
| `admin.html` | Acesso admin: senha e download da planilha, e o painel de pedidos (lista e alteração). |
| `api/_cadastrados.js` | **Lista de cadastrados** (sócios do Núcleo Estrela Bonita, nomes completos). |
| `api/cadastro.js` | Busca de nomes na lista. |
| `api/boleto.js` | Registra o pedido no boleto: confere o nome na lista, recalcula preço e frete no servidor, divide em parcelas e guarda no banco com o nome confirmado. |
| `api/admin.js` e `api/_xlsx.js` | Confere a senha e gera a planilha Excel (sem dependências). |
| `api/painel.js` | Painel de pedidos: confere a senha do painel, lista os pedidos e grava as alterações com o histórico (quem, quando e o que mudou). |
| `api/_lib.js`, `api/_pedido.js` | Funções compartilhadas (arquivos com `_` não viram rota na Vercel). |
| `api/checkout.js`, `api/pagbank-webhook.js` | PagBank (Pix e cartão): cria a página de pagamento e recebe o aviso de pagamento, que atualiza o pedido. |
| `package.json`, `vercel.json` | Configuração da Vercel (módulos JavaScript e endereços sem `.html`). |

As funções seguem o formato das Vercel Functions com `Request`/`Response` da Web (`export default { fetch }`), rodam no Node.js e não usam nenhuma biblioteca externa.

## Modelos, tamanhos e preço

Em `produto.js`, no bloco `PRODUTO.modelos`, cada modelo tem os seus tamanhos e as medidas da peça (tórax e comprimento, em centímetros):

| Modelo | Tamanhos |
| --- | --- |
| Básica (adulto) | PP, P, M, G, GG, G1, G3, G5 |
| Infantil (2 a 10 anos) | 2, 4, 6, 8, 10 |

Os dois modelos custam o `preco` do produto (R$ 100,00). Para cobrar outro valor num modelo, acrescente `preco` nele (em centavos, ex.: `preco: 8000`).

## Retirada grátis no núcleo

A opção **Retirada no Núcleo Estrela Bonita** aparece junto do frete, grátis e sem CEP, e **já vem marcada**; quem digita o CEP passa para os Correios. Com a retirada, o pedido não pede endereço, sai sem frete e o número do pedido termina em `-RETIRADA`. Os textos ficam no bloco `RETIRADA` em `produto.js`; `ativa: false` esconde a opção.

## Frete (calculadora dos Correios)

1. O estado do CEP de destino sai das faixas de CEP de cada UF; a cidade aparece pelo ViaCEP, quando ele responde.
2. O trecho é **estadual**, **regional** ou **nacional 1, 2 ou 3** (regiões cada vez mais distantes).
3. O peso é o da embalagem (`pacote` em `produto.js`) vezes a quantidade de peças, e o preço sai da faixa de peso do trecho.
4. O prazo mostrado é o prazo do trecho mais `diasParaPostar`.

**Antes de vender:** troque `ORIGEM_UF` em `correios.js` pelo estado de onde as camisetas serão postadas e confira a tabela no simulador oficial dos Correios ([Calcule preços e prazos](https://www.correios.com.br/enviar)). Os Correios reajustam os preços uma vez por ano, normalmente em abril.

## Imagens

Ficam em `fotos/`, em WebP (e uma JPG para compartilhamento em redes sociais):

| Arquivo | Onde aparece |
| --- | --- |
| `capa-modelo.webp` | Capa: o modelo, os raios dourados e a camiseta de costas. |
| `camiseta-frente.webp`, `camiseta-costas.webp`, `camiseta-modelo-frente.webp`, `camiseta-modelo-feminina.webp`, `camiseta-modelo-lado.webp` | Galeria da compra, nesta ordem (a lista fica em `PRODUTO.cores[].fotos`, em `produto.js`). |
| `marcelo.webp`, `christian.webp` | Retratos na seção "Palavras". |
| `templo-traco.webp` | O templo a traço, esmaecido no fundo da capa. |
| `estampa.webp` | A arte da frente, em traço com fundo transparente. |
| `templo-fachada.webp`, `templo-salao.webp`, `templo-salao-fundo.webp` | Seção "O templo", chamada final e capa do vídeo. |
| `compartilhar.jpg` | Imagem que aparece quando o link é compartilhado (WhatsApp, Instagram etc.). |

## Testar no computador (opcional)

Com o [Vercel CLI](https://vercel.com/docs/cli) instalado e o projeto ligado (`vercel link`), rode `vercel env pull` para trazer as variáveis do banco e depois `vercel dev`. Abra `http://localhost:3000`.

## Pix pelo QR Code do núcleo

**Desligado na loja** desde que o Pix pelo PagBank foi liberado (`pix.ativo: false`): o Pix agora é só o do PagBank. Os pedidos antigos continuam no painel e o "Já paguei" deles segue funcionando. Quando estava ligado, usava `PAGAMENTO.pix` (`produto.js`), com a chave `tes.estrelabonita@udv.org.br`, recebedor **CEBUDV Estrela Bonita**, cidade **BERTIOGA**. Não passa pelo PagBank:

1. Na finalização, a pessoa escolhe **Pix**, informa nome, e-mail e celular (sem CPF) e clica em **Gerar o Pix**.
2. O pedido é gravado como **"Pix a conferir"** e a página de obrigado mostra o **QR Code**, o **Pix copia e cola** (com o valor do pedido) e o **identificador (TXID)**, que é o número do pedido sem os traços. O link da página reabre o QR a qualquer momento.
3. Depois de pagar, a pessoa aperta **Já paguei**: o pedido fica encerrado para ela ("Pagamento informado!"), passa a **Pix informado** e já entra na planilha, como o boleto.
4. O núcleo confere no extrato do banco o Pix com aquele valor (e, se o banco mostrar, o TXID) e, no **Painel de pedidos**, filtro **Pix a conferir**, clica em **Confirmar Pix recebido** (pede o nome de quem confere e a senha do painel). O pedido passa a **Pago** e entra na planilha.

O Pix do QR Code **não se confirma sozinho**: o pedido entra na planilha quando a pessoa aperta "Já paguei" (status "Pix informado (a conferir)", coluna **Pix informado em**) ou quando o núcleo confirma no painel; sem nenhum dos dois, fica só no painel. Os informados continuam no filtro **Pix a conferir** até a confirmação. Pedidos no Pix podem ser cancelados e reativados no painel (o reativado volta para "Pix a conferir"), mas não alterados, porque o valor está no código. Na planilha, a aba **Pedidos** traz as colunas **TXID do Pix**, **Pix confirmado em** e **Pix confirmado por**, e o **Painel** conta o "Pix (QR Code)" na tabela de forma de pagamento. Quando o Pix e o cartão do PagBank forem liberados, desligue este (`pix.ativo: false`).

O código segue o padrão BR Code do Banco Central (`pix.js`, com CRC16) e o QR Code é desenhado na página pela biblioteca `vendor/qrcode.js` (qrcode-generator, licença MIT).

## Pix e cartão (PagBank)

**Situação:** ligado (`pagbank.ativo: true` em `produto.js`). A conta foi liberada em produção pela PagBank em novembro de 2026, e o token de produção está em `PAGBANK_TOKEN` na Vercel, com `PAGBANK_AMBIENTE=producao`. A integração usa o Checkout PagBank (a pessoa paga na página da PagBank), então não precisa de chave pública.

**Para religar** depois da liberação: troque `ativo` para `true` em `produto.js`. A opção "Pix ou cartão" volta para qualquer pessoa, com o cartão em até 3x sem juros (`PRODUTO.parcelasMax` e `PRODUTO.parcelasSemJuros`; o custo do parcelamento fica com o vendedor), e os textos da loja (selo da compra, passo 3 do "Como comprar", rodapé e mensagens da busca do nome) passam a citar o Pix e o cartão sozinhos. Se o PagBank recusar algo, a mensagem de erro na finalização traz o motivo dele entre parênteses.

Na Vercel ficam as variáveis abaixo. O token sai do PagBank, em **Vendas → Integrações → Gerar Token** (se já foi gerado antes, o PagBank manda por e-mail; gerar um novo desativa o antigo).

| Variável | Valor |
| --- | --- |
| `PAGBANK_TOKEN` | Token da conta PagBank. Para testes, o token do ambiente sandbox. |
| `PAGBANK_AMBIENTE` | `sandbox` para testes ou `producao` para vender de verdade. Padrão: `sandbox`. |
| `SITE_URL` | Opcional. Endereço público da loja (`https://camiseta.cruzeirogestao.com.br`), usado no retorno e nas notificações. |

O PagBank hospeda a tela de pagamento (os dados do cartão nunca passam pelo nosso servidor) e avisa o pagamento em `api/pagbank-webhook.js`, que atualiza o pedido na planilha.

## Itens para o novo templo (obra-estrelabonita.vercel.app)

Endereço próprio: **https://obra-estrelabonita.vercel.app** (domínio do mesmo projeto na Vercel; o `vercel.json` faz a raiz desse endereço abrir a página `itens.html`, e o antigo `camiseta-templo.vercel.app/itens` redireciona para ele). O banco, o PagBank e o painel são os mesmos da camiseta.


Página "Ajude a equipar nossos espaços" (Templo, Berçário e Quartinho do Vegetal), em vinho e dourado. Catálogo de doação no estilo lista de presentes: cada item mostra foto, preço por unidade, quanto o templo precisa e uma barra de quanto já foi doado. A pessoa junta itens na **Minha lista** e doa com **Pix ou cartão** (PagBank, até 10x; até 3x sem juros) ou, se for sócia, no **boleto** (em até 3x, no boleto do mês subsequente). Abaixo do catálogo ficam as seções Palavras, Um convite, Vídeo e O templo, iguais às da loja.

**Preços e quantidades:** em `catalogo.js`, cada item tem `preco` (em centavos, por unidade), `precisa` (quantas unidades), `local` (onde vai: Banheiro do Berçário, Sala do Vegetal...), `medida` e `unidade` ("unidade", "barra", "m²", "lata"). Os itens aparecem todos juntos, na ordem do arquivo (a pessoa pode reordenar por valor ou pelo que mais falta). Os 13 primeiros vêm da tabela do núcleo; os marcados com `estimado: true` tiveram preço e quantidade estimados. Com `preco` ou `precisa` em `null`, o item aparece com "Valor a definir" e o botão "Em breve". Fotos novas vão em `fotos/itens/` (fundo branco, quadradas).

**Cotas:** itens com `cota` em `catalogo.js` (R$ 100, R$ 500 ou R$ 1.500) são doados em cotas, como numa lista de casamento: o total do item vira um número inteiro de cotas (arredondado para cima) e o cartão mostra uma barra dividida em partes, uma por cota, que ficam douradas conforme as cotas são doadas.

**Contagem:** o site conta como doado o boleto registrado, o pagamento confirmado (ou em análise) e, por 1 hora, o checkout do PagBank ainda não pago (para duas pessoas não doarem a mesma última unidade). Quando um item chega à quantidade, ele aparece como "Já doado" e o servidor não aceita mais doações dele.

**Painel:** a aba **Itens do templo** mostra o arrecadado, as doações (com ficha, cancelamento e reativação) e o progresso de cada item, e exporta a planilha das doações. As doações no boleto entram no **Exportar → Para o boleto**, somadas às da camiseta de cada sócio. As doações ficam guardadas à parte (`cam:doacao:*`), fora dos pedidos da camiseta, da produção e da planilha do admin.
