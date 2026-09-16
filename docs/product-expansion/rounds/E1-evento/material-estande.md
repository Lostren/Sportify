# Material do estande — testes, critérios e roteiros

`proposal-evidence` · rodada E1 (evento) · 15 de setembro de 2026 · issue #33

Tudo aqui roda **sem código novo** e serve para as duas opções da #33: o produto como
está (A) ou com alguma construção nesta semana (B). O concierge é feito à mão, com
formulário e planilha, e não depende do quiz sem login.

**Três regras valem para todos os testes:**
1. **O critério é fixado antes do evento.** Os valores do §1 são proposta: confirme,
   ajuste ou recuse *antes* de ver qualquer resposta. Critério mexido depois do dado não
   é critério.
2. **Pergunta sobre o que a pessoa fez, não sobre o que faria.** "Você usaria?" não entra
   em roteiro nenhum. Declaração não é comportamento (rubrica D2).
3. **Dado mínimo, com consentimento, com prazo para apagar.** Nenhum dado de menor de
   idade. Nenhum telefone de líder vai para documento.

---

## 1. Os critérios — proposta para confirmar

Com umas 20 pessoas no concierge, cada resultado é **sinal para decidir a próxima rodada**,
não medida para generalizar. Por isso cada critério tem três saídas: sustenta, cai ou
inconclusivo. Inconclusivo quer dizer repetir com mais gente, não arredondar para o lado
que agrada.

| Premissa | Teste | Sustenta se | Cai se | Fonte |
| --- | --- | --- | --- | --- |
| **T0 S-a** · saber faz ir | Concierge: comparecimento em 14 dias | 5 ou mais de 20 foram | 2 ou menos de 20 foram, **e** quem não foi cita tempo, vontade ou dinheiro | T0 ataque 2 |
| **T0 S-a** · o atrito é de informação | Motivo de quem não foi | "Local", "companhia" e "não sabia onde/quando" somam a maioria dos motivos | Esses três somam menos de ~10%, na ordem de grandeza da PNAD | [`origem-80.md`](./origem-80.md) §4 |
| **Atrito 1 disfarçado** | "Já experimentou um esporte e concluiu que não gostava?" | A maioria dos que nunca praticaram ou pararam responde sim | Quase ninguém responde sim | [`origem-80.md`](./origem-80.md) §3 |
| **T0 S-b** · há motivo para voltar | Entrevista com praticantes (§5) | A maioria voltou a procurar grupo, local ou horário mais de uma vez em 12 meses | A maioria achou uma vez e nunca mais procurou | T0 ataque 1 |
| **S2** · existe um "dia 7" | Taxa de resposta ao "foi?" do concierge, feito à mão | 60% ou mais respondem | Menos de 30% respondem — nem à mão o dia 7 alcança | S2 ataque 2 |
| **S3** · líderes aceitam | Contato pré-evento (§6) | Metade ou mais responde **e** confirma horário | Menos de um terço responde | T0 ataque 3, S3 ataque 1 |
| **S3** · o líder tem um custo hoje | Conversa com líderes (§6) | A maioria relata um custo concreto (perguntas repetidas, triagem, spam) | A maioria já recebe novatos sem esforço ou não quer novatos | S3 ataque 1 |
| **S5** · o novato quer monitor | Escolha no concierge (§2) | 4 ou mais de 20 escolhem "ir com monitor" | 1 ou menos escolhe | S5 ataque 3 |
| **S5** · há estudante disponível | Lista de interesse (§4) | 5 ou mais inscritos de 2 ou mais instituições, com horário que casa com o do concierge | Menos de 3 inscritos | S5 ataque 3 |
| **S8** · a arena tem problema e paga para resolver | Conversa com gestores (§7) | 2 ou mais aceitam o piloto de cupom **e** já gastam hoje para conseguir aluno | Nenhuma aceita o piloto | S8 ataque 1 |

---

## 2. Concierge — o formulário

**Quem participa.** Quem fez o quiz no estande, tem 18 anos ou mais e topa. Na opção A,
o quiz exige conta; se isso travar a fila, o formulário pode ser preenchido também por
quem só conversou no estande, e essa origem fica marcada na planilha.

