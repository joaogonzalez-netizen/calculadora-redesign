---
name: calculadora-regras-stlseller
description: Regras de negócio completas da Calculadora de Preços do STLSeller (calculadora-redesign), incluindo todas as fórmulas e as taxas de cada canal de venda (Venda direta, Mercado Livre BR/Argentina/México, Shopee, Etsy, TikTok Shop). Use ao explicar, revisar, alterar ou testar qualquer cálculo de custo, preço, margem, taxa, frete, imposto ou canal; ao atualizar tabela de comissão; ao adicionar canal; ou quando perguntarem "como a calculadora calcula X".
---

# Regras da Calculadora STLSeller

Fonte da verdade é o código. Esta skill é um mapa: **antes de afirmar um número, confira no arquivo** (taxas mudam; a Shopee mudou em 01/10/2026 e o ML revisa tabelas). Se o código divergir desta skill, o código vence e a skill deve ser atualizada.

| O quê | Arquivo |
|---|---|
| Fórmulas e taxas por canal | `src/lib/calc.ts` (`calcular`, `taxasDoCanal`, `validar`, `calcularRoas`) |
| Lista de canais, rótulos, cores | `src/lib/canal.ts` |
| Canais/moeda/imposto por idioma e região | `src/lib/versoes.ts` |
| Estado inicial e defaults | `src/context/CalculadoraContext.tsx` (`estadoInicial`) |
| Campos e categorias ML (UI) | `src/components/CanalCard.tsx` |
| Comparativo multicanal | `src/lib/comparativo.ts` |
| Tipos | `src/types.ts` (`CalculoState`, `Canal`) |
| Specs | `docs/spec-calculadora-mercado-libre-argentina.md`, `docs/spec-calculadora-wizard.md` |

## 1. Validação (`validar`)

O resultado só existe se nada faltar; senão `resultado = null` e a UI mostra "N/D". Obrigatórios:
nome da peça; tempo (horas ou minutos > 0); peso total do filamento > 0; preço/kg de **todos** os filamentos > 0 (e ao menos 1 item); preço de venda > 0 **só** se `modoPrec = 'preco'`; categoria ML quando o canal é Mercado Livre, ML Argentina ou ML México.

## 2. Custo unitário (`custoUnit`)

```
tempoH        = horas + minutos/60
cMaterial     = Σ(pesoG/1000 × precoKg) / quantidade
cEnergia      = custoKwh × tempoH × precoKwh × 0.5 / quantidade     // 0.5 = fator de consumo médio real
cFalha        = (cMaterial + cEnergia) × taxaFalha%                 // falha incide só em material+energia
cAcc          = Σ extras (accItems) + (canal == Venda direta ? freteDiretoCusto : 0)
custoUnit     = cMaterial + cEnergia + cFalha + cAcc
```

- `quantidade` = peças por mesa/impressão; mínimo 1 (`max(1, q)`).
- Frete da Venda direta entra no **custo**; o frete dos marketplaces entra na **taxa fixa** do canal (seção 4).
- Defaults: `precoKwh 0.75`, `taxaFalha 2%`, `margemDesejada 40%`, `imposto 0`, extra padrão "Caixa de papelão" R$ 1,20 (substituído pelos custos padrão ativos das Preferências), `descontoPromo 10%`. Preferências aplicadas uma vez ao montar: kWh, imposto, margem, taxas Pix/débito, filamento e impressora padrão.

## 3. Preço, lucro e margem

Cada canal devolve `{ pct, fixo }` (percentual sobre o preço + valor fixo por venda). `taxaValor = preço × pct + fixo`.

**Modo "Já tenho um preço"** (`modoPrec = 'preco'`):
```
lucroLiquido = preço − custoUnit − preço × imposto% − taxaValor
margem       = lucroLiquido / preço × 100
```

**Modo "Quero uma margem"** (`modoPrec = 'margem'`): solver de ponto fixo, até 20 iterações, porque as taxas dependem do preço (faixas):
```
preço₀ = custoUnit / max(0.01, 1 − margem − imposto − (Venda direta ? taxaCartão% : 0))
loop:  t = taxasDoCanal(preço)
       den = 1 − margem − imposto − t.pct ;  se den ≤ 0.01 → para
       novo = (custoUnit + t.fixo) / den ;   se |novo − preço| < 0.001 → para
```
Margem é **sobre o preço de venda** (não sobre o custo). Imposto é % do preço de venda e não entra em `taxaValor`.

