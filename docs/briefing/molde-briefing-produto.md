# BRIEFING — Marca, Produto e Página · SPORTIFY

> Preenchido a partir do código-fonte, dos documentos de planejamento e do histórico do repositório `Sportify`.
> Molde v1.0 — estrutura derivada de Michael Johnson, Storey & Smit, April Dunford, Bob Moesta, Eugene Schwartz, Peep Laja/Wynter, Marty Neumeier, Rob Fitzpatrick.

**Legenda dos selos:** `[F]` fato verificável na fonte citada · `[H]` hipótese inferida · `[LACUNA]` sem base — pergunta registrada no §11.

---

# §1 — IDENTIFICAÇÃO

| Campo | Preenchimento |
|---|---|
| Produto / marca | **Sportify** `[F]` — ⚠️ o nome aparece em **três grafias** no material: `Sportify` (README.md:1), `Sportfy` (`views/index.html:6` no `<title>` e no logo da nav, `models/sports-data.js:2`). Conflito registrado no §11. |
| Empresa | `[LACUNA]` — não há entidade jurídica, CNPJ ou nome de empresa em nenhum arquivo. O repositório está em `codes/college/`, o que sugere projeto acadêmico `[H]`. |
| Tipo de projeto | **( x ) só a página** — a marca visual já existe e está implementada (`styles/style.css:9-33`). O que falta é a página de produto e a arquitetura de informação. |
| Este projeto exige uma **ideia nova** ou é execução de estratégia já definida? | **Exige ideia nova.** Existe produto funcionando e identidade visual definida, mas **não existe posicionamento escrito** em lugar nenhum do repositório — nem README, nem docs, nem temp. O §5 e §6 deste briefing são propostos, não transcritos. |
| Data | 2026-08-13 |
| Quem preenche | Claude (IA), a partir do repositório |
| Quem aprova (nome e cargo) | `[LACUNA]` — pergunta 10 do §11 |
| Material usado como fonte | `README.md` · `views/index.html` · `models/sports-data.js` (744 linhas) · `controllers/` (13 controllers, 3.900+ linhas) · `styles/style.css` · `docs/database-status.md` · `docs/futebol-import.md` · `docs/nearby-map-plan.md` · `temp/sportlocal-plan.md` · `temp/bettercep-ux.md` · `git log` (13 commits, 2026-05-05 a 2026-05-17). **Não houve pesquisa web, entrevista com usuário, review ou analytics.** |

---

# §2 — O NEGÓCIO E O PRODUTO

**2.1 O que é o produto, em uma frase que qualquer pessoa entenda.**

> `[H]` **O Sportify faz um teste de 10 perguntas, diz qual esporte combina com você, e mostra onde praticar perto da sua casa e quem já treina lá.**
>
> Inferido do encadeamento real das telas: `quiz.html` → `result.html` → `detail.html` → `nearby.html` → `community.html` → `group-chat.html`. Falsificaria isto: se o fluxo terminasse na recomendação, sem local e sem grupo — mas `NearbyController.js` e `CommunityController.js` existem e estão ligados.

**2.2 Como o produto ganha dinheiro.** Modelo, ticket, recorrência, ciclo de venda.

> `[LACUNA]` — **não há nada sobre monetização em nenhum arquivo do repositório.** Sem tela de preço, sem plano, sem checkout, sem gateway, sem menção a receita nos planos de MVP. `temp/sportlocal-plan.md:403` inclusive lista "Paid public API" entre os itens **excluídos** do MVP.
>
> Isto é decisivo para a página: uma página de produto sem modelo de receita definido não sabe se o CTA é "começar grátis", "entrar na lista de espera" ou "falar com a gente". → Pergunta 1 do §11.

**2.3 Onde a empresa está hoje.** Estágio, tamanho, tempo de mercado, principais números públicos.

> `[F]` **MVP em estágio inicial, ~3 meses de desenvolvimento, sem usuários públicos conhecidos.**
> - Primeiro commit em **2026-05-05**, último em **2026-05-17** (`git log`) — 13 commits, 12 dias de trabalho concentrado.
> - A própria landing se declara **BETA** (`views/index.html:30`).
> - `README.md:31` — *"desenvolvido como um MVP com o objetivo de validar a proposta de matchmaking esportivo baseado em personalidade"*.
> - Operação restrita a **4 cidades**: Vitória, Vila Velha, Cariacica e Serra (ES) — `temp/sportlocal-plan.md:5-10`, validado no cadastro (`temp/bettercep-ux.md:158`).
>
> `[LACUNA]` — número de usuários cadastrados, quizzes completados, grupos ativos. Nenhum analytics instalado no código.

**2.4 Qual é o problema de negócio que este projeto precisa resolver.**

> `[H]` **A entrega real do produto é maior do que a promessa que a página faz — e ninguém que chega descobre isso.**
>
> A landing atual (`views/index.html:38-46`) promete exclusivamente *"descubra seu esporte ideal"*. Isso posiciona o Sportify como **mais um quiz de personalidade** — categoria descartável, alta taxa de saída, zero razão para voltar. O que o produto de fato faz (base geoespacial própria de locais, mapa, grupos, chat com eventos) **não aparece em lugar nenhum antes do quiz ser respondido**.
>
> Segundo problema, mais caro: **a página não filtra geografia.** Todo o valor pós-quiz depende de o usuário morar em uma das 4 cidades do ES. Quem chega de fora responde 10 perguntas, cria conta, informa CEP — e só então descobre que não é atendido. Isso é fricção gasta em usuário que nunca poderia converter.
>
> Falsificaria isto: dados de funil mostrando que a queda não está entre quiz e nearby. Não existem — → Pergunta 2 do §11.

**2.5 Como saberemos que funcionou.**

| Tipo de objetivo | Meta |
|---|---|
| **Comercial** (receita, leads, custo por aquisição) | `[LACUNA]` — depende do §2.2. Sem modelo de receita, não há meta comercial possível. |
| **Comportamental** (o que as pessoas passam a fazer) | `[H]` Três eventos, em ordem de valor: **(1)** completar o quiz; **(2)** abrir a tela de locais próximos (`nearby`) — este é o momento em que a promessa vira concreta; **(3)** entrar em um grupo (`group_members`). O terceiro é o único que indica que o produto funcionou de verdade: a pessoa saiu do app e foi praticar com alguém. **Nenhum destes é medido hoje** — não há analytics no código. |
| **Atitudinal** (o que passam a acreditar ou sentir) | `[H]` Sair do "eu não sou pessoa de esporte" para "existe um esporte que combina comigo e ele acontece a 3km da minha casa". A crença a derrubar não é sobre o produto — é sobre a pessoa. |

**2.6 Quanto tempo e dinheiro existem.** Prazo, marcos, orçamento, equipe disponível.

> `[LACUNA]` — sem prazo, orçamento ou tamanho de equipe em qualquer arquivo. `git log` mostra **um único autor** (Lostren) `[F]`. Se for entrega acadêmica `[H]`, existe uma data limite que muda tudo — → Pergunta 10 do §11.

---

# §3 — O MERCADO E AS ALTERNATIVAS

**3.1 Alternativas competitivas reais.**
O que a pessoa faz hoje se o Sportify não existir. Ranqueado por frequência estimada `[H]` — a ordem não foi validada com usuário real.

