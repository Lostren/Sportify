import type { Sport } from '../domain/sport'

export const skimboard: Sport = {
  slug: 'skimboard',
  name: 'Skimboard',
  emoji: '🌊',
  color: '#C19A6B',
  tag: 'Surfe na beira da areia: adrenalina e equilíbrio',
  axes: { social: 3, intensity: 4, learningCurve: 4, outdoor: 5, structure: 1, sessionLength: 2 },
  requires: ['sea'],
  description:
    'No skimboard, você corre em direção à onda na beira da água, lança a prancha e pula sobre ela para deslizar. O esporte combina elementos de surf, skate e snowboard.',
  benefits: [
    'Menor mortalidade por doenças crônicas',
    'Melhora da saúde mental',
    'Mais autoestima e sensação de bem-estar',
  ],
  fact: 'Os primeiros skimboards eram discos arredondados de sequoia, feitos por salva-vidas de Laguna Beach, na Califórnia, para deslizar sobre a água.',
  howToStart:
    'O movimento básico é correr em direção à onda, lançar a prancha e pular sobre ela. Tudo acontece na beira da água, perto da areia. Na Grande Vitória, Camburi e a Praia da Costa têm extensas áreas de maré rasa e ondas que quebram perto da costa na maré cheia.',
  where: ['Praias com faixa de maré ampla', 'Áreas de mar calmo', 'Eventos e encontros na praia'],
}