**Promoção** (`comPromo`): infla o preço de tabela **antes** de taxas/imposto: `preço × (1 + desc%)`, recalcula taxa/lucro/margem sobre o preço inflado; `precoComPromo = inflado × (1 − desc%)`. Não volta ao original de propósito ((1+d)(1−d) = 1−d²). Não "corrija".

**Derivados:** `precoVarejo = preço × 0.5` (atacado/varejo de referência). Capacidade: `pecasDia = floor(20 / tempoH) × qtd` (20 h de impressora por dia), `potDiario = pecasDia × preço`, `potMensal = potDiario × 30`, `ciclosDia = 20 / tempoH`.

**Metas de ROAS (`calcularRoas`)**, só a partir da margem final `m`: mínimo `1/m`; ideal `1/(m−0.15)` (alvo 15% de lucro); excelente `1/(m−0.30)` (alvo 30%). Se o denominador não é positivo → `null` ("Inatingível").

## 4. Canais de venda

Lista canônica: `Venda direta`, `Mercado Livre`, `Mercado Livre Argentina`, `Mercado Livre México`, `Shopee`, `Etsy`, `TikTok Shop`. **Canal inicial da calculadora: `Venda direta`** (a spec da Argentina ainda diz que o padrão é ML Argentina: está desatualizada).

**Visibilidade por versão/idioma (`versoes.ts`):**
| Idioma | Canais |
|---|---|
| PT | Venda direta, Mercado Livre, Shopee, TikTok Shop |
| ES | Venda direta, Mercado Livre Argentina **ou** México (conforme região `ar`/`mx`, nunca os dois) |
| EN | Venda direta, Etsy, TikTok Shop |

Imposto padrão: PT = preferência (`prefs.imposto`, default 0); ES = IVA 21% (AR) ou 16% (MX); EN = 0%. Moeda padrão: PT BRL; ES ARS/MXN; EN USD. Pix só aparece em PT e ES. Os valores de `prefs.impostoEs/impostoEn` sobrescrevem.

### 4.1 Venda direta
`pct = taxaCartaoPct/100`, `fixo = 0`. Forma de pagamento define `taxaCartaoPct`: débito (pref, default 1,99%), crédito (pref, default 2,99%), Pix (taxa do Pix, default 0), outra (digitada, + nº de parcelas). **Desconto do Pix não afeta a margem**: só mostra o preço com desconto (`preço × (1 − desconto%)`). Frete do envio entra no custo. 
**Revenda para loja** (`revendaAtiva`, só em Venda direta): `precoParaLoja` = quanto a loja paga por peça; em branco usa o preço calculado (arredondado a 2 casas, `precoParaLojaEfetivo`); `precoVendaLoja` = quanto a loja vende ao consumidor. Só é salvo no histórico se Venda direta + revenda ativa.

### 4.2 Mercado Livre Brasil
```
pct   = comissão% + ads%
fixo  = tarifaFixa + frete + extras
tarifaFixa = preço < 79 ? R$ 6 : 0
```
- Comissão vem da categoria (valor do select `chave|clássico|premium`); trocar Clássico/Premium recalcula, exceto em modo manual. "Outra categoria" = comissão manual, começa em 0. Categorias (clássico/premium %): eletrônicos 12/17, casa e jardim 14/19, eletrodomésticos 12/17, ferramentas 14/19, esportes 14/19, moda 16/19, beleza 14/19, brinquedos 14/19, livros 10/15, alimentos 14/19, autopeças 12/17.
- Frete estimado (`getMlFreteEstimado`): 10 faixas de peso (0,3 / 0,5 / 1 / 2 / 3 / 5 / 9 / 13 / 17 / 25 kg) × 8 faixas de preço, `custoBase = a + idx × b` (preço < 19: `min(preço×0,5, 3+idx×1,2)`; 19–49,99: 5+1,6·idx; 50–78,99: 7+2,0·idx; 79–119,99: 9+2,4·idx; 120–199,99: 11+2,8·idx; 200–349,99: 13+3,2·idx; 350–599,99: 15+3,6·idx; ≥600: 18+4,0·idx). **Custo final = custoBase × 0,5** (desconto de reputação verde, estimativa conservadora).
- `mlExtras` = custo extra manual por venda; `mlAds` = % de anúncios. O campo `mlImposto` existe no estado mas **não entra** no cálculo (usa `imposto` global).

