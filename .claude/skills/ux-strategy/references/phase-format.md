# Formato das fases

Toda fase do workflow grava **um arquivo de dados** em `docs/ux/data/NN-slug.json`. O script `scripts/render.mjs` gera a partir deles:

- `docs/ux/NN-slug.md`: o documento estruturado de cada fase, para ler e versionar;
- `docs/ux/relatorio.html`: um único relatório com todas as fases, uma seção por fase na navegação.

Nunca edite o `.md` nem o `.html` à mão. Edite o JSON e gere de novo.

**Fonte da verdade: o código.** Documentos do repositório (briefings, planos, specs) não entram como evidência. O que o código faz é fato; o que se deduz dele é inferência e aparece como tal.

## As fases

| Nº | Slug | Nav | O que responde | Visual no relatório |
|---|---|---|---|---|
| 00 | `inventario` | Inventário | O que existe: telas, rotas, acesso, ações, estados, mensagens, dados | Mapa de telas por zona de acesso |
| 01 | `objetos` | Objetos | Quais são as "coisas" do produto, como se relacionam e o que cada perfil faz com elas (OOUX) | Mapa de objetos e relações |
| 02 | `perfis` | Perfis | Quem usa, a partir dos estados de acesso e dos caminhos que o código prevê | Cartões de perfil |
| 03 | `jornada` | Jornada | Como cada perfil atravessa o produto hoje, fase a fase | Faixas de jornada por perfil |
| 04 | `emocoes` | Emoções | O que a pessoa sente em cada momento, e por quê | Curva e leitura guiada (skill `emotional-journey`) |
| 05 | `arquitetura` | Arquitetura | Como o conteúdo está organizado e como se navega | Árvore do site com alcance de cada tela |
| 06 | `fluxos` | Fluxos | Os caminhos de cada tarefa, com ramos de erro e recuperação | Diagramas de fluxo percorríveis |
| 07 | `telas` | Telas | Hierarquia de conteúdo de cada tela: atual e recomendada | Pilha de blocos por tela |

A fase 08 (plano de design) nasce da conversa com a skill de discussão e usa o mesmo envelope.

## Envelope comum

Todas as fases usam o mesmo envelope. Só `data` muda de uma fase para outra.

```json
{
  "schemaVersion": 1,
  "phase": "00",
  "slug": "inventario",
  "title": "Inventário do produto",
  "nav": "Inventário",
  "status": "rascunho",
  "date": "AAAA-MM-DD",
  "sources": ["src/app/**"],
  "headline": "Frase-síntese da fase, com **o trecho decisivo entre asteriscos.**",
  "summary": "Duas ou três frases que contextualizam a manchete.",
  "metrics": [{ "value": "12", "label": "rotas", "note": "11 telas e 1 rota de sistema" }],
  "findings": [],
  "openQuestions": [],
  "handoff": { "next": [] },
  "data": {}
}
```

| Campo | Regra |
|---|---|
| `status` | `rascunho` até a validação humana; depois `validado`. |
| `headline` | Um achado, não uma descrição. Específico deste produto. |
| `metrics` | Até 4 números que dimensionam a fase. |
| `findings` | Os achados da fase (abaixo). De 3 a 8. |
| `openQuestions` | Decisões que o código não resolve e que a pessoa precisa tomar. Alimentam a skill de discussão. |
| `handoff.next` | O que a fase seguinte deve usar deste arquivo. |

### Achado (`findings[]`)

```json
{
  "id": "INV-01",
  "severity": "alta",
  "confidence": "E",
  "evidence": ["E007"],
  "title": "Afirmação curta e específica",
  "what": "O que acontece, em termos concretos do produto",
  "why": "Por que isso importa para quem usa",
  "impact": "O que isso causa adiante"
}
```

- `id`: prefixo da fase (`INV`, `OBJ`, `PER`, `JOR`, `EMO`, `ARQ`, `FLX`, `TEL`) + número.
- `severity`: `alta`, `média` ou `baixa`, pelo efeito na experiência.
- `confidence`: `O` (observado em dados de uso), `E` (comprovado no código), `I` (inferência), `A` (suposição).
- `evidence`: IDs do registro de evidências. Obrigatório quando `confidence` é `E` ou `O`.

### Pergunta em aberto (`openQuestions[]`)

```json
{
  "id": "Q-INV-01",
  "question": "A decisão, como pergunta",
  "context": "Qual achado a motivou",
  "options": ["Opção A", "Opção B"],
  "recommendation": ""
}
```

`recommendation` fica vazio até a skill de discussão preencher com a decisão tomada.

## Registro de evidências

