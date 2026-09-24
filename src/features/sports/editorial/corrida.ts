/**
 * Corrida: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-1.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const corrida: Editorial = {
  orientacao: {
    texto:
      'Recomenda-se que os adultos acumulem entre 150 e 300 minutos de [atividade física] por semana com intensidade moderada e/ou entre 75 e 150 minutos por semana de intensidade vigorosa.',
    autor: 'Autores do Guia de Atividade Física para a População Brasileira (Ministério da Saúde)',
  },
  duvidas: [
    {
      pergunta: 'Correr pouco já faz diferença?',
      resposta:
        'Num grande estudo, até menos de 51 minutos de corrida por semana já estiveram associados a menor risco de morte.',
    },
  ],
}