### 4.3 Mercado Libre Argentina (AR$)
`pct = comissão%`, `fixo = frete`. **Sem IVA no canal**, sem cuotas (removidos na v2; o IVA 21% vem do imposto global do idioma ES). Frete por peso × preço (`getMlArFreteEstimado`): 27 faixas de peso; preço < $15.000 → coluna 1; < $24.000 → coluna 2; ≥ $24.000 → coluna 3 (decisão de produto: de $33.000 em diante repete a coluna 3, sem tabela oficial). Tabela completa em `ML_AR_FRETE_TABELA` (fonte: mercadolibre.com.ar/knowledge-hub/42400, capturada 16/09/2026). Peso padrão 0,3 kg. 
Comissão por categoria (clásica/premium): alimentos e supermercado 11,8/14,8; celulares, eletrodomésticos, casa 13/16,5; bebês, esportes, ferramentas, vestuário, jogos 13,5/17,14; veículos, beleza, consoles, indústrias, música, saúde, serviços 14/17,14; livros 14,5/17,14; computação e eletrônica 15/17,14; "Outra" = manual. Fonte terceira, **pendente de validação oficial**.

### 4.4 Mercado Libre México (MX$)
`pct = comissão%`, `fixo = frete` (sem cargo fijo). Frete por 31 faixas de peso × 6 faixas de preço (≤98,99 / ≤198,99 / ≤298,99 / ≤498,99 / ≤998,99 / ≥999), `ML_MX_FRETE_TABELA` (fonte mercadolibre.com.mx/ayuda/40538, capturada 04/11/2026, já com 50% de desconto). Frete cobrado em toda venda. **Frete grátis** opcional abaixo de $299: usa a tarifa por peso da faixa "$299–498,99" (`v[3]`). 
Comissão por categoria (clásica/premium), 27 categorias em `ML_MX_CATEGORIAS` (ex.: celulares/computação 10/14,5; eletrônica 10/12,5; veículos e indústrias 12/16,5; ferramentas 13,5/18; beleza e saúde 14/18,5; hogar, esportes, bebês, juguetes, ropa e demais 15/19,5). **Exceção:** "Ropa, Bolsas y Calzado" Premium com preço ≥ $1.000 → comissão 18% (só se a comissão não é manual).

### 4.5 Shopee (BR), regras vigentes desde 01/10/2026
Faixas por preço (`getShopeeFaixa`): 
| Preço | % | Fixo por item | Subsídio frete* | Subsídio Pix* |
|---|---|---|---|---|
| ≤ 79,99 | 20% | R$ 4,50 | 20 | – |
| ≤ 99,99 | 14% | R$ 16 | 30 | 5% |
| ≤ 199,99 | 14% | R$ 20 | 30 | 5% |
| ≤ 499,99 | 14% | R$ 26 | 40 | 5% |
| > 499,99 | 14% | R$ 26 | 40 | 8% |
*Subsídios são **só informativos**, não entram na conta.

Taxa fixa por tipo de conta (`getShopeeFixo`): **CNPJ**: preço < 9 → `preço × 0,5`; senão o fixo da faixa. **CPF**: preço ≤ 8 → R$ 6,00; 8 < preço < 12 → R$ 6,50; senão fixo da faixa. CPF com mais de 450 pedidos (`shopeeCpfAlto`) soma **R$ 3 por item**.
```
pct  = faixa.pct + (campanhaDestaque ? comissãoExtra% : 0)     // extra padrão 5%
fixo = fixoPorTipo + cpfExtra + shopeeFrete + (cupomProprio ? cupomValor : 0)
```
`shopeeFrete` é o custo de frete pago pelo vendedor (digitado, default 0). Cupom próprio é R$ por venda.