**O que se entrega.** Um grupo ou local **confirmado** (§6) para o esporte que a pessoa
escolheu, com dia e horário na semana seguinte. Esporte aquático só com escola ou grupo
que ofereça equipamento e instrução; é o risco assumido na T0.

**Pago ou gratuito, sempre registrado.** A [busca de grupos](./busca-grupos.md) §4 achou
quase nenhuma opção gratuita para adulto com horário publicado. O concierge vai
encaminhar gente sobretudo para opções pagas. O comparecimento precisa ser lido
separado por esse campo: se só as opções gratuitas tiverem gente indo, a leitura é da S8
(ataque 3), não da T0.

**Campos**

| Campo | Tipo | Por quê |
| --- | --- | --- |
| Primeiro nome ou apelido | texto | Para a mensagem do dia 14 |
| Contato (WhatsApp ou e-mail) | texto | Só para a pergunta do dia 14 |
| Tem 18 anos ou mais? | sim/não | Não coletar dado de menor |
| Bairro e cidade | texto e lista | Para escolher o grupo ou local mais perto |
| Hoje você pratica algum esporte? | nunca praticou / parou / pratica | Separa os três públicos da análise |
| Já experimentou um esporte e concluiu que não gostava? Qual? | sim/não e texto | Testa o atrito 1 disfarçado |
| Esporte escolhido | texto | Match do quiz ou escolha própria |
| **Como prefere ir?** | ir direto ao grupo / chamar um amigo / ir com um monitor / não sei | S5 e o Buddy, lado a lado |
| Grupo ou local entregue, com dia e horário | preenchido pela equipe | Para o dia 14 |
| A opção entregue é paga ou gratuita? | preenchido pela equipe | Separa a leitura da T0 da leitura da S8 |
| Consentimento | caixa de marcação | Ver abaixo |

**Texto de consentimento**

> Autorizo o Sportify, projeto acadêmico, a me mandar **uma única mensagem em 14 dias**
> para perguntar se fui ao treino. Meus dados servem só para isso, não são repassados a
> ninguém — nem ao grupo nem ao local indicado — e serão apagados em até 60 dias. Posso
> pedir para apagar antes a qualquer momento.

**Planilha da equipe** — uma linha por pessoa: as colunas do formulário, mais "data de
envio do dia 14", "respondeu?", "foi?", "motivo" e "observação".

## 3. Dia 14 — a mensagem

> Oi, [nome]! Aqui é do Sportify, do estande no [evento]. Você chegou a ir ao [grupo/local]
> de [esporte]? Responde só com um número:
> **1** — fui · **2** — não fui

**Se respondeu 2:**

> Valeu por responder! Qual foi o principal motivo? Pode ser só o número:
> **1** falta de tempo · **2** não deu vontade / não curti a ideia · **3** saúde ·
> **4** dinheiro · **5** o local era longe ou ruim · **6** não tinha com quem ir ·
> **7** não sabia bem onde ou quando era · **8** outro

As categorias de 1 a 6 espelham a PNAD 2015, para que o resultado se compare com o dado
nacional. A 7 é o atrito de informação da tese.

**Se respondeu 1:**

> Que bom! Uma última: você pretende voltar? E depois de ir, precisou procurar mais
> alguma informação (horário, outro local, outro grupo)?

A segunda pergunta é declaração e vale pouco para a S-b. Ela serve para achar quem
entrevistar no §5.

Não mandar segunda mensagem a quem não respondeu. Quem não responde **é o dado** do
critério da S2.

## 4. Lista de interesse de monitores

**O texto do cartaz ou formulário — sem promessa:**

> **Estuda Educação Física?** O Sportify está estudando se faz sentido conectar
> estudantes a pessoas que querem começar um esporte. **Ainda não há atendimentos nem
> vagas.** Se tiver interesse em conversar sobre isso, deixe seu contato.

**Campos:** primeiro nome · contato · instituição · período · modalidades com que teria
segurança para acompanhar um iniciante · dias e turnos livres · "Sua coordenação reconhece
horas de atividade externa? Sabe como?" (sim/não/não sei) · consentimento, com o mesmo
texto do §2 trocando "14 dias" por "uma conversa".

A última pergunta antecipa, com quem estiver no estande, a dúvida do S5 ataque 1. Não
substitui a resposta da coordenação.

