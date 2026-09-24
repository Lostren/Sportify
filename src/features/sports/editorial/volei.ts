/**
 * Vôlei: gerado por `npm run esportes:textos` a partir de `data/esportes/pesquisa-parte-2.md`.
 * Não edite à mão; corrija a pesquisa e converta de novo (`scripts/esportes/converter.ts`).
 */
import type { Editorial } from '../domain/editorial'

export const volei: Editorial = {
  historiaCurta:
    'O vôlei nasceu em 1895, nos Estados Unidos, criado por William G. Morgan na ACM de Holyoke. No Brasil, a primeira partida registrada foi em 1915, no Colégio Marista do Recife. Depois, a ACM de São Paulo ajudou a espalhar o esporte pelo país.',
  historiaCompleta:
    'O vôlei nasceu em 1895, quando William G. Morgan, diretor de Educação Física da ACM de Holyoke, nos Estados Unidos, quis criar um jogo menos desgastante que o basquete. A rede ficava a 1,98 m, e a primeira bola era de basquete. No Brasil, a primeira partida registrada foi em 1915, no Colégio Marista do Recife, e a ACM de São Paulo ajudou a difundir o esporte. A Confederação Brasileira de Voleibol nasceu em 1954, e o vôlei entrou nos Jogos Olímpicos em Tóquio 1964. O vôlei de praia surgiu nas areias da Califórnia por volta dos anos 1920. Nele, o capixaba Alison Cerutti foi campeão olímpico na Rio 2016.',
  orientacao: {
    texto:
      '"Manutenção da hidratação: antes durante e após o exercício. Disponibilidade de fluidos para ingestão periódica durante atividades prolongadas."',
    autor: 'Sociedade Brasileira de Medicina do Exercício e do Esporte (SBMEE)',
  },
  duvidas: [
    {
      pergunta: 'Nunca joguei. Tem turma para mim?',
      resposta:
        'Tem. Escolinhas de vôlei de praia da Grande Vitória têm turma de iniciante para quem nunca jogou e categoria para adultos.',
    },
    {
      pergunta: 'Como é uma aula?',
      resposta:
        'Em uma escola da Grande Vitória, a aula dura 1h30: metade do tempo é treino e a outra metade é jogo.',
    },
    {
      pergunta: 'Vou me machucar?',
      resposta:
        'Como em todo esporte, pode acontecer. As lesões mais comuns no vôlei são de tornozelo, joelho e ombro, e a prevenção reduz esse risco.',
    },
  ],
  noEspiritoSanto:
    'Nascido em Cachoeiro de Itapemirim, Alison Cerutti descobriu o vôlei aos 11 anos, quando a família se mudou para Vitória. No vôlei de praia, foi prata em Londres 2012 e ouro na Rio 2016, com Bruno Schmidt.',
  custo:
    'Escolinha de vôlei de praia em Vitória: mensalidade de R$ 232, mais matrícula de R$ 75 (set/2026).',
}
