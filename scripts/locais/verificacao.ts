/**
 * A checagem na web dos candidatos (issue #37), sem a parte que roda o modelo: montar o
 * pedido, ler a resposta e conferir por código o que o modelo diz.
 *
 * A conferência existe porque o Haiku, que faz a primeira passada por ser barato, errou 3 de
 * 13 no teste de dança de 18/09/2026: marcou `aberto` com endereço sem rua, e inventou uma
 * modalidade. O que o código consegue verificar ele verifica; o resto vai para a segunda
 * opinião (Sonnet), só nos `aberto`.
 */
import { normalizar, type Candidato } from './candidatos'

export const ESPORTES = [
  'basquete',
  'beach-tennis',
  'ciclismo',
  'corrida',
  'crossfit',
  'danca',
  'escalada',
  'futebol',
  'jiu-jitsu',
  'judo',
  'kitesurf',
  'musculacao',
  'natacao',
  'skate',
  'skimboard',
  'stand-up-paddle',
  'surf',
  'tenis',
  'volei',
  'yoga',
] as const

export const CLASSIFICACOES = [
  'aberto',
  'endereco-nao-confirmado',
  'sem-evidencia-recente',
  'sem-local',
  'nao-e-esporte',
  'nao-encontrado',
  /** O Instagram não abriu para a leitura automática: alguém confere à mão. */
  'pendente-manual',
] as const

export type Classificacao = (typeof CLASSIFICACOES)[number]

export type Resultado = {
  classificacao: Classificacao
  esportes: string[]
  fora_do_catalogo: string[]
  prova_url: string
  endereco_prova: string
  /** Onde está o sinal de ativo, quando não é a página da prova. */
  sinal_url: string
  sinal_ativo: string
  sinal_ativo_data: string
  observacao: string
}

/**
 * Sites que não provam nada: guias e agregadores que copiam o CNPJ, e os que a #37 proibiu
 * como fonte. Wellhub e TotalPass valem como sinal de ativo, mas não como prova.
 */
const NAO_PROVAM =
  /(^|\.)(apontador|encontravitoria|diariocidade|guiamais|cnpj|econodata|casadosdados|solutudo|telelistas|brasilapi|wellhub|gympass|totalpass|google|openstreetmap|bing|yelp|tripadvisor|foursquare)\./i

/**
 * O pedido a partir de um modelo em `prompts/`: `{cidade}`, `{dados}` (o que o CNPJ diz),
 * `{nome}`, `{desde}` e o que mais vier em `extra` (ex.: `{url}`).
 */
export function montarPedido(
  modelo: string,
  c: Candidato,
  cidade: string,
  desde: string,
  extra: Record<string, string> = {},
): string {
  const dados = [c.nome_fantasia, `${c.endereco}, ${c.bairro}, CEP ${c.cep}`, `início ${c.inicio}`]
    .filter(Boolean)
    .join(' | ')
  const campos: Record<string, string> = {
    cidade,
    dados,
    desde,
    nome: c.nome_fantasia || c.endereco,
    ...extra,
  }
  return modelo.replace(/\{(\w+)\}/g, (todo, chave: string) => campos[chave] ?? todo)
}

