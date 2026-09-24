/**
 * A leitura da pesquisa editorial dos esportes (`data/esportes/pesquisa-*.md`): de cada esporte,
 * só os "Textos para a tela", já na forma que o app usa. O dossiê e as fontes ficam no arquivo,
 * para consulta, e não vão para a tela.
 *
 * O formato: cada esporte começa com `# <Esporte>`, e `## Textos para a tela` traz os blocos em
 * `###`. As duas partes da pesquisa escrevem as dúvidas de jeitos diferentes (em lista, com a
 * resposta na mesma linha, ou em parágrafos), e as duas são aceitas.
 *
 * As regras que dá para aplicar sem julgamento ficam aqui: o texto vai como está, sem as marcas
 * de fonte (`[3]`, `[4][18]`); bloco vazio não vira texto; benefícios são de 3 a 5. O que pede
 * julgamento fica com quem converte, e o `converter.ts` lembra disso no relatório.
 */
import type { Editorial } from '@/features/sports/domain/editorial'

/** Os campos que já existem no catálogo (`Sport`). Bloco vazio aqui mantém o texto atual. */
export type TextosDoCatalogo = {
  description?: string
  benefits?: string[]
  fact?: string
  howToStart?: string
}

export type EsporteDaPesquisa = {
  /** Como a pesquisa escreve: "Stand Up Paddle", "Judô". */
  nome: string
  slug: string
  catalogo: TextosDoCatalogo
  editorial: Editorial
  /** Os blocos que vieram vazios, com o nome da pesquisa. */
  vazios: string[]
}

const BLOCOS = [
  'Descrição',
  'Sua primeira vez',
  'Orientação para iniciante',
  'Dúvidas de quem começa',
  'História curta',
  'História completa',
  'No Espírito Santo',
  'Custo de entrada',
  'Benefícios',
  'Curiosidade',
] as const

type Bloco = (typeof BLOCOS)[number]

const BENEFICIOS = { min: 3, max: 5 }

/** "Stand Up Paddle" → "stand-up-paddle", "Judô" → "judo": o slug do catálogo. */
export function slugDoNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
}

/** Tira as marcas de fonte, como `[3]` ou `[4][18]`. `[…]` e `[atividade física]` ficam. */
function semMarcas(texto: string): string {
  return texto.replace(/ ?(?:\[\d+\])+/g, '')
}

/** Vazio é sem texto, ou só uma marcação entre parênteses: "(vazio)", "(vazio — motivo)". */
function vazio(texto: string): boolean {
  const limpo = texto.trim()
  return limpo === '' || /^\([^]*\)$/.test(limpo)
}

/** Os parágrafos do bloco, cada um numa linha só, separados por linha em branco. */
function paragrafos(texto: string): string {
  return semMarcas(texto)
    .split(/\n\s*\n/)
    .map((paragrafo) =>
      paragrafo
        .split('\n')
        .map((linha) => linha.trim())
        .join(' ')
        .trim(),
    )
    .filter((paragrafo) => paragrafo.length > 0)
    .join('\n\n')
}

function orientacao(texto: string, esporte: string): Editorial['orientacao'] {
  const linhas = semMarcas(texto)
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0)
  const ultima = linhas.at(-1) ?? ''

  if (linhas.length < 2 || !ultima.startsWith('—')) {
    throw new Error(`${esporte}: a orientação para iniciante precisa terminar com "— autor"`)
  }

  return {
    texto: linhas.slice(0, -1).join(' '),
    autor: ultima.replace(/^—\s*/, ''),
  }
}

/**
 * As dúvidas, nos dois formatos da pesquisa: `- **Pergunta?** Resposta.` e `**Pergunta?**` com
 * a resposta no parágrafo de baixo. A pergunta é o que está em negrito; a resposta, o que vem
 * até a próxima pergunta.
 */
function duvidas(texto: string, esporte: string): NonNullable<Editorial['duvidas']> {
  const itens = [...semMarcas(texto).matchAll(/\*\*(.+?)\*\*([^]*?)(?=\*\*|$)/g)].map(
    ([, pergunta = '', resposta = '']) => ({
      pergunta: pergunta.trim(),
      resposta: resposta
        .split('\n')
        .map((linha) => linha.trim())
        .filter((linha) => linha.length > 0 && linha !== '-')
        .join(' '),
    }),
  )

  if (itens.length === 0 || itens.some((item) => !item.pergunta || !item.resposta)) {
    throw new Error(`${esporte}: cada dúvida precisa de pergunta em negrito e resposta`)
  }
  return itens
}

