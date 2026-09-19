/**
 * Os núcleos esportivos da Prefeitura de Vila Velha (Campeões da Vila e Vila Ativa) para o ramo
 * `publico` da issue #37, sem IO: a lista oficial da notícia de 09/09/2026, lida por código.
 * A notícia só traz os núcleos com vaga; não há base com coordenada (nem GeoWeb, nem GeoBases):
 * o ponto sai do CNEFE pelo endereço, ou é pendência de coordenada manual.
 */
import { normalizar } from './candidatos'
import { esporteDaModalidade } from './vivacidade'

export const URL_NUCLEOS_VILA_VELHA =
  'https://www.vilavelha.es.gov.br/noticias/2026/09/prefeitura-oferece-mais-de-3-mil-vagas-em-atividades-fisicas-nos-bairros-47015'

/** As modalidades que abrem um bloco na notícia (o resto são os núcleos de cada uma). */
const MODALIDADES = [
  'Basquete',
  'Academia popular',
  'Boxe',
  'Capoeira',
  'Circuito funcional',
  'Dança e ritmos',
  'Aula de forró',
  'Futebol society',
  'Futebol de campo',
  'Futsal',
  'Ginástica rítmica',
  'Ginástica localizada',
  'Hidroginástica',
  'Jiu-jítsu',
  'Judô',
  'Karatê',
  'Kickboxing',
  'Taekwondo',
  'Vôlei de quadra',
  'Handebol',
]

export type Nucleo = {
  modalidade: string
  esporte: string | null
  bairro: string
  local: string
  horarios: string[]
}

const DIA = /^(-\s*)?(de\s+)?(segunda|terça|quarta|quinta|sexta|sábado|domingo)/i

