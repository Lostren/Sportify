# Decision Log — X1 · Atrito 1 para quem acha que não gosta de exercício

Uma entrada por rodada, a mais recente no topo. O log existe para responder a pergunta
que sempre volta três meses depois: *por que decidimos assim, e o que a gente sabia na
hora?*

Não edite entradas antigas. Uma decisão revertida vira entrada nova que aponta para a
anterior — o valor do log está justamente em mostrar as viradas.

---

## 2026-09-15 — rodada 1 · `proposal-expand`

**Placar**: — → 18/35 · — → Rascunho
(primeira rodada; [`rounds/X1-atrito-1/expand-01.md`](../rounds/X1-atrito-1/expand-01.md))

**O que mudou**
- A aposta passou a existir. Ela nasce da rodada de evidência da T0, não dos documentos
  de expansão.
- O problema foi escrito sem a solução, e o produto atual (quiz e ficha) virou uma das
  dez alternativas, não o ponto fixo.

**O que aprendemos**
- **O quiz atual pressupõe exercício.** As dez perguntas falam de treino, esforço e "se
  exercitar". Nenhuma usa o que a pessoa já tentou e largou, e o tempo só aparece como
  duração da sessão. Fonte: `src/features/quiz/domain/questions.ts`.
- **Gostar só se verifica experimentando.** Toda alternativa que só melhora a previsão
  resolve metade do problema. É o que decidiu a comparação. Fonte: expansão, §1 e §4.
- **A escolhida, D (trilha de experimentação), carrega o núcleo da F (aprender com o
  resultado).** Não é preciso escolher entre ajudar esta pessoa e melhorar o match dos
  próximos. Fonte: expansão, §5.

**Premissas ainda abertas**
- Quem não vai a uma experiência vai a uma de três? · letalidade: alta · próximo teste:
  variante do concierge no evento (metade recebe três opções)
- "Não gostar" é o atrito 1 disfarçado · letalidade: alta · próximo teste: pergunta do
  formulário do concierge ([`material-estande.md`](../rounds/E1-evento/material-estande.md) §2)
- Há primeira experiência barata e confirmável por esporte em Vitória e Vila Velha ·
  letalidade: média · próximo teste: contato pré-evento com os grupos priorizados
- Há canal para o "foi?" · letalidade: média · próximo teste: decisão de canal (S2, ataque 2)

**Decisão desta rodada**
- [ ] Seguir  [x] Corrigir  [ ] Parar
- Motivo, em uma frase: a D é a melhor opção pelo critério fixado, mas nada será
  construído antes de o evento dizer se três experiências levam mais gente a ir do que
  uma.

**O que mudaria esta decisão**
- A variante de três opções ter comparecimento igual ou menor que a de uma: a escolhida
  passa a ser a C (anti-match), que melhora a descoberta sem pedir mais esforço.
- Quase ninguém no concierge disser que experimentou algo e concluiu que não gostava: a
  X1 perde o problema, e a próxima rodada volta à B (tempo), que ataca o motivo número
  um da PNAD.

---