function beneficios(texto: string, esporte: string): string[] {
  const itens = semMarcas(texto)
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha.startsWith('- '))
    .map((linha) => linha.slice(2).trim())

  if (itens.length < BENEFICIOS.min || itens.length > BENEFICIOS.max) {
    throw new Error(
      `${esporte}: os benefícios são de ${BENEFICIOS.min} a ${BENEFICIOS.max}, e vieram ${itens.length}`,
    )
  }
  return itens
}

/** Os blocos de "Textos para a tela" de um esporte, pelo título. */
function blocosDaTela(corpo: string, esporte: string): Map<Bloco, string> {
  const secao = /^## Textos para a tela[^\n]*\n([^]*?)(?=^## |(?![^]))/m.exec(corpo)
  if (!secao) throw new Error(`${esporte}: sem "## Textos para a tela"`)

  const blocos = new Map<Bloco, string>()
  for (const trecho of (secao[1] ?? '').split(/^### /m).slice(1)) {
    const quebra = trecho.indexOf('\n')
    const titulo = (quebra === -1 ? trecho : trecho.slice(0, quebra)).trim()
    const texto = quebra === -1 ? '' : trecho.slice(quebra + 1)

    if (!(BLOCOS as readonly string[]).includes(titulo)) {
      throw new Error(`${esporte}: bloco desconhecido "### ${titulo}"`)
    }
    blocos.set(titulo as Bloco, texto.replace(/\n---\s*$/, ''))
  }

  const faltando = BLOCOS.filter((bloco) => !blocos.has(bloco))
  if (faltando.length > 0) throw new Error(`${esporte}: faltam os blocos ${faltando.join(', ')}`)
  return blocos
}

/**
 * Os esportes de um arquivo da pesquisa. Um `#` sem "Textos para a tela" — a abertura do
 * arquivo, as "Lacunas" do fim — não é esporte, e fica de fora.
 */
export function lerPesquisa(markdown: string): EsporteDaPesquisa[] {
  const secoes = markdown.split(/^# /m).slice(1)

  return secoes
    .filter((secao) => /^## Textos para a tela/m.test(secao))
    .map((secao) => {
      const quebra = secao.indexOf('\n')
      const nome = secao.slice(0, quebra).trim()
      const blocos = blocosDaTela(secao.slice(quebra + 1), nome)

      const vazios: string[] = []
      const texto = (bloco: Bloco): string | undefined => {
        const bruto = blocos.get(bloco) ?? ''
        if (vazio(bruto)) {
          vazios.push(bloco)
          return undefined
        }
        return bruto
      }

      const descricao = texto('Descrição')
      const primeiraVez = texto('Sua primeira vez')
      const orientacaoBruta = texto('Orientação para iniciante')
      const duvidasBrutas = texto('Dúvidas de quem começa')
      const historiaCurta = texto('História curta')
      const historiaCompleta = texto('História completa')
      const noEspiritoSanto = texto('No Espírito Santo')
      const custo = texto('Custo de entrada')
      const beneficiosBrutos = texto('Benefícios')
      const curiosidade = texto('Curiosidade')

      const catalogo: TextosDoCatalogo = {}
      if (descricao) catalogo.description = paragrafos(descricao)
      if (beneficiosBrutos) catalogo.benefits = beneficios(beneficiosBrutos, nome)
      if (curiosidade) catalogo.fact = paragrafos(curiosidade)
      if (primeiraVez) catalogo.howToStart = paragrafos(primeiraVez)

      const editorial: Editorial = {}
      if (historiaCurta) editorial.historiaCurta = paragrafos(historiaCurta)
      if (historiaCompleta) editorial.historiaCompleta = paragrafos(historiaCompleta)
      if (orientacaoBruta) editorial.orientacao = orientacao(orientacaoBruta, nome)
      if (duvidasBrutas) editorial.duvidas = duvidas(duvidasBrutas, nome)
      if (noEspiritoSanto) editorial.noEspiritoSanto = paragrafos(noEspiritoSanto)
      if (custo) editorial.custo = paragrafos(custo)

      return { nome, slug: slugDoNome(nome), catalogo, editorial, vazios }
    })
}