### 4.6 Etsy (US$)
`pct = 6,5% (transaction) + 3% (processing) = 9,5%`; `fixo = US$ 0,20 (listing) + US$ 0,25 (regulatory) + etsyFrete`. Painel somente leitura.

### 4.7 TikTok Shop (BR), regras de 14/09/2026
Faixa pelo preço após desconto do vendedor (`getTiktokFaixa`): preço < 50 → 10% + R$ 4,00; ≥ 50 → 6% + R$ 6,00. Taxa de serviço do Programa de taxa de envio (todo vendedor BR entra): `min(preço × 6%, R$ 50)`.
```
pct  = novoVendedor ? 0 : faixa.pct      // isenção de comissão por 60 dias, só a comissão
fixo = faixa.fixo + taxaServiçoFrete + tiktokFrete
```
Vendedor novo zera só o percentual; tarifa por item e taxa de frete continuam.

## 5. Comparativo multicanal (wizard, passo 5)

Não tem fórmula própria: troca `canalAtivo` e chama `calcular()` para cada canal (todos os mercados ou só os do idioma/região), mais Venda direta em Pix, débito e crédito 1x. `revendaAtiva` é forçada a `false`. Modos: **mesma margem** (preço sugerido por canal) ou **mesmo preço** (digitado, ou o do canal principal). Premissas editáveis em `stlseller_comparativo_premissas` (comissão ML 14% de estimativa, fretes Shopee/TikTok/Etsy/direta, taxas). A comissão do passo 1 vale para o ML do canal ativo; a digitada na tabela vale mais. "Outros marketplaces" (Amazon, Shein): comissão % e tarifa fixa digitadas pelo usuário; só aparecem se `pct > 0` ou `fixo > 0`; **nunca invente taxa deles** (não há tabela oficial). Comparativo salvo é gravado à parte (`stlseller_comparativos`), não altera `HistoricoEntry`.

## 6. Histórico e anúncio master (kits e cores)

- Histórico guarda o cálculo inteiro (`HistoricoEntry`) com `marketplace = canal`. Reabrir restaura campos de custo, preço e canal; **não** restaura categoria/comissão/frete dos canais ML nem opções de Shopee/TikTok (gap conhecido). Salvar de novo duplica o item (gap documentado, não corrigir sem o time).
- `AnuncioMaster` (vindo da extensão): o master é o produto; **kit** multiplica peso e tempo por `pecas` e soma `extras`; **cor** só troca filamento (cor e, se informado, preço/kg) e pode ter `precoAnuncio` próprio. O kit herda os custos base do master (impressora, kWh, imposto, taxas do canal). `tipo` ausente = `kits-cores`. Esses números hoje são mockados (`anuncioMaster.ts`); não há função de cálculo de kit em `calc.ts`.

## 7. Regras de manutenção

1. **Tabela de canal mudou?** Edite `calc.ts` (e `CanalCard.tsx` se a UI mostra a tabela), cite a fonte e a data no comentário, atualize esta skill e o i18n PT/ES/EN.
2. **Novo canal:** adicionar em `Canal` (`types.ts`), `CANAIS`/`CANAL_LABEL_KEYS`/`CANAL_COR` (`canal.ts`), `taxasDoCanal`, `CALC_CANAIS_VISIVEIS` (`versoes.ts`), campos em `CalculoState` + `estadoInicial`, bloco em `CanalCard.tsx`, premissa em `comparativo.ts`.
3. **Fórmulas críticas preservadas do protótipo** (solver, promoção, fator 0,5 de energia, 20 h/dia, `precoVarejo`): não altere sem decisão de produto.
4. **Taxa fonte terceira** (comissões ML AR e MX) deve continuar sinalizada como estimativa na UI.
5. Rode o gate (`npm run build`, `npm run lint`) depois de mexer em `calc.ts`. O projeto não tem suíte de testes: valide números com um script/`tsx` sobre `calcular()` e confira à mão um caso por canal.
6. Texto de UI: sem travessão, vazio = "N/D"; conversa em português, código em inglês.
