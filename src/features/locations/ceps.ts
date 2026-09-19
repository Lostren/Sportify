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
let tabela: Promise<Map<string, PontoDeCep>> | null = null

function carregar(): Promise<Map<string, PontoDeCep>> {
  tabela ??= (async () => {
    const mapa = new Map<string, PontoDeCep>()
    for (const pasta of PASTAS) {
      const bruto = await readFile(join(process.cwd(), 'data', 'ceps', `${pasta}.json`), 'utf8')
      const arquivo = JSON.parse(bruto) as ArquivoDeCeps
      for (const c of arquivo.ceps) mapa.set(c.cep, { ...c, cidade: arquivo.cidade })
    }
    return mapa
  })()
  return tabela
}

/** O ponto do CEP, ou `null` se ele não for de nenhuma das quatro cidades. */
export async function pontoDoCep(cep: string): Promise<PontoDeCep | null> {
  return (await carregar()).get(cep) ?? null
}
