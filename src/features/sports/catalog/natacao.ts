import type { Sport } from '../domain/sport'

export const natacao: Sport = {
  slug: 'natacao',
  name: 'Natação',
  emoji: '🏊',
  color: '#00A8CC',
  tag: 'O esporte mais completo do corpo',
  axes: { social: 2, intensity: 4, learningCurve: 3, outdoor: 1, structure: 4, sessionLength: 2 },
  requires: [],
  description:
    'Na natação, você se desloca na água com braços e pernas, em estilos como crawl, costas, peito e borboleta. Dá para nadar em piscina ou em águas abertas, como mar, lago e rio.',
  benefits: [
    'Associada a menor mortalidade geral',
    'Associada a menor mortalidade cardiovascular',
    'Melhora da saúde mental',
  ],
  fact: 'Num estudo que acompanhou 8.577 moradores de Copenhague por até 25 anos, nadar esteve associado a 3,4 anos a mais de expectativa de vida, comparado ao sedentarismo.',
  howToStart:
    'Procure uma piscina com turmas para iniciantes. Aprenda os estilos progressivamente, começando pelo crawl.',
  where: [
    'Clubes esportivos',
    'SESI e SESC',
    'Piscinas públicas municipais',
    'Academias com piscina',
  ],
}
