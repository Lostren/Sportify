import type { Sport } from '../domain/sport'

export const surf: Sport = {
  slug: 'surf',
  name: 'Surf',
  emoji: '🏄',
  color: '#1ABC9C',
  tag: 'Dançar com o oceano',
  axes: { social: 3, intensity: 4, learningCurve: 5, outdoor: 5, structure: 1, sessionLength: 4 },
  requires: ['sea'],
  description:
    'Surf não é só esporte — é estilo de vida e conexão com a natureza no estado mais bruto. A sensação de pegar uma onda não tem equivalente. O oceano ensina paciência, humildade e presença, nessa ordem.',
  benefits: [
    'Força de core, braços e pernas',
    'Equilíbrio e propriocepção avançados',
    'Conexão profunda com a natureza',
    'Bem-estar mental e redução de ansiedade',
    'Comunidade com valores próprios',
  ],
  fact: 'Uma hora de surf aciona mais de 20 grupos musculares e gasta entre 400 e 600 calorias.',
  howToStart:
    'Procure uma escola na praia mais próxima. Aula com instrutor é essencial no início, por segurança e técnica. Em 5 a 10 aulas a maioria já consegue ficar de pé na prancha.',
  where: ['Escolas de surf', 'Praias de ondas para iniciantes', 'Piscinas de ondas'],
}
