# Fase 05 · Arquitetura da informação

**Depende de:** 00, 01, 03 (04 ajuda).
**Grava:** `docs/ux/data/05-arquitetura.json`.

## Objetivo

Descrever como o conteúdo está organizado e como se navega hoje, e propor como deveria ser. É onde os objetos (fase 01) e as jornadas (fase 03) viram estrutura.

## Método

1. **Árvore atual.** Monte a hierarquia de telas a partir das rotas e das molduras de navegação do inventário. Para cada nó: rota, zona, profundidade (quantos cliques a partir da entrada principal) e de onde é alcançável (`reachableFrom`, a partir dos `links` do inventário).
2. **Órfãs e becos.** Telas sem caminho de entrada pela interface; telas sem caminho de saída além do "voltar" do navegador.
3. **Rótulos.** Liste como a interface chama cada lugar e cada objeto: títulos, links, botões. Aponte o mesmo destino com nomes diferentes, e nomes que não dizem o que tem lá.
4. **Sistemas de navegação.** Global, local, contextual. O que cada moldura oferece e o que falta.
5. **Proposta** (`recommended`). Uma árvore que:
   - dá a cada objeto central da fase 01 um lugar próprio, quando fizer sentido;
   - encurta o caminho até o primeiro valor das jornadas da fase 03;
   - resolve as órfãs;
   - unifica rótulos.
   Justifique cada mudança com o achado que a motiva. **Não invente funcionalidades**: a proposta reorganiza o que existe, e o que exigir funcionalidade nova vira decisão em aberto.

## Achados típicos desta fase

- Conteúdo relevante a mais de 2 passos da entrada, ou só alcançável por um caminho.
- Tela órfã ou beco.
- Rótulos inconsistentes para o mesmo destino.
- Navegação global ausente em parte do produto.

De 3 a 7 achados.

## Formato de `data`

```json
{
  "tree": [{ "id": "S01", "label": "Início", "route": "/", "parent": null, "zone": "publica", "depth": 0, "reachableFrom": [] }],
  "labels": [{ "label": "Resultado / Tentativa", "where": ["S08", "S09", "S10"], "issue": "…" }],
  "orphans": [{ "screen": "S12", "detail": "…" }],
  "navigation": [{ "system": "Global", "current": "…", "gap": "…" }],
  "recommended": [{ "id": "N1", "label": "Esportes", "route": "/esportes", "parent": null, "new": true, "why": "INV-01" }]
}
```
