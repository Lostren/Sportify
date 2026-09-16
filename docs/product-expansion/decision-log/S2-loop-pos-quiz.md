# Decision Log — S2 · Loop Pós-Quiz

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

---

## 2026-09-15 — rodada 1 · `proposal-attack`

**Placar**: 7/35 → 6/35 · Rascunho → Rascunho
(linha de base em [`inventory.md`](../inventory.md) §5; ataque em
[`rounds/S2-loop-pos-quiz/attack-01.md`](../rounds/S2-loop-pos-quiz/attack-01.md))

**O que mudou**
- Nada no texto da proposta. A D6 caiu de 3 para 2 porque "mais próximos" e "horários
  reais" não têm referência nem fonte no texto, e a aposta some da versão canônica sem
  registro.

**O que aprendemos**
- A S2 não é independente: o painel só mostra algo real se a S3 produzir locais e agenda
  de grupo, e se o produto passar a saber o bairro. O modelo previsto não tem onde
  guardar horário semanal de grupo. Fonte: `data-model.md` §4–5; `backlog.md` item 12.
- O microcompromisso de sete dias não tem canal de volta dentro das decisões já tomadas:
  web sem push, e-mail com limite de 2 por hora, domínio não comprado, check-in só na v3.
  Fonte: `backlog.md`, "Decidido, não pendente"; 03 §3.
- Metade da aposta sobrevive na Big View: a demo mostra picos após o quiz (03 §4). A
  Jornada de Hábitos não aparece em fase nenhuma.
- O código atual recusa por escrito mostrar local que não existe. Fonte:
  `src/app/(publico)/esporte/[slug]/page.tsx`.
- Existe dado de degrau 2 nunca lido que responde duas premissas: o esporte em primeiro
  e o 👍/🤔/👎 gravados em `quiz_submissions`.

**Premissas ainda abertas**
- S2-a e S2-b · há locais e grupos com horário para os esportes e cidades reais ·
  letalidade: alta · próximo teste: leitura agregada das `quiz_submissions` (uma tarde) e
  busca manual para os pares mais frequentes (dois dias)
- S2-c · existe canal para o dia 7 · letalidade: alta para a Jornada · próximo teste:
  decisão escrita sobre canal e identidade, junto com a S1 (uma tarde)
- S2-d · o match é confiável o bastante para virar ida · letalidade: média · próximo
  teste: distribuição do 👍/🤔/👎 por esporte em primeiro (uma tarde)
- Risco mirado · a S2 combate "percepção de descartável", e a T0 sugere que o risco
  letal é não ir · letalidade: média · próximo teste: depende das entrevistas da T0 (S-b)
- Escopo · a Jornada de Hábitos foi cortada ou esquecida na Big View · letalidade: alta
  para a decidibilidade · próximo teste: perguntar a quem escreveu a v2 (uma conversa)

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a Ação Imediata tem valor, mas depende de dado que não existe, e
  a Jornada de Hábitos não tem como fechar o ciclo — então vai para `proposal-evidence`
  antes de decidir se a S2 é uma aposta própria ou a tela da S3.

**O que mudaria esta decisão**
- A busca manual achar locais e grupos com horário confirmado para os pares que
  concentram os resultados: a Ação Imediata pode ser testada à mão antes da S3, e a
  decisão vira Seguir para essa metade.
- Não existir canal para o dia 7 sem desfazer as decisões de e-mail e domínio: a decisão
  vira cortar a Jornada de Hábitos da S2, ou levá-la para `proposal-expand` atrás de
  outro mecanismo.
- O 👍/🤔/👎 mostrar 👎 concentrado em esportes ou perfis comuns: o painel não pode
  ancorar num esporte só, e a calibração vem antes da S2.

---
