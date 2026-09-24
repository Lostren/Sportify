import type { Sport } from '../domain/sport'

export const jiuJitsu: Sport = {
  slug: 'jiu-jitsu',
  name: 'Jiu-Jitsu',
  emoji: '🥋',
  color: '#E74C3C',
  tag: 'A arte suave que fortalece corpo e mente',
  axes: { social: 4, intensity: 4, learningCurve: 4, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'O jiu-jitsu brasileiro é uma luta de agarre, com boa parte no chão, em que você busca controlar o outro e fazê-lo desistir com uma finalização. Foi adaptado para que pessoas menores dominassem adversários mais fortes.',
  benefits: [
    'Mais força e resistência muscular',
    'Melhor condicionamento cardiorrespiratório',
    'Menos gordura corporal',
    'Saúde mental e autoestima',
  ],
  fact: 'Em 2018, a família Gracie, que criou o jiu-jitsu brasileiro, foi declarada patrimônio cultural imaterial da cidade do Rio de Janeiro.',
  howToStart:
    'Na aula experimental, a academia costuma emprestar o kimono; por baixo, vá de camiseta e bermuda sem bolsos. Tem aquecimento, técnica mostrada pelo professor e treino em dupla, e você não é obrigado a lutar no primeiro dia. Leve água e chinelo, e vá com as unhas curtas e sem anéis ou brincos. Nos núcleos gratuitos de Vila Velha, pedem identidade e atestado médico.',
  where: [
    'Academias de artes marciais',
    'Clubes esportivos com tatame',
    'Projetos sociais de luta',
  ],
}