| # | Alternativa | Por que o cliente a escolhe hoje | Onde ela falha |
|---|---|---|---|
| 1 | **Não fazer nada** — adiar para segunda-feira, para janeiro, para depois do semestre | Custo zero, decisão zero. A escolha exige informação que ela não tem, então ela não escolhe. | Não falha para ela — falha silenciosamente. É a alternativa mais forte e a que a página precisa vencer primeiro. |
| 2 | **Matricular na academia mais perto de casa** | É o default cultural. Não exige escolher esporte, tem em todo bairro, resolve a culpa imediatamente. | Esteira e musculação são o exercício mais fácil de abandonar por tédio. A pessoa culpa a si mesma ("não tenho disciplina") em vez de culpar a escolha errada. Isto é exatamente o PUSH do §4.5. |
| 3 | **Fazer o que o círculo social já faz** — o vôlei da amiga, o beach tennis do cunhado | Já vem com grupo, horário e local resolvidos — que é justamente o que o Sportify entrega. | Só funciona se alguém do círculo já pratica. E o esporte escolhido é o do outro, não o dela. |
| 4 | **Caçar no Instagram / WhatsApp / Google** — "pelada perto de mim", "grupo de corrida Vitória" | Grátis, é onde os grupos de fato existem. | Informação espalhada, desatualizada, sem endereço, sem saber se aceita iniciante. Alto esforço de garimpo, e o iniciante desiste antes de achar. |
| 5 | **Apps de treino** (Strava, Nike Run Club, Wellhub/Gympass) | Boa execução, comunidade grande. | **Todos assumem que você já escolheu o esporte.** Eles resolvem o depois; o Sportify resolve o antes. Esta é a lacuna que sustenta o posicionamento do §6. |

**3.2 Concorrentes diretos.**

| Concorrente | URL | Headline atual | Posição que ocupa na mente |
|---|---|---|---|
| Wellhub (ex-Gympass) | wellhub.com `[H]` | `[LACUNA]` | `[H]` "Uma assinatura, várias academias" — acesso, não descoberta |
| Strava | strava.com `[H]` | `[LACUNA]` | `[H]` "Onde o atleta registra e compara" — performance para quem já pratica |
| Grupos/eventos locais no Instagram e WhatsApp | — | — | `[F]` É onde o comportamento realmente acontece hoje (`models/sports-data.js` cita "pelada do bairro", "box da cidade", "grupo de corrida do parque" como o canal real de entrada em cada esporte) |
| Concorrente direto de *matchmaking esportivo* | — | — | `[LACUNA]` — **não identifiquei nenhum**. Pode significar mercado aberto ou mercado sem demanda. |

> ⚠️ **Não pesquisei a web.** As headlines literais estão em `[LACUNA]` de propósito — o §3.3 depende delas e não vou inventar. Isso é 1 hora de trabalho: abrir as 4 homes e transcrever o H1. → Pergunta 5 do §11.

**3.3 Estágio de sofisticação do mercado.** *(Schwartz)*

- ( ) 1 — Ninguém fez essa promessa ainda.
- ( ) 2 — Alguém já teve sucesso com ela.
- ( **x** ) **3 — Todos usam a mesma alegação. → Introduza um mecanismo novo. O mecanismo vira a headline.**
- ( ) 4 — Todos copiaram os mecanismos.
- ( ) 5 — Mercado exausto e cético.

**Justificativa** `[H]`:

> O mercado opera em **dois estágios simultâneos**, e é preciso escolher em qual jogar.
>
> - A promessa **"comece a se exercitar / mude sua vida"** está em estágio 4-5: exausta, toda academia e todo app dizem isso, e o público já falhou com ela pessoalmente. Entrar por aí é morte.
> - A promessa **"descubra qual esporte combina com você"** está em estágio 2: pouca gente reivindica, mas o formato *quiz de personalidade* está queimado por associação (BuzzFeed, testes de rede social) — o público não confia que 10 perguntas saibam algo sobre ele.
>
> Por isso a estratégia correta é a de **estágio 3: liderar pelo mecanismo**, não pela promessa. E o mecanismo do Sportify não é o quiz — é o que vem **depois** dele: uma base geoespacial própria de locais reais, com busca por raio, e grupos com pessoas dentro. É isso que nenhum quiz tem e nenhum app de treino faz. **O mecanismo é a headline.**

**3.4 O que o mercado já não acredita.** Frases queimadas que a página não deve usar.

`[H]`, com um caso concreto vindo do próprio produto:

> - *"Transforme sua vida"*, *"Comece hoje mesmo"*, *"Sua melhor versão"* — vocabulário de academia em janeiro.
> - *"Encontre a atividade perfeita para você"* sem dizer **como** — é a alegação de estágio 4 sem mecanismo.
> - ⚠️ **"deixamos a ciência fazer o trabalho"** — está na landing hoje (`views/index.html:45`) e **não se sustenta**. O `calculateMatch()` em `models/sports-data.js:726-744` é uma **soma ponderada simples**: cada opção escolhida adiciona pontos fixos a alguns esportes e o resultado é ordenado. É uma heurística editorial legítima e transparente — mas não é ciência, não é algoritmo treinado e não é IA. Ver §7.6.
> - Números de comunidade que a base não tem. Ver §7.5.

---

# §4 — QUEM COMPRA

**4.1 Público prioritário — escolha 1.**

> `[H]` **Quem mora em Vitória, Vila Velha, Cariacica ou Serra, quer voltar a se exercitar, já tentou academia pelo menos uma vez e parou — e não recomeça porque não sabe o que tentar no lugar.**
>
> O comportamento que define este público não é idade: é o **ciclo de matrícula e abandono**. Ele já pagou por academia, já teve o app de corrida, já comprou o tênis. O que ele não tem é um **candidato específico**: "segunda-feira eu volto pra academia" é um plano que já falhou; "quinta às 19h tem vôlei no Parque da Cidade e aceita iniciante" é um plano que ele nunca teve.
>
> **O recorte geográfico não é um detalhe — é parte da definição.** Fora das 4 cidades, o produto entrega um quiz e nada mais (`temp/sportlocal-plan.md:283-289`; validação de cidade no cadastro em `temp/bettercep-ux.md:158`).
>
> Falsificaria isto: descobrir que o uso real vem de quem **nunca** praticou nada (perfil diferente, ansiedade diferente, objeções diferentes) — → Pergunta 3 do §11.

**4.2 Outros públicos que importam.** Ranqueados.

1. `[H]` **Quem organiza grupo, pelada ou turma de treino** nas 4 cidades. Não é usuário-alvo, é **fornecedor de oferta**: sem grupos com gente dentro, o fim do funil é vazio. O produto já tem a estrutura pronta para eles (`groups`, `group_chats`, `events`, `event_participants` — `docs/database-status.md`), mas a página não fala com eles.
2. `[H]` **Quem avalia o projeto academicamente** — se a hipótese do §1 estiver certa, existe um leitor que julga método e execução, não conversão. Ele precisa entender a arquitetura em 30 segundos.
3. `[H]` **Contribuidor de dados** — o MVP prevê crowdsourcing moderado de locais (`temp/sportlocal-plan.md:372-386`). Público real, mas **posterior**: não deve ocupar espaço na página agora.

**4.3 Quem NÃO é o público.** Quem a página deve deliberadamente afastar.

> - **Quem já tem esporte definido e quer performance.** Strava e planilha de treino resolvem melhor. O Sportify não tem nada a oferecer a quem já sabe.
> - **Quem mora fora das 4 cidades do ES.** `[F]` O produto não os atende. Hoje a página não os avisa — eles gastam quiz, cadastro e CEP para descobrir. **Afastar cedo é ganho, não perda:** protege a métrica e não queima a marca com quem pode voltar quando houver cobertura.
> - **Quem procura academia/musculação convencional.** É a alternativa nº2 do §3.1, não o produto.

**4.4 O momento de compra.**

`[H]` — reconstruído por inferência. **Não há entrevista nem transcrição no material** para sustentar isto; é a hipótese a testar primeiro.

| Etapa | O que acontece |
|---|---|
| **Primeiro pensamento** — o gatilho | Um evento corporal ou de imagem: cansaço subindo escada, exame alterado, foto, roupa que não serve, ou o fim de um ciclo (semestre, mudança, término). Não é uma decisão — é um incômodo. |
| **Busca passiva** | Consome conteúdo de exercício sem agir. Segue perfil de corrida, salva reel de treino, olha o preço da academia. Repete o pensamento "preciso voltar" por semanas. |
| **Busca ativa** | Um segundo gatilho social converte incômodo em ação: alguém do círculo começou algo e está gostando, ou um convite direto ("vem no vôlei sábado"). **É aqui que o Sportify tem chance** — a pessoa está buscando um candidato, não um método. |
| **Decisão** | O trade-off não é dinheiro, é **exposição**: "vou ser o pior lá e todo mundo vai ver". Ela escolhe a opção com menor risco social — o que explica por que academia (onde ninguém interage) vence apesar de ser a que mais abandona. |

