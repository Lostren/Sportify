/**
 * O ramo `publico` de Cariacica (issue #37), sem IO:
 * - os núcleos do programa Cariacica Saudável da notícia oficial de vagas de 22/07/2026;
 * - as áreas públicas de esporte da camada "PDUI - Áreas públicas em Cariacica" do GeoBases-ES
 *   (fonte: Prefeitura de Cariacica, levantamento de 2012, publicado em 01/10/2018), com o ponto
 *   no centro do polígono.
 */
import { emTitulo } from './arquivos'
import { normalizar, type IndiceCnefe } from './candidatos'
import { type Nucleo, type QuadraOuCampo } from './vilavelha'
import { esporteDaModalidade } from './vivacidade'

export const URL_NUCLEOS_CARIACICA =
  'https://cariacica.es.gov.br/noticia/ler/95204/natacao-futsal-e-karate-cariacica-abre-mais-de-500-vagas-para-atividades-esportivas'
export const URL_AREAS_PUBLICAS_CARIACICA =
  'https://ide.geobases.es.gov.br/layers/geonode:pdui_areas_publicas_cariacica'
/** A camada inteira, em GeoJSON e em latitude e longitude (373 polígonos em 19/09/2026). */
export const URL_AREAS_PUBLICAS_CARIACICA_WFS =
  'https://ide.geobases.es.gov.br/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=geonode:pdui_areas_publicas_cariacica&outputFormat=application/json&srsName=EPSG:4326'

/**
 * Os núcleos da notícia: a modalidade numa linha e, embaixo, um núcleo por linha
 * ("- Campo Bom de Bola (Vila Progresso) – Terças e quintas, das 17h às 19h – 10 vagas"). O
 * bairro vem do parêntese ou da praça ("Praça de Bandeirantes").
 */
export function lerNucleosCariacica(texto: string): Nucleo[] {
  const nucleos: Nucleo[] = []
  let modalidade = ''
  for (const bruta of texto.split('\n').slice(1)) {
    const linha = bruta.replace(/\s+/g, ' ').trim()
    if (!linha) continue
    if (!linha.startsWith('-')) {
      modalidade = linha.replace(/\s*\(.*\)$/, '').trim()
      continue
    }
    const partes = linha.replace(/^-\s*/, '').split(/\s+–\s+/)
    const local = partes[0]!.trim()
    const horario = partes.slice(1, -1).join(' – ')
    const bairro =
      /\(([^)]+)\)\s*$/.exec(local)?.[1] ?? /^Praça (?:de |do |da )?(.+)$/i.exec(local)?.[1] ?? ''
    nucleos.push({
      modalidade,
      esporte: esporteDaModalidade(modalidade),
      bairro: bairro.trim(),
      local,
      horarios: horario ? [horario] : [],
    })
  }
  return nucleos
}

/** A camada do GeoBases vem com os acentos trocados por "�": as palavras que importam, de volta. */
function comAcento(texto: string): string {
  return texto
    .replace(/Pra.a/gi, (p) => (p[0] === 'P' ? 'Praça' : 'PRAÇA'))
    .replace(/BOT.NICO/g, 'BOTÂNICO')
    .replace(/Espa.o/g, 'Espaço')
    .replace(/�/g, '')
}

/** Palavras que o CNEFE escreve sem acento, de volta ("NOVA CANAA" → "Nova Canaã"). */
const ACENTOS: Record<string, string> = Object.fromEntries(
  'São João José Antônio Canaã Botânico América Vitória Esperança Aliança Simões Abílio Prudêncio Sotelândia Albérico Brasília Itanguá Goiás Paraná Amapá Pará Maranhão Piauí Ceará Espírito Conceição Glória Rosário Três Lírio'
    .split(' ')
    .map((p) => [normalizar(p), p]),
)

