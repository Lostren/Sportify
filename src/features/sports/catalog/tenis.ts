import type { Sport } from '../domain/sport'

export const tenis: Sport = {
  slug: 'tenis',
  name: 'Tênis',
  emoji: '🎾',
  color: '#CDDC39',
  tag: 'Precisão, agilidade e elegância em quadra',
  axes: { social: 2, intensity: 4, learningCurve: 4, outdoor: 4, structure: 4, sessionLength: 4 },
  requires: [],
  description:
    'O tênis é um esporte para a vida inteira. Exige técnica, tática e resistência ao mesmo tempo. Jogar bem leva tempo, mas cada fase do aprendizado já é gratificante — e a troca de bolas entre dois jogadores é quase uma conversa.',
  benefits: [
    'Reflexo e agilidade lateral refinados',
    'Queima calórica alta por partida',
    'Foco mental e estratégia constante',
    'Pode ser praticado até a terceira idade',
    'Equilíbrio entre o social e o competitivo',
  ],
  fact: 'Jogar tênis com regularidade está associado a uma expectativa de vida quase 10 anos maior do que a de quem não pratica esportes.',
  howToStart:
    'Procure quadras públicas ou clubes com programa de iniciação. Cerca de 10 aulas com professor já dão base para jogar de forma recreativa, e raquete costuma ser emprestada no início.',
  where: ['Clubes de tênis', 'Quadras municipais', 'Academias com quadra', 'Parques equipados'],
}
