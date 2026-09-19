/**
 * O ramo `publico` de uma cidade (issue #37), só com código e fontes oficiais:
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/publico.ts -- <cidade> [--so <n,...>] [--atualizar] [--saida <arquivo>]
 *
 * Vitória:
 * 1. Os programas: as turmas vigentes do VIVAcidade (`vivacidade.ts`), com esporte escrito na
 *    modalidade. A prova é a página de inscrição da turma; o ponto, o do mesmo `codLocal` na
 *    camada Equipamento Público do GeoWeb (`geoweb.ts`).
 * 2. Os equipamentos da camada sem programa (quadra, campo, pista, academia popular): entram
 *    pelo próprio ponto (decisão de 19/09/2026).
 *
 * Vila Velha, Cariacica e Serra: os núcleos da notícia oficial de vagas de cada prefeitura
 * (`vilavelha.ts`, `cariacica.ts`, `serra.ts`), com o ponto do CNEFE pelo endereço ou, sem
 * número, pelo nome do lugar no bairro; senão, o do mesmo lugar na base da cidade; senão, pendência
 * de coordenada manual. E os lugares da base, pelo próprio ponto:
 * - Vila Velha: as 58 quadras e campos da relação de 2020 (`fontes/vila-velha-quadras-campos-2020.json`),
 *   base do ramo por decisão do mantenedor (19/09/2026);
 * - Cariacica: os campos e quadras da camada PDUI de áreas públicas do GeoBases (2012/2018);
 * - Serra: a camada de equipamentos de esporte do Serra em Mapas (ao vivo).
 *
 * Depois, um lugar por esporte (`agruparPorLugar`): o do programa primeiro, que dá o nome e o
 * horário. A curadoria à mão fica em `curadoria/<cidade>-publico.json`: `excluir` com o motivo, por
 * `codLocal` (Vitória), pelo local do núcleo ou por `lista-<id>` da base; e `lista`, o id do lugar da
 * base de um núcleo que a notícia chama por outro nome.
 *
 * As fontes ficam em cache em `~/.cache/sportify-locais/` (`--atualizar` baixa de novo). O
 * resultado vai para `~/.cache/sportify-locais/publico-<cidade>.json` (ou `--saida`), por esporte.
 * `--so` limita o teste: `codLocal` dos programas em Vitória (e tira os equipamentos sem
 * programa), posição do núcleo na notícia nas outras cidades (a partir de 1).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

import { emTitulo } from './arquivos'
import {
  areasEsportivas,
  lerNucleosCariacica,
  nomeProprio,
  URL_AREAS_PUBLICAS_CARIACICA,
  URL_AREAS_PUBLICAS_CARIACICA_WFS,
  URL_NUCLEOS_CARIACICA,
} from './cariacica'
import { CIDADES, coordenadaDoTexto, type IndiceCnefe, type PastaDaCidade } from './candidatos'
import { lerCnefe } from './cnefe'
import {
  equipamentosDaSerra,
  lerNucleosSerra,
  umPorEspacoEEsporte,
  URL_EQUIPAMENTOS_SERRA,
  URL_EQUIPAMENTOS_SERRA_CONSULTA,
  URL_NUCLEOS_SERRA,
} from './serra'
import {
  agruparPorLugar,
  equipamentos,
  ligarAoEsporte,
  nomeDoLugar,
  URL_EQUIPAMENTO_PUBLICO,
  type Equipamento,
} from './geoweb'
import {
  enderecoDoLocal,
  esportesDoTipo,
  lerNucleos,
  lugarDaLista,
  nomeDoNucleo,
  textoDaNoticia,
  URL_NUCLEOS_VILA_VELHA,
  type Nucleo,
  type QuadraOuCampo,
} from './vilavelha'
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
const pasta = args[0] as PastaDaCidade
if (!['vitoria', 'vila-velha', 'cariacica', 'serra'].includes(pasta)) {
  console.error(
    'Uso: publico.ts <vitoria|vila-velha|cariacica|serra> [--so <n,...>] [--atualizar] [--saida <arquivo>]',
  )
  process.exit(2)
}
const so = opcao('--so')?.split(',').map(Number)
const hoje = new Date().toISOString().slice(0, 10)
const CACHE = join(homedir(), '.cache', 'sportify-locais')
const saida = opcao('--saida') ?? join(CACHE, `publico-${pasta}.json`)
/** Os excluídos à mão, com o motivo (obra, desativação, área militar). */
const curadoria = JSON.parse(
  readFileSync(join(import.meta.dirname, 'curadoria', `${pasta}-publico.json`), 'utf8'),
) as Record<string, { excluir?: string; lista?: number }>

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

