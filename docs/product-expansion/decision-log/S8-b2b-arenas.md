# Decision Log — S8 · Micro-SaaS B2B para arenas e CPA em aulas experimentais

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

---

## 2026-09-15 — rodada 1 · `proposal-attack`

**Placar**: 4/35 → 3/35 · Rascunho → Rascunho
(linha de base em [`inventory.md`](../inventory.md) §5; ataque em
[`rounds/S8-b2b-arenas/attack-01.md`](../rounds/S8-b2b-arenas/attack-01.md))

**O que mudou**
- Nada no texto da proposta. D6 desceu de 2 para 1 porque o ataque achou algo que a linha
  de base não viu: a unidade de cobrança do CPA muda nas três versões.

**O que aprendemos**
- O CPA cobra por três coisas diferentes, conforme a versão: "lead qualificado" (01 §5),
  "aluno encaminhado" (02 §5.2) e "comissões por envio de leads" (03 §3 v2). Só o clique
  acontece dentro do Sportify. Fonte: ataque, ataque 2.
- A receita vem inteira de estabelecimentos com CNPJ, o segmento que o próprio documento
  diz já estar mapeado pelas grandes plataformas (03 §2). O fosso declarado fica do lado
  que não paga. Fonte: ataque, ataque 3.
- Como escrita, a S8 não contradiz o "não é marketplace" do brief §5: não vende aula, não
  processa pagamento, não agenda. Vira contradição se a atribuição for resolvida com
  reserva ou registro de comparecimento. Fonte: ataque, §Descartado e ataque 2.
- O pagamento dá ao estabelecimento um motivo para manter horários certos, e isso resolve,
  só do lado com CNPJ, o problema de dado desatualizado do ataque 3 da T0. Fonte: ataque,
  §Steelman.
- "Verificado" não tem critério em nenhuma versão, e nenhuma diz se pagar muda a posição no
  Radar. Fonte: ataque, S8-f.

**Premissas ainda abertas**
- S8-a · a arena tem um problema de aluno que já custa dinheiro ou tempo · letalidade:
  alta · próximo teste: 6 a 8 conversas com gestores sobre como vieram os últimos alunos
  (uma semana)
- S8-c · o Sportify consegue atribuir a conversão sem agendar · letalidade: alta para o
  CPA · próximo teste: desenhar o caminho do lead (uma tarde) e piloto de cupom único com
  uma ou duas arenas (duas semanas)
- S8-d · quem chega pelo Sportify aceita pagar aula · letalidade: média · próximo teste:
  classificar os 20 esportes do catálogo por onde é o primeiro treino (uma tarde)
- S8-b · a audiência chega antes da cobrança · letalidade: alta · depende do funil medido
  (`backlog.md` item 5)
- S8-e · alguém vende, cobra e atende · letalidade: alta · assumido; decidir se a v2 cobra
  ou só demonstra

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: nenhuma das duas linhas de receita tem o problema do cliente
  escrito nem evidência de disposição a pagar, então vai para `proposal-evidence` — e, até
  lá, nenhuma oferta gratuita a estabelecimento real no evento.

**O que mudaria esta decisão**
- As conversas mostrarem que as arenas não gastam nada hoje para conseguir aluno iniciante
  e não aceitam nem o piloto do cupom: a decisão vira Parar a S8 como receita e tratar o
  selo só como demonstração acadêmica.
- As conversas mostrarem gasto recorrente com aquisição e duas arenas aceitarem o piloto:
  a decisão vira Seguir com o piloto e passar por `proposal-expand` para escolher a unidade
  de cobrança do CPA com critério explícito.

---
