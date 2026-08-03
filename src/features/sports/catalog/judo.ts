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
    'O judô é arte marcial e esporte olímpico de origem japonesa que integra mente, corpo e espírito. No tatame, o judoca usa a energia do adversário a seu favor, aprendendo disciplina, foco e equilíbrio.',
  benefits: [
    'Condicionamento físico integral e flexibilidade',
    'Coordenação motora e equilíbrio aprimorados',
    'Disciplina, foco e autocontrole',
    'Autoestima e autoconfiança',
    'Respeito mútuo e senso de comunidade',
  ],
  fact: 'A UNESCO considera o judô a atividade esportiva mais indicada para crianças e jovens.',
  howToStart:
    'Procure uma academia ou projeto social da sua região. As primeiras aulas são de quedas e projeções — o judogui pode ser adquirido depois de decidir que vai continuar.',
  where: [
    'Academias e clubes de judô',
    'Projetos sociais e escolas',
    'Centros esportivos e SESC',
    'Ginásios cobertos',
  ],
}
