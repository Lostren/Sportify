/**
 * O ramo `publico` da Serra (issue #37), sem IO:
 * - a camada "Equipamento Público Comunitário - Esporte" do portal Serra em Mapas (Prefeitura da
 *   Serra, mantida pelo geoprocessamento; 508 pontos em 19/09/2026), com situação, esfera e tipo;
 * - os núcleos da notícia oficial de vagas de 10/09/2026 (oito espaços públicos, com endereço).
 */
import { normalizar } from './candidatos'
import { type Nucleo, type QuadraOuCampo } from './vilavelha'
import { esporteDaModalidade } from './vivacidade'

export const URL_EQUIPAMENTOS_SERRA =
  'https://mapas.serra.es.gov.br/server/rest/services/GeoSerra_v02/Equipamento_Publico_Comunitario_Esporte/FeatureServer/60'
/** A camada inteira, em latitude e longitude (o limite do serviço é maior que os 508 pontos). */
export const URL_EQUIPAMENTOS_SERRA_CONSULTA = `${URL_EQUIPAMENTOS_SERRA}/query?where=1%3D1&outFields=*&outSR=4326&f=json`
export const URL_NUCLEOS_SERRA =
  'https://www.serra.es.gov.br/noticias/serra-oferece-mais-de-900-vagas-gratuitas-em-atividades-esportivas-e-culturais'

type Ponto = {
  attributes: Record<string, string | number | null>
  geometry?: { x: number; y: number }
}

/**
 * A camada é de equipamento público: só o marcado como particular fica fora (sem esfera informada
 * é campo que ninguém preencheu).
 */
const PARTICULAR = /^Particular$/i
/** Fechado: em construção, em reforma ou com reforma em licitação. */
const FECHADO = /constru|reforma/i
/** Autódromo, kartódromo e bocha não são dos 20 esportes. */
const FORA_DO_CATALOGO = /Autódromo|Kartódromo|Bocha/i

/**
 * Os equipamentos que entram, com o motivo de cada um que fica fora: particular, dentro de escola
 * (é dos alunos), fechado para obra, ou fora do catálogo. O tipo é o `CD_TIPO` com o
 * `CD_EQUIPAMENTO` ("Quadra Quadra de Tênis"), que `esportesDoTipo` lê.
 */
export function equipamentosDaSerra(camada: { features: Ponto[] }): {
  lugares: QuadraOuCampo[]
  fora: string[]
} {
  const lugares: QuadraOuCampo[] = []
  const fora: string[] = []
  for (const { attributes: a, geometry } of camada.features) {
    const texto = (v: string | number | null | undefined) =>
      String(v ?? '')
        .replace(/\s+/g, ' ')
        .trim()
    // Alguns nomes trazem a origem da digitação ("Estádio X - Google Maps"): sai.
    const nome = (texto(a.TX_NOME_EQUIPAMENTO) || texto(a.CD_EQUIPAMENTO)).replace(
      /\s*-\s*Google Maps/i,
      '',
    )
    const tipo = `${texto(a.CD_TIPO)} ${texto(a.CD_EQUIPAMENTO)}`
    const motivo = PARTICULAR.test(texto(a.ESFERA_ADMINISTRATIVA))
      ? 'particular'
      : texto(a.CD_EQUIPAMENTOSEDE) === 'Escola'
        ? 'dentro de escola'
        : FECHADO.test(texto(a.CD_SITUACAO))
          ? texto(a.CD_SITUACAO).toLowerCase()
          : FORA_DO_CATALOGO.test(tipo)
            ? 'fora dos 20 esportes'
            : !geometry
              ? 'sem ponto'
              : ''
    if (motivo) {
      fora.push(`${nome} (${motivo})`)
      continue
    }
    lugares.push({
      id: Number(a.OBJECTID),
      nome,
      bairro: '',
      endereco: texto(a.ENDERECO).replace(/^-$/, ''),
      tipo,
      latitude: Math.round(geometry!.y * 1e6) / 1e6,
      longitude: Math.round(geometry!.x * 1e6) / 1e6,
    })
  }
  return { lugares, fora }
}

/**
 * Os núcleos da notícia: o espaço numa linha, "Endereço: ..." na seguinte e as modalidades
 * embaixo ("Voleibol masculino: 15 vagas"). Um núcleo por espaço e modalidade; o bairro é o que
 * vem depois do travessão no endereço.
 */
export function lerNucleosSerra(texto: string): Nucleo[] {
  const linhas = texto
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const nucleos: Nucleo[] = []
  let espaco = ''
  let endereco = ''
  linhas.forEach((linha, i) => {
    if (linhas[i + 1]?.startsWith('Endereço:')) {
      espaco = linha
      return
    }
    if (linha.startsWith('Endereço:')) {
      endereco = linha.replace(/^Endereço:\s*/, '')
      return
    }
    const modalidade = /^(.+?):\s*(\d+ vagas|vagas|cadastro)/i.exec(linha)?.[1]
    if (!espaco || !modalidade) return
    nucleos.push({
      modalidade: modalidade.replace(/\s*\(.*\)$/, '').trim(),
      esporte: esporteDaModalidade(modalidade),
      bairro: (endereco.split(/\s+–\s+/)[1] ?? espaco.split(/\s+–\s+/)[1] ?? '').trim(),
      local: `${espaco.split(/\s+–\s+/)[0]} - ${endereco.split(/\s+–\s+/)[0]}`,
      horarios: [],
    })
  })
  return nucleos
}

/** Os núcleos de um mesmo espaço e esporte viram um ("Futsal Sub-7", "Futsal Sub-11"...). */
export function umPorEspacoEEsporte(nucleos: Nucleo[]): Nucleo[] {
  const vistos = new Set<string>()
  return nucleos.filter((n) => {
    const chave = `${normalizar(n.local)}|${n.esporte ?? n.modalidade}`
    if (vistos.has(chave)) return false
    vistos.add(chave)
    return true
  })
}
