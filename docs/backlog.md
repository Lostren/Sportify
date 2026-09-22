# Sportify — Backlog priorizado

A v1 fechou em 9 de setembro de 2026. Este documento responde à pergunta que sobrou:
**o que fazer agora, e em que ordem.**

Ele não substitui o [status.md](./status.md) §6, que registra cada pendência e de onde
ela veio. Aqui elas são cruzadas com as do [deploy.md](./deploy.md) §6, as métricas do
[product-brief.md](./product-brief.md) §8 e as migrations previstas no
[data-model.md](./data-model.md) §9, e postas em fila.

**O critério da ordem**, nesta sequência: dano real com o produto no ar; princípio
escrito que o produto não cumpre; custo de descobrir tarde; desbloqueio do que vem
depois; preço da tarefa.

Atualizado em 22 de setembro de 2026.

---

## O que a varredura achou

Trinta e um itens. Sete deles **não são tarefa** — são trocas decididas de olhos
abertos, e estão separadas no fim de propósito: tratá-las como dívida a pagar seria
desfazer decisão sem ninguém ter mudado de ideia.

| Faixa | Itens | O que caracteriza |
| --- | --- | --- |
| P0 | 3 | O produto está aberto na internet e isso cobra agora |
| P1 | 3 | Princípio escrito que o produto não cumpre, ou dado que não temos |
| P2 | 4 | Atrito e qualidade do que já existe |
| P3 | 2 | Destravou a v2 — os dois fecharam |
| v2 | 5 | Os locais, ainda abertos |
| v3 | 4 | O trabalho vivo: a comunidade subiu, e sobrou o que ela abriu |
| #64 | 2 | Entrada e volta: o que sobrou da issue — o `db push` da `013` e a busca de locais |
| Documentos | 3 | Baratos, e um deles é risco |
| Decidido, não pendente | 7 | Não fazer é a decisão |
| Perguntas de produto | 4 | Não se resolvem com código |

A v3 da comunidade subiu em 20 de setembro de 2026 e ganhou faixa própria pelo mesmo
motivo da v2: os itens dela não saíram de varredura, saíram de construir. Três deles são
coisas que a própria v3 abriu, e o quarto é a pergunta de produto que o mantenedor
decidiu validar à parte.

