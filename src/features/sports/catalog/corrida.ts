import type { Sport } from '../domain/sport'

export const corrida: Sport = {
  slug: 'corrida',
  name: 'Corrida',
  emoji: '🏃',
  color: '#FF6B35',
  tag: 'Liberdade em movimento',
  axes: { social: 2, intensity: 3, learningCurve: 1, outdoor: 5, structure: 3, sessionLength: 2 },
  requires: [],
  description:
    'Uma das atividades mais democráticas que existem — você precisa de um par de tênis e vontade. É ao mesmo tempo meditação e explosão, solidão e comunidade.',
  benefits: [
    'Menor risco de morte cardiovascular',
    'Associada a vida mais longa',
    'Melhora da saúde mental',
  ],
  fact: 'Num estudo com mais de 55 mil adultos, correr menos de 51 minutos por semana já esteve ligado a um risco menor de morte.',
  howToStart:
    'Comece pelo método corrida e caminhada: alterne 1 minuto correndo e 2 caminhando, por 20 minutos, 3x por semana. Em cerca de 8 semanas dá para completar 5 km sem parar.',
  where: ['Parques públicos', 'Pistas de atletismo', 'Calçadões da praia', 'Trilhas urbanas'],
}
