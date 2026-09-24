import type { Sport } from '../domain/sport'

export const kitesurf: Sport = {
  slug: 'kitesurf',
  name: 'Kitesurf',
  emoji: '🪁',
  color: '#40D0D0',
  tag: 'Velejar sobre as ondas com a força do vento',
  axes: { social: 4, intensity: 5, learningCurve: 5, outdoor: 5, structure: 3, sessionLength: 4 },
  requires: ['sea'],
  description:
    'No kitesurf, você fica sobre uma prancha e é puxado pelo vento por uma pipa grande, o kite, presa ao corpo por um trapézio. Você controla a direção e a força com uma barra ligada ao kite por linhas.',
  benefits: [
    'Combina esforço aeróbio e anaeróbio',
    'Trabalha bastante coxas e lombar',
    'Melhora da saúde mental e bem-estar',
  ],
  fact: 'O kitesurf só entrou nos Jogos Olímpicos em Paris 2024, com a Fórmula Kite, disputada na Baía de Marselha, e o maranhense Bruno Lobo representou o Brasil.',
  howToStart:
    'Num curso básico em Vila Velha, a primeira aula é teórica. Depois vêm um simulador, a "pipinha", o controle do kite e só então o bodydrag, quando você controla o kite dentro da água. Escolas brasileiras incluem equipamento, capacete, colete e comunicação por rádio. Saber nadar é requisito básico.',
  where: [
    'Praias de vento constante',
    'Enseadas abertas',
    'Escolas credenciadas de kitesurf',
    'Litoral norte e sul do estado',
  ],
}
