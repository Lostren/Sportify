import type { Sport } from '../domain/sport'

export const volei: Sport = {
  slug: 'volei',
  name: 'Vôlei',
  emoji: '🏐',
  color: '#3498DB',
  tag: 'Leveza, timing e força de grupo',
  axes: { social: 5, intensity: 3, learningCurve: 3, outdoor: 3, structure: 2, sessionLength: 3 },
  requires: [],
  description:
    'O vôlei é o esporte do timing. Cada toque, levantamento e cortada é uma conversa silenciosa entre o time. No Brasil, das praias aos ginásios, o vôlei conecta pessoas de todos os perfis.',
  benefits: [
    'Trabalho de salto e explosão muscular',
    'Coordenação e timing refinados',
    'Trabalho em equipe obrigatório',
    'Versão de praia, com contato com a natureza',
    'Baixo índice de lesões em relação à intensidade',
  ],
  fact: 'O vôlei é o esporte coletivo com mais medalhas olímpicas na história do Brasil.',
  howToStart:
    'Procure grupos que jogam em praças, quadras públicas e praias. O vôlei de praia para iniciantes é um ótimo ponto de entrada — o ambiente é mais descontraído.',
  where: [
    'Praias (vôlei de areia)',
    'Quadras cobertas de clubes',
    'Ginásios municipais',
    'Praças e espaços públicos',
  ],
}
