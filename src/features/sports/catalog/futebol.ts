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
    'No futebol, dois times de até 11 jogadores, um deles o goleiro, disputam a bola para colocá-la no gol adversário. No society, são sete por time, num campo menor de grama sintética.',
  benefits: [
    'Mais condicionamento aeróbico',
    'Ajuda a baixar a pressão arterial',
    'Menos gordura corporal',
    'Frequência cardíaca de repouso mais baixa',
  ],
  fact: 'Em jogos de elite, um jogador corre cerca de 10 km em 90 minutos, com o coração batendo perto de 80% a 90% da frequência máxima.',
  howToStart:
    'Um jeito de começar é o society: sete jogadores por time, campo de grama sintética e um calçado próprio, a chuteira society. Se você tem pressão alta, diabetes ou obesidade, o guia do Ministério da Saúde recomenda começar com esforço baixo e períodos curtos, aumentando aos poucos.',
  where: [
    'Campos de várzea do bairro',
    'Society e futsal',
    'Campos públicos municipais',
    'Clubes de bairro',
  ],
}