**4.5 As quatro forças.** *(Moesta)* — **Este é o esqueleto do §8.5.**

| Força | Conteúdo | Vira o quê na página |
|---|---|---|
| **PUSH** — insatisfação com a situação atual | `[H]` "Eu já tentei e parei." A pessoa carrega a conclusão errada — acha que o problema é a disciplina dela, quando foi a escolha do exercício. **Reenquadrar isso é a coisa mais valiosa que a página pode fazer:** tira a culpa dela e devolve a agência. | Seção do problema, logo abaixo do hero. Headline em tráfego frio. |
| **PULL** — o que atrai no novo | `[H]` Não é "descobrir seu esporte" — é **sair da página sabendo o nome do esporte, o endereço a 3km de casa e o horário do grupo**. O pull é a especificidade, não a revelação. | Hero, e uma seção "o que você recebe no final" mostrando o resultado real (card do esporte + mapa + grupo). |
| **ANXIETY** — medo do desconhecido, do erro, do compromisso | `[H]` Em ordem: **(1)** "vou ser o pior lá e vão perceber"; **(2)** "vou entrar num grupo de estranhos que já se conhecem"; **(3)** "10 perguntas não sabem nada sobre mim"; **(4)** "vai ter alguma coisa perto de mim mesmo?"; **(5)** "por que preciso dar meu endereço?". <br>⚠️ **Ansiedade ≠ fricção.** A fricção real do produto é medível e alta: 10 perguntas + criar conta + CEP + número + complemento antes de ver qualquer local. São dois problemas com duas soluções diferentes — o §10.10 trata disso. | FAQ, prova social, "como funciona" passo a passo, e uma resposta explícita sobre iniciantes. A fricção se resolve **removendo passos**, não escrevendo texto. |
| **HABIT** — inércia, apego ao que já usa | `[H]` "Ainda pago a academia" (custo afundado) e "já tenho apps demais no celular". O hábito não é usar um concorrente — é **não fazer nada**, a alternativa nº1 do §3.1. | Seção de custo de não mudar: quanto tempo já se passou desde a última vez. E a garantia de esforço baixo: 3 minutos, sem instalar nada, sem cartão. |

**4.6 Nível de consciência do tráfego.** *(Schwartz)*

| Origem do tráfego | Nível | Implicação para a headline |
|---|---|---|
| `[H]` Indicação direta / boca a boca (canal dominante hoje, dado que não há mídia paga nem SEO no código) | **Product aware** | Já sabe o que é. Copy curta, CTA direto, sem convencer. |
| `[H]` Instagram / redes do autor | **Problem aware** | Sabe que quer voltar a se exercitar, não sabe com o quê. **Nomear a dor antes de oferecer a solução.** Este é o tráfego que a página precisa servir por padrão. |
| `[H]` Busca por "sportify" | **Most aware** | Oferta e CTA imediatos. |
| `[H]` Busca orgânica por "qual esporte combina comigo", "pelada em Vitória" | **Solution aware** | Já busca a categoria. Diferenciar do quiz genérico logo no hero — é aqui que o mecanismo do §3.3 trabalha. |
| Mídia paga | `[LACUNA]` | Não existe hoje. Se existir, muda o §8.4. |

> **Decisão:** a página deve ser escrita para **problem aware**, com atalho visível para quem já está pronto (o CTA repetido no topo). Isso define copy mais longa que a landing atual — que hoje tem um único parágrafo antes do CTA.

**4.7 As objeções, em ordem de força.**

1. `[H]` **"Tem alguma coisa perto de mim de verdade?"** — a mais mortal, porque hoje a resposta honesta é *quase não*. Ver §7.5.
2. `[H]` **"Vou ser o pior lá."** — medo de exposição social, o trade-off do §4.4.
3. `[H]` **"Um quiz de 10 perguntas vai mesmo acertar?"** — credibilidade do mecanismo, agravada pelo *"deixamos a ciência fazer o trabalho"* que a página não sustenta (§3.4).
4. `[H]` **"É pago? Vai virar assinatura?"** — não respondível hoje (§2.2).
5. `[H]` **"Por que preciso dar meu endereço?"** — LGPD e desconforto. O produto pede CEP no cadastro (`temp/bettercep-ux.md`), antes de ter entregue valor.

**4.8 A linguagem do cliente.** Frases literais de clientes reais.

> `[LACUNA]` — **não há uma única frase de usuário real em todo o repositório.** Nenhuma review, e-mail, ticket, transcrição de entrevista ou mensagem de teste.
>
> Este campo não se inventa e é o mais consequente do briefing: sem ele, **toda a copy da página será escrita na voz da equipe, não na do usuário** — que é a causa nº1 de página que soa genérica. As citações do §4.5 e §4.7 são hipóteses minhas, e estão marcadas como tal.
>
> **O que resolve:** 5 conversas de 20 minutos com pessoas que se matricularam em academia e pararam, perguntando sobre o passado ("me conta o que aconteceu da última vez que você tentou") e nunca sobre o futuro ("você usaria um app que…"). → Pergunta 3 do §11.

---

# §5 — A MARCA

> A identidade visual **já existe e está implementada**. A estratégia verbal **não existe** em lugar nenhum. O que segue é proposto, e precisa de aprovação — não é transcrição.

**5.1 Por que estamos aqui?** — o propósito central.

> `[H]` **Porque quase ninguém odeia se mexer. As pessoas odeiam o exercício errado — e desistem achando que o problema são elas.**

**5.2 O que fazemos e como fazemos?** — descritivo, funcional.

`[F]` — tudo verificado no código:

> Um teste de 10 perguntas sobre rotina, energia, ambiente e objetivo (`models/sports-data.js:519-720`) pontua **20 esportes** por soma ponderada e devolve um ranking (`calculateMatch()`, linhas 726-744). Cada esporte tem ficha editorial completa: descrição, benefícios, um dado concreto, como começar, onde praticar, e três eixos de perfil — dificuldade, sociabilidade e intensidade, de 1 a 5.
>
> Do resultado, o usuário vai para **locais reais perto do endereço dele**, com busca por raio de 1 a 15 km sobre uma base geoespacial própria em PostGIS (`controllers/NearbyController.js:11-84`), com mapa em Leaflet + OpenStreetMap. E de lá para **grupos por esporte e cidade**, com chat, mensagens fixadas, menções e criação de eventos (`docs/database-status.md`).
>
> Stack: HTML, CSS e JavaScript sem framework nem build; Supabase (Auth + Postgres + PostGIS); Leaflet + OSM. A base de locais vem de importação do OpenStreetMap via Overpass, curadoria manual e crowdsourcing moderado (`temp/sportlocal-plan.md:12-16`).

**5.3 O que nos torna diferentes?**

> `[H]` Todo mundo para na recomendação. **O Sportify continua até o endereço, o horário e as pessoas.** A base de locais das 4 cidades é própria — não é busca no Google Maps embutida.

**5.4 Para quem estamos aqui?**

> `[H]` Para quem quer voltar a se exercitar na Grande Vitória e já provou que "força de vontade" não é o que faltava. Para quem organiza grupos e precisa de gente nova chegando, a mensagem é outra: **aqui chega quem já foi filtrado para o seu esporte.**

**5.5 O que mais valorizamos?** — **exatamente 3, ranqueados.**

1. **Concreto.** Toda tela termina em algo que se pode fazer no fim de semana: um nome, um endereço, um horário. Nada de "experimente atividades ao ar livre". **Este é o filtro de decisão:** se um texto, uma seção ou uma feature não termina em algo específico, ela não entra.
2. **Sem julgamento.** O tom nunca cobra, nunca culpa, nunca usa "sem desculpas". O usuário já se culpou o suficiente — foi por isso que ele parou.
3. **Local.** Grande Vitória, com nome de bairro e de praça. A limitação geográfica é tratada como profundidade, não como desculpa.

