# Contrato de backend: bloco "Mais vendidos nos marketplaces, modelos STLFLIX" (Finder)

Status: proposta para o time de desenvolvimento. No protótipo, tudo isto é mock em `src/lib/finderDrop.ts` (`DROP_ATUAL`).

## O que o bloco mostra

Uma faixa lateral com **6 posições**. Cada posição é um **drop** da STLFLIX, com carrossel de fotos, nome, quantidade de modelos e três métricas de mercado (vendas nos marketplaces, preço médio, margem estimada). O clique leva à página de produto:

- **STLFLIX**: página do drop (`https://platform.stlflix.com/pt-BR/drops/<slug>`).
- **STLIA**: página do modelo (`https://ai.stlflix.com/model/<slug>`), só nos drops que têm versão gerável. Nos demais o modal mostra apenas o botão de download.

Não há número de ranking na tela; a ordem é a ordem da lista.

## Lista de drops (`GET /finder/drops`)

Resposta ordenada, já com a regra de 6 aplicada:

```json
{
  "atualizadoEm": "2026-12-07T09:00:00Z",
  "drops": [
    {
      "id": "community-drop-35",
      "slug": "community-drop-35",
      "nome": "Santinhos do Monitor",
      "ordem": 1,
      "ativo": true,
      "lancadoEm": "2026-11-27",
      "modelosQtd": 15,
      "imagens": ["https://.../capa.webp", "https://.../foto-2.webp"],
      "urlFlix": "https://platform.stlflix.com/pt-BR/drops/community-drop-35",
      "urlIa": "https://ai.stlflix.com/model/screen-companion",
      "metricas": {
        "vendas":  { "valor": 52000, "fonte": "marketplaces", "atualizadoEm": "2026-12-06" },
        "preco":   { "valor": 29.9,  "fonte": "marketplaces", "atualizadoEm": "2026-12-06" },
        "margem":  { "valor": 58,    "fonte": "calculadora",  "atualizadoEm": "2026-12-06" }
      }
    }
  ]
}
```

Campos:

| Campo | Regra |
|---|---|
| `id` / `slug` | Identificam o drop na plataforma STLFLIX; o slug monta as URLs. |
| `ordem` | Inteiro 1..6, único entre os ativos. Define a posição na tela. |
| `ativo` | `false` tira o drop do bloco sem apagar o registro. |
| `imagens[]` | 1 a N fotos (a primeira aparece primeiro), em WebP, largura de 600 px. Alimenta o carrossel; sem foto a tela mostra um ícone. |
| `urlIa` | Opcional. Presente só quando o drop tem modelo no STLIA; define se o modal oferece "Gerar no STLIA". |
| `metricas.*.valor` | `null` quando indisponível: a tela mostra "—", nunca zero. |
| `metricas.*.fonte` / `atualizadoEm` | Obrigatórios em todo valor, para rastrear de onde veio e quando foi atualizado. |

## Regra "sempre 6"

- O bloco tem sempre 6 posições ocupadas por drops `ativo = true`, de `ordem` 1 a 6.
- Se houver menos de 6 ativos, o backend completa as posições livres com os próximos drops da fila de candidatos (por data de lançamento, do mais recente ao mais antigo), sem repetir.
- Se um drop é desativado, o seguinte da fila entra no lugar dele e as ordens são recalculadas.
- Se não houver candidatos suficientes, o backend devolve menos de 6 e a tela exibe só os que vieram (sem posições vazias).
- No protótipo hoje há 5 drops; a 6ª posição fica livre até o backend preencher.

## Quem escolhe e como entra/sai (curadoria)

Proposta, a confirmar com o produto:

1. O time de curadoria da STLFLIX escolhe os drops numa tela interna (backoffice): marca ativo/inativo e arrasta para ordenar.
2. A semana vigente vale a partir de uma data fixa (hoje assumida como segunda-feira, ponto em aberto); mudanças feitas durante a semana valem na hora.
3. Um drop sai por decisão manual ou quando ultrapassa uma idade máxima definida pelo produto (a definir).
4. Toda alteração registra quem mudou e quando.

## Fontes das métricas (pendente)

O protótipo deixa vendas, preço médio e margem estimada em "—". O time de desenvolvimento define:

- de onde vêm as vendas nos marketplaces por drop (agregação das vendas dos modelos do drop);
- como se calcula o preço médio praticado;
- como se estima a margem (a mesma lógica da Calculadora de Preços do STLSeller).

## Eventos de analytics

Os eventos `finder_drop_*` (ver `rastrearDrop` em `src/lib/finderDrop.ts`) continuam; o clique no card envia o `id` do drop.
