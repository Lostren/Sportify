/**
 * Escreve em JSON os candidatos do ramo `estabelecimento` de uma cidade (issue #37).
 *
 * Uso, depois do `scripts/locais/baixar.sh`:
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/cli.ts -- <cidade> [--cache <pasta>] > candidatos.json
 *
 * `<cidade>` é a pasta de `data/locais/`: vitoria, vila-velha, cariacica ou serra. O cache
 * padrão é `~/.cache/sportify-locais`, o mesmo do `baixar.sh`; usa o CNPJ do mês mais recente
 * que houver lá. O resumo vai para a saída de erro; sai com 2 quando falta arquivo.
 */
import { createReadStream, existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

import {
  CIDADES,
  IndiceCnefe,
  candidatos,
  lerEstabelecimento,
  lerPontoCnefe,
  type Estabelecimento,
  type PastaDaCidade,
  type PontoCnefe,
} from './candidatos'

const args = process.argv.slice(2).filter((a) => a !== '--')
const iCache = args.indexOf('--cache')
const cache = iCache >= 0 ? args[iCache + 1]! : join(homedir(), '.cache', 'sportify-locais')
const pasta = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--cache')

if (!pasta || !(pasta in CIDADES)) {
  console.error(`Uso: cli.ts <${Object.keys(CIDADES).join('|')}> [--cache <pasta>]`)
  process.exit(2)
}
const cidade = CIDADES[pasta as PastaDaCidade]

const meses = existsSync(cache)
  ? readdirSync(cache)
      .filter((nome) => /^cnpj-\d{4}-\d{2}\.csv$/.test(nome))
      .sort()
  : []
const arquivoCnpj = meses.at(-1)
const arquivoCnefe = join(cache, `cnefe-${cidade.ibge}.csv`)
if (!arquivoCnpj || !existsSync(arquivoCnefe)) {
  console.error(
    `Falta o CNPJ ou o CNEFE de ${cidade.nome} em ${cache}. Rode scripts/locais/baixar.sh.`,
  )
  process.exit(2)
}

async function* linhas(arquivo: string) {
  yield* createInterface({ input: createReadStream(arquivo, 'utf8'), crlfDelay: Infinity })
}

const daCidade: Estabelecimento[] = []
for await (const linha of linhas(join(cache, arquivoCnpj))) {
  const e = lerEstabelecimento(linha)
  if (e && e.uf === 'ES' && e.municipio === cidade.receita) daCidade.push(e)
}

const pontos: PontoCnefe[] = []
let cabecalho: string[] | undefined
for await (const linha of linhas(arquivoCnefe)) {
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

const lista = candidatos(daCidade, new IndiceCnefe(pontos))
process.stdout.write(`${JSON.stringify(lista, null, 1)}\n`)

const conta = (teste: (c: (typeof lista)[number]) => boolean) => lista.filter(teste).length
console.error(
  [
    `${cidade.nome}, ${arquivoCnpj}: ${lista.length} candidatos com CNAE esportivo principal`,
    `  descartados: ${conta((c) => !!c.descarte)} (lotado ${conta((c) => c.descarte === 'endereco-lotado')}, residencial ${conta((c) => c.descarte === 'endereco-residencial')})`,
    `  dos que ficam: cnefe ${conta((c) => !c.descarte && c.coordenada?.origem === 'cnefe')}, aproximada ${conta((c) => !c.descarte && c.coordenada?.origem === 'cnefe-aproximada')}, sem coordenada ${conta((c) => !c.descarte && !c.coordenada)}`,
  ].join('\n'),
)
