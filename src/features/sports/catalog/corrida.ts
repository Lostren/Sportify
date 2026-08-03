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
    'Uma das atividades mais democráticas que existem — você precisa de um par de tênis e vontade. É ao mesmo tempo meditação e explosão, solidão e comunidade. Cada quilômetro te molda não só fisicamente, mas mentalmente.',
  benefits: [
    'Saúde cardiovascular elevada',
    'Liberação de endorfina (o famoso runner’s high)',
    'Melhora do sono e redução de estresse',
    'Queima calórica eficiente',
    'Pode ser praticada em qualquer lugar',
  ],
  fact: 'Correr 30 minutos por dia reduz em até 45% o risco de doenças cardíacas.',
  howToStart:
    'Comece pelo método corrida e caminhada: alterne 1 minuto correndo e 2 caminhando, por 20 minutos, 3x por semana. Em cerca de 8 semanas dá para completar 5 km sem parar.',
  where: ['Parques públicos', 'Pistas de atletismo', 'Calçadões da praia', 'Trilhas urbanas'],
}
