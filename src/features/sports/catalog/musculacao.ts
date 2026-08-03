import type { Sport } from '../domain/sport'

export const musculacao: Sport = {
  slug: 'musculacao',
  name: 'Musculação',
  emoji: '💪',
  color: '#607D8B',
  tag: 'Esculpir o corpo com método e consistência',
  axes: { social: 1, intensity: 4, learningCurve: 2, outdoor: 1, structure: 5, sessionLength: 2 },
  requires: [],
  description:
    'A musculação é ciência aplicada ao corpo. Com método e consistência, ela transforma não só a aparência, mas a saúde metabólica, hormonal e óssea. É o esporte da autodisciplina — o único rival é você mesmo.',
  benefits: [
    'Aumento de massa muscular e metabolismo basal',
    'Saúde óssea e prevenção de osteoporose',
    'Melhora da postura e da força funcional',
    'Progressão mensurável e satisfatória',
    'Impacto positivo na saúde hormonal',
  ],
  fact: 'Depois dos 30 anos perdemos cerca de 1% de massa muscular por ano sem treino de força — a musculação reverte esse processo.',
  howToStart:
    'Comece com acompanhamento profissional por pelo menos um mês para aprender a técnica. Foque nos movimentos compostos: agachamento, levantamento terra, supino e remada. Técnica vale mais que carga.',
  where: [
    'Academias de bairro',
    'Academias low-cost',
    'Espaços de treinamento funcional',
    'Home gym básico',
  ],
}
