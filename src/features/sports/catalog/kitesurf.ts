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
    'No kitesurf o atleta usa um kite para deslizar sobre a água com uma prancha, misturando surf, windsurf e parapente. É o esporte mais exigente do catálogo em aprendizado — e um dos que mais recompensam quem persiste.',
  benefits: [
    'Condicionamento cardiovascular e muscular',
    'Melhora do equilíbrio e dos reflexos',
    'Força física e resistência',
    'Alívio do estresse e conexão com a natureza',
    'Comunidade unida em torno das condições de vento',
  ],
  fact: 'A curva inicial é sempre com instrutor: o controle do kite é treinado em terra firme antes de qualquer contato com a água.',
  howToStart:
    'Faça aulas em escola credenciada, sem exceção — é uma modalidade em que aprender sozinho é perigoso. As primeiras horas são de controle do kite em terra.',
  where: [
    'Praias de vento constante',
    'Enseadas abertas',
    'Escolas credenciadas de kitesurf',
    'Litoral norte e sul do estado',
  ],
}