## 5. Entrevista com praticantes (T0 S-b)

Para visitantes que **já treinam em grupo**, cinco minutos. É o público da Porta 2 e o
único do evento que responde a S-b com comportamento passado.

1. Em qual esporte e grupo você treina hoje? Há quanto tempo?
2. Como achou esse grupo? Conte o que fez, passo a passo.
3. Depois que entrou, precisou procurar alguma coisa de novo? O quê, e quantas vezes no
   último ano? (outro horário, outro local, outro grupo, outra modalidade)
4. Hoje, onde você fica sabendo de mudança de horário, cancelamento por chuva, evento?
5. Nos últimos 12 meses, tentou começar outra modalidade? Como procurou?

**Anotar:** o número de vezes que procurou algo depois de entrar (pergunta 3) e o canal
(pergunta 4). Não perguntar se usaria um app.

## 6. Líderes de grupo

### Antes do evento — mensagem de contato

Para os grupos achados na busca ([`busca-grupos.md`](./busca-grupos.md)), pelo canal
público do próprio grupo. **Começar pelos quatro com mais chance de resposta útil:** os
que publicam horário (Arena Endorfinado, aulas gratuitas de Vila Velha, Calistenia Beach)
e o outro informal com sinal de atividade (Skate Na Base). As aulas de Vila Velha são
para 13 a 18 anos e não entram no concierge, que é só de adultos; o contato vale para a
checagem de 30 dias.
Grupos informais podem não ter líder (busca §4); nesse caso, registrar "sem responsável"
em vez de "não respondeu".

> Oi! Somos do Sportify, um projeto acadêmico sobre como as pessoas começam um esporte na
> Grande Vitória. Vimos o [grupo] e queríamos confirmar duas coisas: o [grupo] recebe
> iniciantes? Se sim, qual o dia e horário da próxima semana, e precisa levar alguma
> coisa? **Não vamos publicar nada sobre o grupo sem a sua autorização.**

**Registrar:** data do contato · respondeu (sim/não, em quantos dias) · aceita
iniciante · horário confirmado · autoriza indicar no concierge (sim/não). O que não
autorizar não entra no concierge. Em 30 dias, reconferir o horário sem avisar o motivo:
é a checagem da T0, ataque 3.

### No evento — conversa

1. Como chegaram os últimos três novatos do grupo?
2. Quantas pessoas pedem para entrar por mês, mais ou menos? Por onde pedem?
3. Já recusou alguém ou fechou o grupo para novos? Por quê?
4. Quanto tempo por semana você gasta respondendo perguntas de quem quer entrar? Quais
   perguntas se repetem?
5. Já teve problema com spam ou gente estranha no grupo? O que fez?

**Anotar:** custo atual concreto (perguntas 4 e 5) e se o grupo quer mesmo novatos
(pergunta 3).

## 7. Gestores de arenas e boxes

1. Como chegaram os últimos alunos iniciantes?
2. O que vocês pagaram ou fizeram para atrair aluno nos últimos seis meses? (anúncio,
   influenciador, desconto, plataforma, indicação)
3. Quanto isso custou, mais ou menos, por aluno que ficou?
4. Têm horário vazio? Em quais dias e turnos? O que já tentaram para ocupar?
5. Oferecem aula experimental? Quantas viram matrícula?

**Fechamento — pedir comportamento, não opinião:**

> Toparia um piloto sem custo nenhum para os dois lados: a gente indica pessoas com um
> cupom de aula experimental, e vocês contam quantos cupons apareceram. Duas semanas, sem
> compromisso de continuar.

**Anotar:** aceitou o piloto (sim/não) · já gasta hoje para conseguir aluno e sabe dizer
quanto (sim/não). **Não mencionar preço de mensalidade nem selo**, conforme a decisão
sobre promessas a terceiros da #33.

---

## 8. Depois do evento — o que fazer com isto

- **Planilhas e anotações** vão para uma pasta fora do repositório. Só números agregados,
  sem nome nem contato, entram em `rounds/E1-evento/resultado.md`.
- **Aplicar os critérios do §1 como foram fixados**, e escrever uma entrada nova em cada
  `decision-log/`.
- **Apagar os contatos** do concierge e da lista de monitores em até 60 dias, como
  prometido.
