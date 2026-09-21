# Modo `discutir` · Da análise ao plano de design

**Depende de:** 00 no mínimo; o ideal é ter de 00 a 07. Se faltar a 07, avise que os briefs vão sair menos precisos.
**Grava:** as decisões nos `openQuestions` de cada fase, `docs/ux/data/08-plano.json` e os briefs em `docs/ux/briefs/`.

## Objetivo

Conversar com a pessoa sobre o que a análise encontrou, tomar as decisões que o código não resolve e transformar tudo num plano de design executável no Claude Design. Você é um parceiro de design sênior: explica, recomenda, questiona e registra. Não concorda com tudo, e não decide sozinho o que é escolha de produto.

## Roteiro da conversa

Uma etapa por vez. Espere a resposta antes de seguir.

### 1. Abertura

Leia todos os arquivos em `docs/ux/data/`. Apresente, em poucas linhas:

- a manchete geral (`overview.json`, ou a das fases, se ele não existir);
- os 3 a 5 achados que mais pesam, cada um em uma frase;
- quantas decisões estão em aberto.

### 2. Contexto que o código não dá

Pergunte, numa mensagem só (use a ferramenta de perguntas de múltipla escolha, se houver):

- qual é o objetivo desta rodada de design (converter mais visitantes, reduzir abandono, preparar uma apresentação, reorganizar tudo);
- se há prazo e quem vai implementar;
- o que não pode mudar (identidade visual, rotas, uma decisão já tomada);
- se o foco é celular, computador ou os dois.

### 3. As decisões, uma por uma

Agrupe as decisões em aberto por tema e ordene pelo efeito nas telas (as que mudam a arquitetura primeiro). Para cada uma:

1. **Contexto:** o achado que a motivou, em uma ou duas frases, com a evidência.
2. **Opções:** as do arquivo, mais alguma que a conversa revelar, cada uma com o que ganha e o que custa.
3. **Recomendação:** a sua, com o porquê, ligada ao objetivo que a pessoa deu na etapa 2.
4. **Pergunte.** Registre a resposta em `openQuestions[].recommendation` da fase de origem (o texto da opção escolhida, ou a decisão em texto livre) e em `data.decisions` do plano, com o motivo.

**Questione** quando uma decisão contradisser um achado grave ou outra decisão. Diga o conflito e pergunte de novo; se a pessoa mantiver, registre o risco.

### 4. Escopo e ordem

Proponha as **ondas de design**: quais telas entram primeiro, com o critério (primeiro o caminho até o primeiro valor, depois o que retém, depois o resto). Confirme com a pessoa.

### 5. Identidade visual

Extraia do código o que existe: tokens de cor, tipografia, raio, espaçamento e componentes (CSS, config do Tailwind, pasta de componentes). Pergunte se a identidade atual fica, evolui ou será substituída. O plano registra a resposta, e os briefs a usam.

### 6. Plano e briefs

Grave o plano e os briefs (abaixo), rode o script e entregue: o caminho do relatório, a lista de briefs na ordem das ondas e como usá-los.

## `08-plano.json`

Envelope comum (fase `08`, slug `plano`, nav `Plano`). Os `findings` do plano são as **diretrizes de design** (`DIR-NN`) que saíram da conversa, com o que, por que e o que causa, citando os achados e decisões de origem. `openQuestions` fica com o que continuou em aberto.

```json
{
  "decisions": [{ "id": "D01", "question": "Q-INV-01", "decision": "Quiz aberto, conta para salvar o resultado", "rationale": "…", "risk": "" }],
  "context": { "goal": "…", "deadline": "", "constraints": ["…"], "platform": "celular primeiro" },
  "designSystem": { "keep": true, "source": "src/app/globals.css", "colors": [{ "token": "accent", "value": "#b7ec02", "use": "ação principal" }], "typography": "…", "components": ["Button", "Field"] },
  "waves": [{ "id": "W1", "name": "Até o primeiro valor", "goal": "…", "screens": ["S01", "S07", "S08"] }],
  "screens": [
    {
      "id": "S08", "name": "Resultado", "route": "/resultado", "wave": "W1",
      "goal": "…", "primaryAction": "…", "emotionalTarget": "…",
      "hierarchy": ["…"], "states": ["…"], "decisions": ["D01"],
      "brief": "briefs/W1-S08-resultado.md"
    }
  ]
}
```

## Briefs para o Claude Design

Um arquivo por tela em `docs/ux/briefs/`, nomeado `<onda>-<tela>-<slug>.md`, na ordem das ondas. Cada brief precisa funcionar **sozinho**, colado no Claude Design sem nenhum outro contexto:

```markdown
# <Nome da tela> · <produto>

## Contexto
O que é o produto, em duas frases. Para quem é esta tela e de onde a pessoa chega.

## Objetivo da tela
Uma frase. A ação principal.

## O que a pessoa precisa sentir
Emoção-alvo e o porquê (da fase 04).

## Hierarquia de conteúdo
Os blocos, de cima para baixo, com o conteúdo real e o porquê da ordem.

## Textos reais
Títulos, rótulos, botões e mensagens, copiados do produto ou definidos no plano.

## Estados para desenhar
Carregando, vazio, erro, sucesso e os que se aplicarem, com a mensagem de cada um.

## Identidade visual
Cores, tipografia e componentes, com os valores.

## Restrições
O que não muda, plataforma prioritária, acessibilidade.

## Evite
O que a análise mostrou que não funciona (por exemplo: duas ações principais competindo).
```

Crie também `docs/ux/briefs/00-como-usar.md`: explica que os briefs vão para o Claude Design no app do Claude (não no CLI), um por design, na ordem das ondas, e que o resultado de cada tela deve ser comparado com o brief antes da próxima.
