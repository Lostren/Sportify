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
 * O esporte do catálogo de uma modalidade, ou `null`. O esporte só vale escrito: ginástica,
 * hidroginástica, funcional, alongamento e "lutas" ficam fora.
 */
export function esporteDaModalidade(modalidade: string): string | null {
  const m = normalizar(modalidade)
  if (/^MUSCULACAO\b/.test(m)) return 'musculacao'
  if (/^(FUTEBOL|FUTSAL)\b/.test(m)) return 'futebol'
  if (/^NATACAO\b/.test(m)) return 'natacao'
  if (/^VOLEI/.test(m)) return 'volei'
  if (/^BASQUETE/.test(m)) return 'basquete'
  if (/^JUDO\b/.test(m)) return 'judo'
  if (/^(CORRIDA|ATLETISMO)\b/.test(m)) return 'corrida'
  if (/^(BALE|DANCA)\b/.test(m)) return 'danca'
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
