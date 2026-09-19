/**
 * O ramo `publico` de Vitória (issue #37), só com código e fontes oficiais:
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/publico.ts -- [--so <codLocal,...>] [--atualizar] [--saida <arquivo>]
 *
 * 1. Os programas: as turmas vigentes do VIVAcidade (`vivacidade.ts`), com esporte escrito na
 *    modalidade. A prova é a página de inscrição da turma; o ponto, o do mesmo `codLocal` na
 *    camada Equipamento Público do GeoWeb (`geoweb.ts`).
 * 2. Os equipamentos da camada sem programa (quadra, campo, pista, academia popular): entram
 *    pelo próprio ponto (decisão de 19/09/2026).
 * Os excluídos à mão ficam em `curadoria/vitoria-publico.json`, por `codLocal`, com o motivo.
 * 3. Um lugar por esporte (`agruparPorLugar`): o do programa primeiro, que dá o nome e o horário.
 *
 * As duas fontes ficam em cache em `~/.cache/sportify-locais/` (`--atualizar` baixa de novo). O
 * resultado vai para `~/.cache/sportify-locais/publico-vitoria.json` (ou `--saida`), por esporte.
 * `--so` limita os programas a esses `codLocal` e deixa de fora os equipamentos sem programa (teste).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

import {
  agruparPorLugar,
  equipamentos,
  ligarAoEsporte,
  nomeDoLugar,
  URL_EQUIPAMENTO_PUBLICO,
  type Equipamento,
} from './geoweb'
import {
  locaisDasTurmas,
  resumirHorarios,
  URL_TURMAS,
  URL_VIVACIDADE,
  type Turma,
} from './vivacidade'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opcao = (nome: string) => {
  const i = args.indexOf(nome)
  return i >= 0 ? args[i + 1] : undefined
}
const so = opcao('--so')?.split(',').map(Number)
const hoje = new Date().toISOString().slice(0, 10)
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const saida = opcao('--saida') ?? join(CACHE, 'publico-vitoria.json')
/** Os excluídos à mão, por `codLocal`, com o motivo (obra, desativação). */
const curadoria = JSON.parse(
  readFileSync(join(import.meta.dirname, 'curadoria', 'vitoria-publico.json'), 'utf8'),
) as Record<string, { excluir: string }>

/** Baixa uma fonte para o cache, se ainda não estiver lá (ou com `--atualizar`). */
async function fonte(arquivo: string, url: string, corpo?: string): Promise<string> {
  if (!existsSync(arquivo) || args.includes('--atualizar')) {
    const resposta = await fetch(url, {
      method: corpo ? 'POST' : 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        ...(corpo && { 'Content-Type': 'application/x-www-form-urlencoded' }),
      },
      body: corpo,
      signal: AbortSignal.timeout(60_000),
    })
    if (!resposta.ok) throw new Error(`${url} respondeu ${resposta.status}`)
    mkdirSync(dirname(arquivo), { recursive: true })
    writeFileSync(arquivo, await resposta.text())
  }
  return readFileSync(arquivo, 'utf8')
}

const camada = equipamentos(
  JSON.parse(
    await fonte(join(CACHE, 'geoweb', 'equipamento-publico.json'), URL_EQUIPAMENTO_PUBLICO),
  ),
)
const turmas = (
  JSON.parse(
    await fonte(
      join(CACHE, 'vivacidade', 'turmas.json'),
      URL_TURMAS,
      'modalidade=&formulario=&local=',
    ),
  ) as { data: Turma[] }
).data
const pontoPorLocal = new Map(camada.map((e) => [e.codLocal, e]))
const pontoNaCamada = (codLocal: number) =>
  `https://gis.vitoria.es.gov.br/arcgis/rest/services/Opendata/DadosAbertos/MapServer/0/query?where=codLocal%3D${codLocal}&outFields=*&f=json`

type Candidato = Equipamento & {
  origem: 'programa' | 'equipamento'
  horario?: string
  fontes: { url: string; consultado_em: string }[]
}

const porEsporte: Record<string, Candidato[]> = {}
const semPonto: string[] = []
const fora: string[] = []

// 1. Os programas.
for (const local of locaisDasTurmas(turmas, hoje)) {
  if (so && !so.includes(local.codLocal)) continue
  if (curadoria[local.codLocal]) {
    fora.push(`${local.nome} (${curadoria[local.codLocal]!.excluir})`)
    continue
  }
  const ponto = pontoPorLocal.get(local.codLocal)
  if (!ponto) {
    semPonto.push(
      `${local.nome} — ${local.endereco}, ${local.bairro} (${local.esportes.join(', ')})`,
    )
    continue
  }
  for (const esporte of local.esportes)
    (porEsporte[esporte] ??= []).push({
      ...ponto,
      nome: local.nome,
      endereco: `${local.endereco} — ${local.bairro}`,
      origem: 'programa',
      horario: resumirHorarios(local.horarios[esporte] ?? []) || undefined,
      fontes: [
        {
          url: `${URL_VIVACIDADE}inscricao/inscrever/${local.turmas[esporte]}`,
          consultado_em: hoje,
        },
        { url: pontoNaCamada(local.codLocal), consultado_em: hoje },
      ],
    })
}

// 2. Os equipamentos sem programa.
if (!so)
  for (const e of camada) {
    if (curadoria[e.codLocal]) {
      fora.push(`${e.nome} (${curadoria[e.codLocal]!.excluir})`)
      continue
    }
    const ligacao = ligarAoEsporte(e)
    if (ligacao.fora) fora.push(`${e.nome} (${ligacao.fora})`)
    for (const esporte of ligacao.esportes)
      (porEsporte[esporte] ??= []).push({
        ...e,
        endereco: [e.endereco, e.bairro].filter(Boolean).join(' — '),
        origem: 'equipamento',
        fontes: [{ url: pontoNaCamada(e.codLocal), consultado_em: hoje }],
      })
  }

// 3. Um lugar por esporte.
const resultado = Object.fromEntries(
  Object.entries(porEsporte).map(([esporte, itens]) => [
    esporte,
    agruparPorLugar(itens).map(({ lugar, nome, juntos }) => ({
      codLocal: lugar.codLocal,
      nome: lugar.origem === 'programa' ? lugar.nome : nomeDoLugar(nome),
      latitude: lugar.latitude,
      longitude: lugar.longitude,
      coordenada_origem: 'fonte-oficial',
      endereco: lugar.endereco,
      ...(lugar.horario && { horario: lugar.horario }),
      fontes: lugar.fontes,
      origem: lugar.origem,
      juntos: juntos.slice(1).map((j) => j.nome),
    })),
  ]),
)

writeFileSync(saida, `${JSON.stringify({ resultado, sem_ponto: semPonto, fora }, null, 1)}\n`)
for (const [esporte, lugares] of Object.entries(resultado)) {
  console.log(`${esporte}: ${lugares.length}`)
  for (const l of lugares)
    console.log(
      `  - ${l.nome} — ${l.endereco} (${l.latitude}, ${l.longitude}) [${l.origem}]${l.horario ? ` ${l.horario}` : ''}${l.juntos.length ? ` + ${l.juntos.join(', ')}` : ''}`,
    )
}
console.log(`Sem ponto na camada (${semPonto.length}):\n  ${semPonto.join('\n  ') || '—'}`)
console.log(`Fora: ${fora.length}. Resultado em ${saida}.`)
