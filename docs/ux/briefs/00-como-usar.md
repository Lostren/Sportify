# Como usar os briefs

Cada arquivo desta pasta descreve uma tela do Sportify para o **Claude Design**. Os briefs saem do plano de design (`docs/ux/08-plano.md`, decisões D01 a D48) e funcionam sozinhos: colar um deles basta para desenhar a tela, sem outro contexto.

## Onde usar

No Claude Design, dentro do app do Claude (claude.ai ou o app de desktop), não no Claude Code. Abra um design novo para cada tela e cole o brief inteiro como primeira mensagem.

## Em que ordem

Um brief por design, na ordem das ondas. A ordem importa porque as primeiras telas fixam a direção visual e os componentes que as seguintes repetem.

| Onda | Tela | Brief |
|---|---|---|
| W1 · Até o primeiro valor | Cadastro | `W1-S02-cadastro.md` |
| W1 | Quiz | `W1-S07-quiz.md` |
| W1 | Resultado | `W1-S08-resultado.md` |
| W1 | Home | `W1-N01-home.md` |
| W2 · As portas da home | Locais | `W2-L01-locais.md` |
| W2 | Lista de esportes | `W2-N02-lista-de-esportes.md` |
| W2 | Seus resultados | `W2-N03-seus-resultados.md` |
| W2 | Comunidade | `W2-C01-comunidade.md` |
| W3 · Conta | Perfil | `W3-S10-perfil.md` |
| W3 | Entrar | `W3-S03-entrar.md` |

A onda 1 é o caminho da demonstração no evento: cadastro, quiz, o pico do resultado e a home, onde está o Buddy Ticket.

## A direção visual

A seção "Identidade visual" de cada brief traz os tokens atuais do produto (`src/app/globals.css`) como ponto de partida, não como obrigação (D39). Defina a direção na primeira tela, o cadastro. Nas telas seguintes, diga ao Claude Design que siga a mesma direção. Se puder, cole também a tela anterior como referência.

## Antes de passar para a próxima tela

Compare o resultado com o brief:

1. **Objetivo e ação principal:** existe uma ação principal só, e ela é a do brief?
2. **Hierarquia:** os blocos estão na ordem do brief? Na home, a ordem dos seis blocos é fixa (D11).
3. **Textos:** os textos são os do brief, e os nomes fixos (Resultado de <data>, Seus resultados, Onde praticar, Grupos de <esporte>, Buddy Ticket) aparecem exatamente assim?
4. **Estados:** todos os estados da lista foram desenhados, inclusive vazio e erro?
5. **Evite:** nada do que a seção "Evite" proíbe voltou?

Se algo não bater, corrija nesse mesmo design antes de abrir o próximo. Um desvio que passa para a tela seguinte se repete em todas as outras.
