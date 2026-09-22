# Resultado com três cards interativos · Sportify

**Status:** decisão de produto registrada em 21/09/2026 · **Tela:** S08, após o quiz · **Registro:** D04 em `data/08-plano.json`.

## Decisão

Após concluir o quiz, a pessoa vê os três esportes com maior matching. Eles aparecem como cards sobrepostos, com o primeiro lugar em destaque no centro e os outros dois posicionados nas laterais. No estado fechado, cada card mostra apenas uma imagem do esporte, o nome, a porcentagem de matching e um controle visual para abrir seus detalhes.

Arrastar os cards troca o esporte ativo. Tocar no card ativo o expande e o coloca na parte superior da experiência. A pessoa pode trocar o esporte em exibição para investigar qualquer um dos três matches.

O detalhe aberto começa pelo nome e por uma descrição que usa valores e termos do quiz para explicar por que aquele esporte teve matching alto. Abaixo, um bloco de texto apresenta o esporte: sua história resumida, como se popularizou no mundo e no Brasil, nomes relevantes e suas características. Imagens ou prévias de vídeos são uma possibilidade, ainda sem formato definido.

## Por que esta direção foi escolhida

O pódio é o momento de maior realização na jornada mapeada (EMO-04). A interação proposta mantém os três resultados disponíveis para comparação e deixa a explicação detalhada sob controle da pessoa. Ela pode passar da surpresa inicial à compreensão do match e à curiosidade pelo esporte, sem precisar sair da tela do resultado.

No produto atual, os três destaques já mostram posição, nome, porcentagem, uma razão curta e um fato; o nome leva a outra página (`src/features/quiz/components/resultado.tsx`). A nova estrutura substitui essa passagem por uma exploração dentro do resultado. O cálculo atual usa a proximidade entre os seis eixos da pessoa e do esporte; a porcentagem representa essa proximidade no modelo, não a probabilidade de gostar do esporte (`src/features/quiz/domain/match.ts`).

## Pontos ainda não decididos

- Como selecionar um card lateral por toque, clique ou teclado, além do gesto de arrastar.
- Como distinguir visualmente a ação de selecionar um esporte da ação de expandir seu detalhe.
- Como mostrar empates ou diferenças mínimas entre as porcentagens sem exagerar a superioridade do primeiro lugar.
- Extensão dos textos editoriais, fontes para história e nomes, escolha de imagens e eventual inclusão de vídeos.
- Transição entre os estados fechado e aberto e posição da leitura ao trocar o esporte ativo no celular.

Esses pontos não alteram a decisão sobre a estrutura geral. Precisam ser resolvidos no design da tela. A troca por arrasto deve ter uma alternativa operável por toque simples e teclado.
