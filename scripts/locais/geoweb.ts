/**
 * O GeoWeb de Vitória para o ramo `publico` da issue #37, sem IO: a camada Equipamento Público
 * do serviço de dados abertos da prefeitura, a mesma que o VIVAcidade usa para o mapa de cada
 * local (`codLocal`). É mantida ao vivo (o shapefile de download é de agosto de 2020) e já vem
 * em latitude e longitude.
 */
import { normalizar } from './candidatos'

/** A consulta da camada inteira (754 pontos em 19/09/2026; o limite do serviço é 1.000). */
export const URL_EQUIPAMENTO_PUBLICO =
  'https://gis.vitoria.es.gov.br/arcgis/rest/services/Opendata/DadosAbertos/MapServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=json'

/** Um ponto da camada. */
export type Equipamento = {
  codLocal: number
  nome: string
  local: string
  endereco: string
  bairro: string
  area: string
  tipo: string
  latitude: number
  longitude: number
}

type RespostaDaCamada = {
  exceededTransferLimit?: boolean
  features: {
    attributes: Record<string, string | number | null>
    geometry?: { x: number; y: number }
  }[]
}

/** Os equipamentos ativos da resposta da camada; recusa resposta cortada pelo limite. */
export function equipamentos(resposta: RespostaDaCamada): Equipamento[] {
  if (resposta.exceededTransferLimit) throw new Error('A camada passou do limite do serviço')
  const texto = (v: string | number | null | undefined) =>
    String(v ?? '')
      .replace(/\s+/g, ' ')
      .trim()
  return resposta.features
    .filter((f) => f.geometry && f.attributes.ativo === 1)
    .map(({ attributes: a, geometry }) => ({
      codLocal: Number(a.codLocal),
      nome: texto(a.nomeUnidade),
      local: texto(a.nomeLocal),
      endereco: texto(a.endereco),
      bairro: texto(a.bairro),
      area: texto(a.areaAtuacao),
      tipo: texto(a.tipo),
      latitude: Math.round(geometry!.y * 1e6) / 1e6,
      longitude: Math.round(geometry!.x * 1e6) / 1e6,
    }))
}

/**
 * O que um equipamento é para o ramo `publico` (decisões de 19/09/2026): os esportes em que
 * entra; `programa` quando os esportes vêm da lista do programa (escolinha, centro esportivo);
 * `fora` com o motivo.
 */
export type Ligacao = { esportes: string[]; programa?: true; fora?: string }

/** Esporte escrito no nome do equipamento. */
const ESCRITO: [RegExp, string][] = [
  [/\bFUTEBOL\b|\bFUTSAL\b/, 'futebol'],
  [/\bVOLEI\b/, 'volei'],
  [/\bBASQUETE\b/, 'basquete'],
  [/\bTENIS\b/, 'tenis'],
  [/\bSKATE\b/, 'skate'],
  [/\bBICICROSS\b/, 'ciclismo'],
]

export function ligarAoEsporte(e: Pick<Equipamento, 'nome' | 'tipo'>): Ligacao {
  const nome = normalizar(e.nome)
  const tipo = normalizar(e.tipo)
  if (tipo === 'SERVICO DE ORIENTACAO AO EXERCICIO')
    return { esportes: [], fora: 'SOE: serviço de saúde, não local de prática' }
  if (/^ACADEMIA (POPULAR|PRACA SAUDAVEL)/.test(tipo)) return { esportes: ['musculacao'] }
  if (tipo === 'CLUBE')
    return {
      esportes: [],
      fora: 'clube: só para sócio é dúvida sem decisão (e já é do ramo estabelecimento)',
    }
  if (/\bBOCHA\b/.test(nome)) return { esportes: [], fora: 'bocha: fora dos 20 esportes' }
  if (/\bPISCINA\b/.test(nome))
    return /\bRECREACAO\b/.test(nome)
      ? { esportes: [], fora: 'piscina de recreação' }
      : { esportes: ['natacao'] }
  if (
    /^(NUCLEO ESCOLINHAS|CENTRO DE ESPORTES E LAZER)/.test(tipo) ||
    /^CENTRO ESPORTIVO/.test(nome)
  )
    return { esportes: [], programa: true }
  const escritos = ESCRITO.filter(([re]) => re.test(nome)).map(([, esporte]) => esporte)
  if (escritos.length > 0) return { esportes: escritos }
  // Quadra poliesportiva sem esporte escrito: futebol (futsal), vôlei e basquete.
  if (/\b(QUADRA|GINASIO)\b/.test(nome)) return { esportes: ['futebol', 'volei', 'basquete'] }
  return { esportes: [], fora: `sem esporte: ${e.tipo}` }
}

/** O nome sem o número da unidade: "QUADRA DE TÊNIS 2 - PRAÇA DA CIÊNCIA" → "QUADRA DE TÊNIS - PRAÇA DA CIÊNCIA". */
export function nomeDoLugar(nome: string): string {
  return nome
    .replace(/\s+\d+\s*(?=-)/, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Distância em metros (aproximação plana, boa para algumas centenas de metros). */
export function distancia(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const lat = ((a.latitude + b.latitude) / 2) * (Math.PI / 180)
  const dy = (a.latitude - b.latitude) * 111_320
  const dx = (a.longitude - b.longitude) * 111_320 * Math.cos(lat)
  return Math.hypot(dx, dy)
}

/**
 * Um lugar por esporte: os equipamentos de um esporte com o mesmo nome sem número, ou a até
 * `raio` metros um do outro (quadras 1 a 4 da mesma praça, ginásio e quadra do mesmo
 * complexo), viram um só, no ponto do primeiro.
 */
export function agruparPorLugar<T extends Pick<Equipamento, 'nome' | 'latitude' | 'longitude'>>(
  itens: T[],
  raio = 100,
): { lugar: T; nome: string; juntos: T[] }[] {
  const grupos: { lugar: T; nome: string; juntos: T[] }[] = []
  for (const item of itens) {
    const nome = nomeDoLugar(item.nome)
    const grupo = grupos.find(
      (g) => normalizar(g.nome) === normalizar(nome) || distancia(g.lugar, item) <= raio,
    )
    if (grupo) grupo.juntos.push(item)
    else grupos.push({ lugar: item, nome, juntos: [item] })
  }
  return grupos
}