Um só para todas as fases: `docs/ux/data/evidence.json`. A fase 00 cria o registro; as seguintes acrescentam, sem renumerar.

```json
{ "id": "E001", "location": "src/lib/supabase/middleware.ts:15", "signal": "O que o código faz", "note": "O que isso significa para quem usa", "visibility": "backstage", "phase": "00" }
```

`visibility`: `visible` (a pessoa vê) ou `backstage` (acontece no bastidor). Quando o mesmo fato aparece em mais de um lugar do código, use `also: ["arquivo:linha"]` em vez de citar no texto.

## Payload de cada fase (`data`)

As tabelas abaixo são um resumo. **O formato de referência de cada fase é o do arquivo em `fases/`**, com exemplo completo; em caso de diferença, vale o de `fases/`.

### 00 · Inventário

| Campo | Conteúdo |
|---|---|
| `zones[]` | `{id, label, description}`: zonas de acesso (pública, entrada, com sessão, sistema) |
| `navigation[]` | `{id, label, applies[], items[], evidence[]}`: cada moldura de navegação e onde aparece |
| `screens[]` | `{id, route, file, zone, name, purpose, content[], actions[], links[], states[], evidence[]}` |
| `screens[].states[]` | `{kind, label, message}`; `kind`: `variante`, `carregando`, `vazio`, `erro`, `aviso`, `sucesso` |
| `actions[]` | `{id, name, file, from[], success}` |
| `redirects[]` | `{when, from, to, evidence}` |
| `objects[]` | `{name, source, fields[], note}`: os dados que o produto guarda ou exibe |

### 01 · Objetos (OOUX / ORCA)

| Campo | Conteúdo |
|---|---|
| `objects[]` | `{id, name, description, codeNames[], attributes[], relations[], ctas[], screens{main[], nested[]}}` |
| `objects[].attributes[]` | `{name, shownIn[], collectedIn[]}`: telas onde aparece e telas onde é pedido à pessoa |
| `objects[].relations[]` | `{to, kind, navigable, note}` |
| `objects[].ctas[]` | `{profile, action, where[], exists}`; `exists: false` marca ação esperada que o produto não oferece |
| `gaps[]` | `{kind, object, detail, evidence[]}`: o que o código sugere e a interface não expõe |

O formato completo, com exemplo, está em `fases/01-objetos.md`.

### 02 · Perfis de uso

| Campo | Conteúdo |
|---|---|
| `profiles[]` | `{id, name, howIdentified, entryPoints[], goals[], jobs[{functional, emotional, social}], hypotheses[]}` |

`howIdentified` diz como o código distingue esse perfil (sessão, histórico vazio, link de recuperação). Tudo o que não vem do código entra em `hypotheses` com confiança `A`.

### 03 · Jornada

| Campo | Conteúdo |
|---|---|
| `journeys[]` | `{profile, scenario, stages[{name, steps[{screen, action, thought, pain}], opportunities[]}]}` |

### 04 · Emoções

O `data` é o formato da skill `emotional-journey` (`phases`, `critical`, `implications`, `states`, `assumptions`), sem o `evidence` próprio: as evidências vão para o registro comum.

### 05 · Arquitetura da informação

| Campo | Conteúdo |
|---|---|
| `tree[]` | `{id, label, route, parent, zone, reachableFrom[], depth}` |
| `labels[]` | `{label, where[], issue}`: rótulos inconsistentes ou ambíguos |
| `orphans[]` | Telas sem caminho de entrada pela interface |
| `recommended` | Mesma forma de `tree`, para a proposta |

### 06 · Fluxos

| Campo | Conteúdo |
|---|---|
| `flows[]` | `{id, name, profile, trigger, steps[{id, type, label, screen, next[{to, condition}]}], issues[]}` |

`type`: `screen`, `action`, `decision`, `system`, `end`.

### 07 · Estrutura de telas

| Campo | Conteúdo |
|---|---|
| `screens[]` | `{id, route, goal, primaryAction, emotionalTarget, current[], recommended[{order, block, content, why}], states[], findings[]}` |

## Critérios de redação

Valem para `headline`, `summary`, `findings` e `openQuestions`:

- **Responde "por quê?" e "e daí?".**
- **É específica deste produto.** Se serviria para qualquer produto, reescreva.
- **Cita a origem** (evidência, tela, achado de outra fase).
- **Sem jargão sem tradução** no texto corrido. Códigos técnicos (`EVAL`, `BACKEND`) ficam nos campos estruturados. IDs de tela (`S08`) e de achado (`INV-01`) podem aparecer como referência cruzada: no relatório, os de achado viram links.
- **Separa fato de inferência.**