type Candidato = Pick<Equipamento, 'nome' | 'latitude' | 'longitude' | 'endereco'> & {
  codLocal?: number
  origem: 'programa' | 'equipamento'
  coordenada_origem: 'fonte-oficial' | 'cnefe' | 'cnefe-aproximada'
  horario?: string
  fontes: { url: string; consultado_em: string }[]
}

const porEsporte: Record<string, Candidato[]> = {}
const semPonto: string[] = []
const fora: string[] = []

if (pasta === 'vitoria') {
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
        coordenada_origem: 'fonte-oficial',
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
          nome: nomeDoLugar(e.nome),
          endereco: [e.endereco, e.bairro].filter(Boolean).join(' — '),
          origem: 'equipamento',
          coordenada_origem: 'fonte-oficial',
          fontes: [{ url: pontoNaCamada(e.codLocal), consultado_em: hoje }],
        })
    }
}

/**
 * Vila Velha e Cariacica: os núcleos de programa (ponto do CNEFE pelo endereço ou pelo nome;
 * senão, o do mesmo lugar na base) e os lugares da base de quadras e campos, pelo próprio ponto.
 */
function nucleosEBase(
  cnefe: IndiceCnefe,
  nucleos: Nucleo[],
  urlNucleos: string,
  lista: QuadraOuCampo[],
  urlDaLista: string,
) {
  const fontesDaLista = [{ url: urlDaLista, consultado_em: hoje }]
  const juntar = (...partes: (string | undefined)[]) => partes.filter(Boolean).join(' — ')

  // 1. Os núcleos (programas).
  nucleos.forEach((nucleo, i) => {
    if (so && !so.includes(i + 1)) return
    const nome = nomeDoNucleo(nucleo)
    if (!nucleo.esporte) {
      fora.push(`${nome} (${nucleo.modalidade}: fora dos 20 esportes ou esporte não escrito)`)
      return
    }
    if (curadoria[nucleo.local]?.excluir) {
      fora.push(`${nome} (${curadoria[nucleo.local]!.excluir})`)
      return
    }
    const endereco = enderecoDoLocal(nucleo.local)
    // Pela rua e número; senão, pelo nome do lugar no CNEFE (escolas e associações sem número).
    const peloEndereco = endereco ? coordenadaDoTexto(cnefe, endereco) : null
    const peloNome = peloEndereco ? null : cnefe.porNome(nome, nucleo.bairro)
    // Sem CNEFE, o ponto do mesmo lugar na base de quadras e campos. Vôlei e basquete só num
    // lugar com quadra: o "único do bairro" pode ser um campo.
    // O vínculo à mão (`lista` na curadoria) vale sobre tudo: nome diferente na notícia e na base.
    const vinculo = lista.find((l) => l.id === curadoria[nucleo.local]?.lista)
    const achado = vinculo ?? (peloEndereco || peloNome ? undefined : lugarDaLista(nucleo, lista))
    const naLista =
      achado &&
      (vinculo ||
        !['volei', 'basquete'].includes(nucleo.esporte) ||
        esportesDoTipo(achado.tipo).includes(nucleo.esporte))
        ? achado
        : undefined
    const coordenada =
      (vinculo && { ...vinculo, origem: 'fonte-oficial' as const }) ??
      peloEndereco ??
      peloNome ??
      (naLista && { ...naLista, origem: 'fonte-oficial' as const })
    if (!coordenada) {
      semPonto.push(`${nome} — ${nucleo.local} (${nucleo.esporte})`)
      return
    }
    ;(porEsporte[nucleo.esporte] ??= []).push({
      // No lugar da base, o nome dela ("Campo de Barramares", não "Campo society do bairro").
      nome: naLista?.nome ?? nome,
      latitude: coordenada.latitude,
      longitude: coordenada.longitude,
      coordenada_origem: coordenada.origem,
      endereco: juntar(
        endereco || emTitulo(peloNome?.endereco ?? '') || naLista?.endereco,
        nucleo.bairro || naLista?.bairro,
      ),
      origem: 'programa',
      horario: nucleo.horarios.join('; ') || undefined,
      fontes: [{ url: urlNucleos, consultado_em: hoje }, ...(naLista ? fontesDaLista : [])],
    })
  })

  // 2. As quadras e campos da base, com ou sem programa.
  if (!so)
    for (const l of lista) {
      if (curadoria[`lista-${l.id}`]) {
        fora.push(`${l.nome} (${curadoria[`lista-${l.id}`]!.excluir})`)
        continue
      }
      for (const esporte of esportesDoTipo(l.tipo))
        (porEsporte[esporte] ??= []).push({
          nome: l.nome,
          latitude: l.latitude,
          longitude: l.longitude,
          endereco: juntar(l.endereco, l.bairro),
          origem: 'equipamento',
          coordenada_origem: 'fonte-oficial',
          fontes: fontesDaLista,
        })
    }
}

