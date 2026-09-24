# Resultado com três cards interativos · Sportify

**Status:** decisão de produto registrada em 21/09/2026 · **Tela:** S08, após o quiz · **Registro:** D04 em `data/08-plano.json`.

## Decisão

Após concluir o quiz, a pessoa vê os três esportes com maior matching. Eles aparecem como cards sobrepostos, com o primeiro lugar em destaque no centro e os outros dois posicionados nas laterais. No estado fechado, cada card mostra apenas uma imagem do esporte, o nome, a porcentagem de matching e um controle visual para abrir seus detalhes.

Arrastar os cards troca o esporte ativo. Tocar no card ativo o expande e o coloca na parte superior da experiência. A pessoa pode trocar o esporte em exibição para investigar qualquer um dos três matches.

O detalhe aberto começa pelo nome e por uma descrição que usa valores e termos do quiz para explicar por que aquele esporte teve matching alto. Abaixo, "Conheça o esporte" apresenta o esporte (ver a seção seguinte). Imagens ou prévias de vídeos são uma possibilidade, ainda sem formato definido.

## "Conheça o esporte"

*Atualizado em 24/09/2026, com a pesquisa editorial dos 20 esportes (`data/esportes/`).*

A apresentação é centrada em quem vai começar: o que é o esporte, como é a primeira vez e o que costuma preocupar quem nunca praticou. A história entra como complemento, na versão curta. A ordem dos blocos:

1. Descrição.
2. Sua primeira vez.
3. Orientação para iniciante, com o autor (uma entidade ou alguém citado pela pesquisa).
4. Dúvidas de quem começa, em pergunta e resposta.
5. História curta.
6. No Espírito Santo.
7. Curiosidade.

A orientação e as dúvidas têm título; os outros blocos são parágrafos, como antes.

Regras do conteúdo:

- O bloco que a pesquisa não trouxe com fonte não aparece, nem o título dele. Não há "a escrever" nem texto provisório. O bloco do Espírito Santo, em especial, só existe quando há fonte.
- O custo de entrada (na lista de esportes) não cita estabelecimento.
- O app não mostra fontes. Elas ficam na pesquisa, em `data/esportes/`.

Os textos vêm da pesquisa pela conversão `npm run esportes:textos` (`scripts/esportes/converter.ts`), que pode ser repetida para um esporte só quando ele ganhar uma nova rodada.

## Por que esta direção foi escolhida

O pódio é o momento de maior realização na jornada mapeada (EMO-04). A interação proposta mantém os três resultados disponíveis para comparação e deixa a explicação detalhada sob controle da pessoa. Ela pode passar da surpresa inicial à compreensão do match e à curiosidade pelo esporte, sem precisar sair da tela do resultado.

No produto atual, os três destaques já mostram posição, nome, porcentagem, uma razão curta e um fato; o nome leva a outra página (`src/features/quiz/components/resultado.tsx`). A nova estrutura substitui essa passagem por uma exploração dentro do resultado. O cálculo atual usa a proximidade entre os seis eixos da pessoa e do esporte; a porcentagem representa essa proximidade no modelo, não a probabilidade de gostar do esporte (`src/features/quiz/domain/match.ts`).

## Pontos ainda não decididos

- Como selecionar um card lateral por toque, clique ou teclado, além do gesto de arrastar.
- Como distinguir visualmente a ação de selecionar um esporte da ação de expandir seu detalhe.
- Como mostrar empates ou diferenças mínimas entre as porcentagens sem exagerar a superioridade do primeiro lugar.
- Escolha de imagens e eventual inclusão de vídeos. (Os textos editoriais foram decididos em 24/09/2026; ver "Conheça o esporte".)
- Transição entre os estados fechado e aberto e posição da leitura ao trocar o esporte ativo no celular.

Esses pontos não alteram a decisão sobre a estrutura geral. Precisam ser resolvidos no design da tela. A troca por arrasto deve ter uma alternativa operável por toque simples e teclado.
