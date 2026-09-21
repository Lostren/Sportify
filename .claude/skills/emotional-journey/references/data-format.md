# Formato de dados do mapa (`*.data.json`)

O JSON é a fonte da verdade. `scripts/render.mjs` gera a partir dele o `.md` e o `.html`. O exemplo completo e válido está em `assets/example.data.json`: copie a estrutura dele.

O HTML é um resumo executivo com camadas: na superfície, a manchete, pior e melhor momento, a curva, os momentos que importam e as 5 implicações de maior nota. Cada elemento se abre para a explicação completa: a curva vira uma leitura guiada em tela cheia, os cartões de momento se expandem, as implicações se desdobram e o número de evidência abre uma gaveta. Por isso `headline`, `ending.text` e as 5 primeiras implicações precisam ser curtos e fortes.

Todos os textos aceitam `` `código` ``, `**negrito**` e `*itálico*`.

## Campos

| Campo | Conteúdo | Vira no `.md` |
|---|---|---|
| `schemaVersion` | `1` | — |
| `meta` | `title`, `persona`, `scenario`, `version`, `date` (AAAA-MM-DD), `status`, `sources[]`, `assumedReadings[]` | Cabeçalho e leituras assumidas |
| `scope` | `persona`, `scenario`, `start`, `end`, `expectation`, `emotionalJob {feel, avoid}`, `socialJob` (opcional) | 1. Escopo |
| `summary` | `insights {curve, moments, actions}`: título-achado de cada seção do HTML, com o trecho decisivo entre `**`; `headline`: uma frase-síntese do mapa, com a parte decisiva entre `**` (vira a manchete do HTML); `worst`, `best`, `ending` como `{moment, text}`; `abandonment` como `{moments, text}`; `topImplications[]` | 2. Resumo executivo |
| `phases[]` | `{name, moments[]}`. A ordem define o eixo da curva | 3. Curva e 4. Linha do tempo |
| `critical[]` | `{type, moments, why, implications[]}`. `moments` é texto livre (ex.: `"M15–M16"`) | 5. Momentos críticos |
| `forces[]` | Opcional. `{force, text, evidence}`, com `force` em `push`, `pull`, `anxiety`, `habit` | Forças do progresso |
| `implications[]` | Ver abaixo. O script calcula `score` e ordena | 6. Implicações |
| `states.rows[]` | `{screen, cells, evidence[]}` | 7. Matriz de estados |
| `evidence[]` | `{id, location, signal, experience, visibility}`; `visibility` é `visible` ou `backstage` | 8. Registro de evidências |
| `assumptions[]` | `{moment, assumption, method, event}`; `event` pode listar vários separados por vírgula | 9. Validação |
| `handoff` | `flows[]`, `screens[]`, `backend[]`, `ui[]` | 10. Handoff |

## Momento (`phases[].moments[]`)

```json
{
  "id": "M03",
  "title": "O que acontece: ação do usuário + resposta do sistema",
  "expectation": "O que ele espera",
  "thought": "Pensamento hipotético, sem aspas (vazio se não houver)",
  "emotion": "Termo do vocabulário controlado",
  "reason": "Motivo específico da emoção",
  "intensity": -2,
  "projected": -3,
  "causes": ["EVAL", "WAIT"],
  "evidence": ["E04", "E05"],
  "confidence": "E",
  "markers": ["peak-neg", "truth:primeira falha"],
  "explain": {
    "what": "O que acontece, em termos concretos do produto",
    "why": "Por que isso gera a emoção, com o conceito de UX que explica",
    "impact": "O que ela perde ou ganha, e o que isso causa adiante"
  }
}
```

- `intensity`: inteiro de −3 a +3.
- `projected`: só para momentos `latent`; é a intensidade quando o problema aparecer.
- `confidence`: `O`, `E`, `I` ou `A`. `O` e `E` exigem `evidence`.
- `explain`: obrigatório nos momentos com marcador e em pior e melhor. É o que aparece na leitura guiada do HTML e nos cartões que se expandem.
- `markers`: `peak-neg`, `peak-pos`, `end`, `truth`, `abandon`, `latent`. Um rótulo opcional vem depois de dois-pontos: `"truth:primeiro valor"`, `"end:sessão 1"`.

## Implicação (`implications[]`)

```json
{
  "id": "D01",
  "moments": ["M12", "M16"],
  "from": "Emoção atual",
  "to": "Emoção-alvo",
  "text": "Implicação concreta e testável",
  "layers": ["BACKEND", "STRUCT"],
  "destinations": ["backlog de backend", "07-telas"],
  "impact": 3,
  "frequency": 3,
  "confidence": "E",
  "why": "Por que importa, ligando ao momento e à evidência",
  "outcome": "O que muda na experiência se for feita"
}
```

`why` e `outcome` são obrigatórios nas 5 implicações de maior nota: aparecem quando a pessoa desdobra o item no HTML. `layers`: `FLOW`, `STRUCT`, `STATE`, `COPY`, `BACKEND`. `impact` e `frequency` vão de 1 a 3. O script calcula `score = impact × frequency × peso da confiança` (O=4, E=3, I=2, A=1).

## Células da matriz de estados

`cells` tem as chaves `loading`, `empty`, `userError`, `systemError`, `success`, `partial` e `forbidden`. Cada valor é um status, opcionalmente seguido de `|nota`:

| Status | Significado |
|---|---|
| `ok` | O backend produz o estado e já há tratamento |
| `warn` | O backend produz, mas falta tratamento |
| `frontend` | O backend produz, tratamento desconhecido (sem frontend no repositório) |
| `na` | Não se aplica |
| `unchecked` | Não verificado |

Exemplo: `"userError": "warn|422 um campo por vez"`.
