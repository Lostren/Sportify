# Quiz (W1-S07): notas

## Componentes e props
| Componente | O que é | Variações |
|---|---|---|
| `FundoPergunta` | Imagem em tela cheia (`object-cover`), diferente em cada pergunta, com escurecimento em gradiente (`bg-scrim` ~40%→30%→55%) | `fundo` = `_base/assets/quiz/pergunta-NN.jpg` |
| `TopoQuiz` | "Sportify" + pílula de vidro "Perfil" | — |
| `AvisoRetomada` | Caixa de vidro: "Suas respostas estão guardadas neste aparelho. Você parou na pergunta N." + botão-link "Recomeçar do zero" | `retomada` |
| `AvisoRefazendo` | Caixa de vidro: "Refazer não apaga seus resultados anteriores. Eles continuam em Seus resultados." | `refazendo` (só enquanto nada foi respondido) |
| `ProgressoQuiz` | "Pergunta N de 10" + `N0%` e uma barra de 6 px (branco sobre `on-media/24`) | `numero` |
| `ErroEnvio` | Caixa `role="alert"`. **Sessão**: caixa branca com texto escuro + botão primário "Entrar" (pílula escura com círculo accent). **Sem conexão / Falha ao gravar**: caixa escura translúcida com ícone `danger-on-media` | `erro: "sessao" \| "semConexao" \| "falhaGravar"` |
| `Pergunta` | Enunciado em 32 px/600 (h2 com `tabIndex=-1`) + apoio em 15 px | — |
| `OpcaoQuiz` | Card de vidro de **altura fixa 80 px**, raio 28, borda `on-media/24`, círculo de 40 px à esquerda e texto de no máximo 2 linhas (line-clamp) | `marcada`: fundo `on-media/30`, borda `on-media/85`, círculo branco com check escuro, texto em peso 600 |
| `NavQuiz` | "← Voltar" e "Continuar →" **idênticos**: pílulas de vidro com largura e altura no tamanho do conteúdo, `justify-between`, presas no rodapé | na última pergunta, "Continuar" vira o link "Ver meu resultado →"; enviando: "Calculando…" com spinner |

## Comportamentos
- A tela ocupa no mínimo 100% da altura (`min-h-dvh`); a nav fica no rodapé (`mt-auto`).
- Ao trocar de pergunta, **o foco vai para o enunciado** (h2). Não há avanço automático ao escolher.
- "Continuar" fica desabilitado (opacidade 35%) até haver uma resposta. "Voltar" fica desabilitado na pergunta 1 e durante o envio.
- A opção escolhida não depende só de cor: tem o check e a borda forte. As opções usam `role="radio"` dentro de um `radiogroup`.
- Enviando: as opções travam e "Ver meu resultado" vira "Calculando…" com spinner.
- Sessão expirada: "Ver meu resultado" fica desabilitado; a ação é "Entrar".
- Anúncios em `aria-live`: "Escolhido: …", "Pergunta N de 10".
- Não há confirmação ao sair, timer nem prévia do resultado, e não aparecem links de Comunidade ou Locais (regras do brief).
- As 10 perguntas, os textos de apoio e as opções estão em `source/Quiz.dc.html` (`perguntas()`).

## Em 360 px: atenção
- Tudo cabe em 360×780, exceto o estado de sessão expirada, que passa para 822 px e rola. Todas as opções cabem em até 2 linhas.
- **Na última pergunta, "Voltar" + "Ver meu resultado" estouram a largura em 360 px** (veja `04`, `05`, `06`, `07`): o design foi ajustado em 390 px. Na implementação, mantenha os dois botões idênticos e no tamanho do conteúdo, mas reduza o espaço interno abaixo de 390 px (por exemplo `px-4` e `gap-2`) para caberem sem quebrar a linha.