/** O primeiro objeto JSON de um texto, que às vezes vem entre crases; `null` se não houver. */
export function lerJson(texto: string): Record<string, unknown> | null {
  const achado = /\{[\s\S]*\}/.exec(texto)
  if (!achado) return null
  try {
    return JSON.parse(achado[0]) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * Como cada esporte aparece escrito numa página. Serve ao site lido por código e às
 * modalidades que o Haiku copia do Instagram. Pode dar falso positivo (loja que vende tênis,
 * notícia de futebol): o Sonnet confere todo `aberto`.
 */
export const MODALIDADES: Record<(typeof ESPORTES)[number], RegExp> = {
  basquete: /basquete|basketball/i,
  'beach-tennis': /beach ?tennis/i,
  ciclismo: /ciclismo|mountain ?bike|\bmtb\b/i,
  corrida: /corrida|running|assessoria esportiva/i,
  crossfit: /cross ?fit|cross ?training/i,
  danca:
    /dan[çc]a|ballet|bal[ée]\b|jazz|zumba|forr[óo]|samba|hip ?hop|contempor[âa]neo|sapateado|fit ?dance/i,
  escalada: /escalada|boulder/i,
  futebol: /futebol|futsal|society|soccer/i,
  'jiu-jitsu': /jiu[- ]?jitsu|\bbjj\b/i,
  judo: /jud[ôo]\b/i,
  kitesurf: /kite ?surf/i,
  musculacao: /muscula[çc][ãa]o/i,
  natacao: /nata[çc][ãa]o|swim/i,
  skate: /\bskate/i,
  skimboard: /skim ?board/i,
  'stand-up-paddle': /stand ?up ?paddle|\bsup\b/i,
  surf: /(?<!kite ?)\bsurf(?!e)/i,
  tenis: /(?<!beach )\bt[êe]nis\b(?! de corrida)/i,
  volei: /(?<!fute)v[ôo]lei|volleyball/i,
  yoga: /\byoga|\bioga/i,
}

export function modalidadesEm(texto: string): string[] {
  return ESPORTES.filter((esporte) => MODALIDADES[esporte].test(texto))
}

const ENDERECO =
  /\b(?:rua|r\.|avenida|av\.?|travessa|alameda|rodovia|pra[çc]a)\s+[^,<\n]{3,60}?,?\s*(?:n[º°o.]?\s*)?\d{1,5}\b/i
const DATAS = /\b(20\d\d)-(\d\d)(?:-(\d\d))?\b|\b(\d\d)\/(\d\d)\/(20\d\d)\b/g

/** O texto visível de um HTML, sem script, estilo e marcação. */
export function textoDoHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

/**
 * O que o código tira de um site sem modelo: o primeiro endereço com número, a data mais
 * recente (ISO ou dd/mm/aaaa) e as modalidades escritas. Site raramente tem data.
 */
export function extrairDoSite(html: string): {
  endereco: string
  data: string
  esportes: string[]
} {
  const texto = textoDoHtml(html)
  const datas: string[] = []
  for (const m of texto.matchAll(DATAS)) {
    const data = m[1] ? [m[1], m[2], m[3]].filter(Boolean).join('-') : `${m[6]}-${m[5]}-${m[4]}`
    if (dataDoSinal(data)) datas.push(data)
  }
  return {
    endereco: ENDERECO.exec(texto)?.[0].trim() ?? '',
    data: datas.sort().at(-1) ?? '',
    esportes: modalidadesEm(texto),
  }
}

/** O primeiro objeto JSON do texto do modelo, que às vezes vem entre crases. */
export function lerResposta(texto: string): Resultado | null {
  const achado = /\{[\s\S]*\}/.exec(texto)
  if (!achado) return null
  try {
    const bruto = JSON.parse(achado[0]) as Partial<Resultado>
    if (!CLASSIFICACOES.includes(bruto.classificacao as Classificacao)) return null
    return {
      classificacao: bruto.classificacao as Classificacao,
      esportes: Array.isArray(bruto.esportes) ? bruto.esportes.map(String) : [],
      fora_do_catalogo: Array.isArray(bruto.fora_do_catalogo)
        ? bruto.fora_do_catalogo.map(String)
        : [],
      prova_url: String(bruto.prova_url ?? ''),
      endereco_prova: String(bruto.endereco_prova ?? ''),
      sinal_url: String(bruto.sinal_url ?? ''),
      sinal_ativo: String(bruto.sinal_ativo ?? ''),
      sinal_ativo_data: String(bruto.sinal_ativo_data ?? ''),
      observacao: String(bruto.observacao ?? ''),
    }
  } catch {
    return null
  }
}

const ALFABETO_INSTAGRAM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/**
 * A data de um post do Instagram, tirada do código dele (`/p/<código>/`), sem abrir nada: o
 * código é o id do post em base 64, e o id guarda o instante da publicação nos bits altos.
 * Conferido em 18/09/2026: `DZp_Y9mu7Pk` dá 2026-06-16, a data que o Haiku leu no post.
 */
export function dataDoPost(codigo: string): string | null {
  if (!/^[A-Za-z0-9_-]{10,12}$/.test(codigo)) return null
  let id = 0n
  for (const letra of codigo) id = id * 64n + BigInt(ALFABETO_INSTAGRAM.indexOf(letra))
  const ms = Number(id >> 23n) + 1314220021721
  const data = new Date(ms)
  const ano = data.getUTCFullYear()
  return ano >= 2011 && ano <= 2100 ? data.toISOString().slice(0, 10) : null
}

/** Palavras que não distinguem um estabelecimento de outro. */
const GENERICAS = new Set(
  (
    'DE DA DO DAS DOS E EM A O AS OS LTDA ME EPP EIRELI SA SS ACADEMIA ACADEMIAS ESCOLA STUDIO ' +
    'ESTUDIO ESPACO CENTRO CT TREINAMENTO FITNESS FIT CLUBE CLUB ARENA BOX GYM ESPORTE ESPORTES ' +
    'ESPORTIVO DANCA BALLET BALE ARTE ARTES SAUDE BEM ESTAR ATIVIDADES FISICAS CONDICIONAMENTO ' +
    'FISICO ENSINO SERVICOS COMERCIO VITORIA VILA VELHA CARIACICA SERRA ES ESPIRITO SANTO UNIDADE'
  ).split(' '),
)

/** O que distingue o nome: sem palavra genérica e com pelo menos 3 letras. */
export function palavrasDistintivas(nome: string): string[] {
  return normalizar(nome)
    .split(' ')
    .filter((p) => p.length >= 3 && !GENERICAS.has(p) && !/^\d+$/.test(p))
}

/** Um resultado do Serper. `date` é a data que o Google mostra: "há 2 semanas", "28 de ago. de 2023". */
export type ResultadoDeBusca = { title?: string; link?: string; snippet?: string; date?: string }

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/**
 * A data que o Google mostra num resultado, na precisão que ela tem: "há N dias" ou "semanas"
 * dá o dia, "há N meses" só o mês, e "há N anos" só o ano — "há 1 ano" pode ser 23 meses.
 */
export function dataDaBusca(texto: string, hoje: string): string | null {
  const absoluta = /^(\d{1,2}) de ([a-zç]{3})\.? de (\d{4})$/i.exec(texto.trim())
  if (absoluta) {
    const mes = MESES.indexOf(absoluta[2]!.toLowerCase()) + 1
    if (mes === 0) return null
    return `${absoluta[3]}-${String(mes).padStart(2, '0')}-${absoluta[1]!.padStart(2, '0')}`
  }
  const relativa = /^há (\d+|um|uma) (minutos?|horas?|dias?|semanas?|m[êe]s|meses|anos?)$/i.exec(
    texto.trim(),
  )
  if (!relativa) return null
  const n = /^\d+$/.test(relativa[1]!) ? Number(relativa[1]) : 1
  const unidade = relativa[2]!.toLowerCase()
  const data = new Date(`${hoje}T12:00:00Z`)
  if (unidade.startsWith('ano')) return String(data.getUTCFullYear() - n)
  if (unidade.startsWith('m') && !unidade.startsWith('min')) {
    data.setUTCDate(1)
    data.setUTCMonth(data.getUTCMonth() - n)
    return data.toISOString().slice(0, 7)
  }
  if (unidade.startsWith('dia')) data.setUTCDate(data.getUTCDate() - n)
  if (unidade.startsWith('semana')) data.setUTCDate(data.getUTCDate() - 7 * n)
  return data.toISOString().slice(0, 10)
}

/** Redes e agregadores que não são o site do local. */
const NAO_SAO_SITE =
  /(^|\.)(instagram|facebook|fb|youtube|tiktok|linkedin|twitter|x|wikipedia|threads|pinterest|whatsapp|wa)\./i

/** Caminhos do Facebook que não são a página de um local. */
const NAO_SAO_PAGINA = new Set(
  'groups events watch share sharer hashtag marketplace story.php permalink.php'.split(' '),
)

export type Achado = {
  site: string
  instagram: string
  facebook: string
  /**
   * Páginas do próprio local com data, a mais recente primeiro: a do post do Instagram vem do
   * código dele; as outras, da data que o Google mostra.
   */
  posts: { url: string; data: string }[]
  endereco: string
  enderecoUrl: string
  esportes: string[]
}

/**
 * O que o resultado de uma busca diz do local, sem modelo. Só conta o resultado que traz as
 * palavras distintivas do nome — todas, até duas — no título ou no trecho; sem palavra
 * distintiva, nada conta, e o local vai para a leitura do Instagram pelo Haiku.
 */
export function lerBusca(
  resultados: readonly ResultadoDeBusca[],
  nome: string,
  hoje: string,
): Achado {
  const achado: Achado = {
    site: '',
    instagram: '',
    facebook: '',
    posts: [],
    endereco: '',
    enderecoUrl: '',
    esportes: [],
  }
  const distintivas = palavrasDistintivas(nome).slice(0, 2)
  if (distintivas.length === 0) return achado

  const textos: string[] = []
  for (const r of resultados) {
    const link = r.link ?? ''
    const texto = `${r.title ?? ''} ${r.snippet ?? ''}`
    const doLocal = distintivas.every((p) => normalizar(`${texto} ${link}`).includes(p))
    if (!doLocal) continue
    let host = ''
    try {
      host = new URL(link).hostname
    } catch {
      continue
    }
    if (NAO_PROVAM.test(host)) continue

    const post = /instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]+)/.exec(link)
    const perfil = /instagram\.com\/([\w.]+)\/?$/.exec(link)
    const facebook = /(^|\.)facebook\.com$/.test(host)
      ? /^\/([\w.-]+)\/?(posts|videos|photos|reel)?/.exec(new URL(link).pathname)
      : null
    const data = (post && dataDoPost(post[1]!)) || dataDaBusca(r.date ?? '', hoje)
    if (post) {
      // O post do Instagram só entra pela data, que vem dele mesmo.
    } else if (perfil && !['p', 'reel', 'explore', 'stories'].includes(perfil[1]!)) {
      achado.instagram ||= link
    } else if (facebook) {
      if (NAO_SAO_PAGINA.has(facebook[1]!)) continue
      if (!facebook[2]) achado.facebook ||= link
    } else if (!NAO_SAO_SITE.test(host)) {
      // Só é o site do local se o domínio tiver o nome: notícia que cita o local não é.
      const dominio = normalizar(host).replace(/ /g, '')
      if (!distintivas.some((p) => dominio.includes(p))) continue
      achado.site ||= link
    } else {
      continue
    }
    if (data) achado.posts.push({ url: link, data })
    textos.push(texto)
    const endereco = ENDERECO.exec(texto)?.[0].trim()
    if (endereco && !achado.endereco) {
      achado.endereco = endereco
      achado.enderecoUrl = link
    }
  }
  achado.posts.sort((a, b) => b.data.localeCompare(a.data))
  achado.esportes = modalidadesEm(textos.join(' '))
  return achado
}

