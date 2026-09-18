import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'

/**
 * O formulário da issue #34 como o script o enxerga: que coluna é qual pergunta, e que
 * opções cada uma aceita.
 *
 * A coluna é achada pelo título. Primeiro por igualdade, depois por um trecho que só
 * aquela pergunta tem — assim um "8." ou um espaço a mais no Google Forms não quebra a
 * leitura. As colunas de contato (12 e 12b) nunca são lidas.
 */
export const PERGUNTAS = {
  idade: 'Qual é a sua idade?',
  cidade: 'Cidade',
  pratica: 'Hoje você pratica alguma atividade física com regularidade',
  gostou: 'já praticou ou experimentou, nem que uma vez, e gostou',
  largouAlguma: 'Você já começou alguma atividade física e largou?',
  largou: 'Quais você começou e largou?',
  ultimaLargada: 'Qual foi a última que você largou?',
  tempoFez: 'Por quanto tempo você fez?',
  motivo: 'Principal motivo de ter largado',
  tentouOutra: 'Depois disso, você tentou outra atividade?',
  porQueEscolheu: 'Por que você escolheu começar a atividade que largou por último?',
  ultimaComecada: 'Qual foi a última atividade que você começou',
  comoAchou: 'Como você achou o local?',
  pagava: 'Você pagava por essa atividade?',
  comecouAcompanhado: 'Você começou com alguém que já conhecia?',
  formato: 'Como você costumava treinar?',
  instrutor: 'Tinha professor, instrutor ou treinador acompanhando?',
  aindaPratica: 'Você ainda pratica essa atividade?',
  marcouDia: 'você marcou dia e hora para ir?',
  foiPrimeira: 'Você chegou a ir na primeira vez?',
  grupo: 'Você já treinou num grupo',
  grupoExiste: 'Esse grupo ainda existe?',
  semCompanhia: 'por não ter com quem ir?',
  preco: 'deixou de experimentar por causa do preço',
  fariaDiferenca: 'Começar uma atividade com alguém que você conhece faria diferença',
  diasLivres: 'em quais dias você teve pelo menos 1 hora livre',
  turno: 'em que turno sobrou mais tempo?',
  lazer: 'O que você fez no seu tempo livre no último fim de semana?',
  canal: 'Como você recebeu este formulário?',
} as const

export type Campo = keyof typeof PERGUNTAS

export const NUNCA_COMECEI = 'Nunca comecei nenhuma'
export const NENHUMA = 'Nenhuma'
export const SAUDE = 'Saúde ou lesão'
export const NAO_GOSTAR = [
  'Não gostei daquela atividade',
  'Percebi que não gosto de exercício em geral',
]
export const ONDE_COM_QUEM = [
  'Local longe ou difícil',
  'Não tinha companhia',
  'Não sabia onde ou quando praticar',
]
export const COLETIVOS = ['Futebol', 'Vôlei', 'Basquete']

/**
 * Opções fixas de cada pergunta de escolha única. Valor fora da lista vai para o
 * diagnóstico: quase sempre é erro de digitação no Google Forms, e o piloto existe para
 * pegar isso antes da coleta.
 */
export const OPCOES: Partial<Record<Campo, readonly string[]>> = {
  idade: ['Menos de 18', '18–24', '25–29', '30–35', '36 ou mais'],
  cidade: ['Vitória', 'Vila Velha', 'Serra', 'Cariacica', 'Viana', 'Guarapari', 'Fundão', 'Outra'],
  pratica: ['Pratico hoje', 'Já pratiquei, mas parei', 'Nunca pratiquei com regularidade'],
  largouAlguma: ['Sim', 'Não'],
  tempoFez: ['Menos de 1 mês', '1–3 meses', '3–12 meses', 'Mais de 1 ano'],
  motivo: [
    'Falta de tempo',
    ...NAO_GOSTAR,
    'Custo',
    ...ONDE_COM_QUEM,
    'Não me sentia capaz ou me sentia deslocado',
    SAUDE,
    'Outro',
  ],
  tentouOutra: ['Sim', 'Não'],
  porQueEscolheu: [
    'Amigos ou família já faziam',
    'Era perto ou fácil de começar',
    'Era a mais conhecida ou comum',
    'Eu queria experimentar essa especificamente',
    'Outro',
  ],
  comoAchou: [
    'Indicação de alguém',
    'Passava perto',
    'Rede social',
    'Busca na internet',
    'Já conhecia o lugar',
  ],
  pagava: ['Sim', 'Não'],
  comecouAcompanhado: ['Sim', 'Não'],
  formato: ['Sozinho(a)', 'Com uma ou duas pessoas', 'Numa turma ou grupo com mais gente'],
  instrutor: ['Sim, quase sempre', 'Às vezes', 'Não'],
  aindaPratica: ['Sim', 'Não'],
  marcouDia: ['Sim', 'Não', 'Nunca decidi começar'],
  foiPrimeira: ['Sim', 'Não', 'Nunca decidi começar'],
  grupo: ['Um amigo chamou', 'Rede social', 'Vi no local', 'Busquei', 'Nunca participei'],
  grupoExiste: ['Sim', 'Não', 'Não sei', 'Nunca participei'],
  semCompanhia: ['Sim', 'Não'],
  fariaDiferenca: ['Menos vontade', 'Nenhuma diferença', 'Mais vontade'],
  turno: ['Manhã', 'Tarde', 'Noite', 'Variou'],
  canal: [
    'Faculdade (aula ou professor)',
    'Atlética',
    'Amigos ou família',
    'Grupo de bairro',
    'Evento',
    'Outro',
  ],
}

