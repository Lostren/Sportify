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
    'A água resiste sem machucar e acolhe sem afundar. A natação trabalha todos os grupos musculares ao mesmo tempo enquanto o impacto nas articulações é quase zero. É o esporte que acompanha qualquer idade.',
  benefits: [
    'Trabalha praticamente todos os músculos do corpo',
    'Zero impacto nas articulações',
    'Excelente para reabilitação e longevidade',
    'Melhora a capacidade pulmonar',
    'Reduz ansiedade e promove foco mental',
  ],
  fact: 'Uma hora de natação queima entre 500 e 700 calorias, comparável à corrida sem estressar os joelhos.',
  howToStart:
    'Procure uma piscina com turmas para iniciantes. Aprenda os estilos progressivamente, começando pelo crawl. Em cerca de 3 meses já se nada 1 km confortavelmente.',
  where: [
    'Clubes esportivos',
    'SESI e SESC',
    'Piscinas públicas municipais',
    'Academias com piscina',
  ],
}