/** Título com acento e numeral romano: "SAO GERALDO II" → "São Geraldo II". */
export function nomeProprio(texto: string): string {
  return emTitulo(texto)
    .split(' ')
    .map((p, i) =>
      /^(Ii|Iii|Iv|Vi)$/.test(p)
        ? p.toUpperCase()
        : i > 0 && p === 'Com'
          ? 'com'
          : (ACENTOS[normalizar(p)] ?? p),
    )
    .join(' ')
}

type Area = {
  properties: { NOME?: string | null }
  geometry: { type: string; coordinates: number[][][] | number[][][][] } | null
}

/** O centro (de área) do anel externo do maior polígono. */
export function centroDoPoligono(geometria: NonNullable<Area['geometry']>): {
  latitude: number
  longitude: number
} {
  const poligonos = (
    geometria.type === 'MultiPolygon' ? geometria.coordinates : [geometria.coordinates]
  ) as number[][][][]
  const area = (anel: number[][]) =>
    anel.reduce((s, [x, y], i) => {
      const [x2, y2] = anel[(i + 1) % anel.length]!
      return s + x! * y2! - x2! * y!
    }, 0) / 2
  const anel = poligonos.map((p) => p[0]!).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0]!
  const a = area(anel)
  let cx = 0
  let cy = 0
  anel.forEach(([x, y], i) => {
    const [x2, y2] = anel[(i + 1) % anel.length]!
    const f = x! * y2! - x2! * y!
    cx += (x! + x2!) * f
    cy += (y! + y2!) * f
  })
  return {
    latitude: Math.round((cy / (6 * a)) * 1e6) / 1e6,
    longitude: Math.round((cx / (6 * a)) * 1e6) / 1e6,
  }
}

/** Fora: bocha, unidade de saúde, e nome que é bairro ("Jardim Campo Grande", "UBS Campo Verde"). */
const FORA = /BOCHA|\bUBS\b|JARDIM CAMPO GRANDE|CAMPO VERDE/

/** Nome sem nada além do tipo ("Quadra Poliesportiva", "Praça com Quadra"): leva o bairro. */
const GENERICO =
  /^(Praça com )?(Quadra|Campo)( (Poliesportiva|de Esportes?|Esportiva|de Futebol|de Areia|de Terra))?$/i

/**
 * As áreas de esporte da camada: nome com campo ou quadra, sem o número da zona na frente nem o
 * sufixo da zona ("39 Campo do Corinthias-Z3" → "Campo do Corinthias"). O bairro e a rua saem
 * do endereço do CNEFE mais perto do centro; nome genérico leva o bairro.
 */
export function areasEsportivas(
  camada: { features: Area[] },
  cnefe: Pick<IndiceCnefe, 'vizinho'>,
): QuadraOuCampo[] {
  const areas: QuadraOuCampo[] = []
  camada.features.forEach((f, i) => {
    const bruto = comAcento(f.properties.NOME ?? '')
    const normal = normalizar(bruto)
    if (!f.geometry || !/\b(CAMPO|QUADRA)\b/.test(normal) || FORA.test(normal)) return
    const limpo = bruto
      .replace(/^\s*\d+[A-Z]?\s*-?\s*/, '')
      .replace(/[\s-]*(z\d+|zona\s*\d+|final)\s*$/i, '')
      .trim()
    // Em maiúsculas (fora o "Praça" que `comAcento` escreveu): em título.
    const nome = /[a-z]{2,}/.test(limpo.replace(/^Praça/, '')) ? limpo : nomeProprio(limpo)
    const centro = centroDoPoligono(f.geometry)
    const perto = cnefe.vizinho(centro.latitude, centro.longitude)
    const bairro = perto ? nomeProprio(perto.bairro) : ''
    areas.push({
      id: i + 1,
      nome: GENERICO.test(nome) && bairro ? `${nome} (${bairro})` : nome,
      bairro,
      endereco: perto?.rua ? nomeProprio(perto.rua) : '',
      tipo: nome,
      ...centro,
    })
  })
  return areas
}