/** Os núcleos, na ordem da notícia, a partir do texto dela (uma linha por parágrafo). */
export function lerNucleos(texto: string): Nucleo[] {
  const nucleos: Nucleo[] = []
  let modalidade = ''
  let atual: Nucleo | undefined
  for (const bruta of texto.split('\n')) {
    const linha = bruta.replace(/\s+/g, ' ').trim()
    if (!linha || /^Confira os núcleos/.test(linha)) continue
    const bloco = MODALIDADES.find((m) => linha.startsWith(m))
    if (bloco && (/vagas/.test(linha) || linha === bloco)) {
      modalidade = bloco
      // "Vôlei de quadra – Cobilândia – 10 vagas": a modalidade e o núcleo na mesma linha.
      const resto = linha.slice(bloco.length).replace(/^\s*[–-]\s*/, '')
      const bairro = resto.split(/\s+[–-]\s+/)[0]!
      atual = undefined
      if (bairro && !/^\d|vagas|Idade|Para o público|\(/.test(bairro))
        nucleos.push((atual = novo(modalidade, bairro)))
      continue
    }
    const local = /(?:^|\s[–-]\s*)Local:\s*(.*)$/.exec(linha)
    if (local) {
      atual ??= nucleos.at(-1)
      if (atual && !atual.local) atual.local = local[1]!.trim()
      const antes = linha.slice(0, local.index).trim()
      if (atual && antes) atual.horarios.push(antes)
      continue
    }
    if (DIA.test(linha) || /^\d|^- /.test(linha)) {
      atual?.horarios.push(linha.replace(/^-\s*/, ''))
      continue
    }
    if (!modalidade) continue
    // Um núcleo: "Barramares – 30 vagas", "Jardim Colorado – de 7 a 10 anos", "Coqueiral de Itaparica".
    const bairro = linha.split(/\s+[–-]\s+/)[0]!.trim()
    if (/vagas|anos|^[A-ZÁ-Ú]/.test(linha) && bairro.length <= 40)
      nucleos.push((atual = novo(modalidade, bairro)))
  }
  return nucleos
    .filter((n) => n.local)
    .map((n) => ({ ...n, horarios: n.horarios.map(semProfessor).filter(Boolean) }))
}

/** O horário sem o nome do professor ("– com a professora X", "(professor X)"). */
export function semProfessor(horario: string): string {
  return horario
    .replace(/\s*\((?:com\s+)?(?:o|a)?\s*professor[a]?\s[^)]*\)/gi, '')
    .replace(/\s*[–-]?\s*com\s+(?:o|a)\s+professor[a]?\s.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function novo(modalidade: string, bairro: string): Nucleo {
  return { modalidade, esporte: esporteDaModalidade(modalidade), bairro, local: '', horarios: [] }
}

/** O endereço de um `Local:` quando ele tem rua: "Arena Tartarugão - Rua Itaperuna, 150, Coqueiral" → "Rua Itaperuna, 150". */
export function enderecoDoLocal(local: string): string {
  const achado =
    /\b((?:Rua|R\.|Avenida|Av\.|Alameda|Praça|Rodovia|Estrada)\s[^,]+,?\s*(?:n[º°o]\s*)?(?:\d{1,3}(?:\.\d{3})+|\d+|s\/\s*n[º°]?))/i.exec(
      local,
    )
  return achado ? achado[1]!.replace(/\s+/g, ' ').replace(/,\s*$/, '').trim() : ''
}

const ENTIDADES: Record<string, string> = {
  amp: '&',
  nbsp: ' ',
  quot: '"',
  lt: '<',
  gt: '>',
  ndash: '–',
  mdash: '—',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
  ldquo: '“',
  rdquo: '”',
}

/** Uma entidade HTML: numérica, das tabelas acima ou de letra acentuada (`&ccedil;`, `&atilde;`). */
function entidade(nome: string): string {
  if (nome.startsWith('#'))
    return String.fromCodePoint(
      nome[1] === 'x' ? parseInt(nome.slice(2), 16) : Number(nome.slice(1)),
    )
  if (ENTIDADES[nome]) return ENTIDADES[nome]
  const acento = /^([a-zA-Z])(acute|grave|tilde|circ|cedil|uml)$/.exec(nome)
  const marca = { acute: '́', grave: '̀', tilde: '̃', circ: '̂', cedil: '̧', uml: '̈' }
  return acento
    ? (acento[1]! + marca[acento[2] as keyof typeof marca]).normalize('NFC')
    : `&${nome};`
}

/**
 * O trecho da lista na notícia, em texto, um parágrafo por linha: da linha que começa com `inicio`
 * até a que casa com `fim` (em Vila Velha, de "Confira os núcleos" a "Compartilhe").
 */
export function textoDaNoticia(
  html: string,
  inicio = 'Confira os núcleos',
  fim = /Compartilh|Voltar/,
): string {
  const texto = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(br|p|li|tr|div|h\d)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (_, nome: string) => entidade(nome))
  const linhas = texto
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const de = linhas.findIndex((l) => l.startsWith(inicio))
  const ate = linhas.findIndex((l, i) => i > de && fim.test(l))
  return de < 0 ? '' : linhas.slice(de, ate < 0 ? undefined : ate).join('\n')
}

/**
 * O nome de um núcleo, pelo lugar: "Arena Tartarugão - Rua Itaperuna, 150" → "Arena Tartarugão";
 * lugar genérico leva o bairro ("Praça do bairro" → "Praça do bairro (Riviera da Barra)"); só
 * endereço vira "Núcleo esportivo (<bairro>)".
 */
export function nomeDoNucleo(nucleo: Pick<Nucleo, 'local' | 'bairro'>): string {
  const nome = nucleo.local
    .replace(/^\((.*?)\)/, '$1')
    .replace(/^(No|Na|Em)\s+/i, '')
    .split(/\s+[–-]\/?\s+|,/)[0]!
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/[.\s]+$/, '')
    .trim()
  if (!nome || /^(Rua|R\.|Avenida|Av\.|Alameda|Rodovia|Estrada)(\s|$)/i.test(nome))
    return `Núcleo esportivo (${nucleo.bairro})`
  const generico = /\bdo bairro\b|^Centro Comunitário$|^Praça do bairro$/i.test(nome)
  return (generico ? `${nome} (${nucleo.bairro})` : nome).replace(/^./, (c) => c.toUpperCase())
}

/** Um lugar da relação de quadras e campos de Vila Velha (`fontes/vila-velha-quadras-campos-2020.json`). */
export type QuadraOuCampo = {
  id: number
  nome: string
  bairro: string
  endereco: string
  tipo: string
  latitude: number
  longitude: number
}

/**
 * Os esportes de um lugar pelo tipo: quadra poliesportiva e ginásio, futebol, vôlei e basquete
 * (decisão de 19/09/2026, a mesma de Vitória); campo, só futebol; quadra de tênis, academia popular,
 * skate, bicicross, piscina e pista de atletismo, o esporte deles.
 */
export function esportesDoTipo(tipo: string): string[] {
  const t = normalizar(tipo)
  if (/\bTENIS\b/.test(t)) return ['tenis']
  if (/\bACADEMIA POPULAR\b/.test(t)) return ['musculacao']
  if (/\bSKATE\b/.test(t)) return ['skate']
  if (/\bBICICROSS\b/.test(t)) return ['ciclismo']
  if (/\bPISCINA\b/.test(t)) return ['natacao']
  if (/\bATLETISMO\b/.test(t)) return ['corrida']
  if (/\b(QUADRA|GINASIO)\b/.test(t)) return ['futebol', 'volei', 'basquete']
  if (/\b(CAMPO|FUTEBOL|BOM DE BOLA)\b/.test(t)) return ['futebol']
  return []
}

