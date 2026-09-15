# Decision Log — T0 · Tese guarda-chuva

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

---

## 2026-09-15 — rodada 2 · `proposal-evidence` (parcial, antes do evento)

**Placar**: 9/35 → 9/35 · Rascunho → Rascunho
(material em [`rounds/E1-evento/`](../rounds/E1-evento/); a rodada fecha depois do
evento, com o concierge e a leitura do banco, issues #32 e #33)

**O que mudou**
- Nada no texto da proposta. O placar mede o documento, e a evidência abaixo ainda não
  está nele.

**O que aprendemos**
- **O "80%" do pitch não tem fonte rastreável.** Os números com origem medem abandono de
  quem já começou, quase sempre em academia: ~50% em 6 meses na literatura de adesão,
  ~70% em 3 meses sem estudo nomeado. Fonte: [`origem-80.md`](../rounds/E1-evento/origem-80.md) §1.
- **O dado nacional pesa contra a S-a.** Na PNAD 2015 (IBGE), "falta de instalação
  próxima" e "não ter companhia" somam 4,4% dos motivos para não praticar esporte. Tempo
  e não gostar somam 73%. Entre os que pararam, todos os motivos fora tempo, saúde e não
  gostar ficam em no máximo 14,8%. Ressalvas: é motivo principal único, de 2015, nacional,
  e não é o segmento. Fonte: `origem-80.md` §2–3.
- **Pode ser que a hierarquia da tese esteja invertida.** O único motivo grande
  compatível com um dos atritos é "não gostar" (35%; 42,7% entre 18 e 24 anos), que o
  brief §1 descreve como o atrito 1 (qual esporte). Os atritos 2 e 3 — a camada que a tese
  chama de produto real — são os que menos têm apoio. É hipótese, testável no evento.
  Fonte: `origem-80.md` §3.
- **O dado de grupo informal perece.** Dois de três grupos de calistenia mapeados num TCC
  do CEFD/UFES deixaram de existir antes de 2023. É evidência externa para S-d e para o
  ataque 3. Fonte: [`busca-grupos.md`](../rounds/E1-evento/busca-grupos.md) §4.
- **"Só indexam CNPJ de academia fechada" não vale para as modalidades de praia.** O
  Wellhub lista escolas de va'a e CTs de futevôlei na areia. Em va'a, futevôlei e beach
  tennis, a busca achou zero grupos informais. Fonte: `busca-grupos.md` §3–4.

**Premissas ainda abertas**
- S-a · o atrito é de informação · letalidade: alta · próximo teste: concierge no
  evento, com as categorias da PNAD na pergunta de motivo
- Atrito 1 disfarçado de "não gostar" · letalidade: alta, porque muda o que é o produto ·
  próximo teste: pergunta no formulário do concierge
- S-b · há motivo para voltar · letalidade: alta · próximo teste: entrevista com
  praticantes no estande
- S-d · os dados ficam certos · letalidade: alta · próximo teste: contato com líderes
  antes do evento e checagem de 30 dias

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a evidência externa enfraquece a S-a sem refutá-la, e os testes
  que a decidem estão prontos para rodar no evento; o "80%" sai do pitch já.

**O que mudaria esta decisão**
- O concierge mostrar que quem não foi cita "não sabia onde", "não tinha com quem" ou
  "local" muito acima da PNAD: a S-a se sustenta, e a camada hiperlocal fica como produto.
- A maioria dos que nunca praticaram disser que experimentou um esporte e concluiu que
  não gostava: a próxima rodada reescreve a tese em torno do atrito 1.

---

## 2026-09-15 — rodada 1 · `proposal-attack`

**Placar**: 9/35 → 9/35 · Rascunho → Rascunho
(linha de base em [`inventory.md`](../inventory.md) §5; ataque em
[`rounds/T0-tese/attack-01.md`](../rounds/T0-tese/attack-01.md))

**O que mudou**
- Nada no texto da proposta. A rodada foi de diagnóstico.

**O que aprendemos**
- As duas premissas que sozinhas derrubam a tese não estão escritas: que saber qual,
  onde e com quem faz a pessoa ir (S-a), e que ela precisa voltar ao Sportify depois de
  achar o grupo (S-b). Fonte: ataque, §Premissas.
- A receita proposta (CPA, afiliados, selo) paga por conversão, não por retenção. A tese
  pode funcionar como guia de uso único, o que torna opcional boa parte do roadmap de
  retenção. Fonte: ataque, §Steelman.
- O protótipo já testou o chat interno com grupos fictícios, e ele virou deserto. É
  evidência de degrau 2 a favor da aliança com o WhatsApp, e os documentos não a citam.
  Fonte: `product-brief.md` §9.
- A v1 atual levou 37 dias (3/ago → 9/set/2026). É a taxa histórica contra a qual o
  "1-2 semanas" da Big View precisa ser lido. Fonte: histórico do git.

**Premissas ainda abertas**
- S-a · o atrito é de informação · letalidade: alta · próximo teste: origem do "80%"
  (uma tarde) e concierge com ~20 pessoas (duas semanas)
- S-b · há motivo para voltar ao Sportify · letalidade: alta · próximo teste: 6 a 8
  entrevistas com quem entrou num grupo nos últimos 12 meses (uma semana)
- S-c e S-d · líderes aceitam o trabalho e os dados ficam certos · letalidade: alta ·
  próximo teste: cadastro manual de ~12 grupos e checagem em 30 dias
- S-e · densidade fora da orla · letalidade: média · assumido; decidir a área da v1
- S-g · escopo da v1 cabe no prazo do evento · letalidade: alta para a S0 · próximo
  teste: confirmar a data do evento e comparar com a taxa de 37 dias

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a tese não caiu, mas as premissas que a sustentam não têm
  evidência nem estão escritas, então vai para `proposal-evidence` antes de qualquer
  construção.

**O que mudaria esta decisão**
- As entrevistas mostrarem que ninguém volta a procurar grupo ou local depois de achar
  um (S-b falsa): a decisão vira reescrever a tese como guia de uso único e cortar o
  roadmap de retenção.
- O concierge mostrar comparecimento muito abaixo do critério, com quem não foi citando
  tempo, dinheiro ou disposição (S-a falsa): a decisão vira Parar a tese como está.

---
