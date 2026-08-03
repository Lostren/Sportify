import type { Sport } from '../domain/sport'

export const crossfit: Sport = {
  slug: 'crossfit',
  name: 'CrossFit',
  emoji: '🏋️',
  color: '#FF3333',
  tag: 'Força, resistência e comunidade intensa',
  axes: { social: 4, intensity: 5, learningCurve: 3, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'CrossFit transforma rotina em ritual. Cada treino é diferente, cronometrado e te desafia no limite. A comunidade é um dos maiores ativos: você entra numa box e sai com gente que te empurra além do que acreditava ser possível.',
  benefits: [
    'Ganho de força e condicionamento simultâneos',
    'Variedade total — nunca dois treinos iguais',
    'Comunidade extremamente engajada',
    'Resultado perceptível em 4 a 6 semanas',
    'Melhora da postura e mobilidade',
  ],
  fact: 'O Brasil é o segundo maior mercado mundial de boxes de CrossFit.',
  howToStart:
    'Procure uma box e peça o programa de fundamentos (on-ramp): 2 a 4 semanas ensinando os movimentos base antes de entrar nas aulas regulares.',
  where: ['Boxes de CrossFit', 'Academias afiliadas', 'Espaços de treinamento funcional'],
}
