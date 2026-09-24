/**
 * Leva os "Textos para a tela" da pesquisa editorial para o app:
 *
 *   npm run esportes:textos                          # os 20, dos arquivos de data/esportes/
 *   npm run esportes:textos -- --esporte basquete    # só um, depois de uma nova rodada
 *   npm run esportes:textos -- data/esportes/pesquisa-basquete.md
 *
 * Sem arquivo, lê todos os `data/esportes/pesquisa-*.md`. Um esporte que apareça em mais de um
 * arquivo vale pelo último da lista: uma rodada nova, com nome que venha depois, substitui a
 * anterior.
 *
 * Para cada esporte:
 * - `src/features/sports/editorial/<slug>.ts` é reescrito inteiro com os campos novos. Não se
 *   edita à mão: um texto a corrigir se corrige na cópia da pesquisa, e se converte de novo.
 * - em `src/features/sports/catalog/<slug>.ts`, só os campos que a pesquisa trouxe
 *   (`description`, `benefits`, `fact`, `howToStart`) mudam. Bloco vazio mantém o texto atual,
 *   e é aí que entra o julgamento de quem converte: o relatório lembra de conferir a tabela
 *   "Conferência do catálogo atual" do dossiê (a regra de tirar frase com número ou promessa
 *   de saúde sem fonte).
 *
 * O relatório vai para a saída padrão. Ele também lista o custo de entrada de cada esporte,
 * para conferir que nenhum cita estabelecimento — isso o script não sabe julgar.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { format, resolveConfig } from 'prettier'

import { findSport } from '@/features/sports/catalog'
import type { Editorial } from '@/features/sports/domain/editorial'

import { lerPesquisa, type EsporteDaPesquisa, type TextosDoCatalogo } from './pesquisa'

const RAIZ = process.cwd()
const PESQUISA = join(RAIZ, 'data', 'esportes')
const EDITORIAL = join(RAIZ, 'src', 'features', 'sports', 'editorial')
const CATALOGO = join(RAIZ, 'src', 'features', 'sports', 'catalog')

/** "stand-up-paddle" → "standUpPaddle": o mesmo nome de export do catálogo. */
function nomeDoExport(slug: string): string {
  return slug.replace(/-([a-z0-9])/g, (_, letra: string) => letra.toUpperCase())
}

async function formatar(caminho: string, codigo: string): Promise<string> {
  const opcoes = await resolveConfig(caminho)
  return format(codigo, { ...opcoes, filepath: caminho })
}

function arquivoDoEditorial(esporte: EsporteDaPesquisa, origem: string): string {
  const campos: Editorial = esporte.editorial
  return `/**
 * ${esporte.nome}: gerado por \`npm run esportes:textos\` a partir de \`data/esportes/${origem}\`.
 * Não edite à mão; corrija a pesquisa e converta de novo (\`scripts/esportes/converter.ts\`).
 */
import type { Editorial } from '../domain/editorial'

export const ${nomeDoExport(esporte.slug)}: Editorial = ${JSON.stringify(campos, null, 2)}
`
}

/**
 * Troca um campo do objeto do catálogo pelo valor novo. O arquivo é formatado pelo Prettier,
 * então todo campo começa com dois espaços e vai até o próximo campo ou até o fim do objeto.
 */
function trocarCampo(codigo: string, campo: keyof TextosDoCatalogo, valor: unknown): string {
  const padrao = new RegExp(`^  ${campo}:[^]*?(?=^  [a-zA-Z]+:|^\\})`, 'm')
  if (!padrao.test(codigo)) throw new Error(`o catálogo não tem o campo "${campo}"`)
  return codigo.replace(padrao, `  ${campo}: ${JSON.stringify(valor)},\n`)
}

async function converter(esporte: EsporteDaPesquisa, origem: string): Promise<string[]> {
  if (!findSport(esporte.slug)) {
    throw new Error(`"${esporte.nome}" (${esporte.slug}) não é um esporte do catálogo`)
  }

  const editorial = join(EDITORIAL, `${esporte.slug}.ts`)
  writeFileSync(editorial, await formatar(editorial, arquivoDoEditorial(esporte, origem)))

  const catalogo = join(CATALOGO, `${esporte.slug}.ts`)
  let codigo = readFileSync(catalogo, 'utf8')
  const trocados = Object.entries(esporte.catalogo) as [keyof TextosDoCatalogo, unknown][]
  for (const [campo, valor] of trocados) codigo = trocarCampo(codigo, campo, valor)
  writeFileSync(catalogo, await formatar(catalogo, codigo))

  return trocados.map(([campo]) => campo)
}

const CAMPO_DO_BLOCO: Record<string, keyof TextosDoCatalogo> = {
  Descrição: 'description',
  Benefícios: 'benefits',
  Curiosidade: 'fact',
  'Sua primeira vez': 'howToStart',
}

async function main() {
  const args = process.argv.slice(2)
  const so = args.includes('--esporte') ? args[args.indexOf('--esporte') + 1] : null
  const informados = args.filter((arg, i) => !arg.startsWith('--') && args[i - 1] !== '--esporte')
  const arquivos =
    informados.length > 0
      ? informados.map((arquivo) => join(RAIZ, arquivo))
      : readdirSync(PESQUISA)
          .filter((nome) => /^pesquisa-.*\.md$/.test(nome))
          .sort()
          .map((nome) => join(PESQUISA, nome))

  // O último arquivo que traz o esporte é o que vale.
  const porSlug = new Map<string, { esporte: EsporteDaPesquisa; origem: string }>()
  for (const arquivo of arquivos) {
    for (const esporte of lerPesquisa(readFileSync(arquivo, 'utf8'))) {
      porSlug.set(esporte.slug, { esporte, origem: basename(arquivo) })
    }
  }

  const escolhidos = [...porSlug.values()].filter(({ esporte }) => !so || esporte.slug === so)
  if (escolhidos.length === 0)
    throw new Error(so ? `"${so}" não está na pesquisa` : 'nada a converter')

  for (const { esporte, origem } of escolhidos) {
    const trocados = await converter(esporte, origem)
    const mantidos = esporte.vazios.flatMap((bloco) => CAMPO_DO_BLOCO[bloco] ?? [])
    const omitidos = esporte.vazios.filter((bloco) => !CAMPO_DO_BLOCO[bloco])

    console.log(`\n${esporte.nome} (${origem})`)
    console.log(`  catálogo atualizado: ${trocados.join(', ') || 'nada'}`)
    if (mantidos.length > 0) {
      console.log(
        `  catálogo mantido: ${mantidos.join(', ')} — confira a "Conferência do catálogo atual"`,
      )
    }
    if (omitidos.length > 0) console.log(`  blocos omitidos na tela: ${omitidos.join(', ')}`)
    if (esporte.editorial.custo)
      console.log(`  custo (sem estabelecimento?): ${esporte.editorial.custo}`)
  }
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exit(1)
})
