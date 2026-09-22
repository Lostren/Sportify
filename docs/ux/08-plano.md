# 08 · Plano de design

> Gerado a partir de `data/08-plano.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Plano.

| Campo | Valor |
|---|---|
| Status | rascunho |
| Data | 2026-09-21 |
| Fontes | src/features/auth/**, src/lib/supabase/middleware.ts, src/app/(publico)/locais/[slug]/page.tsx |

**O cadastro antes do quiz foi mantido, com apenas nome, e-mail e senha; o CEP passa para a busca de locais.**

Registro em andamento das decisões tomadas na discussão. A experiência de quem já tem conta, as ondas de design e os briefs ainda serão definidos.

| Número | O quê | Nota |
|---|---|---|
| 3 | decisões registradas | Três perguntas da análise resolvidas na escolha do cadastro |

## Achados

## Dados da fase


### decisions

| id | question | decision | rationale | risk |
|---|---|---|---|---|
| D01 | Q-INV-01 | Criar a conta antes do quiz, pedindo apenas nome, e-mail e senha. | A conta guarda o resultado desde o primeiro uso. Reduzir o cadastro evita pedir dados sem uso no quiz antes da primeira pergunta. | Criar conta continua sendo uma etapa obrigatória antes de experimentar o quiz; o efeito no abandono ainda não foi medido. |
| D02 | Q-OBJ-05 | Retirar ano de nascimento e cidade do cadastro inicial. | Nenhum dos dois entra no cálculo do resultado, e o ano hoje aparece apenas no perfil. A pessoa não precisa fornecê-los para começar. | Se uma função futura precisar desses dados, terá de pedi-los no momento de uso. |
| D03 | Q-EMO-01 | Pedir CEP na tela de locais, quando a pessoa solicitar lugares próximos, sem interromper a exibição do resultado. | Nesse momento o CEP tem uma finalidade visível: calcular a distância até os locais. A recusa de endereço deixa de bloquear a entrada no quiz e não quebra o pico emocional do resultado. | Quem não souber o CEP ou estiver fora da área atendida precisará de uma orientação clara na busca de locais. |


### context

- **goal:** Reorganizar a experiência inteira
- **deadline:** Hoje

#### constraints


- **platform:** celular primeiro
- **implementation:** A própria pessoa usuária implementará


### waves



### screens
