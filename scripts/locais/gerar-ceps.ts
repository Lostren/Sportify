/**
 * Escreve `data/ceps/<cidade>.json` a partir do CNEFE baixado por `scripts/locais/baixar.sh`
 * (issue #37):
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/gerar-ceps.ts
 *
 * Um ponto por CEP (média dos endereços do CEP, `ceps.ts`) e o bairro que mais aparece nele. É
 * a origem da distância na tela de locais: o usuário digita o CEP, e o ponto sai daqui, sem
 * geocodificação de fora. Os arquivos entram no repositório; o CNEFE, não (são ~1 GB).
 */
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

import type { Cidade } from '../../data/locais/validacao'
import { emTitulo } from './arquivos'
import { lerPontoCnefe, type PontoCnefe } from './candidatos'
import { pontosDeCep } from './ceps'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const SAIDA = join(RAIZ, 'data', 'ceps')
const hoje = new Date().toISOString().slice(0, 10)

/** As quatro cidades, com o código do IBGE que nomeia o CSV do CNEFE. */
const IBGE: Record<string, string> = {
  vitoria: '3205309',
  'vila-velha': '3205200',
  cariacica: '3201308',
  serra: '3205002',
}

const { cidades } = JSON.parse(
  readFileSync(join(RAIZ, 'data', 'locais', 'alvos.json'), 'utf8'),
) as { cidades: Cidade[] }

mkdirSync(SAIDA, { recursive: true })
for (const cidade of cidades) {
  const arquivo = join(CACHE, `cnefe-${IBGE[cidade.pasta]}.csv`)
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

  const ceps = pontosDeCep(pontos).map((c) => ({ ...c, bairro: emTitulo(c.bairro) }))
  writeFileSync(
    join(SAIDA, `${cidade.pasta}.json`),
    `${JSON.stringify({ cidade: cidade.nome, fonte: 'IBGE, Censo Demográfico 2022 – CNEFE', gerado_em: hoje, ceps }, null, 2)}\n`,
  )
  console.log(`${cidade.nome}: ${ceps.length} CEPs de ${pontos.length} endereços.`)
}
