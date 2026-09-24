import type { Sport } from '../domain/sport'

export const musculacao: Sport = {
  slug: 'musculacao',
  name: 'Musculação',
  emoji: '💪',
  color: '#607D8B',
  tag: 'Esculpir o corpo com método e consistência',
  axes: { social: 1, intensity: 4, learningCurve: 2, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'Musculação é o treino de força com pesos e aparelhos, em que os músculos trabalham contra uma resistência. Com orientação de um profissional de Educação Física, ela aumenta a força e a massa muscular.',
  benefits: [
    'Mais força e massa muscular',
    'Associada a menor mortalidade geral',
    'Associada a menor risco de diabetes',
    'Reduz sintomas de depressão',
  ],
  fact: 'Com a idade, a força costuma cair de 2 a 5 vezes mais rápido que a massa muscular, segundo estudos que mediram as duas nas mesmas pessoas.',
  howToStart:
    'Vá de roupa de ginástica e tênis e peça ajuda ao profissional da academia: você tem direito a orientação adequada. Nos aparelhos, a dica de um especialista é alinhar suas articulações com as do equipamento. Sentir-se inseguro no começo é normal. Dor muscular pode aparecer, com pico entre 24 e 72 horas, e o corpo leva cerca de duas semanas para começar a se adaptar.',
  where: [
    'Academias de bairro',
    'Academias low-cost',
    'Espaços de treinamento funcional',
    'Home gym básico',
  ],
}
