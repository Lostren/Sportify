import { describe, expect, it } from 'vitest'

import { buildProfile } from '@/features/quiz/domain/profile'
import { rankSports } from '@/features/quiz/domain/match'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS } from '@/features/sports/catalog'

import { atrito1, calibracao, eixoSocial, ondeComQuem, pagava } from './analise'
import { lerCsv } from './csv'
import { acertoPorAcaso, contraReferencia, kappaDeCohen, wilson } from './estatistica'
import { lerFormulario, PERGUNTAS, type Campo } from './formulario'
import { relatorio } from './relatorio'

const CONTATO = 'Quer receber seu resultado e talvez ser convidado para experimentar uma atividade?'

/** Monta um CSV como o Google Forms exporta, com um número na frente de alguns títulos. */
function csv(
  linhas: readonly (Partial<Record<Campo, string>> & {
    quiz?: readonly number[]
    contato?: string
  })[],
) {
  const campos = Object.keys(PERGUNTAS) as Campo[]
  const cabecalho = [
    'Carimbo de data/hora',
    ...campos.map((c, i) => (i % 2 ? `${i}. ${PERGUNTAS[c]}` : PERGUNTAS[c])),
    ...QUIZ_QUESTIONS.map((q) => q.prompt),
    CONTATO,
  ]
  const aspas = (v: string) => `"${v.replace(/"/g, '""')}"`
  const corpo = linhas.map((l) =>
    [
      '2026/09/20 10:00:00',
      ...campos.map((c) => l[c] ?? ''),
      ...QUIZ_QUESTIONS.map((q, i) => q.options[l.quiz?.[i] ?? 0]?.text ?? ''),
      l.contato ?? '',
    ]
      .map(aspas)
      .join(','),
  )
  return [cabecalho.map(aspas).join(','), ...corpo].join('\r\n')
}

const ler = (texto: string) => lerFormulario(lerCsv(texto)).respostas
const adulto = { idade: '25–29' }

describe('estatística', () => {
  it('Wilson bate com o valor de referência', () => {
    const ic = wilson(10, 40)
    expect(ic.p).toBe(0.25)
    expect(ic.inferior).toBeCloseTo(0.142, 3)
    expect(ic.superior).toBeCloseTo(0.402, 3)
  })

  it('a regra de decisão respeita o mínimo e as duas bordas', () => {
    expect(contraReferencia(wilson(30, 39), 0.1, 40)).toBe('só descritivo')
    expect(contraReferencia(wilson(30, 40), 0.5, 40)).toBe('sustenta')
    expect(contraReferencia(wilson(2, 40), 0.5, 40)).toBe('não sustenta')
    expect(contraReferencia(wilson(20, 40), 0.5, 40)).toBe('inconclusivo')
  })

  it('kappa: 1 na concordância total, e o exemplo de livro-texto', () => {
    expect(
      kappaDeCohen(
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        3,
      ).kappa,
    ).toBe(1)
    // po = 0,7 e pe = 0,5 → kappa = 0,4
    const pares = [
      ...Array(35).fill([0, 0]),
      ...Array(35).fill([1, 1]),
      ...Array(15).fill([0, 1]),
      ...Array(15).fill([1, 0]),
    ] as [number, number][]
    expect(kappaDeCohen(pares, 2).kappa).toBeCloseTo(0.4, 10)
  })

  it('o acaso põe 15% no top 3 para quem marcou um esporte entre 20', () => {
    expect(acertoPorAcaso(1, 20, 3)).toBeCloseTo(0.15, 10)
  })
})

describe('lerCsv', () => {
  it('entende aspas, vírgula e quebra de linha dentro do campo, e ignora o BOM', () => {
    expect(lerCsv('﻿a,"b, c","d ""e""\nf"\r\n1,2,3\n')).toEqual([
      ['a', 'b, c', 'd "e"\nf'],
      ['1', '2', '3'],
    ])
  })
})

