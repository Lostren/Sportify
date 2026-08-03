import type { Sport } from '../domain/sport'

export const futebol: Sport = {
  slug: 'futebol',
  name: 'Futebol',
  emoji: '⚽',
  color: '#4CAF50',
  tag: 'A paixão nacional que move corpos',
  axes: { social: 5, intensity: 4, learningCurve: 2, outdoor: 4, structure: 1, sessionLength: 3 },
  requires: [],
  description:
    'No Brasil, futebol não é só esporte — é cultura, identidade e comunidade. É a atividade que mais une pessoas, mistura gerações e cria amizades que duram décadas. E é um treino intervalado natural: você corre, freia, acelera e pula sem perceber.',
  benefits: [
    'Condicionamento cardiorrespiratório completo',
    'Desenvolve agilidade, reflexo e coordenação',
    'Trabalho em equipe e inteligência coletiva',
    'Sociabilidade e rede de amizades',
    'Treino funcional sem parecer treino',
  ],
  fact: 'Um jogador percorre em média 10 a 12 km por partida, com sprints de alta intensidade a cada 90 segundos.',
  howToStart:
    'Encontre uma pelada perto de você — praticamente todo bairro tem. Comece pelos jogos recreativos de fim de semana, onde o ambiente costuma ser receptivo com iniciantes.',
  where: [
    'Campos de várzea do bairro',
    'Society e futsal',
    'Campos públicos municipais',
    'Clubes de bairro',
  ],
}
