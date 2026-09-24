# Seus resultados (W2-N03): notas

## Componentes e props
| Componente | O que é | Variações |
|---|---|---|
| `TopoSeusResultados` | "Seus resultados" + "Cada vez que você refaz o quiz, um resultado novo entra aqui. Nenhum some." (quando há vários) | — |
| `CardResultado` | Miniatura do 1º esporte, "Resultado de [data]", "[Esporte] · <N>%" e seta em círculo. O mais recente fica em card branco com o selo "Mais recente"; os outros, em cinza | `maisRecente` |
| `SugestaoRefazer` | Card cinza com ícone de histórico: "Seu gosto por esporte muda com o tempo…" + "Refazer o quiz" contornado | só com 1 resultado |
| `AvisoTroca` | "Ao refazer, o esporte da sua home volta a ser o novo 1º lugar. Hoje ele é [esporte]." | `trocado`, `umTrocado` |
| `NenhumResultado` | "Você ainda não respondeu o quiz. São dez perguntas e três minutos." + pílula primária "Fazer o quiz" | `nenhum` |
| Carregando / Erro | Skeleton; caixa "Não conseguimos carregar seus resultados agora…" + "Tentar de novo" | — |

## Comportamentos
- Lista em `<ol>`, do mais recente para o mais antigo. Cada card leva ao Resultado daquela data.