> **Sacrifício explícito:** ao escolher *concreto* como nº1, a marca abre mão de aspiração e transformação — o território que a categoria inteira ocupa. Sem imagem de pôr do sol, sem "sua melhor versão". Isso torna a marca menos épica e mais útil, e é uma escolha, não um descuido.

**5.6 Qual é a personalidade?**

| | ←— | | | —→ | |
|---|---|---|---|---|---|
| Amigo | ● | ○ | ○ | ○ | Autoridade |
| Jovem e inovador | ○ | ● | ○ | ○ | Maduro e clássico |
| Brincalhão | ○ | ● | ○ | ○ | Sério |
| Apelo amplo | ● | ○ | ○ | ○ | Elite |

- **Amigo (extremo):** o produto já faz isso — pergunta o nome antes de qualquer coisa (`views/index.html:74`) e conversa entre as perguntas do quiz (*"Boa, já entendi seu estilo 👀"*, `models/sports-data.js:542`) `[F]`. Autoridade seria contraproducente com quem já se sente julgado.
- **Jovem, mas não gritado:** o visual é dark com verde-limão de alto contraste `[F]`. Inovador demais no texto colidiria com o valor nº1 (concreto).
- **Levemente brincalhão:** emoji e leveza sim; piada sobre o corpo de ninguém, nunca.
- **Apelo amplo (extremo):** a tese do produto é que **todo mundo tem um esporte**. Qualquer sinal de elite atlética destrói isso — e é o erro que a categoria comete por padrão.

**Tom de voz — o que é e o que não é:**

| A marca soa | A marca nunca soa |
|---|---|
| Como um amigo que já pesquisou por você e chega com três opções concretas | Como personal trainer motivacional ("sem desculpas", "no pain no gain") |
| Específica: nome do lugar, dia da semana, quanto custa | Vaga e aspiracional ("descubra seu potencial") |
| Honesta sobre o que ainda não tem ("ainda não mapeamos Guarapari") | Vendendo cobertura ou comunidade que não existe |
| Leve, com humor sobre a situação | Com humor sobre o corpo, o peso ou o preparo de alguém |

> **Teste dos opostos aplicado:** "confiável" e "acolhedor" foram descartados — os opostos são absurdos, ninguém escolheria. Os quatro adjetivos que ficaram — **amigo, jovem, brincalhão, amplo** — têm opostos que marcas reais escolhem de verdade (autoridade, clássico, sério, elite): uma marca de performance escolheria os quatro opostos sem hesitar. Passa.

**5.7 A ambição.** Onde a marca quer estar em 5 e em 10 anos.

> `[LACUNA]` — não há visão de longo prazo escrita. `temp/sportlocal-plan.md:445-458` lista possibilidades pós-MVP (API pública, dashboards, marketplace, sistema de reputação, "plataforma de inteligência esportiva"), mas são opções técnicas em aberto, não uma ambição escolhida. → Pergunta 8 do §11.

---

# §6 — O POSICIONAMENTO

**6.1 Categoria.** Em que mercado o cliente vai te enquadrar?

> `[H]` **Por padrão, ele enquadra em "app de fitness"** — e isso é ruim: dispara comparação com Wellhub e Strava, expectativa de assinatura mensal e de features de treino que o produto não tem.
>
> A categoria a reivindicar é outra: **guia de descoberta esportiva local.** Mais perto de um guia de cidade do que de um app de treino. Isso reposiciona a limitação geográfica de defeito para característica — ninguém espera que um guia de Vitória cubra o Brasil.

**6.2 Atributos únicos.** Incluindo o que parece negativo.

`[F]` salvo indicação:

- Quiz de 10 perguntas mapeando **20 esportes** com pontuação ponderada e ranking (`models/sports-data.js`).
- **20 fichas editoriais completas** — descrição, benefícios, dado concreto, "como começar" prático, onde praticar, grupos, e três eixos (dificuldade/social/intensidade). Isto é conteúdo real e é subaproveitado: hoje só aparece depois do quiz.
- **Base geoespacial própria** em Postgres + PostGIS, com busca por raio (1–15 km) via RPC `get_nearby_locations` (`controllers/NearbyController.js:62-84`).
- Origem dos dados **auditável**: OpenStreetMap/Overpass + curadoria + crowdsourcing moderado, com tabela de cobertura por cidade e esporte (`sports_city_coverage`).
- Mapa próprio com Leaflet + OSM, sem custo de API e sem depender do Google (`docs/nearby-map-plan.md`).
- Camada social completa: grupos por esporte/nível/cidade, chat com mensagens fixadas, menções, mute, e **eventos com confirmação de presença**.
- Cadastro por CEP com validação de cidade e fallback manual (`temp/bettercep-ux.md`).
- **Atributo negativo, e o mais importante da lista: 4 cidades apenas.** Não escondê-lo — usá-lo. Um produto que sabe onde é a pelada em Cobilândia é mais crível que um que promete cobertura nacional.
- **Segundo atributo negativo:** roda no navegador, sem app nas lojas. Fricção zero de instalação `[H]` — mas também sem ícone na tela inicial e sem push. Vender como leveza.

**6.3 Valor, com prova.**

| Benefício | Prova (dado, caso, terceiro, demonstração) |
|---|---|
| Você descobre um esporte que faz sentido pra você, não o que sobrou | `[F]` **Demonstração** — o próprio quiz é a prova, e é gratuita e imediata. É o ativo mais forte que a página tem: dá pra provar em 3 minutos em vez de argumentar. |
| Você não sai com uma ideia, sai com um lugar | `[F]` **Parcial** — a mecânica existe e funciona (mapa + raio + endereço), mas a base está rasa: `docs/futebol-import.md` documenta **7 campos de futebol** nas 4 cidades. Demonstrável para futebol; frágil para os outros 19 esportes. |
| Você não vai sozinho | `[LACUNA]` — **a infraestrutura existe, os usuários não.** `controllers/CommunityController.js:18-54` mostra 5 grupos **mock hardcoded** ("Iniciantes Unidos", "Treino da Manhã"…). Não há prova de comunidade ativa. |
| Cada esporte tem um plano de primeiros passos | `[F]` 20 fichas com campo `howToStart` prático e verificável (ex.: método corrida/caminhada em 8 semanas; "On-Ramp" de 2-4 semanas no CrossFit). Prova por demonstração, disponível hoje. |

**6.4 O discriminador.** Uma frase.

> **É o único que não te deixa na recomendação: ele termina em um endereço perto de você e em um grupo com horário.**

Não é qualidade, confiança, atendimento nem experiência. É verificável — ou o produto entrega o endereço, ou não entrega — e é exatamente o que as 5 alternativas do §3.1 não fazem. É também uma promessa que **cobra**: só é verdade onde há cobertura (§7.5, §9.4).

**6.5 Declaração de onliness.**

> "Somos o **único guia de descoberta esportiva** que **liga um teste de perfil a uma base própria de locais e grupos, ruas e horários incluídos**, para **quem já tentou academia e parou** na **Grande Vitória** que quer **voltar a se mexer sem saber por onde começar**, numa era em que **todo app de exercício assume que você já escolheu o seu esporte**."

**6.6 Se você só pudesse comunicar um benefício.** *(Vira a headline.)*

> **Sair sabendo o nome do esporte, o endereço perto de casa e o horário — não só uma recomendação.**
>
> Isto **substitui** a headline atual (*"Descubra seu esporte ideal"*, `views/index.html:38-42`), que comunica apenas a metade genérica e coloca o produto na prateleira dos quizzes.

---

# §7 — A MENSAGEM

**7.1 Hierarquia de mensagem.** *(Wynter — a ordem é obrigatória.)*

