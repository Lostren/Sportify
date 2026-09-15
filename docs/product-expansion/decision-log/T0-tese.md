# Decision Log — T0 · Tese guarda-chuva

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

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
