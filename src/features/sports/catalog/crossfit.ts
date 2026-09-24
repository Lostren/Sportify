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
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'CrossFit é uma marca registrada: cada box paga uma licença própria para poder usar o nome.',
  howToStart: 'Em Vitória, há boxes que oferecem aula experimental grátis, marcada pelo WhatsApp.',
  where: ['Boxes de CrossFit', 'Academias afiliadas', 'Espaços de treinamento funcional'],
}