const GENERICAS = new Set(
  'PRACA QUADRA QUADRAS CAMPO CAMPOS COMPLEXO ESPORTE ESPORTES ESPORTIVA ESPORTIVO SOCIETY BAIRRO ENTRE CENTRO COMUNITARIO IGREJA ESCOLA ASSOCIACAO MORADORES PROJETO SOCIAL ARENA PARQUE ESTADUAL GINASIO POLIESPORTIVO MUNICIPAL VILA VELHA'.split(
    ' ',
  ),
)

/**
 * O nome do lugar, sem a rua: o que vem antes do primeiro " - " ou vírgula, sem parênteses; vazio
 * quando é só rua ("Av. Estudante José Júlio de Souza").
 */
function lugarSemRua(texto: string): string {
  const lugar = texto
    .replace(/^\((.*?)\)/, '$1')
    .split(/\s+[–-]\/?\s+|,/)[0]!
    .replace(/\(.*?\)/g, '')
    .trim()
  return /^(Rua|R\.|Avenida|Av\.|Alameda|Rodovia|Estrada|Entre|Na|No)(\s|$)/i.test(lugar)
    ? ''
    : lugar
}

/** As palavras que distinguem um lugar: 5 letras ou mais, sem as genéricas e sem as do bairro. */
function distintivas(texto: string, bairro: string): string[] {
  const doBairro = new Set(normalizar(bairro).split(' '))
  return normalizar(texto)
    .split(' ')
    .filter((p) => p.length >= 5 && !GENERICAS.has(p) && !doBairro.has(p))
    .map((p) => p.replace(/S$/, ''))
}

/**
 * O lugar da relação onde fica um núcleo sem ponto no CNEFE. Só o nome do lugar conta, nunca a
 * rua: o núcleo que divide com um lugar da relação as palavras próprias do nome dele (o nome do
 * lugar ou a praça do endereço: "Praça Assis Chateaubriand", "Tartarugão"; com várias palavras,
 * duas têm de casar, porque "Rodrigues" sozinho é sobrenome), na cidade toda se for um só; senão,
 * o núcleo sem nome próprio ("Praça de Araças", "Campo society do bairro") no único lugar do bairro
 * do tipo que ele cita (quadra ou campo), ou no único do bairro.
 */
export function lugarDaLista<T extends QuadraOuCampo>(
  nucleo: Pick<Nucleo, 'local' | 'bairro'> & { esporte?: string | null },
  lista: T[],
): T | undefined {
  // O "bairro" da notícia às vezes é o nome do lugar ("Arena Tartarugão – 120 vagas"): só se tira
  // as palavras dele quando é bairro de algum lugar da relação.
  const ehBairro = lista.some((l) => normalizar(l.bairro) === normalizar(nucleo.bairro))
  const palavras = distintivas(lugarSemRua(nucleo.local), ehBairro ? nucleo.bairro : '')
  const minimo = palavras.length > 1 ? 2 : 1
  const comPalavra = palavras.length
    ? lista.filter((l) => {
        const praca = /^(Praça|Parque)/.test(l.endereco) ? lugarSemRua(l.endereco) : ''
        const dele = distintivas(`${l.nome} ${praca}`, l.bairro)
        return palavras.filter((p) => dele.includes(p)).length >= minimo
      })
    : []
  if (comPalavra.length === 1) return comPalavra[0]
  const noBairro = lista.filter((l) => normalizar(l.bairro) === normalizar(nucleo.bairro))
  if (comPalavra.length > 1) {
    // Vários do mesmo nome (ginásio e pista da mesma Estação Cidadania): os do bairro; entre eles,
    // os que servem ao esporte do núcleo; e, se forem um lugar só (a até 150 m), o primeiro.
    const doBairro = comPalavra.filter((l) => noBairro.includes(l))
    const candidatos = doBairro.length ? doBairro : comPalavra
    const servem = nucleo.esporte
      ? candidatos.filter((l) => esportesDoTipo(l.tipo).includes(nucleo.esporte!))
      : candidatos
    const [primeiro, ...outros] = servem.length ? servem : candidatos
    const perto = (l: T) =>
      Math.hypot(
        (l.latitude - primeiro!.latitude) * 111_320,
        (l.longitude - primeiro!.longitude) * 104_600,
      ) <= 150
    return primeiro && outros.every(perto) ? primeiro : undefined
  }
  const local = normalizar(lugarSemRua(nucleo.local))
  if (palavras.length > 0 || !/\b(PRACA|QUADRA|CAMPO|GINASIO)\b/.test(local)) return undefined
  const cita = /\b(QUADRA|CAMPO|GINASIO)\b/.exec(local)?.[1] ?? ''
  const doTipo = cita ? noBairro.filter((l) => normalizar(l.tipo).startsWith(cita)) : noBairro
  return doTipo.length === 1 ? doTipo[0] : undefined
}
