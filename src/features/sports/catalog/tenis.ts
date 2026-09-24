import type { Sport } from '../domain/sport'

export const tenis: Sport = {
  slug: 'tenis',
  name: 'Tênis',
  emoji: '🎾',
  color: '#CDDC39',
  tag: 'Precisão, agilidade e elegância em quadra',
  axes: { social: 2, intensity: 4, learningCurve: 4, outdoor: 4, structure: 4, sessionLength: 4 },
  requires: [],
  description:
    'No tênis, você usa uma raquete para passar a bola por cima da rede, para o lado do adversário, em simples ou em duplas. Nas aulas para iniciantes, é comum usar bolas mais lentas e quadra menor.',
  benefits: [
    'Menor risco de morte cardiovascular',
    'Melhor aptidão aeróbia',
    'Menor percentual de gordura corporal',
    'Ossos mais saudáveis',
  ],
  fact: 'Num estudo dinamarquês com 8.577 pessoas, jogar tênis foi associado a 9,7 anos a mais de expectativa de vida em relação a quem era sedentário.',
  howToStart:
    'As primeiras aulas ensinam empunhadura, posicionamento, golpes básicos, movimentação e regras, com trocas de bola simplificadas. É comum usar espaço menor e bolas mais lentas. Vá com roupa que deixe braços e pernas livres e, se tiver, calçado para esportes de quadra. Na Grande Vitória, há escola com primeira aula gratuita e aulas de 60 minutos, que empresta raquete e bolas.',
  where: ['Clubes de tênis', 'Quadras municipais', 'Academias com quadra', 'Parques equipados'],
}
