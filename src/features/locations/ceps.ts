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
      const pontos = canonizarBairros(arquivo.ceps.map((c) => ({ ...c, cidade: arquivo.cidade })))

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
 * Até onde uma localização conta como "dentro das quatro cidades": 2 km do CEP mais perto.
 *
 * O banco não tem o contorno das cidades — `cities` guarda um ponto por cidade —, então a
 * pergunta do critério 29 da issue #64 ("a localização está em Vitória, Vila Velha, Cariacica
 * ou Serra?") é respondida pelos ~14 mil CEPs do CNEFE: está dentro quem está a até 2 km do
 * endereço mais próximo delas, e a cidade é a desse CEP. Medido em 22/09/2026:
 *
 * - Nos pontos medidos dentro dos bairros e na areia das praias, o CEP mais perto ficou a
 *   menos de 350 m (os casos estão em `endereco.test.ts`).
 * - Guarapari, Santa Leopoldina, Domingos Martins e o centro de Viana ficam a mais de 7 km,
 *   e o mar em frente a Vitória, a quase 10 km.
 *
 * O contorno oficial do IBGE foi comparado e ficou de fora: no traçado que a API dele serve, a
 * linha da costa passa por dentro da orla, e quem está na Curva da Jurema, na Ilha do Boi ou em
 * Itapuã cairia "fora". A orla é justamente onde está boa parte dos equipamentos públicos.
 *
 * O preço desta regra está nas bordas, e é pequeno. A área rural sem endereço — o norte da
 * Serra, o Mestre Álvaro, o oeste de Cariacica — pode cair "fora", e a tela então orienta a
 * busca por CEP. E os bairros de Viana e Fundão encostados na divisa podem cair "dentro", com
 * a lista a partir de onde a pessoa está, que é o que ela pediu. 2 km, e não menos, porque a
 * localização do computador erra por centenas de metros: recusar quem está na cidade é pior
 * que listar para quem está na divisa.
 */
export const DISTANCIA_MAXIMA_DO_CEP_EM_METROS = 2000

/**
 * A cidade de uma localização, pela regra de `DISTANCIA_MAXIMA_DO_CEP_EM_METROS`, ou `null`
 * se ela estiver fora das quatro cidades.
 *
 * Percorre os ~14 mil CEPs a cada chamada, sem índice espacial: leva perto de 1 ms, e a busca
 * por localização acontece uma vez por toque no botão.
 */
export async function cidadeDaLocalizacao(
  latitude: number,
  longitude: number,
): Promise<string | null> {
  let maisPerto: PontoDeCep | null = null
  let menorDistancia = Infinity

  for (const ponto of (await carregar()).porCep.values()) {
    const distancia = distanciaEmMetros(latitude, longitude, ponto.latitude, ponto.longitude)
    if (distancia < menorDistancia) {
      menorDistancia = distancia
      maisPerto = ponto
    }
  }

  return maisPerto && menorDistancia <= DISTANCIA_MAXIMA_DO_CEP_EM_METROS ? maisPerto.cidade : null
}

