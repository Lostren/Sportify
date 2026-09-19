/**
 * O CNEFE de uma cidade lido do CSV de `baixar.sh` (issue #37): o índice que dá a coordenada de
 * um endereço.
 */
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'

import { IndiceCnefe, lerPontoCnefe, type PontoCnefe } from './candidatos'

export async function lerCnefe(arquivo: string): Promise<IndiceCnefe> {
  const pontos: PontoCnefe[] = []
  let cabecalho: string[] | undefined
  for await (const linha of createInterface({
    input: createReadStream(arquivo, 'utf8'),
    crlfDelay: Infinity,
  })) {
    const valores = linha.split(';')
    if (!cabecalho) {
      cabecalho = valores
      continue
    }
    const ponto = lerPontoCnefe(
      Object.fromEntries(cabecalho.map((nome, i) => [nome, valores[i] ?? ''])),
    )
    if (ponto) pontos.push(ponto)
  }
  return new IndiceCnefe(pontos)
}
