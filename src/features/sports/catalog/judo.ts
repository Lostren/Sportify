import type { Sport } from '../domain/sport'

export const judo: Sport = {
  slug: 'judo',
  name: 'Judô',
  emoji: '🥋',
  color: '#F7D117',
  tag: 'Caminho suave para o corpo e a mente',
  axes: { social: 3, intensity: 5, learningCurve: 4, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'O judô é uma luta olímpica criada no Japão, em 1882, em que o objetivo principal é projetar o outro, ou seja, derrubá-lo no tatame. Antes de aprender a derrubar, você aprende a cair sem se machucar.',
  benefits: [
    'Associado a ossos mais saudáveis',
    'Mais força, equilíbrio e flexibilidade',
    'Saúde mental e autoestima',
  ],
  fact: 'Com 28 medalhas olímpicas, sendo 5 de ouro, o judô é o esporte que mais deu medalhas ao Brasil.',
  howToStart:
    'A aula começa com aquecimento, e logo você aprende as quedas (ukemi), a forma segura de cair, além de posturas e os primeiros golpes. Não precisa comprar o judogi, a roupa de treino, logo de cara: muitas escolas oferecem material nos primeiros treinos. Iniciante usa faixa branca. Nos núcleos gratuitos de Vila Velha, pedem identidade e atestado médico.',
  where: [
    'Academias e clubes de judô',
    'Projetos sociais e escolas',
    'Centros esportivos e SESC',
    'Ginásios cobertos',
  ],
}
