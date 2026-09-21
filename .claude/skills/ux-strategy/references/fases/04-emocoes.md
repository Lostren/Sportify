# Fase 04 · Mapa de emoções

**Depende de:** 00, 02, 03 (01 ajuda).
**Grava:** `docs/ux/data/04-emocoes.json` e acrescenta evidências ao registro comum.

## Como rodar

Acione a skill **`emotional-journey` no modo workflow**. Diga a ela:

- qual perfil e cenário mapear (o de maior peso na fase 03; se houver mais de um relevante, rode uma vez para cada e registre todos em `data.maps`);
- que as entradas estão em `docs/ux/data/` (inventário, perfis, jornada) e que o registro de evidências é `docs/ux/data/evidence.json`, com o próximo ID livre;
- que a saída é o envelope comum desta fase, e não os arquivos próprios dela.

O modo workflow está descrito na própria skill (`emotional-journey/SKILL.md`, "Modo workflow").

## Mapeamento para o envelope

| Envelope | Vem de |
|---|---|
| `headline` | `summary.headline` do mapa |
| `summary` | Uma frase sobre o pico e o fim |
| `metrics` | Momentos mapeados, pior momento, melhor momento, % com evidência |
| `findings` | Um achado `EMO-NN` por momento crítico ou zona de abandono, com o `explain` do momento em `what`, `why` e `impact` |
| `openQuestions` | Suposições `A` que mudam o desenho |
| `data` | O conteúdo do mapa (`phases`, `critical`, `implications`, `states`, `assumptions`), sem `evidence` próprio |

Se houver vários mapas, `data` fica `{ "maps": [ {…}, {…} ] }`.
