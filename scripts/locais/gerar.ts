/**
 * Os arquivos `data/locais/<cidade>/<esporte>.json` a partir da checagem (issue #37):
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/gerar.ts -- <cidade> [--escrever] [--pendencias <arquivo.md>]
 *   npx vite-node -c vitest.config.ts scripts/locais/gerar.ts -- <cidade> --publico [--escrever]
 *
 * Sem `--escrever`, só mostra o que mudaria. Lê `~/.cache/sportify-locais/verificacao-<cidade>.json`,
 * os candidatos e o CNEFE da cidade, e a curadoria de `scripts/locais/curadoria/<cidade>.json`
 * (nome e endereço escritos à mão, por CNPJ, e os excluídos). Local que já está num arquivo nunca
 * sai nem muda de `id`: o script só acrescenta. `--pendencias` escreve o markdown da issue #48:
 * os `pendente-manual` e os `aberto` sem coordenada.
 *
 * `--publico` faz o ramo `publico` a partir de `~/.cache/sportify-locais/publico-<cidade>.json`
 * (`publico.ts`): o lugar que já está no arquivo (mesmo nome, ou a até 100 m) não entra de novo.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { ArquivoDeLocais } from '../../data/locais/validacao'
import {
  esportesDoRegistro,
  jaPublicado,
  montarLocalPublico,
  notasComRamoPublico,
  type LugarPublico,
  montarLocal,
  mesmoLugar,
  prioridade,
  type Curadoria,
  type RegistroDaChecagem,
} from './arquivos'
import { CIDADES, coordenadaDoTexto, type Candidato, type PastaDaCidade } from './candidatos'
import { lerCnefe } from './cnefe'
import { mesmoEndereco } from './verificacao'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const args = process.argv.slice(2).filter((a) => a !== '--')
const pasta = args[0] as PastaDaCidade
if (!pasta || !(pasta in CIDADES)) {
  console.error('Uso: gerar.ts <cidade> [--escrever] [--pendencias <arquivo.md>]')
  process.exit(2)
}
const escrever = args.includes('--escrever')
const iPendencias = args.indexOf('--pendencias')
const cidade = CIDADES[pasta]
const hoje = new Date().toISOString().slice(0, 10)
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const ler = <T>(arquivo: string, padrao: T): T =>
  existsSync(arquivo) ? (JSON.parse(readFileSync(arquivo, 'utf8')) as T) : padrao
const pastaDosArquivos = join(RAIZ, 'data', 'locais', pasta)
const arquivoVazio = (esporte: string, notas: string): ArquivoDeLocais => ({
  cidade: cidade.nome,
  esporte,
  cobertura: 'parcial',
  pesquisado_em: hoje,
  notas,
  locais: [],
})
const gravar = (arquivos: Record<string, ArquivoDeLocais>) => {
  mkdirSync(pastaDosArquivos, { recursive: true })
  for (const [esporte, arquivo] of Object.entries(arquivos)) {
    if (arquivo.locais.length === 0) continue
    writeFileSync(
      join(pastaDosArquivos, `${esporte}.json`),
      `${JSON.stringify(arquivo, null, 2)}\n`,
    )
  }
  console.log(
    `Escrito em ${pastaDosArquivos}. Rode npx prettier --write e npx vitest run data/locais.`,
  )
}

if (args.includes('--publico')) {
  const FRASE = {
    vitoria:
      'Ramo público: turmas vigentes do VIVAcidade (programas da prefeitura) e equipamentos ativos da camada Equipamento Público do GeoWeb (ao vivo), por scripts/locais/publico.ts. Fora: clubes, módulos SOE, bocha, piscina de recreação, áreas militares e o que está em obra (scripts/locais/curadoria/vitoria-publico.json).',
    cariacica:
      'Ramo público: os campos e quadras da camada oficial "PDUI - Áreas públicas em Cariacica" do GeoBases-ES (Prefeitura de Cariacica, levantamento de 2012, publicado em 2018), com o ponto no centro da área e a rua e o bairro do CNEFE mais perto, e os núcleos do Cariacica Saudável com vaga na lista oficial da prefeitura (notícia de 22/07/2026), por scripts/locais/publico.ts. Núcleo sem ponto é pendência de coordenada manual (issue #48), como a Estação Cidadania-Esporte (Itanguá), que é de 2019 e não está na camada.',
    serra:
      'Ramo público: a camada "Equipamento Público Comunitário - Esporte" do portal Serra em Mapas (Prefeitura da Serra, ao vivo) e os núcleos com vaga na lista oficial da prefeitura (notícia de 10/09/2026), por scripts/locais/publico.ts. Fora: equipamento particular, dentro de escola (é dos alunos), em construção ou reforma, autódromo e bocha. Núcleo sem ponto é pendência de coordenada manual (issue #48).',
    'vila-velha':
      'Ramo público: as 58 quadras e campos da relação de quadras e campos esportivos de Vila Velha (planilha de 2020, sem órgão identificado, publicada no Scribd; base do ramo por decisão do mantenedor, 19/09/2026) e os núcleos dos projetos Campeões da Vila e Vila Ativa com vaga na lista oficial da prefeitura (notícia de 09/09/2026), com o ponto do CNEFE ou o do mesmo lugar na relação, por scripts/locais/publico.ts. Núcleo sem ponto é pendência de coordenada manual (issue #48).',
  }[pasta as string]
  if (!FRASE) throw new Error(`Sem frase de ramo público para ${pasta}`)
  const { resultado, sem_ponto: semPonto } = ler<{
    resultado: Record<string, LugarPublico[]>
    sem_ponto: string[]
  }>(join(CACHE, `publico-${pasta}.json`), { resultado: {}, sem_ponto: [] })
  const arquivos: Record<string, ArquivoDeLocais> = {}
  const novos: string[] = []
  const repetidos: string[] = []
  for (const [esporte, lugares] of Object.entries(resultado)) {
    const arquivo = (arquivos[esporte] = ler<ArquivoDeLocais>(
      join(pastaDosArquivos, `${esporte}.json`),
      arquivoVazio(esporte, ''),
    ))
    arquivo.notas = notasComRamoPublico(arquivo.notas || undefined, FRASE)
    for (const lugar of lugares) {
      const igual = jaPublicado(arquivo.locais, lugar)
      if (igual) {
        repetidos.push(`${esporte}: ${lugar.nome} = ${igual.nome}`)
        continue
      }
      const local = montarLocalPublico(lugar, esporte, pasta)
      for (let n = 2; arquivo.locais.some((l) => l.id === local.id); n++)
        local.id = `${montarLocalPublico(lugar, esporte, pasta).id}-${lugar.codLocal ?? n}`
      arquivo.locais.push(local)
      arquivo.pesquisado_em = hoje
      novos.push(`${esporte}: ${local.nome} — ${local.endereco}`)
    }
  }
  const porEsporte = Object.keys(arquivos).map(
    (e) => `${e} +${novos.filter((n) => n.startsWith(`${e}:`)).length}`,
  )
  console.log(`${cidade.nome}, ramo público: ${novos.length} novos (${porEsporte.join(', ')}).`)
  console.log(`Já no arquivo (${repetidos.length}):\n  ${repetidos.join('\n  ') || '—'}`)
  if (args.includes('--novos')) console.log(`Novos:\n  ${novos.join('\n  ')}`)
  console.log(`Sem ponto (${semPonto.length}):\n  ${semPonto.join('\n  ') || '—'}`)
  if (escrever) gravar(arquivos)
  process.exit(0)
}

// A busca direta por esporte (`buscar-direta.ts`) entra junto, com os candidatos sem CNPJ.
const registros = ['verificacao', 'verificacao-direta'].flatMap((nome) =>
  Object.values(ler<Record<string, RegistroDaChecagem>>(join(CACHE, `${nome}-${pasta}.json`), {})),
)
const candidatos = Object.fromEntries(
  ['candidatos', 'candidatos-direta']
    .flatMap((nome) => ler<Candidato[]>(join(CACHE, `${nome}-${pasta}.json`), []))
    .map((c) => [c.cnpj, c]),
)
const curadoria = ler<Curadoria>(join(AQUI, 'curadoria', `${pasta}.json`), {})
const cnefe = await lerCnefe(join(CACHE, `cnefe-${cidade.ibge}.csv`))

// Os registros `aberto` com esporte do catálogo, na ordem em que disputam um lugar.
const abertos = registros
  .filter(
    (r) => esportesDoRegistro(r).length > 0 && candidatos[r.cnpj] && !curadoria[r.cnpj]?.excluir,
  )
  .map((registro) => ({ registro, candidato: candidatos[registro.cnpj]! }))
  .sort(prioridade)

const arquivos: Record<string, ArquivoDeLocais> = {}
const novos: string[] = []
const duplicatas: string[] = []
const semCoordenada = new Map<string, { nome: string; endereco: string; esportes: string[] }>()

for (const { registro, candidato } of abertos) {
  for (const esporte of esportesDoRegistro(registro)) {
    const caminho = join(pastaDosArquivos, `${esporte}.json`)
    const arquivo = (arquivos[esporte] ??= ler<ArquivoDeLocais>(
      caminho,
      arquivoVazio(
        esporte,
        registro.cnpj.startsWith('direta:')
          ? 'Busca direta por esporte (scripts/locais/buscar-direta.ts): páginas achadas pelo esporte no Google, com endereço na prova e sinal de ativo, gerado por scripts/locais/gerar.ts; locais sem CNPJ entram sem o campo. Nem o ramo estabelecimento (pelo CNAE) nem o público (bases e programas da prefeitura) acharam local deste esporte. Pendências: issue #48.'
          : 'Ramo estabelecimento, gerado por scripts/locais/gerar.ts. Pendências de coordenada e de conferência manual: issue #48. Ramo público não pesquisado.',
      ),
    ))
    if (arquivo.locais.some((l) => l.cnpj === registro.cnpj)) continue
    const local = montarLocal(
      registro,
      candidato,
      esporte,
      pasta,
      coordenadaDoTexto(cnefe, registro.endereco_prova),
      curadoria[registro.cnpj],
    )
    if (!local) {
      // Sem coordenada, mas no endereço de um local já no arquivo: é o mesmo lugar.
      const igual = arquivo.locais.find(
        (l) =>
          l.endereco && mesmoEndereco(registro.endereco_prova, l.endereco.split('—')[0]!.trim()),
      )
      if (igual) {
        duplicatas.push(`${esporte}: ${registro.nome} (${registro.cnpj}) = ${igual.nome}`)
        continue
      }
      const pendente = semCoordenada.get(registro.cnpj) ?? {
        nome: curadoria[registro.cnpj]?.nome ?? registro.nome,
        endereco: registro.endereco_prova,
        esportes: [],
      }
      pendente.esportes.push(esporte)
      semCoordenada.set(registro.cnpj, pendente)
      continue
    }
    const igual = arquivo.locais.find((l) => mesmoLugar(l, local))
    if (igual) {
      duplicatas.push(`${esporte}: ${local.nome} (${registro.cnpj}) = ${igual.nome}`)
      continue
    }
    if (arquivo.locais.some((l) => l.id === local.id))
      local.id = `${local.id}-${registro.cnpj
        .replace(/[^a-z0-9]/gi, '')
        .slice(-4)
        .toLowerCase()}`
    arquivo.locais.push(local)
    arquivo.pesquisado_em = hoje
    novos.push(`${esporte}: ${local.nome} — ${local.endereco} (${local.coordenada_origem})`)
  }
}

// Segunda passada: o que ficou sem coordenada antes de o mesmo lugar entrar no arquivo.
for (const [cnpj, pendente] of semCoordenada) {
  const registro = abertos.find((a) => a.registro.cnpj === cnpj)!.registro
  const igual = pendente.esportes
    .map((e) =>
      arquivos[e]?.locais.find(
        (l) =>
          l.endereco && mesmoEndereco(registro.endereco_prova, l.endereco.split('—')[0]!.trim()),
      ),
    )
    .find(Boolean)
  if (igual) {
    duplicatas.push(`${pendente.esportes.join(', ')}: ${pendente.nome} (${cnpj}) = ${igual.nome}`)
    semCoordenada.delete(cnpj)
  }
}

console.log(`${cidade.nome}: ${abertos.length} aberto com esporte do catálogo.`)
console.log(`Novos nos arquivos (${novos.length}):\n  ${novos.join('\n  ') || '—'}`)
console.log(`Duplicatas (${duplicatas.length}):\n  ${duplicatas.join('\n  ') || '—'}`)
console.log(
  `Sem coordenada (${semCoordenada.size}):\n  ${[...semCoordenada.values()].map((p) => `${p.nome} — ${p.endereco} (${p.esportes.join(', ')})`).join('\n  ') || '—'}`,
)

if (escrever) gravar(arquivos)

if (iPendencias >= 0) {
  const pendentes = registros
    .filter((r) => r.classificacao === 'pendente-manual')
    .sort((a, b) => a.observacao.localeCompare(b.observacao) || a.nome.localeCompare(b.nome))
  const linhas = [
    `### \`pendente-manual\` (${pendentes.length})`,
    '| Local | CNPJ | Falta | Link | Endereço achado | Endereço do CNPJ |',
    '| --- | --- | --- | --- | --- | --- |',
    ...pendentes.map((r) => {
      const [, falta = r.observacao, link = ''] =
        /^Falta (.*?): conferir à mão em (\S+)/.exec(r.observacao) ?? []
      return `| ${r.nome} | ${r.cnpj} | ${falta} | ${link} | ${r.endereco_prova || '—'} | ${candidatos[r.cnpj]?.endereco ?? ''} |`
    }),
    '',
    '### Pendências de coordenada manual',
    ...[...semCoordenada.values()].map(
      (p) => `- ${p.nome} — ${p.endereco} (${p.esportes.join(', ')})`,
    ),
  ]
  writeFileSync(args[iPendencias + 1]!, `${linhas.join('\n')}\n`)
  console.log(`Pendências em ${args[iPendencias + 1]}.`)
}
