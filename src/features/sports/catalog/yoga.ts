import type { Sport } from '../domain/sport'

export const yoga: Sport = {
  slug: 'yoga',
  name: 'Yoga',
  emoji: '🧘',
  color: '#9B59B6',
  tag: 'O equilíbrio que transforma de dentro pra fora',
  axes: { social: 2, intensity: 2, learningCurve: 2, outdoor: 2, structure: 3, sessionLength: 2 },
  requires: [],
  description:
    'O yoga é uma prática antiga, nascida na Índia, que trabalha corpo e mente com posturas, técnicas de respiração e meditação. Existem vários estilos, como o hatha-yoga.',
  benefits: [
    'Ajuda a reduzir o estresse',
    'Pode aliviar sintomas de ansiedade',
    'Pode melhorar a qualidade do sono',
  ],
  fact: 'Desde 2016, o yoga faz parte da lista de Patrimônio Cultural Imaterial da UNESCO, numa candidatura apresentada pela Índia.',
  howToStart:
    'Uma aula de yoga trabalha o corpo e a mente e costuma se associar à meditação. Há estilos diferentes, como o hatha-yoga. Se quiser começar sem pagar, pergunte na sua Unidade Básica de Saúde, porque a oferta de yoga no SUS varia de cidade para cidade.',
  where: ['Estúdios de yoga', 'Parques, ao ar livre', 'Em casa, com aula guiada', 'SESC'],
}