/** Haversine: a distância sobre a esfera, que é o que a `nearby_locations` também mede. */
function distanciaEmMetros(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const RAIO_DA_TERRA = 6_371_000
  const rad = (graus: number) => (graus * Math.PI) / 180

  const h =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2

  return 2 * RAIO_DA_TERRA * Math.asin(Math.sqrt(h))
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

/**
 * As grafias do bairro, unificadas.
 *
 * O bairro vem do `DSC_LOCALIDADE` do CNEFE, que é texto livre digitado endereço por endereço,
 * e o CNEFE não tem código de bairro — `COD_SETOR` é setor censitário, mais fino. O
 * `gerar-ceps.ts` já faz voto majoritário, mas **por CEP**: se "Consolacao" ganha em 27 CEPs e
 * "Consoacao" em 1, as duas sobrevivem, porque ninguém comparou um CEP com o outro.
 *
 * Aqui o voto acontece por cidade. São só duas regras, e as duas são conservadoras de
 * propósito: das 111 grafias parecidas nas quatro cidades, a maioria é bairro **de verdade
 * diferente** — "Serra Dourada I/II/III", "Santa Lucia" e "Santa Luiza", "Moscoso" e "Parque
 * Moscoso". Juntar por semelhança apagaria bairro real, então não se junta por semelhança.
 *
 *   1. Numeral romano e arábico no último termo são a mesma subdivisão: "Taquara I" e
 *      "Taquara 1".
 *   2. "Bairro X" é "X" — mas só quando "X" existe sozinho naquela cidade. Sem essa condição,
 *      "Bairro de Lourdes" viraria "de Lourdes", e ele é o nome de verdade.
 *
 * O que fica na tela é a grafia mais frequente do grupo, e não a primeira nem a mais curta.
 * Os erros de digitação que sobram ("Consoacao", "Vila Nova de Colres") continuam à vista: são
 * ~46 pares que exigem decisão humana, e inventá-la aqui seria pior que mostrá-los.
 */
const ROMANOS: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4', V: '5' }

function chaveDoBairro(nome: string): string {
  const termos = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .split(' ')

  const ultimo = termos[termos.length - 1]
  const arabico = ultimo ? ROMANOS[ultimo] : undefined
  if (arabico) termos[termos.length - 1] = arabico

  return termos.join(' ')
}

function canonizarBairros(pontos: readonly PontoDeCep[]): PontoDeCep[] {
  const porChave = new Map<string, Map<string, number>>()
  for (const ponto of pontos) {
    const chave = chaveDoBairro(ponto.bairro)
    const nomes = porChave.get(chave) ?? new Map<string, number>()
    nomes.set(ponto.bairro, (nomes.get(ponto.bairro) ?? 0) + 1)
    porChave.set(chave, nomes)
  }

  // Regra 2, e a condição que a torna segura: só cai o "Bairro " que deixa para trás um nome
  // que a cidade já usa sozinho.
  const grupoDe = new Map<string, string>()
  for (const chave of porChave.keys()) {
    const semPrefixo = chave.replace(/^BAIRRO /, '')
    grupoDe.set(chave, semPrefixo !== chave && porChave.has(semPrefixo) ? semPrefixo : chave)
  }

  const nomesDoGrupo = new Map<string, Map<string, number>>()
  for (const [chave, nomes] of porChave) {
    const grupo = grupoDe.get(chave) ?? chave
    const acumulado = nomesDoGrupo.get(grupo) ?? new Map<string, number>()
    for (const [nome, quantos] of nomes) acumulado.set(nome, (acumulado.get(nome) ?? 0) + quantos)
    nomesDoGrupo.set(grupo, acumulado)
  }

  const vencedor = new Map<string, string>()
  for (const [grupo, nomes] of nomesDoGrupo) {
    // Quando o grupo tem uma forma sem o "Bairro " da frente, é ela que aparece: a regra 2 só
    // junta depois de provar que o nome existe sozinho na cidade, e aí o prefixo é ruído de
    // digitação do recenseamento — "Monte Belo", e não "Bairro Monte Belo".
    const todos = [...nomes]
    const semPrefixo = todos.filter(([nome]) => !/^bairro /i.test(nome))
    const candidatos = semPrefixo.length > 0 ? semPrefixo : todos

    // Mais CEPs ganha; empate sai em ordem alfabética, para o resultado não depender da ordem
    // de leitura do arquivo.
    const melhor = candidatos.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))[0]
    if (melhor) vencedor.set(grupo, melhor[0])
  }

  return pontos.map((ponto) => {
    const grupo = grupoDe.get(chaveDoBairro(ponto.bairro))
    const nome = grupo ? vencedor.get(grupo) : undefined
    return nome ? { ...ponto, bairro: nome } : ponto
  })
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