if (pasta === 'vila-velha') {
  const { fonte: urlDaLista, lugares } = JSON.parse(
    readFileSync(
      join(import.meta.dirname, 'fontes', 'vila-velha-quadras-campos-2020.json'),
      'utf8',
    ),
  ) as { fonte: string; lugares: QuadraOuCampo[] }
  nucleosEBase(
    await lerCnefe(join(CACHE, `cnefe-${CIDADES[pasta].ibge}.csv`)),
    lerNucleos(
      textoDaNoticia(
        await fonte(join(CACHE, 'vila-velha', 'nucleos-2026-09.html'), URL_NUCLEOS_VILA_VELHA),
      ),
    ),
    URL_NUCLEOS_VILA_VELHA,
    lugares,
    urlDaLista,
  )
}

if (pasta === 'cariacica') {
  const cnefe = await lerCnefe(join(CACHE, `cnefe-${CIDADES[pasta].ibge}.csv`))
  nucleosEBase(
    cnefe,
    lerNucleosCariacica(
      textoDaNoticia(
        await fonte(join(CACHE, 'cariacica', 'nucleos-2026-07.html'), URL_NUCLEOS_CARIACICA),
        'Confira as modalidades',
        /^Mais Notícias/,
      ),
    ),
    URL_NUCLEOS_CARIACICA,
    areasEsportivas(
      JSON.parse(
        await fonte(join(CACHE, 'cariacica', 'areas.json'), URL_AREAS_PUBLICAS_CARIACICA_WFS),
      ),
      cnefe,
    ),
    URL_AREAS_PUBLICAS_CARIACICA,
  )
}

if (pasta === 'serra') {
  const cnefe = await lerCnefe(join(CACHE, `cnefe-${CIDADES[pasta].ibge}.csv`))
  const { lugares, fora: foraDaCamada } = equipamentosDaSerra(
    JSON.parse(await fonte(join(CACHE, 'serra', 'esporte.json'), URL_EQUIPAMENTOS_SERRA_CONSULTA)),
  )
  fora.push(...foraDaCamada)
  // A camada dá o bairro por código: o nome sai do CNEFE mais perto.
  for (const l of lugares)
    l.bairro = nomeProprio(cnefe.vizinho(l.latitude, l.longitude)?.bairro ?? '')
  nucleosEBase(
    cnefe,
    umPorEspacoEEsporte(
      lerNucleosSerra(
        textoDaNoticia(
          await fonte(join(CACHE, 'serra', 'nucleos-2026-09.html'), URL_NUCLEOS_SERRA),
          'Quantidade de vagas por espaço',
          /^Compartilhamento/,
        ),
      ),
    ),
    URL_NUCLEOS_SERRA,
    lugares,
    URL_EQUIPAMENTOS_SERRA,
  )
}

// Um lugar por esporte.
const resultado = Object.fromEntries(
  Object.entries(porEsporte).map(([esporte, itens]) => [
    esporte,
    agruparPorLugar(itens).map(({ lugar, juntos }) => ({
      ...(lugar.codLocal && { codLocal: lugar.codLocal }),
      nome: lugar.nome,
      latitude: lugar.latitude,
      longitude: lugar.longitude,
      coordenada_origem: lugar.coordenada_origem,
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
      `  - ${l.nome} — ${l.endereco} (${l.latitude}, ${l.longitude}, ${l.coordenada_origem}) [${l.origem}]${l.horario ? ` ${l.horario}` : ''}${l.juntos.length ? ` + ${l.juntos.join(', ')}` : ''}`,
    )
}
console.log(`Sem ponto (${semPonto.length}):\n  ${semPonto.join('\n  ') || '—'}`)
console.log(`Fora: ${fora.length}. Resultado em ${saida}.`)
