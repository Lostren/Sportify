/**
 * O VIVAcidade, portal de inscrições da Prefeitura de Vitória, para o ramo `publico` da issue
 * #37, sem IO: as turmas vigentes dos programas (Academia Popular, Escolinhas de Esportes...),
 * com local, modalidade e horário. É a lista oficial vigente; o ponto de cada local sai da camada
 * Equipamento Público do GeoWeb pelo `codLocal`.
 */
import { normalizar } from './candidatos'

export const URL_VIVACIDADE = 'https://vivacidade.vitoria.es.gov.br/'
/** As turmas, todas de uma vez (227 em 19/09/2026): o filtro por local é ignorado pelo servidor. */
export const URL_TURMAS = 'https://vivacidade.vitoria.es.gov.br/search.json?length=1000&start=0'

export type Turma = {
  id: number
  local: string
  codLocal: number
  endereco: string
  bairro: string
  modalidade: string
  periodoA: string
  horarios: Record<string, { horario: string; diasSemanaAbrev: string }> | unknown[]
}

/**
 * O esporte do catálogo de uma modalidade (do VIVAcidade ou dos núcleos de Vila Velha), ou `null`. O esporte só vale escrito: ginástica,
 * hidroginástica, funcional, alongamento e "lutas" ficam fora.
 */
export function esporteDaModalidade(modalidade: string): string | null {
  const m = normalizar(modalidade)
  if (/^(MUSCULACAO|ACADEMIA POPULAR)\b/.test(m)) return 'musculacao'
  if (/^JIU/.test(m)) return 'jiu-jitsu'
  if (/^(FUTEBOL|FUTSAL|BEACH SOCCER)\b/.test(m)) return 'futebol'
  if (/^NATACAO\b/.test(m)) return 'natacao'
  if (/^VOLEI/.test(m)) return 'volei'
  if (/^BASQUETE/.test(m)) return 'basquete'
  if (/^JUDO\b/.test(m)) return 'judo'
  if (/^(CORRIDA|ATLETISMO)\b/.test(m)) return 'corrida'
  if (/^(BALE|BALLET|DANCA|AULA DE FORRO|RITMOS|JAZZ)\b/.test(m)) return 'danca'
  if (/^BEACH TENNIS\b/.test(m)) return 'beach-tennis'
  return null
}

/** Um local do VIVAcidade com os esportes e os horários das turmas vigentes. */
export type LocalDoPrograma = {
  codLocal: number
  nome: string
  endereco: string
  bairro: string
  esportes: string[]
  /** Os horários por esporte, como o VIVAcidade escreve ("SEG e QUA 18:30h às 19:30h"). */
  horarios: Record<string, string[]>
  /** Uma turma vigente por esporte, para a página de inscrição (a prova). */
  turmas: Record<string, number>
}

/** "31/12/2028" → "2028-12-31". */
const iso = (data: string) => data.split('/').reverse().join('-')

/** Os locais com pelo menos uma turma vigente de esporte do catálogo. */
export function locaisDasTurmas(turmas: Turma[], hoje: string): LocalDoPrograma[] {
  const locais = new Map<number, LocalDoPrograma>()
  for (const t of turmas) {
    const esporte = esporteDaModalidade(t.modalidade)
    if (!esporte || iso(t.periodoA) < hoje) continue
    const local = locais.get(t.codLocal) ?? {
      codLocal: t.codLocal,
      nome: t.local.trim(),
      endereco: t.endereco.replace(/\s+/g, ' ').replace(/,\s*$/, '').trim(),
      bairro: t.bairro.trim(),
      esportes: [],
      horarios: {},
      turmas: {},
    }
    if (!local.esportes.includes(esporte)) local.esportes.push(esporte)
    local.turmas[esporte] ??= t.id
    const doEsporte = (local.horarios[esporte] ??= [])
    for (const h of Object.values(t.horarios ?? {}) as {
      horario: string
      diasSemanaAbrev: string
    }[]) {
      const texto = `${h.diasSemanaAbrev} ${h.horario}`
      if (!doEsporte.includes(texto)) doEsporte.push(texto)
    }
    locais.set(t.codLocal, local)
  }
  return [...locais.values()]
}

const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']

/** "SEG, TER, QUA, QUI e SEX" → "SEG a SEX"; dias soltos ficam como vêm. */
function resumirDias(dias: string): string {
  const lista = dias.split(/,\s*|\s+e\s+/).map((d) => d.trim().toUpperCase())
  const indices = lista.map((d) => DIAS.indexOf(d.replace('Á', 'A')))
  const seguidos = indices.every((d, i) => d >= 0 && (i === 0 || d === indices[i - 1]! + 1))
  return seguidos && lista.length >= 3 ? `${lista[0]} a ${lista.at(-1)}` : dias
}

/** "06:00h" → minutos; 360. */
const minutos = (hora: string) => {
  const [h, m] = hora.replace('h', '').split(':').map(Number)
  return h! * 60 + (m ?? 0)
}
/** 360 → "6h"; 405 → "6h45". */
const hora = (min: number) =>
  `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`

/**
 * Os horários das turmas num texto curto: as faixas dos mesmos dias com até 10 minutos entre uma
 * e outra viram uma.
 * ["SEG e QUA 06:00h às 07:00h", "SEG e QUA 07:00h às 08:00h"] → "SEG e QUA 6h–8h".
 */
export function resumirHorarios(horarios: string[]): string {
  const porDias = new Map<string, [number, number][]>()
  for (const texto of horarios) {
    const achado = /^(.*?)\s+(\d{1,2}:\d{2}h?)\s+às\s+(\d{1,2}:\d{2}h?)$/.exec(texto.trim())
    if (!achado) continue
    const faixas = porDias.get(achado[1]!) ?? []
    faixas.push([minutos(achado[2]!), minutos(achado[3]!)])
    porDias.set(achado[1]!, faixas)
  }
  return [...porDias.entries()]
    .map(([dias, faixas]) => {
      faixas.sort((a, b) => a[0] - b[0])
      const juntas: [number, number][] = []
      for (const [inicio, fim] of faixas) {
        const ultima = juntas.at(-1)
        // Turmas seguidas com até 10 minutos de troca são a mesma faixa de funcionamento.
        if (ultima && inicio - ultima[1] <= 10) ultima[1] = Math.max(ultima[1], fim)
        else juntas.push([inicio, fim])
      }
      return `${resumirDias(dias)} ${juntas.map(([i, f]) => `${hora(i)}–${hora(f)}`).join(' e ')}`
    })
    .join('; ')
}
