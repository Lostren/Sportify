import type { Sport } from '../domain/sport'

export const escalada: Sport = {
  slug: 'escalada',
  name: 'Escalada',
  emoji: '🧗',
  color: '#795548',
  tag: 'A conquista vertical da mente e do corpo',
  axes: { social: 3, intensity: 4, learningCurve: 3, outdoor: 2, structure: 3, sessionLength: 3 },
  requires: [],
  description:
    'Escalar é resolver problemas com o corpo. Cada via é um enigma físico que exige força, estratégia, equilíbrio e coragem. A escalada indoor em boulder é perfeita para iniciantes e já entrega toda a experiência cognitiva do esporte.',
  benefits: [
    'Força de preensão, braços e core',
    'Resolução de problemas e foco intenso',
    'Superação de medos e construção de confiança',
    'Comunidade extremamente colaborativa',
    'Baixa barreira de entrada na versão indoor',
  ],
  fact: 'A escalada estreou nos Jogos Olímpicos em Tóquio 2020 e vem crescendo de forma consistente no Brasil.',
  howToStart:
    'Visite um ginásio de boulder. A primeira visita costuma incluir uma introdução, e não é preciso equipamento próprio: sapatilha e magnésio podem ser alugados.',
  where: [
    'Ginásios de escalada indoor',
    'Falésias e paredes naturais',
    'Parques com estruturas',
    'Centros esportivos',
  ],
}
