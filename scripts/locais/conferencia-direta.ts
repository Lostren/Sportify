/**
 * A lista de conferência manual da busca direta por esporte (issue #48), das quatro cidades:
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/conferencia-direta.ts -- <arquivo.md>
 *
 * Só lê o cache (checagem, páginas achadas, perfis da Apify e respostas do Serper): nenhuma
 * busca nova. Três listas por cidade, só com os esportes que ainda não têm arquivo:
 * 1. `pendente-manual`: endereço achado, sem ponto no CNEFE. Uma vez só, com as cidades em que
 *    apareceu: sem CNEFE, nada diz a cidade.
 * 2. Escola de praia (surf, kite, SUP, skimboard) sem rua e número, com uma praia da cidade
 *    escrita nas páginas dela (regra de 19/09/2026): o ponto é marcado à mão.
 * 3. Sem endereço, com a cidade escrita nas páginas e sinal de ativo nos últimos 12 meses.
 * Guia, agenda de evento e notícia ficam fora, e também Vitoria-Gasteiz (Espanha).
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { CIDADES, normalizar, type PastaDaCidade } from './candidatos'
import { DE_PRAIA, FORA, NOTICIA, praiasNoTexto, TERMOS, type Pagina } from './direta'
import { dentroDaJanela, dozeMesesAntes, type Resultado } from './verificacao'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const saida = process.argv.slice(2).find((a) => a !== '--')
if (!saida) {
  console.error('Uso: conferencia-direta.ts <arquivo.md>')
  process.exit(2)
}
const hoje = new Date().toISOString().slice(0, 10)
const desde = dozeMesesAntes(hoje)
const ler = <T>(arquivo: string, padrao: T): T =>
  existsSync(arquivo) ? (JSON.parse(readFileSync(arquivo, 'utf8')) as T) : padrao

type Registro = Resultado & { cnpj: string; nome: string }

/** O que o cache guarda de um local: a página achada, as buscas pelo nome e o perfil. */
function textos(r: Registro, pagina: Pagina | undefined, cidade: string): string {
  const partes = [pagina ? `${pagina.nome} ${pagina.trecho}` : '']
  for (const termo of ['instagram', 'endereço']) {
    const q = `${r.nome} ${cidade} ES ${termo}`
    const arquivo = join(
      CACHE,
      'serper',
      `${createHash('sha1').update(q).digest('hex').slice(0, 16)}.json`,
    )
    const busca = ler<{ organic?: { title?: string; snippet?: string }[] }>(arquivo, {})
    partes.push(...(busca.organic ?? []).map((o) => `${o.title ?? ''} ${o.snippet ?? ''}`))
  }
  const usuario = /instagram\.com\/([\w.]+)/.exec(
    [r.cnpj, r.prova_url, r.sinal_url].join(' ').replace('direta:', 'https://'),
  )?.[1]
  if (usuario) {
    const perfil = ler<{
      biography?: string
      latestPosts?: { caption?: string }[]
    }>(join(CACHE, 'apify', 'perfis', `${usuario.toLowerCase()}.json`), {})
    partes.push(perfil.biography ?? '', ...(perfil.latestPosts ?? []).map((p) => p.caption ?? ''))
  }
  return partes.join(' ')
}

const link = (r: Registro) =>
  /conferir à mão em (\S+)/.exec(r.observacao)?.[1] ?? r.cnpj.replace('direta:', 'https://')
const sinal = (r: Registro) =>
  r.sinal_ativo_data && r.sinal_ativo_data <= hoje && dentroDaJanela(r.sinal_ativo_data, desde)
    ? r.sinal_ativo_data
    : ''

/** Página que não é de um local (guia, evento, notícia), ou de Vitoria-Gasteiz. */
const foraDaLista = (r: Registro, texto: string) => {
  const host = r.cnpj.replace('direta:', '').split('/')[0]!
  return FORA.test(host) || NOTICIA.test(host) || /\b(GASTEIZ|ESPANA)\b/.test(normalizar(texto))
}
/** Os `pendente-manual` das quatro cidades, um por endereço. */
const pendentes = new Map<string, { r: Registro; esportes: Set<string>; cidades: Set<string> }>()

