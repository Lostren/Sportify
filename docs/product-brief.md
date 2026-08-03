# Sportify — Briefing de Produto

> Documento vivo. Premissas não validadas estão marcadas com ❓ — são as perguntas que
> precisam de resposta antes de a v1 sair do papel.

---

## 1. O problema

Quem não pratica esporte raramente falha por falta de vontade. Falha por **três atritos
em sequência**, e desistir em qualquer um deles zera o processo:

1. **"Qual esporte?"** — a pessoa não sabe o que combina com ela, testa o que os outros
   fazem (academia, corrida), não se identifica e conclui que "não gosta de exercício".
2. **"Onde?"** — mesmo decidida, não sabe onde praticar perto de casa, quanto custa, se
   precisa de equipamento ou de nível prévio.
3. **"Com quem?"** — sozinha, a taxa de abandono nas primeiras semanas é alta.

A maioria dos apps de fitness assume que os três já foram resolvidos e começa em
"acompanhe seu treino". O Sportify ataca justamente o que vem antes disso.

## 2. Público-alvo

**Primário:** adulto de 18–35 anos da Grande Vitória (Vitória, Vila Velha, Cariacica,
Serra) que quer voltar a se movimentar, não se identifica com academia e não sabe por
onde começar.

**Secundário:** quem já pratica algo e busca uma segunda modalidade ou um grupo.

❓ *Não validado.* A faixa etária e o perfil "não se identifica com academia" são
hipóteses minhas, derivadas do tom do produto e do recorte geográfico. Antes da v1,
vale conversar com 5–8 pessoas do perfil. As perguntas que importam:
- Como você escolheu (ou tentou escolher) o último esporte que praticou?
- O que fez você parar?
- O que te faria confiar numa recomendação de esporte vinda de um app?

## 3. Proposta de valor

> **Em 3 minutos você descobre um esporte que combina com você, onde praticá-lo perto de
> casa e quem já pratica ali.**

O recorte geográfico é a vantagem defensável. Um quiz de personalidade qualquer pessoa
copia em uma tarde. Uma base curada de locais reais de esporte na Grande Vitória, com
distância a partir do bairro do usuário, não.

**Consequência estratégica:** o quiz é a **porta de entrada**, não o produto. É um evento
único e de baixa retenção. O que traz a pessoa de volta é *onde* e *com quem*. Isso
inverte a prioridade natural — o quiz precisa ser bom o suficiente para ser confiável,
mas o investimento de longo prazo é na camada local.

## 4. Jobs to be done

| # | Job | Sinal de sucesso |
|---|---|---|
| J1 | "Me ajude a descobrir um esporte que faça sentido pra mim" | O usuário reconhece o resultado como plausível e clica para saber mais |
| J2 | "Me mostre onde praticar perto de casa" | O usuário abre um local no mapa |
| J3 | "Me mostre que existe gente como eu fazendo isso" | O usuário entra num grupo |
| J4 | "Me diga como dar o primeiro passo" | O usuário lê o "como começar" até o fim |

A v1 entrega **J1 e J4**. J2 e J3 vêm nas fases seguintes.

## 5. O que o Sportify NÃO é

Escopo negativo explícito — serve para recusar ideias depois:

- **Não é app de treino.** Não conta séries, repetições, calorias nem progresso físico.
- **Não é rede social.** Não tem feed, seguidores, curtidas nem perfil público.
- **Não é marketplace.** Não vende aulas, não processa pagamento, não agenda horário.
- **Não dá conselho médico.** Não pergunta lesão, condição de saúde nem prescreve carga.
- **Não é nacional (ainda).** Nasce colado na Grande Vitória, de propósito.

## 6. Princípios de produto

1. **Honestidade acima de encantamento.** Se o algoritmo tem 60% de confiança, não
   mostramos "97% match". Número inventado destrói a confiança justamente no momento em
   que o produto pede que ela seja depositada.
2. **A pessoa manda no resultado.** O quiz sugere; ela pode explorar os outros esportes,
   refazer, ou ignorar. Nunca há um único resultado "correto" trancado.
3. **Todo esporte é alcançável.** Se uma modalidade está no catálogo, existe alguém para
   quem ela é o melhor match. Isso é testado automaticamente.
4. **Coletar o mínimo.** Pedimos cidade e bairro, não rua e número. Dado que não existe
   não vaza.
5. **Local sobre genérico.** "Quadra do Parque Moscoso, 800m" vence "procure uma quadra
   pública" em qualquer situação.

## 7. O modelo de matching (o coração)

O modelo atual atribui pontos soltos por opção de resposta. Isso produziu um resultado
que invalida a promessa do produto — medido sobre as 59.049 combinações possíveis:

- 4 esportes concentram **77,7%** de todos os resultados;
- **ciclismo é matematicamente impossível** de ser o match principal;
- **tênis** vence em 1 combinação entre 59.049;
- duas perguntas (Q1≡Q2, Q3≡Q8) são duplicatas exatas;
- a Q1, que pergunta sobre convívio social, premia futebol e basquete para quem responde
  "prefiro ficar na minha".

