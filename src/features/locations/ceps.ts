import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * O ponto de um CEP das quatro cidades, de `data/ceps/*.json` (gerados do CNEFE do Censo 2022
 * por `scripts/locais/gerar-ceps.ts`).
 *
 * É a origem da distância na tela de locais. O CEP resolve o endereço sem geocodificação de
 * fora — o projeto não usa Google nem Nominatim, e o CNEFE já traz CEP, bairro e coordenada.
 * Quando o cadastro passar a guardar o endereço, muda quem informa o CEP, não este módulo.
 */
export type PontoDeCep = {
  cep: string
  bairro: string
  cidade: string
  latitude: number
  longitude: number
}

type ArquivoDeCeps = {
  cidade: string
  ceps: { cep: string; bairro: string; latitude: number; longitude: number }[]
}

const PASTAS = ['vitoria', 'vila-velha', 'cariacica', 'serra']

/** Lido uma vez por processo: são ~14 mil CEPs, e o arquivo não muda em execução. */
let tabela: Promise<Indice> | null = null

function carregar(): Promise<Indice> {
  tabela ??= (async () => {
    const porCep = new Map<string, PontoDeCep>()
    const porCidade = new Map<string, Bairro[]>()

    for (const pasta of PASTAS) {
      const bruto = await readFile(join(process.cwd(), 'data', 'ceps', `${pasta}.json`), 'utf8')
      const arquivo = JSON.parse(bruto) as ArquivoDeCeps
      const pontos = arquivo.ceps.map((c) => ({ ...c, cidade: arquivo.cidade }))

      for (const ponto of pontos) porCep.set(ponto.cep, ponto)
      porCidade.set(arquivo.cidade, bairrosDoArquivo(pontos))
    }

    return { porCep, porCidade }
  })()
  return tabela
}

/** O ponto do CEP, ou `null` se ele não for de nenhuma das quatro cidades. */
export async function pontoDoCep(cep: string): Promise<PontoDeCep | null> {
  return (await carregar()).porCep.get(cep) ?? null
}

/**
 * Um bairro de uma das quatro cidades, com o CEP que o representa.
 *
 * Existe para o segundo caminho do cadastro: quem não sabe o próprio CEP escolhe o
 * bairro, e o perfil guarda mesmo assim um CEP — `postal_code` continua sendo a única
 * coluna de endereço, e o bairro sai dela na leitura em vez de virar cópia que envelhece.
 *
 * O representante é o CEP mais próximo do centro dos CEPs do bairro. O erro que isso
 * introduz é a metade do diâmetro de um bairro, pequeno perto do raio de 5 km da busca
 * — e é o melhor que dá para fazer sem perguntar rua e número.
 */
export type Bairro = {
  nome: string
  cep: string
}

/** Índice por cidade, construído junto com a tabela de CEPs e guardado com ela. */
type Indice = {
  porCep: Map<string, PontoDeCep>
  porCidade: Map<string, Bairro[]>
}

function bairrosDoArquivo(ceps: PontoDeCep[]): Bairro[] {
  const grupos = new Map<string, PontoDeCep[]>()
  for (const c of ceps) {
    const grupo = grupos.get(c.bairro)
    if (grupo) grupo.push(c)
    else grupos.set(c.bairro, [c])
  }

  const bairros = [...grupos].map(([nome, pontos]) => {
    const latitude = pontos.reduce((s, p) => s + p.latitude, 0) / pontos.length
    const longitude = pontos.reduce((s, p) => s + p.longitude, 0) / pontos.length

    // Distância euclidiana em graus basta: dentro de um bairro a curvatura não muda a
    // ordem, e o desempate pelo CEP mantém o resultado igual entre execuções.
    const aoQuadrado = (p: PontoDeCep) =>
      (p.latitude - latitude) ** 2 + (p.longitude - longitude) ** 2

    // O grupo nasce de um CEP, então nunca está vazio — o `reduce` sem valor inicial é o
    // que diz isso ao TypeScript, em vez de um `[0]!` que apenas o cala.
    const centro = pontos.reduce((melhor, p) => {
      const diferenca = aoQuadrado(p) - aoQuadrado(melhor)
      if (diferenca !== 0) return diferenca < 0 ? p : melhor
      return p.cep < melhor.cep ? p : melhor
    })

    return { nome, cep: centro.cep }
  })

  return bairros.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

/** Os bairros da cidade, em ordem alfabética. Cidade desconhecida devolve lista vazia. */
export async function bairrosDaCidade(cidade: string): Promise<Bairro[]> {
  return (await carregar()).porCidade.get(cidade) ?? []
}

/**
 * O CEP que representa o bairro naquela cidade, ou `null` se o par não existir.
 *
 * Confere o par inteiro de propósito: o bairro chega de um `<select>`, e nome de bairro
 * se repete entre cidades — "Centro" existe em Vitória, Vila Velha e Serra.
 */
export async function cepDoBairro(cidade: string, bairro: string): Promise<string | null> {
  const bairros = await bairrosDaCidade(cidade)
  return bairros.find((b) => b.nome === bairro)?.cep ?? null
}