| Camada | Pergunta que o visitante faz | O que a página responde |
|---|---|---|
| **1. Clareza** | *O que é isso?* | Um teste rápido que diz qual esporte combina com você **e onde praticar perto de casa, na Grande Vitória**. |
| **2. Relevância** | *Isso é pra mim?* | É pra quem já tentou academia e parou, e mora em Vitória, Vila Velha, Cariacica ou Serra. **A cidade tem que aparecer acima da dobra** — é o filtro que a página não faz hoje e o problema nº2 do §2.4. |
| **3. Valor** | *Eu quero isso?* | 3 minutos, sem instalar nada, sem cartão — e no fim tem lugar, horário e gente. |
| **4. Diferenciação** | *Por que você e não o outro?* | Outros te dão uma ideia. Este te dá um endereço. |

**7.2 A mensagem única.**

> **Você não falhou por falta de disciplina — você tentou o exercício errado, e existe um certo a poucos quilômetros da sua casa.**

**7.3 O que o visitante precisa acreditar antes de converter.**

1. **"O problema não fui eu."** Sem isso, nada mais entra — ele já concluiu que é preguiçoso e vai reler a página inteira por esse filtro. → Seção do problema (PUSH), logo abaixo do hero.
2. **"Esse teste sabe alguma coisa sobre mim."** → Mostrar os eixos reais que o quiz usa (rotina, energia, ambiente, sociabilidade, objetivo) e uma pergunta de verdade como amostra. Prova por transparência do mecanismo, não por autoridade.
3. **"Tem coisa perto de mim."** → Mapa real com locais reais e nome de bairro, acima da dobra secundária. Se a cobertura for baixa naquele esporte, dizer.
4. **"Vou ser aceito lá."** → Prova de acolhimento a iniciante: eixo de dificuldade visível por esporte, grupos marcados como "Iniciante"/"Todos os níveis", `howToStart` de cada ficha.
5. **"Isso não vai me custar nada agora."** → Explicitar: grátis, sem cartão, sem instalar. **Pendente da resposta ao §2.2.**

**7.4 Objeções → respostas.**