### O modelo novo: perfil em eixos

Cada esporte deixa de ter uma lista de pontos e passa a ter um **vetor** em eixos
declarados. Cada pergunta move o usuário nesses mesmos eixos. O match vira a proximidade
entre o vetor da pessoa e o do esporte.

| Eixo | 1 | 5 |
|---|---|---|
| `social` | prefiro sozinho | quanto mais gente melhor |
| `intensity` | leve e constante | explosivo e exaustivo |
| `learningCurve` | quero jogar hoje | topo levar meses até fluir |
| `outdoor` | ambiente fechado | ao ar livre / natureza |
| `structure` | livre, sem plano | programa e progressão medida |
| `sessionLength` | 30 min | mais de 2h |

Sobre isso, dois filtros rígidos (não são eixos, são portas):
- **Acesso a água/praia** — remove surf, SUP, kitesurf, skimboard de quem não tem.
- **Orçamento de equipamento** — sinaliza modalidades que exigem compra inicial.

**Por que isso resolve:**
- o `%` passa a significar algo (proximidade real, não `pontos ÷ 30` com um teto fixo que
  ninguém atinge);
- todo esporte tem um perfil ideal, logo todo esporte é alcançável;
- adicionar uma modalidade nova vira preencher 6 números, não redistribuir pontos em 10
  perguntas e torcer;
- os campos `social`, `intensity` e `difficulty` que **já existem** em cada esporte
  finalmente são usados — hoje são decorativos.

### Como o modelo é validado

Testes automatizados que rodam em CI e travam o merge:

1. **Alcançabilidade** — para todo esporte do catálogo existe um perfil onde ele é #1.
2. **Sem clones** — dois esportes não podem ter vetores idênticos.
3. **Sem duplicata** — duas perguntas não podem ter contribuições idênticas.
4. **Distribuição** — sobre todas as combinações, nenhum esporte passa de ~15% dos
   resultados #1.
5. **Coerência semântica** — quem responde "prefiro sozinho" recebe um top-3 com média
   de `social` abaixo de 3. Este teste sozinho teria pego o bug da Q1.

❓ **Calibração dos vetores.** Os 6 números por esporte são julgamento editorial. A
primeira versão sai da literatura e do bom senso; a correção vem do feedback pós-match
(item 8).

## 8. Métricas de sucesso

O produto hoje não mede nada. Sem isso, "melhorar o match" é chute.

**Funil (v1):**
| Métrica | Como | Meta inicial |
|---|---|---|
| Conclusão do quiz | iniciou → 10ª resposta | > 70% |
| Reconhecimento | clicou em "conhecer mais" no match #1 | > 50% |
| Rejeição | refez o quiz em < 5 min | < 15% |
| Exploração | abriu ao menos um dos outros matches | — (diagnóstico) |

**O sinal que mais importa:** uma pergunta única na tela de resultado —
*"Esse resultado combina com você?"* → 👍 / 🤔 / 👎.

Guardada junto com as respostas do quiz, ela transforma calibração em dado: dá para
descobrir quais perfis recebem matches ruins e ajustar os vetores com evidência. É o
mecanismo que impede o produto de repetir o erro atual sem ninguém perceber.

**Retenção (fases seguintes):** retorno em 7 dias, locais abertos por usuário, entradas
em grupo.

## 9. Roadmap

| Fase | Entrega | Job |
|---|---|---|
| **v1** | Auth, quiz em eixos, resultado honesto, detalhe do esporte, feedback do match | J1, J4 |
| **v2** | Explore — locais reais no mapa, distância a partir do bairro | J2 |
| **v3** | Comunidade — grupos reais por local e modalidade | J3 |
| **v4** | Chat e eventos | J3 |

O chat vem por último de propósito. Hoje ele é a maior peça de código do produto (~2.100
linhas entre controller e CSS) servindo a grupos majoritariamente fictícios — esforço
investido antes de existir comunidade real para conversar.

## 10. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Vetores mal calibrados → matches sem sentido | Alto — mata a confiança | Feedback 👍/🤔/👎 desde o dia 1 + testes de coerência |
| Quiz é novidade de uso único | Alto — sem retenção | Priorizar J2/J3; quiz é aquisição, não produto |
| Base de locais desatualizada (OSM) | Médio | Permitir correção pelo usuário; `sports_location_submissions` já previsto |
| Cidade sem locais para o esporte sorteado | Médio | Nunca prometer local que não existe; a tabela de cobertura por cidade já existe |
| Escopo inflado (repetir o erro atual) | Alto | Escopo negativo da seção 5 é vinculante |

## 11. Perguntas em aberto

1. ❓ O público-alvo da seção 2 se confirma em entrevista?
2. ❓ Qual o critério editorial para entrar no catálogo de esportes? (hoje 20, sem regra)
3. ❓ Cadastro obrigatório *antes* do quiz é a ordem certa? Deixar fazer o quiz e só pedir
   conta para salvar o resultado reduz o atrito de entrada — vale testar.
4. ❓ Existe prazo acadêmico ou de banca fixando a data da v1?
