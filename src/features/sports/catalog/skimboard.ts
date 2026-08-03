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
    'O skimboard é um esporte radical de praia. O atleta corre em direção a uma lâmina fina de água, lança a prancha e desliza sobre as ondas já quebradas. É explosivo, curto e viciante.',
  benefits: [
    'Melhora do equilíbrio e da coordenação motora',
    'Força e resistência nas pernas e no core',
    'Explosão muscular e agilidade',
    'Bem-estar mental e conexão com a natureza',
    'Criatividade e autoestima',
  ],
  fact: 'O Espírito Santo tem tradição na modalidade, com atletas locais em competições nacionais.',
  howToStart:
    'Escolha uma praia de maré baixa e areia lisa. Comece descalço, com deslizes curtos na beira, antes de tentar qualquer manobra.',
  where: ['Praias com faixa de maré ampla', 'Áreas de mar calmo', 'Eventos e encontros na praia'],
}