**A varredura acima é de dívida da v1**, feita em 12 de setembro de 2026. A v2 dos locais
nasceu e subiu depois dela, entre 18 e 20 de setembro, e por isso ganhou faixa própria: os
itens dela não saíram de varredura nenhuma, saíram das issues
[#37](https://github.com/Lostren/Sportify/issues/37),
[#40](https://github.com/Lostren/Sportify/issues/40),
[#43](https://github.com/Lostren/Sportify/issues/43) e
[#48](https://github.com/Lostren/Sportify/issues/48).

---

## P0 — o produto está no ar

### 1. O cadastro não tem defesa contra abuso

**O que é.** Nenhum CAPTCHA, nenhum rate limit próprio. Um laço de requisições cria
contas na velocidade da rede.

**Por que é o primeiro.** Piorou de propósito e por decisão nossa: até 9 de setembro o
limite de 2 e-mails por hora era um freio acidental no cadastro automatizado. Desligar a
confirmação removeu o teto — e removeu o freio junto. Nenhuma conta criada assim alcança
dado de ninguém, porque a RLS não mudou; o dano é encher `auth.users` e `profiles` de um
projeto que é o de produção.

**O que custa.** O GoTrue já tem hCaptcha e Cloudflare Turnstile embutidos: é ligar em
`[auth.captcha]` do `config.toml`, `config push`, e passar o token na Server Action de
cadastro. **Bloqueado em conta de terceiro** — precisa das chaves do provedor.

### 2. Dois projetos Supabase na conta, e um deles não é o de produção

**O que é.** O antigo (`incxtmuqqdrsfdpqygoo`, de maio, do protótipo) está pausado e
intocado. O de produção é `fwveqgtatklrgfaeamfx`.

**Por que é P0.** É o único item da lista cujo acidente é irreversível e em produção: um
`db push` no projeto errado. O custo de evitar é dois minutos; o de não evitar não tem
teto.

**Metade feita.** Os dois se chamavam "Sportify". O antigo foi renomeado para o próprio
ref, `incxtmuqqdrsfdpqygoo`, e a colisão de nome acabou.

**A outra metade, feita pelo achado `S2` da issue #30.** A denylist operacional existe, no
`scripts/trava.sh`: o ref do protótipo está em `REFS_PROIBIDOS`, e as cinco travas que recebem
URL ou ref o recusam — `origem`, `alvo`, `recarga`, `descartavel` e `apagado`. O de produção
está em `REFS_DE_PRODUCAO`, uma lista que **só cresce**: ref que já foi produção nunca vira
alvo nem descartável, e é ela que impede um `projects delete` no projeto errado. Exercitadas
contra a CLI de verdade em 16 e 17 de setembro de 2026 (`rollback.md` §7.8, §7.9), onde
recusaram produção, o protótipo, ref fora da lista e ref ainda listado.

**O que ela não cobre, e é por isso que o item não fecha.** A trava vale para os comandos do
`rollback.md`, que passam por ela. Um `supabase link --project-ref incxtmuqqdrsfdpqygoo`, um
`db push` ou um `--db-url` digitado fora do procedimento continua passando por fora. O que
fecha esse caminho de vez é apagar o projeto antigo.

**Apagar, não agora.** Projeto pausado não conta contra a cota de dois projetos gratuitos
ativos, então apagá-lo não libera nada e não desbloqueia o ensaio da issue #30. Fica para
depois de inventariar o que tem dentro.

### 3. O plano de rollback existe, e o ensaio correu

**O que é.** Cinco migrations aplicadas em produção. O documento passou a existir em 11
de setembro de 2026 — [rollback.md](./rollback.md) —, e com ele o
`scripts/verifica-banco.sql`, que imprime o retrato estrutural do banco para comparar dois
deles. Hoje são três peças, e nenhuma basta sozinha: o retrato, o
`scripts/compara-retratos.mjs`, que dá o veredito contra o retrato tirado junto com o dump e
recusa exceção declarada depois da carga, e o `scripts/trava.sh`, que fecha a carga quando o
alvo, os arquivos ou o projeto não são os que deviam ser. **A rede foi puxada**, no local e na
nuvem.

**Por que vem antes de avançar.** A próxima migration é a `006`, e é a primeira desde que
existem usuários de verdade no banco. Rede de segurança escrita depois da queda não é
rede — e runbook nunca ensaiado está errado em algum ponto que só o ensaio revela.

**O que já correu.** O ensaio inteiro, em nove fases, conduzido pela issue #30 e registrado
na §7 do `rollback.md`.

A §7.1, em 12 de setembro de 2026, mediu contra o Supabase local o que depende do que o
`supabase db dump` emite, e **derrubou quatro afirmações do documento** — duas delas
procedimento que alguém teria seguido no meio de um incidente. O dump carrega `auth.users`; o
trigger `on_auth_user_created` não está no dump de schema, e recriá-lo é passo obrigatório; e a
carga roda com `session_replication_role = replica`, que desliga a checagem de FK — ou seja,
ela não falha quando falta dado, ela aceita órfão em silêncio. **Mas o que se fez ali foi ler
arquivo, não restaurar banco**, e o documento tratou uma coisa como a outra: foi esse o erro de
fundo que gerou a issue #30.

A §7.2 correu na nuvem em 16 e 17 de setembro, contra seis projetos descartáveis, com origem
sintética. O que ela provou: a carga completa num projeto Supabase novo, `auth` inteiro
restaurado e **uma conta entrando com a senha de antes**, a mutação plantada num alvo não
sobrevivendo à restauração noutro, e o comparador **aprovando duas vezes** — o que a primeira
passagem não conseguiu, por diferença de privilégio padrão entre a origem local e a nuvem. No
caminho ela derrubou a identidade do retrato, a conferência do fechamento das escritas e as
duas travas de projeto, cada uma delas procedimento que alguém teria seguido.

**O que falta.** ~~Fechar o PR #29 e a issue #30~~ — os dois fecharam em 18 de setembro de 2026.
O que segue sem prova é o que não se prova fora de um incidente: uma carga de **produção** de
verdade — toda origem de ensaio foi sintética —, um alvo da mesma leva de identificador que
produção contra a trava do alvo, e o
fechamento das escritas com a Vercel no caminho. Está escrito no topo do `rollback.md` e no fim
da §7.9.

---

## P1 — o produto promete algo que não cumpre

### 4. Não existe caminho para apagar a conta

**O que é.** O banco faz cascade quando a linha some de `auth.users`, mas nenhuma tela
chega lá — `deleteUser` só existe nos helpers de teste.

**Por que importa.** O `product-brief.md` §4 tem "coletar o mínimo" como princípio, e o
produto guarda ano de nascimento e cidade. Princípio escrito sem porta de saída se lê
mal — numa banca, especialmente. E hoje nem a conta de teste da jornada sai sem painel.

**Decisão que a tarefa exige.** O app não usa `service_role` em lugar nenhum, e apagar
usuário é operação de admin. Ou nasce uma função `security definer` que apaga a própria
conta, ou essa invariante se abre. Não é detalhe de implementação: é a única regra de
acesso do projeto que ainda não tem exceção.

### 5. O funil não é medido

**O que é.** O 👍/🤔/👎 grava desde a Fase 3. As quatro métricas do
`product-brief.md` §8 — conclusão do quiz, reconhecimento, rejeição, exploração — não são
coletadas por nada. Não há analytics no repositório.

**Por que importa.** É textual no brief: sem isso, "melhorar o match" é chute. E o chute
sobre calibração é exatamente o erro que a reconstrução inteira existe para não repetir.

**O que custa.** Menos do que parece — as quatro são derivávies de eventos que já
acontecem em rotas nossas. O que precisa de decisão é onde guardar: tabela própria,
provedor externo, ou os dois.

### 6. A recuperação de senha nunca foi exercitada em produção

**O que é.** A jornada de 9 de setembro cobriu tudo menos isto. É o único caminho do
produto que ainda manda e-mail, e por isso o único ainda verificado só no local, pelo
Mailpit.

**Por que importa.** É onde a allowlist de `redirect_to` e o serviço de e-mail quebram
em silêncio: a tela diz "o link já está a caminho" mesmo quando nada saiu.

**O que custa.** Cinco minutos, com um endereço real. Gasta 1 dos 2 e-mails da hora.

---

## P2 — atrito e qualidade do que existe

### 7. ~~O rascunho do quiz não sobrevive a um refresh~~

**Resolvido em 22 de setembro de 2026** pelo PR
[#67](https://github.com/Lostren/Sportify/pull/67) (issue #64, critérios 16 a 20): as
respostas em andamento ficam no `localStorage`, o quiz retoma na primeira pergunta sem
resposta, e a sessão caída no envio não as perde mais.

### 8. Nada foi ouvido num leitor de tela

O axe cobre o que é verificável no DOM — contraste, nome acessível, markup válido — e
não cobre se o anúncio é útil, se a ordem de leitura conta a história certa, nem se
`role="meter"` é anunciado. Uma passagem com NVDA ou VoiceOver em `/quiz` e `/resultado`
é o próximo degrau, e é trabalho de gente.

### 9. Nada avisa se a entrega de e-mail parar

Vale para a recuperação de senha. A tela não distingue "aceito", "recusado por limite" e
"falhou" — diz "o link já está a caminho" nos três casos. Ligado ao item 6.

### 10. A landing virou dinâmica ao ler a sessão

Enquanto não há cabeçalho próprio na landing, é a única superfície onde dá para sair. O
preço é a página não sair estática do build, e ele só é cobrado quando a indexação
importar.

---

## P3 — destravou a v2 (fechado)

Os dois itens desta faixa fecharam, e com eles a v2 ficou livre para nascer. Ficam aqui pelo
registro; a fila viva está na faixa v2, logo abaixo.

### 11. ~~Migration `006`~~: `sports` + seed do catálogo + verificação no CI

Prevista no `data-model.md` §2 e §9: a tabela existe para as tabelas da v2 poderem ter
chave estrangeira para esporte, e o teste de CI compara a tabela com
`SPORTS.map(s => s.slug)` para as duas cópias nunca discordarem. Tomou o número `006`
porque as duas correções da Fase 5 gastaram `004` e `005`.

**Escrita e testada no local em 18 de setembro de 2026**
(`20260918000006_sports.sql`). Leitura pública, como `cities`; escrita só por migration. A
verificação é o `e2e/catalogo-no-banco.spec.ts`. **Aplicada em produção no mesmo dia**, pelo
caminho do [rollback.md](./rollback.md): snapshot `20260918083926` coerente antes do push, e o
diff entre os retratos de antes e depois é só a `sports` e a linha nova do histórico. Como
`anon`, a leitura devolve as 20 linhas e `insert`, `update` e `delete` dão `permission denied`.
O `db push --db-url` aplicou e não terminou depois do `COMMIT`; foi encerrado à mão, com a
tabela e o histórico já conferidos no banco.

### 12. `neighborhood` e `avatar_path` são colunas sem feature — metade resolvida

Existem em `profiles` desde a migration `002` e nada as escreve. O avatar não tem data.

**O bairro mudou de papel em 19 de setembro de 2026**, e o endereço entrou no cadastro no
mesmo dia. A tela de locais mede distância a partir do **CEP**, não do bairro:
`data/ceps/*.json` dá o ponto e o bairro de cada CEP das quatro cidades, tirado do CNEFE, sem
geocodificação externa.

O que o cadastro passou a guardar é **só o CEP**, em `profiles.postal_code` (migration `009`).
`neighborhood` continua sem ninguém que a escreva, e de propósito: o bairro sai do CEP na
leitura (`pontoDoCep`), e gravá-lo junto seria uma segunda cópia da mesma informação, livre
para discordar da primeira. A coluna sobrou; removê-la é o que falta decidir.

---

## v2 — a fila viva dos locais

A v2 está no ar desde 19 de setembro de 2026: pesquisa, carga, tela por CEP e mapa, com o
banco de produção carregado — 961 locais. O que sobra é o que a base ainda não cobre, e a ordem abaixo
segue o mesmo critério do resto do documento — o que o usuário vê primeiro vem primeiro.

### 13. Conferência manual da #48, e as duas peças que faltam para ela virar arquivo

**O que é.** 62 locais que a busca direta achou e o script não conseguiu decidir: 9 sem ponto
no CNEFE, 23 escolas de praia e 30 sem endereço publicado. A conferência é trabalho de gente,
entregue aos poucos pelo mantenedor nos comentários da
[#48](https://github.com/Lostren/Sportify/issues/48).

**Por que é o primeiro da faixa.** É o maior bloco parado, e cada item conferido vira local
na tela.

**O que bloqueia do lado do código, e não existe ainda.** Duas peças: o script que aplica a
conferência ao cache (`~/.cache/sportify-locais/verificacao-<cidade>.json`) e aos arquivos de
`data/locais/`, e um campo de coordenada na curadoria. Sem as duas, a resposta do mantenedor
não tem para onde ir. **Fazê-las antes da primeira leva evita retrabalho.**

### 14. Esportes sem arquivo, e o motivo de cada buraco

**O que é.** Vitória cobre 15 de 20 esportes; Vila Velha 12, Serra 12, Cariacica 7.

**O motivo está medido, não suposto** (issue #37, comentário de 19 de setembro): o ramo
estabelecimento só pega 5 CNAEs esportivos, e escalada, SUP e yoga têm outro; escola de surf
e kite na praia não tem CNPJ; e pico, rocha e área de mar são tipo `area`, que a skill deixa
de fora por não ter ponto de acesso.

**A decisão que a tarefa exige.** Qual é a regra do ponto de acesso de um pico de surf. Sem
ela, esportes de água não entram por caminho nenhum.

### 15. Ponto manual da Estação Cidadania de Cariacica

Resolve skate, corrida e dança de uma vez, na cidade de menor cobertura. É o item mais barato
da faixa.

### 16. `location_reports` e `closed_at` — a issue #40

A tabela de correção de local pelo usuário está prevista na migration 007 e não tem tela
nenhuma. Junto vem a migration `008` da issue: `closed_at` em `sport_locations`, para local
fechado sumir da busca sem nada ser apagado — `location_reports` apaga em cascata e
`groups.location_id` bloqueia o delete.

**Por que importa.** A base curada é a vantagem defensável do produto (`product-brief.md`), e
hoje ninguém tem como avisar que um local fechou ou que o endereço está errado.

### 17. Percursos como linha — a issue #43

Ciclovia e orla entram hoje como **um ponto** de referência, com `percurso: true` só no
arquivo. A `sport_locations` guarda `geography(point)` e a busca por proximidade se apoia
nele, então o app ainda não sabe que o local é trajeto. Exige migration com coluna de linha.
A pesquisa de percursos também não foi feita.

---

## v3 — o que a comunidade abriu

Subiu em 20 de setembro de 2026: migrations `010`–`012` em produção, quatro telas, o PR
[#62](https://github.com/Lostren/Sportify/pull/62) e dois commits diretos na `main`. O que
segue não é dívida herdada — é o que construí-la deixou à vista.

### 18. Interação dentro do grupo: validar antes de construir

**Decisão do mantenedor, em sessão própria.** A hipótese registrada é que **não vale**: o
WhatsApp vai ser a conversa de qualquer jeito, e o Sportify ganha mais sendo a descoberta
que leva até lá do que competindo com ela.

A `012` já resolveu o problema imediato — o grupo diz quando treina e aponta o link — e
por isso chat deixou de ser pré-requisito para a v3 servir. O `data-model.md` §6 mantém o
desenho inteiro (`messages`, `events`, `event_rsvps`) para quando a resposta for sim.

É a pergunta certa a fazer antes de escrever a peça mais cara do plano, e a que mais
encosta no escopo negativo do `product-brief.md` §5 ("não é rede social").

### 19. Promover a admin não tem tela, e o último admin pode sair

A policy de delete de `group_members` é `auth.uid() = user_id`, sem exceção para admin — e
é assim de propósito: barrar prenderia quem criou o grupo dentro dele, já que não existe
caminho para passar o papel adiante.

O resultado é que um grupo pode ficar sem ninguém que o edite. O `verifica-banco.sql`
vigia o estado (`B-reverso|public.groups|sem-admin`), mas o app não o impede e a tela só
avisa. A saída é uma tela de promover, e aí sim faz sentido barrar a saída do último admin.

### 20. ~~Os rádios de endereço podem ter o defeito que o `<select>` tinha~~

**Deixou de existir em 22 de setembro de 2026**: o PR
[#65](https://github.com/Lostren/Sportify/pull/65) tirou a alternativa "Não sei meu CEP", e com
ela os rádios de `enderecoModo`. Os rádios do quiz tinham o mesmo defeito, e o PR #67 os
consertou. O registro original segue abaixo.

Construir o formulário de grupo revelou que um `<select>` controlado não sobrevive ao
reset de formulário do React 19 — e que o mesmo vale para caixa de seleção. Os dois foram
medidos e consertados (`useSelectDoServidor`, `useCaixasDoServidor`), com regressão em
`e2e/perfil.spec.ts`.

Os rádios de `enderecoModo` têm o mesmo mecanismo (`defaultChecked`) e **não foram
verificados**. O sintoma seria trocar de "sei meu CEP" para "não sei", errar outro campo,
e o modo voltar sozinho. É barato: um teste que reproduz, e o conserto já existe pronto ao
lado.

### 21. `avatar_path` está na view e ninguém a escreve

A decisão C do `data-model.md` §8 recorta `public_profiles` em três colunas — id, nome e
foto — e a foto é a única que não funciona: o bucket `avatars` é migration de v4, e a `005`
deixou `avatar_path` fora do grant de update de propósito.

A lista de membros mostra a inicial do nome no lugar. **Não é defeito, é promessa adiada**
— mas se a foto for aparecer numa demonstração, o bucket precisa subir antes da v4.

---

## Entrada e volta — a issue #64, em andamento

A primeira leva do plano de UX (`docs/ux/08-plano.md`) que muda comportamento sem esperar o
redesenho. Os critérios 1 a 23 estão no `main` (PRs #65 a #68, detalhe no `status.md` §5).
Sobram dois itens, nesta ordem:

1. **`db push` da migration `013` (esporte ativo) em produção**, com o snapshot do
   `rollback.md` §3.3 antes. Nada no app lê a coluna ainda, então o atraso não quebra nada;
   só adia o esporte ativo ser mantido.
2. **Busca de locais, critérios 24 a 33:** "Ver perto de mim" pela localização do navegador,
   a busca por CEP como alternativa, e o CEP válido gravado na conta. É o último bloco da
   issue.

---

## Documentos — baratos, e um deles é risco

- **A conta de teste da jornada continua em produção**
  (`jornada-nuvem-20260909221845@example.com`). Sai pelo painel, ou pelo item 4. ⚠️ Desde
  a `010`, apagar conta que tenha criado grupo **falha** — esta não criou nenhum, mas a
  regra agora existe (`status.md` §6).
- ~~**O `deploy.md` §6 está desatualizado**~~ — corrigido em 16 de setembro de 2026: os
  dois itens que caíram ficam riscados com o motivo, e o que sobrou aponta para o item 6.
- ~~**O diagrama do `rebuild-plan.md` §2 põe `middleware.ts` na raiz.**~~ — corrigido em
  16 de setembro de 2026: está em `src/middleware.ts`, irmão de `app/`.

---

## Decidido, não pendente

Estes sete estão na tabela do `status.md` §6 porque **surpresa evitada vale registro** —
não porque haja trabalho a fazer. Fazer qualquer um deles é desfazer uma decisão, e isso
precisa de motivo novo, não de uma varredura.

| Item | A decisão |
| --- | --- |
| O E2E não roda contra a nuvem | Testar contra produção suja o banco e depende de rede. A jornada do §4 fecha a distância à mão, quando o deploy mexe em schema, privilégio ou auth |
| `role="meter"` tem suporte irregular | É o papel certo, e o `aria-valuetext` cobre o leitor que não anuncia sozinho. Trocar só com evidência de campo — que é o item 8 |
| Não dá para trocar de e-mail | Exige confirmar o novo endereço antes de valer: é fluxo próprio, não campo num formulário que salva tudo de uma vez |
| Link de recuperação aberto em outro navegador queima | Consequência do PKCE com token de uso único. A mensagem explica e oferece pedir outro |
| A recuperação passa pelo limite de 2 e-mails/hora | Saiu do caminho de todo mundo quando a confirmação foi desligada. O runbook do SMTP está pronto no `deploy.md` §7 se incomodar |
| Sem domínio, o SMTP assinaria com o domínio do provedor | Decisão de 9 de setembro de 2026: não comprar domínio. O custo é entregabilidade, e está registrado |
| O download do navegador do Playwright falha nesta rede | Ambiental, não do projeto. A versão está travada em 1.62.0 por casar com um build já presente na máquina |

---

## Perguntas de produto — não se resolvem com código

As quatro do `product-brief.md` §11, na ordem em que mudam o produto:

1. **Cadastro obrigatório antes do quiz é a ordem certa?** Deixar responder e só pedir
   conta para salvar reduz o atrito de entrada. É a única das quatro que mexe no caminho
   crítico, e o item 5 é o que daria evidência para decidir.
2. **Qual o critério editorial para entrar no catálogo?** Hoje são 20 esportes, sem
   regra escrita. Deixou de ser hipotética em 20 de setembro de 2026: **a comunidade está
   no ar, e o catálogo é a lista de esportes que um grupo pode ter.** A pesquisa da
   expansão encontrou grupo informal de verdade justamente na cauda longa que falta —
   calistenia e skate —, e não há Va'a, futevôlei, slackline, remo nem vela. Quem quiser
   criar o grupo de calistenia da praia hoje não tem onde encaixá-lo. O buraco era
   invisível enquanto o catálogo só alimentava o quiz; com grupos reais, ele aparece na
   primeira tentativa de uso.
3. **O público-alvo da seção 2 se confirma em entrevista?**
4. **Existe prazo acadêmico ou de banca fixando a data da v1?** Esta muda a ordem de
   tudo que está acima: com prazo curto, os itens 8, 3 e 5 sobem — são os que se
   demonstram.
