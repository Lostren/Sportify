import type { Sport } from '../domain/sport'

export const ciclismo: Sport = {
  slug: 'ciclismo',
  name: 'Ciclismo',
  emoji: '🚴',
  color: '#F39C12',
  tag: 'Velocidade, paisagem e liberdade total',
  axes: { social: 3, intensity: 3, learningCurve: 2, outdoor: 5, structure: 2, sessionLength: 4 },
  requires: [],
  description:
    'Pedalar é um dos prazeres mais puros que existem. A bicicleta amplifica a experiência do mundo ao redor enquanto trabalha seu corpo de forma eficiente. Do ciclismo urbano ao mountain bike, há um estilo para cada perfil.',
  benefits: [
    'Associado a vida mais longa',
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
  ],
  fact: 'Num estudo que acompanhou dinamarqueses por até 25 anos, quem pedalava viveu em média 3,7 anos a mais que quem era sedentário.',
  howToStart:
    'Comece com passeios leves de 20 a 30 minutos no fim de semana. Ajustar a altura do selim corretamente é o detalhe que mais evita desconforto e lesão.',
  where: [
    'Ciclovias e ciclofaixas da cidade',
    'Parques com pistas',
    'Trilhas e estradas vicinais',
    'Velódromos',
  ],
}
