import type { Sport } from '../domain/sport'

export const jiuJitsu: Sport = {
  slug: 'jiu-jitsu',
  name: 'Jiu-Jitsu',
  emoji: '🥋',
  color: '#E74C3C',
  tag: 'A arte suave que fortalece corpo e mente',
  axes: { social: 4, intensity: 4, learningCurve: 4, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'O Jiu-Jitsu brasileiro é xadrez com o corpo — estratégia, técnica e inteligência valem mais que força bruta. Você aprende a se defender, a respirar sob pressão e a respeitar limites: os seus e os do outro.',
  benefits: [
    'Defesa pessoal real e eficiente',
    'Força funcional e resistência muscular',
    'Disciplina mental e controle emocional',
    'Comunidade com forte espírito de equipe',
    'Progressão clara pelo sistema de faixas',
  ],
  fact: 'Praticantes de Jiu-Jitsu apresentam níveis menores de ansiedade e maior resiliência emocional.',
  howToStart:
    'Procure uma academia de BJJ — a primeira aula costuma ser gratuita. Não é preciso condicionamento prévio: o próprio treino te condiciona enquanto você aprende.',
  where: [
    'Academias de artes marciais',
    'Clubes esportivos com tatame',
    'Projetos sociais de luta',
  ],
}
