import type { Sport } from '../domain/sport'

export const danca: Sport = {
  slug: 'danca',
  name: 'Dança',
  emoji: '💃',
  color: '#E91E63',
  tag: 'Mover o corpo como expressão de alegria',
  axes: { social: 5, intensity: 3, learningCurve: 2, outdoor: 1, structure: 2, sessionLength: 2 },
  requires: [],
  description:
    'Dançar é um dos atos mais humanos que existem — e também um dos exercícios mais completos. Zumba, forró, samba, street dance: cada estilo é uma celebração. Você gasta energia sem perceber, porque está se divertindo.',
  benefits: [
    'Coordenação motora e ritmo desenvolvidos',
    'Alta queima calórica com leveza',
    'Sociabilidade e expressão emocional',
    'Melhora do humor comprovada',
    'Memória e cognição estimuladas',
  ],
  fact: 'Uma aula de Zumba gasta entre 400 e 600 calorias em 60 minutos.',
  howToStart:
    'Procure aulas em SESC, academias ou centros culturais. A primeira aula pode parecer caótica — isso é normal e faz parte da graça.',
  where: [
    'Academias com aulas coletivas',
    'SESC e centros culturais',
    'Escolas de dança',
    'Aulas abertas em praças',
  ],
}