const md: string[] = [
  '## Busca direta por esporte (sem CNPJ)',
  '',
  'Locais achados pelo esporte no Google (`scripts/locais/buscar-direta.ts`), checados por `verificar.ts`. A chave é `direta:<página>`: devolva `<chave>  aberto  <esportes>  <link da prova>  [endereço ou praia]  [lat, long]`, ou a classificação com o motivo.',
]
for (const pasta of Object.keys(CIDADES) as PastaDaCidade[]) {
  const cidade = CIDADES[pasta].nome
  const faltam = Object.keys(TERMOS).filter(
    (e) => !existsSync(join(RAIZ, 'data', 'locais', pasta, `${e}.json`)),
  )
  const paginas = new Map(
    ler<Pagina[]>(join(CACHE, `direta-${pasta}.json`), []).map((p) => [p.chave, p]),
  )
  const registros = Object.values(
    ler<Record<string, Registro>>(join(CACHE, `verificacao-direta-${pasta}.json`), {}),
  )
  const vistos = new Set<string>()
  const umaVez = (r: Registro) => {
    const chave = normalizar(r.nome)
    if (vistos.has(chave)) return false
    vistos.add(chave)
    return true
  }
  const praia: string[] = []
  const semEndereco: string[] = []
  for (const r of registros.sort((a, b) => a.nome.localeCompare(b.nome))) {
    const esportes = r.esportes.filter((e) => faltam.includes(e))
    if (esportes.length === 0) continue
    const texto = textos(r, paginas.get(r.cnpj.replace('direta:', '')), cidade)
    if (foraDaLista(r, texto)) continue
    if (r.classificacao === 'pendente-manual') {
      const chave = normalizar(r.endereco_prova)
      const p = pendentes.get(chave) ?? { r, esportes: new Set(), cidades: new Set() }
      esportes.forEach((e) => p.esportes.add(e))
      p.cidades.add(cidade)
      pendentes.set(chave, p)
      continue
    }
    if (r.classificacao !== 'endereco-nao-confirmado' || !sinal(r)) continue
    const daPraia = esportes.filter((e) => DE_PRAIA.includes(e))
    const praias = praiasNoTexto(pasta, texto)
    if (daPraia.length > 0 && praias.length > 0) {
      if (umaVez(r))
        praia.push(
          `| ${r.nome} | \`${r.cnpj}\` | ${daPraia.join(', ')} | ${link(r)} | ${praias.join(', ')} | ${sinal(r)} | |`,
        )
      continue
    }
    const outros = esportes.filter((e) => !DE_PRAIA.includes(e))
    if (
      outros.length > 0 &&
      ` ${normalizar(texto)} `.includes(` ${normalizar(cidade)} `) &&
      umaVez(r)
    )
      semEndereco.push(
        `| ${r.nome} | \`${r.cnpj}\` | ${outros.join(', ')} | ${link(r)} | ${sinal(r)} |`,
      )
  }
  md.push(
    '',
    `### ${cidade}`,
    '',
    `**Escola de praia (${praia.length})** — conferir a praia ou o posto na página e marcar o ponto.`,
    '| Local | Chave | Esportes | Link | Praia citada | Último sinal | Ponto |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...praia,
    '',
    `**Sem endereço nas páginas (${semEndereco.length})** — conferir se é local de prática em ${cidade} e o endereço.`,
    '| Local | Chave | Esportes | Link | Último sinal |',
    '| --- | --- | --- | --- | --- |',
    ...semEndereco,
  )
}
md.splice(
  3,
  0,
  '',
  `### Endereço sem ponto no CNEFE (${pendentes.size}) — conferir a cidade e marcar o ponto`,
  '',
  '| Local | Chave | Esportes | Busca em | Link | Endereço achado | Último sinal | Ponto |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...[...pendentes.values()].map(
    ({ r, esportes, cidades }) =>
      `| ${r.nome} | \`${r.cnpj}\` | ${[...esportes].join(', ')} | ${[...cidades].join(', ')} | ${link(r)} | ${r.endereco_prova} | ${r.sinal_ativo_data || '—'} | |`,
  ),
)
writeFileSync(saida, `${md.join('\n')}\n`)
console.log(`Lista em ${saida}.`)
