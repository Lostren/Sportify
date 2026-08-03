import type { Sport } from '../domain/sport'

export const skate: Sport = {
  slug: 'skate',
  name: 'Skate',
  emoji: '🛹',
  color: '#575757',
  tag: 'Estilo e manobras na cena urbana',
  axes: { social: 4, intensity: 3, learningCurve: 5, outdoor: 4, structure: 1, sessionLength: 2 },
  requires: [],
  description:
    'O skate é mais que esporte: é expressão cultural urbana. Surgiu nos anos 1960 como o surf do asfalto e mantém até hoje uma cena própria, com código e estética próprios. Exige persistência — errar muito faz parte do método.',
  benefits: [
    'Coordenação e equilíbrio corporal',
    'Força e resistência muscular',
    'Resistência aeróbica moderada',
    'Bem-estar mental',
    'Criatividade e autoconfiança',
  ],
  fact: 'O skate entrou no programa olímpico em Tóquio 2020 e o Brasil subiu ao pódio já na estreia.',
  howToStart:
    'Comece com um skate básico e equipamento de proteção. Procure uma pista pública e dedique as primeiras sessões só a equilíbrio e impulso, antes de qualquer manobra.',
  where: ['Skateparks públicos', 'Praças com rampas', 'Áreas urbanas planas', 'Eventos locais'],
}
