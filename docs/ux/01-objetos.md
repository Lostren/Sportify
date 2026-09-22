# 01 · Modelo de objetos

> Gerado a partir de `data/01-objetos.json`. Para alterar, edite o JSON e rode o script de novo. A versão visual está em `relatorio.html`, seção Objetos.

| Campo | Valor |
|---|---|
| Status | rascunho |
| Data | 2026-09-21 |
| Fontes | src/features/sports/**, src/features/quiz/**, src/features/auth/**, src/features/cities/**, src/app/**, supabase/migrations/*.sql |

**Entre os seis objetos, só perfil e tentativa se ligam nos dois sentidos: o esporte, que é o centro do produto, não sabe quanto combina com quem o lê.**

O modelo é pequeno e coerente no código: esporte e pessoa falam a mesma língua (os 6 eixos) e cada tentativa fica guardada. As falhas estão na superfície: o esporte fica separado do resultado pessoal, o registro do quiz tem três nomes, "Seu perfil" significa duas coisas e o cadastro pede dois dados que nada usa.

| Número | O quê | Nota |
|---|---|---|
| 6 | objetos | Esporte, Resultado/Tentativa, Perfil, Cidade, Pergunta, Eixo |
| 1 | objeto com listagem | só as tentativas, no perfil; esportes não têm |
| 17 | ações esperadas ausentes | de 36 mapeadas por objeto e perfil |
| 7 | atributos sem tela | entre eles respostas, versão do modelo, e-mail e bairro |

## Achados

### OBJ-01 · A relação entre esporte e resultado só anda num sentido

Severidade **alta** · comprovado no código · E021, E022, E007

- **O que acontece:** Do resultado, cada esporte é um link para a página dele. Da página do esporte, o único botão é "Ver se combina com você", que leva ao quiz vazio, mesmo para quem já tem a porcentagem daquele esporte gravada. A página é estática e não lê a sessão, então hoje não tem como mostrar esse número.
- **Por que importa:** Quem abre um esporte a partir do histórico ou de uma busca e quer lembrar "quanto ele combinava comigo?" precisa voltar ao resultado ou responder as dez perguntas de novo.
- **O que isso causa:** O esporte, que é o objeto central, fica isolado do dado que o torna pessoal. Somado à falta de listagem (INV-01), a página do esporte funciona como folheto, não como parte de uma conversa com a pessoa.

### OBJ-02 · O registro do quiz se chama "resultado" numa tela e "tentativa" na outra

Severidade **média** · comprovado no código · E026, E027

- **O que acontece:** A mesma linha de `quiz_submissions` aparece como "Seu resultado" (S08), "Tentativa de <data>" (S09) e, no histórico, como "Seus resultados" com links "Ver o resultado completo" e "Ver esta tentativa" lado a lado (S10).
- **Por que importa:** "Resultado" soa como veredito; "tentativa" soa como rascunho. A pessoa não sabe se as duas palavras falam da mesma coisa, nem se a antiga ainda vale.
- **O que isso causa:** O nome vai se espalhar para menus, e-mails e compartilhamento; sem decidir agora, cada tela nova escolhe um.

### OBJ-03 · "Seu perfil" nomeia duas coisas diferentes

Severidade **média** · comprovado no código · E028

- **O que acontece:** No resultado, "Seu perfil" é o bloco com as barras dos 6 eixos. Na área da conta, "Seu perfil" é o título da página com nome, cidade e histórico.
- **Por que importa:** Quem lê "Seu perfil" no resultado e depois clica no próprio nome no cabeçalho espera ver os eixos, e encontra dados cadastrais.
- **O que isso causa:** O perfil nos eixos é o que explica a porcentagem; com o mesmo nome do cadastro, ele perde a identidade e fica difícil de citar em qualquer outra tela.

### OBJ-04 · O histórico promete comparar tentativas e esconde o que permitiria comparar

Severidade **média** · comprovado no código · E024, E025, E023

- **O que acontece:** O histórico diz que serve para "ver se as suas respostas mudaram ou se foi o modelo", mas nenhuma tela mostra as respostas dadas nem a versão do modelo. E o resultado exibe só 8 posições do ranking, embora grave todas.
- **Por que importa:** A pessoa que refaz o quiz e vê outro primeiro lugar não tem como descobrir por quê: não revê o que respondeu antes nem sabe se o cálculo mudou.
- **O que isso causa:** A promessa de transparência, que é o diferencial do produto ("um match que você consegue conferir", S01), falha justamente quando a pessoa volta. Também não dá para refazer partindo das respostas anteriores.

### OBJ-05 · O cadastro pede dois dados que o produto não usa

Severidade **média** · comprovado no código · E029, E015, E030, E019

- **O que acontece:** Ano de nascimento e cidade são obrigatórios em S02, mas nenhum dos dois entra no cálculo: a própria S11 explica que a cidade "não altera resultado nenhum". O ano vira só "nascido em <ano>" no perfil. O e-mail, que serve para entrar, nunca mais aparece em tela nenhuma.
- **Por que importa:** Cada campo obrigatório é um motivo a mais para desistir antes da primeira pergunta, que já exige conta (INV-02). Pedir dado sem mostrar para que serve também reduz a confiança.
- **O que isso causa:** O custo de entrada sobe sem ganho visível. Se cidade e idade forem ganhar uso quando os locais chegarem (a página do esporte já os promete), hoje elas só geram atrito.

### OBJ-06 · A conta não tem fim: nada pode ser apagado pela interface

Severidade **baixa** · comprovado no código · E031, E032, E030

- **O que acontece:** O banco não permite apagar perfil nem tentativas, só a conta inteira por cascata, e nenhuma tela ou ação oferece isso. O e-mail também não pode ser trocado.
- **Por que importa:** Quem quer sair do produto, apagar uma tentativa feita por engano ou trocar de e-mail precisa pedir fora da interface, sem saber a quem.
- **O que isso causa:** Inferência: além do atrito, a ausência de exclusão pela própria pessoa tende a virar exigência legal (LGPD) antes de virar pedido de usuário.

## Decisões em aberto

### Q-OBJ-01 · Qual nome o registro do quiz deve ter em todas as telas?

OBJ-02: hoje é "resultado" e "tentativa" ao mesmo tempo.

- "Resultado" sempre, com data ("Resultado de 3 de setembro")
- "Tentativa" para o registro e "resultado" só para o conteúdo
- Outro nome, validado com quem usa

### Q-OBJ-02 · Como renomear o bloco "Seu perfil" do resultado?

OBJ-03: o mesmo rótulo nomeia a conta e o vetor de eixos.

- "Seu perfil nos eixos" / "Seu jeito de treinar"
- Renomear a página da conta para "Sua conta"
- Os dois

### Q-OBJ-03 · A página do esporte deve mostrar a porcentagem de quem já fez o quiz?

OBJ-01: a página é estática e hoje manda todo mundo refazer o quiz.

- Sim, buscando o dado no navegador sem perder a página estática
- Sim, tornando a página dinâmica
- Não; trocar o botão por "Ver meu resultado" quando houver sessão

### Q-OBJ-04 · As respostas e a versão do modelo de cada tentativa devem ficar visíveis?

OBJ-04: o histórico promete uma comparação que a interface não permite.

- Mostrar respostas e versão em cada tentativa
- Mostrar só as respostas e permitir refazer a partir delas
- Tirar a promessa do texto do histórico ← **decidido**

### Q-OBJ-05 · Ano de nascimento e cidade continuam obrigatórios no cadastro?

OBJ-05: nenhum dos dois é usado hoje.

- Tornar opcionais
- Pedir depois do primeiro resultado, quando houver uso
- Manter e explicar no cadastro para que servirão
- Não pedir ano de nascimento nem cidade no cadastro; pedir CEP ao procurar locais ← **decidido**

### Q-OBJ-06 · A pessoa deve poder apagar tentativas e a própria conta pela interface?

OBJ-06: o banco não permite apagar tentativas e não há ação para encerrar a conta.

- Apagar a conta inteira, sim; tentativas, não
- Apagar ambos
- Manter como está e oferecer um canal de pedido

## Para as próximas fases

- 02 · Perfis: usar a matriz `ctas` (Visitante × Usuário com conta) para dizer o que cada perfil consegue fazer com cada objeto.
- 03 · Jornada e 06 · Fluxos: a volta de quem já tem resultado (O1 → O2 não navegável, OBJ-01) e o refazer sem as respostas anteriores (OBJ-04) são momentos a percorrer.
- 05 · Arquitetura: `screens.main` de cada objeto indica o que merece página e listagem; Esporte não tem listagem e Eixo não tem página. Usar as divergências de nome (OBJ-02, OBJ-03) na análise de rótulos.
- 07 · Telas: `attributes[].shownIn` vazio aponta o que falta em S08, S10 e S12.

## Evidências citadas

| ID | Local | O que o código faz | Visível? |
|---|---|---|---|
| E007 | `src/app/(publico)/esporte/[slug]/page.tsx:16-17` | 20 páginas de esporte geradas no build, públicas e indexáveis | Sim |
| E015 | `src/app/(app)/perfil/editar/page.tsx:30` | Texto explica que a cidade não entra no cálculo do quiz | Sim |
| E019 | `src/features/auth/components/formulario-cadastro.tsx:62-113` | Cadastro pede 5 campos: nome, e-mail, senha, ano de nascimento e cidade | Sim |
| E021 | `src/app/(publico)/esporte/[slug]/page.tsx:118-122` | O único botão da página do esporte é "Ver se combina com você", que leva a `/quiz` para todo mundo | Sim |
| E022 | `src/app/(publico)/layout.tsx:8-16` | A página do esporte é gerada no build e não lê a sessão, por decisão de desempenho e busca | Bastidor |
| E023 | `src/features/quiz/components/resultado.tsx:40-41` | O resultado mostra os 3 primeiros e mais 5 em "Também combinam"; o resto do ranking não é exibido | Sim |
| E024 | `src/features/quiz/queries.ts:34` | As leituras de tentativa trazem perfil nos eixos, ranking, avaliação e versão do algoritmo; a coluna `answers` nunca é lida e `algoVersion` não chega a nenhuma tela | Bastidor |
| E025 | `src/app/(app)/perfil/page.tsx:63-66` | Texto do histórico: "é assim que dá para ver se as suas respostas mudaram ou se foi o modelo" | Sim |
| E026 | `src/app/(app)/perfil/page.tsx:51` | O histórico se chama "Seus resultados"; cada item diz "resultado atual" (linha 87) ou "Ver esta tentativa" (linha 122) | Sim |
| E027 | `src/features/quiz/components/resultado.tsx:47` | A tela de uma tentativa antiga se apresenta como "Tentativa de <data>" e avisa "Esta não é a sua tentativa mais recente" (linha 64); o título da aba é "Uma tentativa sua" (resultado/[id]/page.tsx:8) | Sim |
| E028 | `src/features/quiz/components/resultado.tsx:106` | A seção com os 6 eixos da pessoa no resultado se chama "Seu perfil" | Sim |
| E029 | `src/app/(app)/perfil/page.tsx:35` | O ano de nascimento só aparece como "nascido em <ano>" no perfil; nenhum arquivo do quiz (`profile.ts`, `match.ts`) usa `birth_year` | Sim |
| E030 | `src/features/auth/schemas.ts:59-65` | A edição de perfil exclui e-mail e senha; nenhuma tela exibe o e-mail da conta depois do cadastro | Bastidor |
| E031 | `supabase/migrations/20260804000002_profiles.sql:122-123` | `profiles` não tem política de delete: "some junto com a conta, por cascade"; nenhuma action apaga a conta (`src/features/auth/actions.ts` só tem cadastrar, entrar, recuperar, nova senha, salvar perfil e sair) | Bastidor |
| E032 | `supabase/migrations/20260828000003_quiz_submissions.sql:78-81` | Delete de tentativas fica de fora das políticas de propósito; a linha só some com a conta | Bastidor |

## Objetos

| ID | Objeto | No código | Telas principais | Aparece em |
|---|---|---|---|---|
| O1 | Esporte | Sport, SPORTS, catalog/*.ts, slug | S12 | S08, S09, S10 |
| O2 | Resultado / Tentativa | quiz_submissions, Submissao, ItemDoHistorico, submission | S08, S09 | S10 |
| O3 | Perfil (conta) | profiles, auth.users, UsuarioAtual, PerfilCompleto | S10, S11 | S01, S07, S08, S09 |
| O4 | Cidade | cities, Cidade |  | S02, S10, S11 |
| O5 | Pergunta | QUIZ_QUESTIONS, Question | S07 |  |
| O6 | Eixo | AXES, AXIS_META, Axis |  | S08, S09, S12 |

### O1 · Esporte

Uma das 20 modalidades do catálogo, com texto editorial, posição nos 6 eixos e requisitos. É o que a pessoa vem descobrir e o conteúdo mais rico do produto.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| nome | S08, S09, S10, S12 | — |
| emoji | S08, S09, S10, S12 | — |
| chamada | S08, S09, S12 | — |
| cor | S08, S09, S12 | — |
| curiosidade | S08, S09, S12 | — |
| descrição | S12 | — |
| posição nos 6 eixos | S12 | — |
| o que ele te dá | S12 | — |
| como começar | S12 | — |
| onde se pratica (tipos de lugar) | S12 | — |
| requisitos (acesso ao mar) | S12, S08, S09 | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| aparece no ranking de | Resultado / Tentativa | **não** | Do resultado se chega ao esporte; da página do esporte não se chega à própria porcentagem (E021, E022). |
| é descrito por | Eixo | **não** | Os eixos aparecem aninhados na página, sem página própria. |
| não se liga a | Cidade | **não** | "Onde se pratica" é texto genérico, sem relação com a cidade da pessoa (E035). |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Visitante | Ver | S12 | sim |
| Visitante | Listar / explorar o catálogo | — | **não** |
| Visitante | Comparar dois esportes | — | **não** |
| Usuário com conta | Ver | S12, S08, S09, S10 | sim |
| Usuário com conta | Ver a própria porcentagem com este esporte | — | **não** |
| Usuário com conta | Ver se combina (refaz o quiz inteiro) | S12 | sim |
| Usuário com conta | Ver as posições 9 em diante do ranking | — | **não** |

### O2 · Resultado / Tentativa

Cada vez que a pessoa termina o quiz nasce um registro imutável com respostas, perfil nos eixos, ranking completo e avaliação. A interface chama de "resultado" o mais recente e de "tentativa" os antigos.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| data | S09, S10 | — |
| ranking com porcentagem | S08, S09, S10 | — |
| motivos ("Bate com você em…") | S08, S09 | — |
| perfil nos 6 eixos | S08, S09 | — |
| esportes fora por requisito | S08, S09 | — |
| avaliação 👍 🤔 👎 | S08, S09, S10 | — |
| marca de "resultado atual" | S09, S10 | — |
| respostas dadas | **nenhuma tela** | — |
| versão do modelo | **nenhuma tela** | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| pertence a | Perfil (conta) | sim | O histórico fica no perfil (S10); do resultado há link para "seu histórico". |
| ordena | Esporte | sim | Cada esporte do ranking visível é link para S12. |
| guarda a resposta a cada | Pergunta | **não** | As respostas são gravadas e nunca mostradas (E024). |
| descreve a pessoa em | Eixo | **não** | O vetor aparece como barras em S08/S09. |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Usuário com conta | Criar (responder o quiz) | S07 | sim |
| Usuário com conta | Ver a mais recente | S08 | sim |
| Usuário com conta | Ver uma antiga | S09 | sim |
| Usuário com conta | Listar (histórico, até 20) | S10 | sim |
| Usuário com conta | Avaliar / mudar a avaliação | S08, S09 | sim |
| Usuário com conta | Avaliar pelo histórico | — | **não** |
| Usuário com conta | Rever as respostas dadas | — | **não** |
| Usuário com conta | Refazer partindo das respostas anteriores | — | **não** |
| Usuário com conta | Comparar duas tentativas | — | **não** |
| Usuário com conta | Apagar | — | **não** |
| Usuário com conta | Compartilhar | — | **não** |
| Visitante | Ver um resultado | — | **não** |

### O3 · Perfil (conta)

A pessoa cadastrada: nome, ano de nascimento, cidade e data de entrada, mais o e-mail e a senha da conta. É o dono das tentativas.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| nome | S01, S07, S08, S09, S10, S11 | — |
| ano de nascimento | S10, S11 | — |
| cidade | S10, S11 | — |
| por aqui desde | S10 | — |
| e-mail | **nenhuma tela** | — |
| bairro | **nenhuma tela** | — |
| foto | **nenhuma tela** | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| tem | Resultado / Tentativa | sim | Listadas em S10, cada uma com link. |
| mora em | Cidade | **não** | A cidade é só um rótulo; não leva a nada nem muda nada (E015). |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Visitante | Criar conta | S02 | sim |
| Usuário com conta | Ver | S10 | sim |
| Usuário com conta | Editar nome, ano e cidade | S11 | sim |
| Usuário com conta | Trocar a senha (pelo link de recuperação) | S11, S04, S05 | sim |
| Usuário com conta | Sair | S01, S07, S08, S09, S10, S11 | sim |
| Usuário com conta | Ver ou trocar o e-mail | — | **não** |
| Usuário com conta | Apagar a conta | — | **não** |
| Usuário com conta | Baixar os próprios dados | — | **não** |

### O4 · Cidade

Uma das 4 cidades da Grande Vitória. Hoje só é escolhida no cadastro e exibida no perfil.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| nome e UF | S02, S10, S11 | — |
| coordenadas | **nenhuma tela** | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| é escolhida por | Perfil (conta) | **não** |  |
| nenhuma relação com | Esporte | **não** | Não filtra nem ordena esportes nem lugares. |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Visitante | Escolher no cadastro | S02 | sim |
| Usuário com conta | Trocar | S11 | sim |

### O5 · Pergunta

Uma das 10 perguntas fixas do quiz, com três opções. Cada opção posiciona a pessoa em um ou mais eixos, e a do mar libera o requisito.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| enunciado | S07 | — |
| emoji | S07 | — |
| explicação | S07 | — |
| opções | S07 | — |
| resposta escolhida | S07 | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| mede | Eixo | **não** | A ligação entre pergunta e eixo não aparece em nenhuma tela. |
| é respondida em | Resultado / Tentativa | **não** | Depois de enviar, a resposta some da interface (E024). |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Usuário com conta | Responder | S07 | sim |
| Usuário com conta | Voltar e mudar a resposta antes de enviar | S07 | sim |
| Visitante | Ver as perguntas antes de criar conta | — | **não** |
| Usuário com conta | Rever depois de enviar | — | **não** |

### O6 · Eixo

Os 6 critérios (convívio, intensidade, curva de aprendizado, ambiente, estrutura, duração) em que pessoa e esporte são descritos. É o vocabulário que explica a porcentagem.

| Atributo | Aparece em | Pedido em |
|---|---|---|
| rótulo | S08, S09, S12 | — |
| extremos (ex.: "sozinho, no meu ritmo" ↔ "quanto mais gente, melhor") | S08, S09, S12 | — |
| peso no cálculo | **nenhuma tela** | — |

| Relação | Com | Navegável? | Nota |
|---|---|---|---|
| posiciona | Esporte | **não** |  |
| posiciona a pessoa em | Resultado / Tentativa | **não** |  |

| Perfil | Ação | Onde | Existe? |
|---|---|---|---|
| Visitante | Ver no esporte | S12 | sim |
| Usuário com conta | Ver no resultado | S08, S09 | sim |
| Usuário com conta | Comparar o próprio eixo com o do esporte lado a lado | — | **não** |

## Lacunas

| Tipo | Objeto | Detalhe | Evidências |
|---|---|---|---|
| relação não navegável | Esporte | Da página do esporte não se chega à porcentagem da pessoa com ele; o botão manda refazer o quiz. | E021, E022 |
| objeto sem listagem | Esporte | Nenhuma tela lista os 20 esportes (ver INV-01). | E007 |
| atributo sem tela | Resultado / Tentativa | Posições 9 a 20 do ranking são calculadas e gravadas, mas não aparecem. | E023 |
| atributo sem tela | Resultado / Tentativa | Respostas dadas e versão do modelo ficam só no banco. | E024 |
| listagem truncada | Resultado / Tentativa | O histórico mostra só as 20 tentativas mais recentes, sem aviso. | E033 |
| atributo coletado sem uso | Perfil (conta) | Ano de nascimento e cidade são obrigatórios no cadastro e não influenciam nada; o e-mail serve para entrar e nunca mais aparece. | E029, E015, E030 |
| atributo sem tela | Perfil (conta) | Bairro e foto existem no banco sem tela. | E034 |
| CTA ausente | Perfil (conta) | Não há como apagar a conta ou as tentativas, nem trocar o e-mail. | E031, E032, E030 |
| objeto latente | Local | "Onde se pratica" é texto dentro do esporte; o banco já guarda coordenadas das cidades e o PostGIS para a versão com locais, prometida em E005 e E006. | E035, E005, E006 |
