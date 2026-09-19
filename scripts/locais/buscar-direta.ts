/**
 * A busca direta por esporte de uma cidade (issue #37): os esportes sem arquivo em
 * `data/locais/<cidade>/`, fora os de expectativa "nao-ha" na pré-pesquisa.
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/buscar-direta.ts -- <cidade> [--seco]
 *
 * Uma busca no Serper por termo (`direta.ts`, `TERMOS`), com cache; `--seco` só mostra as
 * consultas. As páginas achadas vão para `~/.cache/sportify-locais/direta-<cidade>.json`, e as
 * que viram candidato sem CNPJ, para `candidatos-direta-<cidade>.json`, que o `verificar.ts`
 * checa (com `--saida verificacao-direta-<cidade>.json`) e o `gerar.ts` lê. Ligar ao CNPJ pelo
 * nome não deu certo (19/09/2026: "SCALA" dentro de "tocaescalada").
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { CIDADES, type Candidato, type PastaDaCidade } from './candidatos'
import { candidatoDaPagina, chaveDaUrl, paginasDaBusca, TERMOS, type Pagina } from './direta'
import { buscar } from './serper'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const args = process.argv.slice(2).filter((a) => a !== '--')
const pasta = args[0] as PastaDaCidade
if (!pasta || !(pasta in CIDADES)) {
  console.error('Uso: buscar-direta.ts <cidade> [--seco]')
  process.exit(2)
}
const cidade = CIDADES[pasta]

const semArquivo = Object.keys(TERMOS).filter((esporte) => {
  if (existsSync(join(RAIZ, 'data', 'locais', pasta, `${esporte}.json`))) return false
  const pre = JSON.parse(
    readFileSync(join(RAIZ, 'data', 'pre-pesquisa', 'esportes', `${esporte}.json`), 'utf8'),
  ) as { por_cidade: { cidade: string; expectativa: string }[] }
  return pre.por_cidade.find((c) => c.cidade === cidade.nome)?.expectativa !== 'nao-ha'
})
const consultas = semArquivo.flatMap((esporte) =>
  TERMOS[esporte]!.map((termo) => ({ esporte, q: `${termo} ${cidade.nome} ES` })),
)
console.error(`${cidade.nome}: ${semArquivo.join(', ')} — ${consultas.length} consultas.`)
if (args.includes('--seco')) {
  consultas.forEach((c) => console.error(`  ${c.q}`))
  process.exit(0)
}

const chave =
  process.env.SERPER_API_KEY ?? readFileSync(join(homedir(), '.serper-chave'), 'utf8').trim()
let novas = 0
type Achado = Pagina & { esportes: string[] }
const achados = new Map<string, Achado>()
for (const { esporte, q } of consultas) {
  const busca = await buscar(q, chave, join(CACHE, 'serper'))
  if (busca.nova) {
    novas++
    appendFileSync(join(CACHE, 'serper-direta.log'), `${new Date().toISOString()}\t${q}\n`)
  }
  for (const pagina of paginasDaBusca(busca.resultados)) {
    const achado = achados.get(pagina.chave) ?? { ...pagina, esportes: [] }
    if (!achado.esportes.includes(esporte)) achado.esportes.push(esporte)
    achados.set(pagina.chave, achado)
  }
}

// Cada página vira um candidato sem CNPJ (decisão de 19/09/2026), salvo notícia e página que
// já é a prova ou o sinal de um registro da checagem do ramo `estabelecimento`.
const conhecidas = new Set(
  Object.values(
    existsSync(join(CACHE, `verificacao-${pasta}.json`))
      ? (JSON.parse(readFileSync(join(CACHE, `verificacao-${pasta}.json`), 'utf8')) as Record<
          string,
          { prova_url?: string; sinal_url?: string }
        >)
      : {},
  ).flatMap((r) => [r.prova_url, r.sinal_url].filter(Boolean).map((u) => chaveDaUrl(u!))),
)
const candidatos: Candidato[] = [...achados.values()]
  .filter((a) => a.tipo !== 'noticia' && !conhecidas.has(a.chave))
  .map((a) => candidatoDaPagina(a))
const lista = [...achados.values()]
writeFileSync(join(CACHE, `direta-${pasta}.json`), `${JSON.stringify(lista, null, 1)}\n`)
writeFileSync(
  join(CACHE, `candidatos-direta-${pasta}.json`),
  `${JSON.stringify(candidatos, null, 1)}\n`,
)
for (const esporte of semArquivo) {
  const doEsporte = lista.filter((a) => a.esportes.includes(esporte))
  console.log(`\n## ${esporte} (${doEsporte.length})`)
  for (const a of doEsporte)
    console.log(
      `  [${a.tipo}] ${a.nome || '—'} — ${a.url}${conhecidas.has(a.chave) ? ' — já checado' : ''}`,
    )
}
console.error(
  `\nBuscas novas no Serper: ${novas}. Páginas: ${lista.length}; candidatos: ${candidatos.length}.`,
)