describe('lerFormulario', () => {
  it('acusa pergunta sem coluna', () => {
    const texto = csv([adulto]).replace('Você pagava por essa atividade?', 'Pagou?')
    expect(lerFormulario(lerCsv(texto)).colunasComProblema).toEqual([
      'sem coluna: "Você pagava por essa atividade?"',
    ])
  })

  it('tira do quiz quem tem resposta com texto diferente do código, e anota no diagnóstico', () => {
    const certo = QUIZ_QUESTIONS[0]?.options[0]?.text ?? ''
    const texto = csv([adulto]).replace(certo, 'Sozinho no meu ritmo')
    const leitura = lerFormulario(lerCsv(texto))
    expect(leitura.respostas[0]?.quiz).toBeNull()
    expect(leitura.foraDasOpcoes.get(QUIZ_QUESTIONS[0]?.prompt ?? '')).toBeDefined()
  })

  it('separa as marcações múltiplas', () => {
    const [r] = ler(csv([{ ...adulto, gostou: 'Corrida, Surf, Academia (sem ser musculação)' }]))
    expect(r?.gostou).toEqual(['Corrida', 'Surf', 'Academia (sem ser musculação)'])
  })
})

describe('critérios', () => {
  const largou = (motivo: string, tentouOutra = 'Sim') => ({
    ...adulto,
    largouAlguma: 'Sim',
    motivo,
    tentouOutra,
  })

  it('critério 1: tira "Saúde" do denominador e aplica Wilson contra 17,4%', () => {
    const respostas = ler(
      csv([
        ...Array(12).fill(largou('Não gostei daquela atividade', 'Não')),
        ...Array(28).fill(largou('Falta de tempo')),
        ...Array(10).fill(largou('Saúde ou lesão')),
        ...Array(5).fill({ ...largou('Não gostei daquela atividade'), idade: '36 ou mais' }),
      ]),
    )
    const { leituraA, leituraB } = atrito1(respostas)
    expect([leituraA.ic.k, leituraA.ic.n]).toEqual([12, 40])
    expect(leituraA.veredito).toBe('sustenta')
    expect([leituraB.ic.k, leituraB.ic.n, leituraB.veredito]).toEqual([12, 12, 'só descritivo'])
  })

  it('critério 2: mantém "Saúde" no denominador', () => {
    const respostas = ler(
      csv([...Array(40).fill(largou('Saúde ou lesão')), largou('Não tinha companhia')]),
    )
    const c = ondeComQuem(respostas)
    expect([c.ic.k, c.ic.n, c.veredito]).toEqual([1, 41, 'não sustenta'])
  })

  it('critério 3: um quiz que acerta todo mundo personaliza mais que a popularidade', () => {
    // 60 perfis espalhados pelas 3^10 combinações; cada pessoa "gostou" do primeiro
    // esporte que o quiz lhe dá.
    const pessoas = Array.from({ length: 60 }, (_, i) => {
      const combinacao = (i * 983) % 3 ** 10
      const quiz = QUIZ_QUESTIONS.map((_q, j) => Math.floor(combinacao / 3 ** j) % 3)
      const top = rankSports(buildProfile(quiz), SPORTS).matches[0]?.sport.name ?? ''
      return { ...adulto, quiz, gostou: top }
    })
    const c = calibracao(ler(csv(pessoas)))
    expect(c.pessoas).toBe(60)
    expect(c.quiz.p).toBe(1)
    expect(c.popularidade.p).toBeLessThan(1)
    expect(c.veredito).toBe('personaliza')
  })

  it('critério 4: Q1 e P-A iguais dão kappa 1', () => {
    const formatos = ['Sozinho(a)', 'Com uma ou duas pessoas', 'Numa turma ou grupo com mais gente']
    const respostas = ler(
      csv(
        Array.from({ length: 30 }, (_, i) => ({
          ...adulto,
          ultimaComecada: 'Corrida',
          formato: formatos[i % 3],
          quiz: [i % 3],
        })),
      ),
    )
    expect(eixoSocial(respostas).kappa.kappa).toBe(1)
  })

  it('critério 5: quem nunca começou nada fica fora', () => {
    const respostas = ler(
      csv([
        { ...adulto, ultimaComecada: 'Corrida', pagava: 'Sim' },
        { ...adulto, ultimaComecada: 'Nunca comecei nenhuma', pagava: 'Sim' },
      ]),
    )
    expect(pagava(respostas).ic.n).toBe(1)
  })
})

describe('relatorio', () => {
  it('não repete contato pessoal', () => {
    const md = relatorio(lerFormulario(lerCsv(csv([{ ...adulto, contato: 'fulano@exemplo.com' }]))))
    expect(md).not.toContain('fulano@exemplo.com')
    expect(md).toContain('## Critérios')
  })
})