/** Perguntas de múltipla marcação. O Google Forms junta as marcações com ", ". */
const MULTIPLAS: readonly Campo[] = ['gostou', 'largou', 'diasLivres', 'lazer']

export type Resposta = Record<
  Exclude<Campo, 'gostou' | 'largou' | 'diasLivres' | 'lazer'>,
  string
> & {
  gostou: string[]
  largou: string[]
  diasLivres: string[]
  lazer: string[]
  /** Índice da opção em cada pergunta do quiz, ou null se alguma não bateu com o código. */
  quiz: number[] | null
}

export type Leitura = {
  respostas: Resposta[]
  /** Pergunta sem coluna, ou com mais de uma coluna candidata. Impede a análise. */
  colunasComProblema: string[]
  /** Valores que não batem com as opções previstas: pergunta → valor → contagem. */
  foraDasOpcoes: Map<string, Map<string, number>>
}

const normalizar = (texto: string) =>
  texto.normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pt-BR')

function acharColuna(cabecalho: readonly string[], titulo: string): number | string {
  const alvo = normalizar(titulo)
  const exatas = cabecalho.flatMap((c, i) => (normalizar(c) === alvo ? [i] : []))
  if (exatas.length === 1) return exatas[0] as number
  const parciais = cabecalho.flatMap((c, i) => (normalizar(c).includes(alvo) ? [i] : []))
  if (parciais.length === 1) return parciais[0] as number
  return parciais.length === 0 ? `sem coluna: "${titulo}"` : `mais de uma coluna: "${titulo}"`
}

export function lerFormulario(tabela: readonly (readonly string[])[]): Leitura {
  const [cabecalho = [], ...linhas] = tabela
  const colunasComProblema: string[] = []
  const foraDasOpcoes = new Map<string, Map<string, number>>()

  const indice = {} as Record<Campo, number>
  for (const [campo, titulo] of Object.entries(PERGUNTAS) as [Campo, string][]) {
    const achada = acharColuna(cabecalho, titulo)
    if (typeof achada === 'string') colunasComProblema.push(achada)
    else indice[campo] = achada
  }
  const indiceQuiz = QUIZ_QUESTIONS.map((pergunta) => {
    const achada = acharColuna(cabecalho, pergunta.prompt)
    if (typeof achada === 'string') colunasComProblema.push(achada)
    return typeof achada === 'number' ? achada : -1
  })

  if (colunasComProblema.length > 0) return { respostas: [], colunasComProblema, foraDasOpcoes }

  const anotar = (pergunta: string, valor: string) => {
    const porValor = foraDasOpcoes.get(pergunta) ?? new Map<string, number>()
    porValor.set(valor, (porValor.get(valor) ?? 0) + 1)
    foraDasOpcoes.set(pergunta, porValor)
  }

  const respostas = linhas.map((linha) => {
    const valor = (campo: Campo) => (linha[indice[campo]] ?? '').trim()
    const resposta = {} as Resposta

    for (const campo of Object.keys(PERGUNTAS) as Campo[]) {
      if (MULTIPLAS.includes(campo)) {
        const marcadas = valor(campo)
          .split(', ')
          .map((v) => v.trim())
          .filter(Boolean)
        ;(resposta as Record<Campo, unknown>)[campo] = marcadas
        continue
      }
      const v = valor(campo)
      const opcoes = OPCOES[campo]
      if (v !== '' && opcoes && !opcoes.includes(v)) anotar(PERGUNTAS[campo], v)
      ;(resposta as Record<Campo, unknown>)[campo] = v
    }

    const quiz = QUIZ_QUESTIONS.map((pergunta, i) => {
      const texto = normalizar(linha[indiceQuiz[i] ?? -1] ?? '')
      const escolha = pergunta.options.findIndex((opcao) => normalizar(opcao.text) === texto)
      if (escolha === -1 && texto !== '') anotar(pergunta.prompt, texto)
      return escolha
    })
    resposta.quiz = quiz.every((escolha) => escolha >= 0) ? quiz : null
    return resposta
  })

  return { respostas, colunasComProblema, foraDasOpcoes }
}