| Objeção | Como a página responde | Em que seção |
|---|---|---|
| "Tem alguma coisa perto de mim?" | Mapa real das 4 cidades com locais já mapeados, e **contagem honesta por cidade**. Onde a cobertura é baixa, dizer e oferecer avisar quando melhorar. | Seção "Onde você vai praticar" (§8.5 #5) |
| "Vou ser o pior lá" | Eixo de dificuldade por esporte + grupos "Iniciante" e "Todos os níveis" + `howToStart` de cada esporte. Mostrar que **começar do zero é o caso padrão**, não a exceção. | Seção "Você não vai sozinho" (§8.5 #6) e FAQ |
| "Um quiz de 10 perguntas acerta?" | Abrir o mecanismo: mostrar o que é medido e uma pergunta real. **Não chamar de ciência nem de IA** (§7.6). Enquadrar como curadoria transparente. | Seção "Como funciona" (§8.5 #4) |
| "É pago?" | `[LACUNA]` — pendente do §2.2. Se for grátis, dizer no hero, é um argumento forte contra a alternativa nº2 (academia paga). | Hero + FAQ |
| "Por que meu endereço?" | Uma frase: serve só para calcular distância até os locais; não é publicado nem compartilhado. | FAQ + no próprio formulário |
| "Moro fora do ES" | Dizer cedo, com respeito, e oferecer o quiz mesmo assim + aviso quando a cidade dele entrar. **Converte tráfego perdido em lista de espera.** | Acima da dobra + FAQ |

**7.5 Provas disponíveis.** Inventário do que existe **de verdade**.

**Existe hoje** `[F]`:
- O **quiz funcionando** — a prova mais forte, porque é demonstração e não afirmação.
- **20 fichas de esporte** com conteúdo editorial real, incluindo dados verificáveis (ex.: *"um jogador de futebol corre 10-12 km por jogo"*).
- **7 locais de futebol reais**, com nome, bairro e coordenadas nas 4 cidades (`docs/futebol-import.md`).
- **Busca por raio funcionando** sobre PostGIS, com mapa.
- Arquitetura de dados de comunidade completa (grupos, chat, eventos, presença).

**Não existe** `[LACUNA]` — e esta é a lista mais acionável do briefing:
- ❌ **Nenhum depoimento, nenhuma review, nenhuma citação de usuário.**
- ❌ **Nenhum número de uso** — sem usuários cadastrados, quizzes feitos ou grupos ativos. Não há analytics no código.
- ❌ **Nenhum caso** de "fulano descobriu o esporte X e hoje pratica no lugar Y". **Um único caso real, com nome e foto, vale mais que toda a seção de benefícios.**
- ❌ **Cobertura de locais para 19 dos 20 esportes.** Só futebol está documentado. `controllers/NearbyController.js:64-65` traz o comentário `TEMP DEMO FALLBACK` — CrossFit devolve resultados de musculação porque não há dado próprio.
- ❌ **Comunidade real** — os grupos exibidos são mock hardcoded.
- ❌ Certificação, validação por profissional de educação física, imprensa, parceria.

> ⚠️ **Leitura obrigatória deste campo:** a página **não pode prometer o que o §6.4 diz** enquanto a base cobrir 1 esporte de 20. Ou a cobertura sobe antes do lançamento (mínimo viável `[H]`: 3 esportes populares × 4 cidades, ~10 locais cada), ou a página se limita honestamente ao que existe — o que também é uma estratégia legítima e mais defensável: **lançar como "o guia de onde jogar futebol na Grande Vitória"** e expandir. → Pergunta 4 do §11.

**7.6 O que NÃO dizer.**

- ❌ **"A ciência faz o trabalho"** / "algoritmo inteligente" / "IA". `calculateMatch()` é soma ponderada (`models/sports-data.js:726-744`). Está na página hoje e precisa sair. Dizer, em vez disso: *"a gente cruzou suas respostas com o perfil de 20 esportes"* — verdadeiro, verificável e igualmente convincente.
- ❌ Qualquer alegação de saúde, emagrecimento, cura ou tratamento. O produto não tem responsável técnico e a área é regulada.
- ❌ Números de usuários, grupos ou locais que a base não sustenta. Se não houver número, use demonstração.
- ❌ "Todos os esportes" / "todos os locais" — são 20 esportes e uma base parcial.
- ❌ Comparação nominal com Wellhub ou Strava. Categorias diferentes (§6.1) e a comparação empresta autoridade a eles.
- ❌ Promessa implícita de comunidade ativa enquanto os grupos forem mock. **É o risco reputacional nº1:** a pessoa entra no grupo, encontra o vazio, e não volta.
- ❌ Prometer cobertura fora das 4 cidades, inclusive por omissão.

---

# §8 — A PÁGINA

**8.1 Qual é a única tarefa desta página?**

> **Fazer a pessoa começar o quiz.**
>
> Nada mais. Não é explicar a arquitetura, não é recrutar organizadores de grupo, não é cadastrar. O quiz é gratuito, leva 3 minutos e é a melhor demonstração que o produto tem — a página só precisa entregar a pessoa até ele acreditando que vale os 3 minutos.
>
> ⚠️ Se também for preciso servir o avaliador acadêmico (§4.2), **isso é uma segunda página** (`/sobre` ou `/como-funciona`), não uma segunda seção. Duas tarefas na mesma página fazem as duas piores.

**8.2 A ação desejada.** A palavra exata no botão.

> **"Descobrir meu esporte"** — já é o texto atual (`views/index.html:90`) `[F]`. Manter: é primeira pessoa, é específico, é verbo de descoberta e não de compromisso. Não trocar por "Começar", "Comece agora" ou "Vamos lá".

**8.3 CTA de transição** — para quem não está pronto.

> **"Ver os 20 esportes"** → leva à lista de fichas, sem quiz e sem cadastro.
>
> Isto resolve dois problemas de uma vez: dá saída a quem não quer responder nada agora, e **coloca em uso o melhor conteúdo do produto**, que hoje fica trancado atrás do quiz. Também é a única porta útil para quem mora fora do ES.

**8.4 De onde vem o tráfego e qual promessa foi feita.**

> `[H]` Hoje: indicação direta e redes do autor. Sem mídia paga, sem SEO configurado, sem pixel no código `[F]`.
>
> A promessa que traz a pessoa, na indicação, é *"faz um teste que diz seu esporte"* — o hero precisa cumprir isso **e** entregar o excedente (local + grupo) na mesma tela, senão o produto continua sendo lembrado como quiz. → Pergunta 6 do §11.

**8.5 Estrutura proposta, seção a seção.**

Ordem derivada das 4 forças do §4.5, na sequência em que a cabeça do visitante as processa: **entender → se reconhecer → acreditar → ver que existe perto → ver que é acolhido → decidir.**

| # | Seção | O que ela diz | De onde vem |
|---|---|---|---|
| 1 | **Hero — headline** | *"Descubra seu esporte. E onde praticar ele perto de casa."* — a segunda frase é o que diferencia; sem ela é mais um quiz. | §6.6 + §4.6 (problem aware) |
| 2 | **Hero — subheadline** | 10 perguntas, 3 minutos, 20 esportes mapeados na Grande Vitória. Sem instalar nada. **A cidade aparece aqui** — é o filtro do §7.1 camada 2. | §6.3 + §7.1 |
| 3 | **Hero — CTA + entrada de nome** | Campo de nome + "Descobrir meu esporte". Manter como está: pedir o nome é micro-compromisso e já personaliza o quiz. | §8.2 (já implementado) |
| 4 | **O problema (PUSH)** | *"Você não parou por falta de disciplina."* Reenquadra a matrícula abandonada como escolha errada de exercício, não como falha de caráter. É a crença nº1 do §7.3 e a seção mais importante da página. | §4.5 PUSH + §7.2 |
| 5 | **Como funciona — o mecanismo** | Os 3 passos reais: responde → recebe o ranking → vê locais e grupos. Mostrar **uma pergunta verdadeira do quiz** e os eixos medidos (energia, ambiente, sociabilidade, rotina, objetivo). Transparência no lugar de autoridade. | §3.3 (estágio 3: o mecanismo é a headline) + §4.7 obj. 3 |
| 6 | **Onde você vai praticar (PULL + objeção nº1)** | Mapa real com locais reais e nome de bairro. Cobertura declarada com honestidade por cidade e esporte. **Esta seção é o discriminador do §6.4 — sem ela a página é um quiz.** | §6.4 + §7.4 + §7.5 |
| 7 | **Você não vai sozinho (ANXIETY)** | Grupos por nível, com "Iniciante" e "Todos os níveis" em destaque. O eixo de dificuldade de cada esporte. Responde diretamente ao "vou ser o pior lá". ⚠️ **Só entra se houver grupo real** — ver §7.6. | §4.5 ANXIETY + §4.7 obj. 2 |
| 8 | **Os 20 esportes** | Grade das fichas, com os eixos dificuldade/social/intensidade visíveis. Prova de profundidade e porta de entrada para o CTA de transição. | §6.2 + §8.3 |
| 9 | **FAQ (ANXIETY + HABIT)** | Preço · privacidade do endereço · cidades atendidas · precisa de equipamento? · e se eu não gostar do resultado? · como entro num grupo? | §4.7 + §7.4 |
| 10 | **CTA repetido + saída honesta** | "Descobrir meu esporte" + linha para quem mora fora: *"Ainda não mapeamos sua cidade — faça o teste mesmo assim e te avisamos quando chegarmos."* | §8.2 + §4.3 |

> **Seção deliberadamente ausente:** depoimentos e números de comunidade. Não existem (§7.5) e fabricá-los custaria mais do que rende. Quando o primeiro caso real aparecer, ele entra **entre a 6 e a 7** — que é onde a dúvida está mais quente.

**8.6 O que já existe.** Site atual: `views/index.html` (125 linhas).

**O que funciona e deve ser mantido** `[F]`:
- Identidade visual forte e coerente — dark `#080B0E` com verde-limão `#C6FF00`, Bebas Neue + Plus Jakarta Sans. É distintiva e não parece template.
- Pedir o nome antes do quiz — micro-compromisso e personalização.
- O CTA "Descobrir meu esporte".
- O ticker de esportes: comunica variedade sem texto, em meio segundo.
- Meta description já articula os três pilares: *"Quiz de personalidade + match com esporte + comunidade"* — a página deveria dizer o mesmo **em voz alta**, e não só no `<head>`.

**O que não funciona:**
- A página é **só hero**. Não há problema, mecanismo, prova, objeção ou segunda leitura — insuficiente para tráfego problem aware (§4.6).
- **A promessa para debaixo do valor:** vende o quiz e esconde o local e o grupo, que são o discriminador.
- **Nenhuma menção de cidade.** Causa direta do problema nº2 do §2.4.
- *"deixamos a ciência fazer o trabalho"* — não sustentável (§3.4, §7.6).
- ⚠️ **Conflito numérico:** a barra de stats declara **"14 esportes mapeados"** (`views/index.html:104`), mas `models/sports-data.js` contém **20**. Um dos dois está errado e o número aparece na página. Ver §11.
- Marca escrita como **"SPORTFY"** no logo e no `<title>`, e **"Sportify"** no README. Precisa de decisão antes de qualquer copy.

**8.7 Referências visuais.**

> `[LACUNA]` — não há moodboard, benchmark visual ou referência citada em nenhum arquivo. A identidade atual foi construída sem referência documentada.
>
> Este campo **não deve ser preenchido por IA**: referência visual é escolha de quem aprova, e um palpite meu aqui viraria briefing falso. → Pergunta 9 do §11, com o formato correto de resposta (o quê especificamente, e o que não copiar).

**8.8 Restrições visuais e técnicas.**

`[F]` — tudo extraído do código:

| Item | Valor |
|---|---|
| Fundo / superfície | `#080B0E` / `#0F1317` — dark mode nativo, sem tema claro |
| Acento | `#C6FF00` (verde-limão), com variantes `dim` e `glow` |
| Texto | `#F2F4F6` |
| Tipografia | **Bebas Neue** (display) + **Plus Jakarta Sans** (corpo) |
| Raios | 10 / 16 / 24 px |
| Pins do mapa | usuário `#B7EC02`, locais `rgba(183,236,2,.5)` (`docs/nearby-map-plan.md:213-216`) |
| Stack | HTML/CSS/JS puro, **sem build step**, sem framework |
| Backend | Supabase — Auth + Postgres + PostGIS |
| Mapas | Leaflet 1.9.4 + OpenStreetMap (sem custo de API) |
| CDNs externas | supabase-js, unpkg (Leaflet) |
| Idioma | pt-BR (`<html lang="pt-BR">`) |
| Mobile | `viewport` configurado, `theme-color` definido — **prioridade mobile** `[H]` |
| Sem manual de marca | `[LACUNA]` — os tokens do CSS são a única fonte de verdade |
| LGPD | `[LACUNA]` — **não há política de privacidade, termos de uso nem aviso de cookies**, e o produto coleta e-mail, nome, idade e **endereço completo**. É pendência legal, não estética. |
| Acessibilidade | `[LACUNA]` — não auditada. Verde-limão sobre quase-preto tende a passar em contraste; o inverso (texto escuro sobre verde) precisa ser verificado. |
| Analytics / pixel | **Nenhum** `[F]` — sem isso, o §2.5 não é mensurável. |

---

# §9 — ESCOPO, PRAZO E DECISÃO

**9.1 Entregáveis.**

> `[H]` — proposto a partir do objetivo declarado ("estruturar o conteúdo e a arquitetura da informação"), não acordado:
> 1. Este briefing preenchido e aprovado.
> 2. Arquitetura de informação da página de produto — o §8.5 validado, com hierarquia e ordem final.
> 3. Copy completa por seção — headline, subheadline, corpo, microcopy e CTAs.
> 4. Conteúdo do FAQ (§7.4).
> 5. Especificação do que precisa ser produzido antes do lançamento: dados de cobertura, primeiro caso real, política de privacidade.
>
> `[LACUNA]` — inclui design e implementação? Ver Pergunta 7 do §11.

**9.2 O que este projeto NÃO inclui.**

`[H]` — proposto como escopo explícito:

> - Redesenho da identidade visual — a marca visual existe e fica (§8.8).
> - Redesenho das telas internas do app (quiz, resultado, nearby, comunidade).
> - Produção de conteúdo de dados: importar locais, curar a base, criar grupos reais.
> - Definição do modelo de negócio (§2.2) — é insumo do cliente, não entregável.
> - Pesquisa com usuário (§4.8) — deve acontecer, mas é projeto próprio.
> - Redação jurídica de política de privacidade e termos.
> - SEO técnico, mídia paga, e-mail marketing.
> - Tradução ou versão internacional.

**9.3 Premissas.** O que estou assumindo e que, se for falso, muda o projeto.

1. **A cobertura de locais vai crescer antes do lançamento.** Se não crescer, o §6.4 cai e a página precisa de outro discriminador — provavelmente virar "o guia de futebol da Grande Vitória" (§7.5).
2. **O produto é gratuito no lançamento.** Se houver preço, mudam o hero, o CTA, o FAQ e a força HABIT.
3. **A restrição às 4 cidades continua no lançamento.** Se a expansão for iminente, a estratégia de filtro geográfico muda de "afastar" para "lista de espera".
4. **A tarefa da página é converter usuário**, não apresentar o projeto a um avaliador acadêmico. Se for o segundo, o §8 inteiro muda.
5. **Os grupos exibidos hoje são placeholder e serão substituídos por reais.** Se forem para o ar como estão, a seção 7 do §8.5 sai da página.

**9.4 Riscos identificados.**

| Risco | Impacto | Mitigação |
|---|---|---|
| **Cobertura rasa (19 de 20 esportes sem dados)** | 🔴 Alto — a promessa central falha na primeira tentativa do usuário. Pior que não prometer. | Limitar a promessa aos esportes com cobertura real, ou adiar o lançamento até 3 esportes × 4 cidades |
| **Comunidade vazia com grupos mock** | 🔴 Alto — quebra de confiança irrecuperável no ponto de maior expectativa | Não publicar a seção de comunidade sem grupo real com pelo menos uma conversa |
| **Nenhuma prova social** | 🟡 Médio — a página depende inteiramente de demonstração | Priorizar 1 caso real com nome e foto; é o item de maior retorno do §7.5 |
| **Ausência de política de privacidade coletando endereço** | 🔴 Alto — exposição legal (LGPD), não só de imagem | Publicar antes de qualquer tráfego |
| **Sem analytics** | 🟡 Médio — impossível saber se a página funcionou (§2.5) | Instalar antes do lançamento; sem isso o projeto não tem critério de sucesso |
| **Modelo de receita indefinido** | 🟡 Médio — o CTA e o FAQ ficam ambíguos | Decidir antes da copy (Pergunta 1) |
| **Marca com três grafias** | 🟢 Baixo, mas trivial de resolver | Decidir hoje; afeta domínio, logo, `<title>` e toda a copy |

**9.5 Quem fornece o quê.**

| Item | Quem |
|---|---|
| Decisões de posicionamento, modelo e escopo | Cliente/responsável `[LACUNA]` |
| Dados de cobertura por cidade e esporte | Cliente — vem de `sports_city_coverage` |
| Entrevistas com usuário (§4.8) | Cliente `[LACUNA]` |
| Caso real / depoimento | Cliente `[LACUNA]` |
| Política de privacidade e termos | Cliente / apoio jurídico `[LACUNA]` |
| Arquitetura de informação e copy | Este projeto |
| Assets visuais existentes | Já no repositório |

**9.6 Processo de decisão.**

> `[LACUNA]` — sem aprovador nomeado, sem número de rodadas, sem prazo de retorno acordado. `git log` mostra um único autor `[F]`, o que sugere que quem executa também aprova `[H]`. → Pergunta 10 do §11.

---

# §10 — AUTOVERIFICAÇÃO

| # | Teste | Resultado |
|---|---|---|
| 1 | **Teste dos 5 segundos** | ✅ **Passa.** §2.1 + §6.6 dizem o que é (teste que indica esporte e mostra onde praticar) e para quem (Grande Vitória, quem quer voltar a se exercitar). Sem jargão, sem categoria inventada. |
| 2 | **Teste do "porque"** | ⚠️ **Passa parcialmente.** Dois dos quatro benefícios do §6.3 têm prova por demonstração (o quiz, as fichas). Um tem prova frágil (locais: 7 campos de futebol). Um **não tem prova nenhuma** (comunidade — grupos mock). Está declarado, não maquiado. |
| 3 | **Teste dos opostos** | ✅ **Passa.** Amigo/autoridade, jovem/clássico, brincalhão/sério, amplo/elite — todos os opostos são escolhas que marcas reais fazem. "Confiável" e "acolhedor" foram descartados por falharem neste teste. |
| 4 | **Teste do discriminador** | ✅ **Passa.** §6.4 não é qualidade, confiança, atendimento nem inovação. É verificável e binário: ou termina em endereço, ou não. |
| 5 | **Teste do concorrente** | ✅ **Passa.** Colado na home do Wellhub ou do Strava, o §6.5 fica **falso** — nenhum dos dois liga teste de perfil a base própria de locais, e nenhum é da Grande Vitória. |
| 6 | **Teste da sofisticação** | ⚠️ **Inconclusivo, por honestidade.** A escolha do estágio 3 (liderar pelo mecanismo) está justificada por raciocínio, mas o §3.2 está em `[LACUNA]` — **não li as headlines literais dos concorrentes**. É a validação mais barata pendente (Pergunta 5). |
| 7 | **Teste do reconhecimento** | ✅ **Passa.** O par `#080B0E` + `#C6FF00` com Bebas Neue é reconhecível em meio segundo e já está implementado. É o ativo de marca mais maduro do projeto — mais maduro que a estratégia verbal. |
| 8 | **Teste do alcance** | ⚠️ **Passa com ressalva.** O recorte é estreito o bastante para ser útil (comportamento + geografia). Se é amplo o bastante para ser negócio depende do §2.2, que está em `[LACUNA]`. Como projeto de validação, o recorte está correto. |
| 9 | **Teste da linguagem** | ❌ **Falha.** §4.8 está inteiramente em `[LACUNA]`. Não há uma frase de usuário real no material. Toda linguagem de dor neste briefing é hipótese minha. **É a maior fraqueza do documento** e a primeira coisa a corrigir. |
| 10 | **Teste da fricção vs. ansiedade** | ✅ **Passa.** O §4.5 separa explicitamente: **fricção** = 10 perguntas + conta + CEP + número (resolve-se removendo passos); **ansiedade** = "vou ser o pior lá" (resolve-se com prova e copy). E aponta um problema de fricção que a página não conserta: pedir endereço antes de entregar valor. |
| 11 | **Teste do sacrifício** | ✅ **Passa.** O briefing decide **não** falar de transformação e aspiração (§5.5), **não** atender quem já tem esporte definido nem quem mora fora do ES (§4.3), **não** chamar o quiz de ciência ou IA (§7.6), **não** recrutar organizadores de grupo nesta página (§8.1), e **não** publicar depoimentos e seção de comunidade enquanto não existirem (§8.5). |
| 12 | **Teste da coerência** | ⚠️ **Um conflito real, não resolvível por mim.** O produto pode ser lido como **ferramenta de descoberta** (o quiz é o produto; a comunidade é bônus) ou como **rede social esportiva local** (a comunidade é o produto; o quiz é onboarding). O código sustenta os dois — `ChatController.js` tem 1.151 linhas, mais que qualquer outro controller, o que sugere que a energia recente foi para a comunidade. **Recomendo o primeiro:** descoberta é onde está o discriminador defensável e a única promessa que o produto cumpre hoje sozinho; rede social exige massa crítica que não existe. Registrado no §11. |

**Contagem de selos:** `[F]` **~28** · `[H]` **~34** · `[LACUNA]` **~22**

> Leitura da contagem: os fatos concentram-se no **produto** (o que está construído está bem documentado pelo código). As hipóteses concentram-se no **usuário e no posicionamento**. As lacunas concentram-se em **negócio, prova e validação**. Isto é o perfil típico de um MVP construído antes de a estratégia ser escrita — não é um defeito do briefing, é o retrato do estágio.

---

# §11 — LACUNAS E PERGUNTAS PARA O CLIENTE

**Pronto para enviar. Ranqueado por impacto no projeto.**

| # | Pergunta | O que ela destrava | Campo |
|---|---|---|---|
| 1 | **Como o Sportify pretende se sustentar — e o que já foi decidido sobre isso?** Se a resposta hoje é "ainda não sei", isso também é resposta e muda o CTA. | Define o CTA, o FAQ, se o hero diz "grátis", e se a força HABIT tem argumento de custo | §2.2, §8.2 |
| 2 | **Me conta a última vez que alguém usou o Sportify na sua frente: o que essa pessoa fez, onde travou, o que ela falou em voz alta?** | O único dado de comportamento real disponível hoje. Valida ou destrói o funil hipotético do §2.4 | §2.4, §4.4 |
| 3 | **Das pessoas com quem você já conversou sobre o produto, quem tinha se matriculado em academia e parado? O que elas disseram, com as palavras delas, sobre por que pararam?** Se não houve essa conversa, é o próximo passo — 5 pessoas, 20 minutos. | Preenche o §4.8, que está inteiramente vazio e é a origem de toda a copy. **Falha do teste 9 do §10.** | §4.8, §4.1 |
| 4 | **Quantos locais reais existem hoje na base, por esporte e por cidade?** (a query sai de `sports_city_coverage`.) E qual é o plano realista de importação até o lançamento? | Decide se o §6.4 se sustenta ou se o produto lança como guia de futebol e expande | §7.5, §9.3, §9.4 |
| 5 | **Quando você mostrou o Sportify para alguém, com o que a pessoa comparou espontaneamente?** ("ah, é tipo o Strava?", "tipo aquele teste do Instagram?") | Revela a categoria mental real do §6.1 e valida o estágio de sofisticação do §3.3 — **teste 6 do §10** | §3.2, §6.1 |
| 6 | **Como as pessoas chegaram até o produto até agora, uma a uma?** E o que você disse a elas para explicar o que era? | A frase que você usa espontaneamente para explicar costuma ser a melhor headline que existe | §8.4, §7.2 |
| 7 | **O que exatamente você precisa receber no fim deste projeto** — só a estrutura e a copy, ou também design e a página implementada? | Fecha o §9.1 e o §9.2, e é a exclusão que mais previne conflito | §9.1, §9.2 |
| 8 | **Se este projeto der certo, o que acontece em seguida?** Mais cidades, mais esportes, virar produto de verdade, ou encerrar na entrega? | Define a ambição do §5.7 e quanto a página deve investir em capturar quem está fora da cobertura | §5.7, §9.3 |
| 9 | **Me mostra 3 sites ou apps que você abriria com prazer** — e, em cada um, o que especificamente te agrada (a tipografia? o ritmo? o jeito de escrever?) e o que você não copiaria. | Preenche o §8.7, que não pode ser preenchido por IA | §8.7 |
| 10 | **Quem aprova a copy, quantas rodadas de revisão existem, e qual é a data limite real?** | Fecha o §9.6 e o §2.6 — sem isso o projeto não tem calendário | §9.6, §1, §2.6 |

**Conflitos encontrados no material** (precisam de decisão humana):

> **1. O nome tem três grafias.** `Sportify` no README, `Sportfy` no `<title>`, no logo da nav e no cabeçalho de `sports-data.js`. Afeta domínio, logo, meta tags e cada linha de copy. **Decidir antes de escrever qualquer texto.** Recomendo `Sportify` — é a grafia do repositório, é a leitura natural em português e a construção *sport + -ify* é reconhecível.
>
> **2. O número de esportes está errado em algum lugar.** A landing exibe **"14 Esportes mapeados"** (`views/index.html:104`); `models/sports-data.js` contém **20** fichas completas. `temp/sportlocal-plan.md:12` diz "19–20 categorias". O número está visível na página. Recomendo **20**, que é o que o código entrega.
>
> **3. Descoberta ou comunidade?** — o conflito estratégico de fato (teste 12 do §10). O quiz + as fichas dizem "ferramenta de descoberta"; os grupos, o chat, os eventos e as menções dizem "rede social esportiva local". O `ChatController.js` é o maior arquivo do projeto, o que indica para onde a energia recente foi. **Não faço a média. Recomendo descoberta**, por três razões: é onde está o discriminador que sobrevive ao teste do concorrente; é a única promessa que o produto cumpre sem massa crítica de usuários; e a comunidade continua sendo o final do funil — só não é a promessa da porta de entrada.
>
> **4. O CrossFit devolve resultados de musculação.** `controllers/NearbyController.js:64-65`, comentado como `TEMP DEMO FALLBACK`. É aceitável em demo e **inaceitável em página pública** — se um usuário faz match com CrossFit e recebe academias, a promessa do §6.4 quebra na primeira tentativa.

**O que só se resolve falando com cliente real** (não com o cliente-contratante):

> - **A linguagem literal da dor** (§4.8). Nenhuma frase deste briefing veio de um usuário. Toda a seção "O problema" da página depende disso — e é a seção mais importante do §8.5.
> - **A verdadeira ordem das objeções** (§4.7). Eu ranqueei cobertura em primeiro e medo social em segundo. Pode ser o inverso — e a ordem determina a ordem das seções.
> - **Se o reenquadramento funciona.** A tese central do §7.2 é que a pessoa se culpa pela disciplina e se alivia ao ouvir "foi o exercício errado". Se ela discordar — se ela de fato acreditar que o problema é ela — a mensagem inteira precisa mudar de eixo.
> - **Qual é o momento real do gatilho** (§4.4). Reconstruí um percurso plausível. Percursos plausíveis erram na etapa que mais importa: a que transforma busca passiva em ação.
> - **Se o quiz é percebido como brincadeira ou como método.** Determina quanto espaço a seção "Como funciona" precisa ocupar — ou se o mecanismo precisa ir para o hero.

---

## Como ler este resultado

As ligações que sustentam o documento:

- §3.3 (estágio 3 → liderar pelo mecanismo) **decide** que a headline do §8.5 fala de local, não só de descoberta
- §4.6 (problem aware) **decide** que a página é longa e nomeia a dor antes de oferecer a solução
- §4.5 (as 4 forças) **é** literalmente o esqueleto de seções do §8.5
- §4.7 (objeções) **aparece** no §7.4 e tem seção própria no §8.5 (seções 6, 7 e 9)
- §6.6 (o único benefício) **é** a headline da seção 1
- §7.5 (provas) **revela** o achado central deste briefing

**O achado central:** o §7.5 está majoritariamente em `[LACUNA]`, e o §10 falhou no teste 9. Nos termos do próprio molde, isso significa que **o problema hoje não é a página — é que não existe prova para sustentar a promessa que o produto já sabe cumprir**. O Sportify tem um mecanismo real, defensável e bem construído; o que ele não tem é cobertura de dados, comunidade viva e uma única frase de usuário real.

Escrever a página antes de resolver isso produz um texto bonito que a primeira tentativa do usuário desmente. A ordem correta é: **(1)** 5 conversas com usuários que abandonaram academia; **(2)** cobertura mínima de 3 esportes × 4 cidades; **(3)** um caso real com nome; **(4)** então a página. Os passos 1 e 3 custam tempo, não dinheiro — e são os dois de maior retorno do projeto inteiro.
