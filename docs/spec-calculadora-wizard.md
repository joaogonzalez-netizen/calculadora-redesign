# Spec: Calculadora em passo a passo (wizard) + comparativo multicanal

Status: implementação inicial (protótipo mockado). Decisões do João em 02/12/2026.

## Decisões
- **Convivência:** o wizard é um modo alternativo da Calculadora (seletor "Visualização": Coluna única / Totais na lateral / Passo a passo), escolha lembrada em `localStorage`. Os layouts atuais não mudam.
- **Estado:** o wizard reaproveita o `CalculadoraContext` e os cartões existentes (Canal, Modelo, Impressão, Custos extras, Precificação). Nenhuma fórmula nova de canal: o comparativo chama `calcular()` com o canal trocado.
- **Canais do comparativo:** Mercado Livre (BR), Mercado Livre Argentina, Mercado Livre México, Shopee, TikTok Shop, Etsy, e Venda direta (Pix, débito, crédito à vista (1x)). Amazon, Shein e outros: linhas "Outro marketplace" com comissão e tarifa fixa digitadas pelo usuário (o app **não tem** tabela oficial; nenhum número é inventado). Só aparecem na tabela quando preenchidas.
- **Salvamento:** 1 registro por comparativo (todos os canais dentro), chave `stlseller_comparativos`, listado em Histórico → seção "Comparativos salvos" (expansível, com a tabela dentro). Não altera `HistoricoEntry`.

## Steps (5, redesenhados com base no Amplitude, 30 dias até 02/12/2026)
Dados que guiaram: 1.286 aberturas → 916 envios (71%) → 573 salvamentos (45%); mediana de 6,5 min até calcular. Campos que mais barram o cálculo (`sel_calc_validation_failed`): peso do filamento 541, nome 515, preço de venda 510, tempo 254, preço do filamento 212, categoria ML 92. Imposto e margem padrão quase nunca são editados (176 salvamentos de preferência em 4 meses).
1. **Canal** (CanalCard): escolha do canal e das regras dele (categoria ML, tipo Shopee, forma de pagamento).
2. **Peça**: nome, importar G-code, impressora, tempo, material (peso e R$/kg). Erro ao lado de cada campo. Links do STL/concorrente recolhidos.
3. **Custos**: extras (embalagem padrão já marcada) e, recolhido, "Seus padrões": falha, kWh, consumo, peças por mesa (vêm das Preferências).
4. **Preço**: começa em "Quero uma margem" (margem das Preferências), o que dispensa o preço de venda; "Já tenho um preço" continua disponível. Imposto e promoção ficam recolhidos em "Imposto e promoção", com o padrão da conta à vista.
5. **Comparativo**: tabela multicanal, premissas e salvar.

Resumo ao vivo na lateral em todos os steps. Navegação: Voltar / Continuar; steps visitados voltam por clique; Continuar bloqueia com a lista do que falta.

## Tabela do step 5 (por canal / forma de pagamento)
Modo **Mesma margem** (padrão: preço sugerido para atingir a margem-alvo) ou **Mesmo preço** (preço digitado). Colunas: Canal · Preço · Comissão (%) · Taxas fixas e frete · Imposto · Custo · Lucro líquido · Margem. A melhor linha por lucro recebe destaque; linhas com lucro negativo ficam em vermelho.

### Premissas (editáveis, salvas em `stlseller_comparativo_premissas`)
- Comissão ML Brasil (usa a da categoria escolhida no step 1 quando o canal é ML; senão 14%, estimativa).
- Frete pago pelo vendedor: Shopee, TikTok, Etsy, Venda direta.
- Peso da embalagem (ML BR/AR/MX, já existente em state).
- Taxa do crédito à vista (1x), das Preferências.
- Taxa Pix e débito vêm das Preferências.
- Outros marketplaces: nome, comissão %, tarifa fixa.

## Critérios de aceite
- Wizard navegável com resumo lateral que atualiza ao digitar.
- Step 1 é a escolha de canal.
- Tabela final cobre todos os canais do idioma/região ativos, mais venda direta e outros preenchidos.
- "Salvar comparativo" grava e aparece no Histórico; reabrir mostra a mesma tabela (valores gravados, sem recálculo).
- Textos em PT, ES e EN.

## Pendências (contrato real futuro)
- Tabelas oficiais de Amazon e Shein; taxas reais de parcelamento da maquininha.
- Comparativo salvo hoje é só localStorage.