/**
 * `AAAA-MM-DD`, `AAAA-MM` ou só `AAAA`, e nada mais: "2026 (ativo recentemente)" não é data.
 * O ano sozinho aparece porque o Instagram raramente deixa ler o dia do post.
 */
export function dataDoSinal(texto: string): string | null {
  const achado = /^\s*(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?\s*$/.exec(texto)
  if (!achado) return null
  const [, ano, mes, dia] = achado
  if (mes && (Number(mes) < 1 || Number(mes) > 12)) return null
  return [ano, mes, dia].filter(Boolean).join('-')
}

/**
 * A data cai na janela? Compara na precisão que ela tem: um mês conta inteiro, e um ano só
 * conta se for posterior ao ano de `desde` — "2025" pode ser janeiro, fora da janela.
 */
export function dentroDaJanela(data: string, desde: string): boolean {
  if (data.length === 4) return data > desde.slice(0, 4)
  return data >= desde.slice(0, data.length)
}

/**
 * O que o código confere num `aberto`, rebaixando quando falha: prova de site que prova,
 * endereço com número, data desde `desde` e que não seja `hoje`, e esporte do catálogo.
 * Esporte fora dos 20 sai de `esportes`; um `aberto` sem nenhum continua `aberto` — existe,
 * só não entra em arquivo nenhum.
 */
export function conferir(r: Resultado, desde: string, hoje?: string): Resultado {
  const esportes = r.esportes.filter((e) => (ESPORTES as readonly string[]).includes(e))
  const conferido: Resultado = { ...r, esportes }
  if (r.classificacao !== 'aberto') return conferido

  const motivo = (classificacao: Classificacao, porque: string): Resultado => ({
    ...conferido,
    classificacao,
    observacao: `[conferência: ${porque}] ${r.observacao}`.trim(),
  })

  let host = ''
  try {
    host = new URL(r.prova_url).hostname
  } catch {
    return motivo('endereco-nao-confirmado', 'sem URL de prova')
  }
  if (NAO_PROVAM.test(host)) return motivo('endereco-nao-confirmado', `${host} não é prova`)
  if (!/\d/.test(r.endereco_prova)) return motivo('endereco-nao-confirmado', 'endereço sem número')

  const data = dataDoSinal(r.sinal_ativo_data)
  if (!data) return motivo('sem-evidencia-recente', 'sinal sem data explícita')
  // O modelo às vezes devolve o dia em que olhou a página, sem post nenhum daquele dia.
  if (data === hoje) return motivo('sem-evidencia-recente', 'data é o dia da checagem')
  if (!dentroDaJanela(data, desde)) return motivo('sem-evidencia-recente', `sinal de ${data}`)

  return conferido
}

/** Doze meses antes de `hoje` (`AAAA-MM-DD`): o começo da janela do sinal de ativo. */
export function dozeMesesAntes(hoje: string): string {
  return `${Number(hoje.slice(0, 4)) - 1}${hoje.slice(4, 10)}`
}
