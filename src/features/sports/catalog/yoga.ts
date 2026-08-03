import type { Sport } from '../domain/sport'

export const yoga: Sport = {
  slug: 'yoga',
  name: 'Yoga',
  emoji: '🧘',
  color: '#9B59B6',
  tag: 'O equilíbrio que transforma de dentro pra fora',
  axes: { social: 2, intensity: 2, learningCurve: 2, outdoor: 2, structure: 3, sessionLength: 2 },
  requires: [],
  description:
    'Yoga é muito mais que alongamento. É uma prática milenar que integra corpo, mente e respiração. É o contraponto de um mundo acelerado — e um dos melhores preventivos para lesões em outros esportes.',
  benefits: [
    'Flexibilidade e mobilidade articular',
    'Redução comprovada de estresse e ansiedade',
    'Melhora do foco e da clareza mental',
    'Fortalecimento do core e da postura',
    'Qualidade do sono melhorada',
  ],
  fact: 'Praticar yoga 3x por semana reduz o nível de cortisol, o hormônio do estresse, em até 30%.',
  howToStart:
    'Comece por uma turma de iniciantes ou por Hatha Yoga, que é mais lento. Com 20 minutos por dia já se percebe diferença em cerca de 2 semanas.',
  where: ['Estúdios de yoga', 'Parques, ao ar livre', 'Em casa, com aula guiada', 'SESC'],
}
