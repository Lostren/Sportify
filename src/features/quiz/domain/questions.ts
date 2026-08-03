import type { Axis, AxisValue, Requirement } from '@/features/sports/domain/axes'

export type QuestionOption = {
  text: string
  /** Onde esta resposta posiciona a pessoa. Um eixo omitido simplesmente não é medido aqui. */
  contributes?: Partial<Record<Axis, AxisValue>>
  /** Requisitos que esta resposta libera (ex.: tem acesso ao mar). */
  grants?: readonly Requirement[]
}

export type Question = {
  id: string
  emoji: string
  microcopy: string
  prompt: string
  options: readonly QuestionOption[]
}

/**
 * As 10 perguntas.
 *
 * Regras que o protótipo violava e que os testes agora garantem:
 *
 * 1. Nenhuma pergunta pode repetir as contribuições de outra. No protótipo, Q1≡Q2 e
 *    Q3≡Q8 eram cópias exatas — 10 perguntas medindo 8 coisas, com dois eixos contados
 *    em dobro.
 * 2. A pergunta tem que medir o eixo sobre o qual ela pergunta. A Q1 do protótipo
 *    perguntava sobre convívio e premiava futebol e basquete para quem respondia
 *    "prefiro ficar na minha".
 * 3. Todo eixo precisa de pelo menos uma pergunta que o meça.
 *
 * Eixos medidos mais de uma vez são MÉDIA, nunca soma — perguntar duas vezes sobre
 * convívio aumenta a confiança na leitura, não o peso do eixo.
 */
export const QUIZ_QUESTIONS: readonly Question[] = [
  {
    id: 'convivio',
    emoji: '👥',
    microcopy: 'Sem resposta certa — é só pra te conhecer.',
    prompt: 'Você prefere se exercitar de que jeito?',
    options: [
      {
        text: 'Sozinho, no meu ritmo, sem depender de ninguém',
        contributes: { social: 1 },
      },
      {
        text: 'Com uma ou duas pessoas, algo mais reservado',
        contributes: { social: 3 },
      },
      {
        text: 'Num grupo grande, com bastante gente em volta',
        contributes: { social: 5 },
      },
    ],
  },
  {
    id: 'esforco',
    emoji: '⚡',
    microcopy: 'Pensa no que você aguentaria repetir toda semana.',
    prompt: 'Qual é o esforço ideal pra você num treino?',
    options: [
      {
        text: 'Leve — quero terminar melhor do que comecei, sem sofrer',
        contributes: { intensity: 1 },
      },
      {
        text: 'Moderado — cansar de verdade, mas sem me arrastar depois',
        contributes: { intensity: 3 },
      },
      {
        text: 'Pesado — gosto de chegar no limite',
        contributes: { intensity: 5 },
      },
    ],
  },
  {
    id: 'ambiente',
    emoji: '🌤️',
    microcopy: 'Onde você se imagina de verdade.',
    prompt: 'Que tipo de lugar te dá mais vontade de ir?',
    options: [
      {
        text: 'Espaço fechado — academia, estúdio, ginásio',
        contributes: { outdoor: 1 },
      },
      {
        text: 'Tanto faz, me adapto ao que tiver',
        contributes: { outdoor: 3 },
      },
      {
        text: 'Ao ar livre — rua, parque, praia',
        contributes: { outdoor: 5 },
      },
    ],
  },
  {
    id: 'estrutura',
    emoji: '🗺️',
    microcopy: 'Sobre ter um plano ou não.',
    prompt: 'Como você funciona melhor?',
    options: [
      {
        text: 'Liberdade total — apareço e faço o que der vontade',
        contributes: { structure: 1 },
      },
      {
        text: 'Um roteiro leve ajuda, mas sem cobrança',
        contributes: { structure: 3 },
      },
      {
        text: 'Quero programa, progressão e alguém acompanhando',
        contributes: { structure: 5 },
      },
    ],
  },
  {
    id: 'paciencia',
    emoji: '⏳',
    microcopy: 'Aqui a honestidade importa mais que a ambição.',
    prompt: 'Quanto tempo você topa levar até se sentir minimamente bom?',
    options: [
      {
        text: 'Quero conseguir participar já na primeira vez',
        contributes: { learningCurve: 1 },
      },
      {
        text: 'Algumas semanas até pegar o jeito, tudo bem',
        contributes: { learningCurve: 3 },
      },
      {
        text: 'Topo meses de frustração se a recompensa valer a pena',
        contributes: { learningCurve: 5 },
      },
    ],
  },
  {
    id: 'duracao',
    emoji: '⏰',
    microcopy: 'O que cabe na sua semana de verdade, não a ideal.',
    prompt: 'Quanto tempo você consegue reservar por sessão?',
    options: [
      {
        text: 'Até uns 40 minutos',
        contributes: { sessionLength: 1 },
      },
      {
        text: 'Perto de 1 hora',
        contributes: { sessionLength: 3 },
      },
      {
        text: 'Mais de 2 horas, quando dá',
        contributes: { sessionLength: 5 },
      },
    ],
  },
  {
    id: 'motivacao',
    emoji: '🔁',
    microcopy: 'O que te tira da cama no dia seguinte.',
    prompt: 'O que mais te faria voltar?',
    options: [
      {
        text: 'Ver minha própria evolução acontecendo',
        contributes: { social: 1, structure: 4 },
      },
      {
        text: 'O hábito em si — a rotina já me segura',
        contributes: { social: 3, structure: 3 },
      },
      {
        text: 'As pessoas que estariam lá me esperando',
        contributes: { social: 5, structure: 2 },
      },
    ],
  },
  {
    id: 'sensacao',
    emoji: '😮‍💨',
    microcopy: 'Como você quer se sentir no fim.',
    prompt: 'Terminar bem, pra você, é terminar como?',
    options: [
      {
        text: 'Relaxado, com a cabeça leve',
        contributes: { intensity: 1, structure: 2 },
      },
      {
        text: 'Ativo, ainda com energia sobrando',
        contributes: { intensity: 3, structure: 3 },
      },
      {
        text: 'Exausto, com a sensação de ter dado tudo',
        contributes: { intensity: 5, structure: 4 },
      },
    ],
  },
  {
    id: 'mar',
    emoji: '🌊',
    microcopy: 'A Grande Vitória tem litoral — mas nem todo mundo tem acesso fácil.',
    prompt: 'Praia ou mar fazem parte da sua rotina?',
    options: [
      {
        text: 'Sim, chego em poucos minutos',
        contributes: { outdoor: 5 },
        grants: ['sea'],
      },
      {
        text: 'Dá pra ir, mas não é perto',
        contributes: { outdoor: 4 },
        grants: ['sea'],
      },
      {
        text: 'Não, não seria realista pra mim',
        contributes: { outdoor: 2 },
      },
    ],
  },
  {
    id: 'objetivo',
    emoji: '🌟',
    microcopy: 'Pra fechar.',
    prompt: 'Daqui a um ano, o que seria sucesso?',
    options: [
      {
        text: 'Ter criado o hábito e mantido sem falhar',
        contributes: { intensity: 2, structure: 4 },
      },
      {
        text: 'Ter evoluído de verdade numa habilidade',
        contributes: { learningCurve: 5, structure: 4 },
      },
      {
        text: 'Fazer parte de uma turma que me espera',
        contributes: { social: 5, structure: 2 },
      },
    ],
  },
]
