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
    'No skate, você se equilibra sobre uma prancha com rodas e aprende a embalar, dando impulso com um dos pés. Dá para andar em pistas ou na rua, onde escadas, corrimãos e calçadas viram obstáculos para manobras.',
  benefits: [
    'Trabalha equilíbrio e propriocepção',
    'Praticantes relatam alívio do estresse',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'Aos 13 anos, Rayssa Leal ganhou a prata no street em Tóquio e se tornou a medalhista olímpica mais jovem da história do Brasil.',
  howToStart:
    'Numa aula para iniciantes, você trabalha coordenação, equilíbrio e a posição dos pés, e aprende a embalar o skate. Algumas escolas fornecem skate e equipamento de proteção, então pergunte antes de comprar. Vá alimentado, hidratado e de calça, que protege as pernas. O medo de cair é o maior obstáculo de quem começa depois dos 30, e os exercícios de equilíbrio ajudam a vencê-lo.',
  where: ['Skateparks públicos', 'Praças com rampas', 'Áreas urbanas planas', 'Eventos locais'],
}
