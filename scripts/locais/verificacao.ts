/**
 * A checagem na web dos candidatos (issue #37), sem a parte que roda o modelo: montar o
 * pedido, ler a resposta e conferir por código o que o modelo diz.
 *
 * A conferência existe porque o Haiku, que faz a primeira passada por ser barato, errou 3 de
 * 13 no teste de dança de 18/09/2026: marcou `aberto` com endereço sem rua, e inventou uma
 * modalidade. O que o código consegue verificar ele verifica; o resto vai para a segunda
 * opinião (Sonnet), só nos `aberto`.
 */
import { normalizar } from './candidatos'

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
export const NAO_PROVAM =
  /(^|\.)(apontador|encontravitoria|diariocidade|guiamais|cnpj|econodata|casadosdados|solutudo|telelistas|brasilapi|wellhub|gympass|totalpass|google|openstreetmap|bing|yelp|tripadvisor|foursquare)\./i

/**
 * Como cada esporte aparece escrito numa página. Serve ao site lido por código e às
 * snippets da busca. Pode dar falso positivo (loja que vende tênis,
 * notícia de futebol): o Sonnet confere todo `aberto`.
 */
export const MODALIDADES: Record<(typeof ESPORTES)[number], RegExp> = {
  basquete: /basquete|basketball/i,
  'beach-tennis': /beach ?tennis/i,
  ciclismo: /ciclismo|mountain ?bike|\bmtb\b/i,
  corrida: /corrida|running|assessoria esportiva/i,
  crossfit: /cross ?fit|cross ?training/i,
  danca:
    /dan[çc]a|ballet|bal[ée]\b|jazz|zumba|forr[óo]|(?<!escola de )samba|hip ?hop|sapateado|fit ?dance/i,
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

/**
 * Esportes que aparecem nos candidatos mas estão fora dos 20: o local não entra em arquivo
 * nenhum, e o mantenedor não precisa conferi-lo à mão.
 */
export const FORA_DO_CATALOGO: Record<string, RegExp> = {
  pilates: /pilates/i,
  boxe: /\bbox(e|ing)\b/i,
  'muay-thai': /muay ?thai/i,
  kickboxing: /kick ?boxing/i,
  rugby: /r[uú]gb[iy]/i,
  remo: /\bremo\b|canoagem|\bva'?a\b/i,
  tiro: /\btiro (esportivo|pr[aá]tico)|clube de tiro|armas de fogo/i,
  capoeira: /capoeira/i,
  karate: /karat[êe]/i,
  taekwondo: /taekwondo/i,
  ginastica: /gin[áa]stica (art[íi]stica|r[íi]tmica|ol[íi]mpica)/i,
  futevolei: /futev[ôo]lei/i,
  bocha: /\bbocha\b/i,
  golfe: /\bgolfe?\b/i,
  mergulho: /mergulho|\bdiving\b/i,
  automobilismo: /automobilismo|autom[óo]vel clube|\bkart\b/i,
  pesca: /\bpesca\b/i,
  camping: /\bcamping\b|campismo/i,
}

export function foraDoCatalogoEm(texto: string): string[] {
  return Object.keys(FORA_DO_CATALOGO).filter((e) => FORA_DO_CATALOGO[e]!.test(texto))
}

export function modalidadesEm(texto: string): string[] {
  return ESPORTES.filter((esporte) => MODALIDADES[esporte].test(texto))
}

/**
 * Rua e número. O número tem até 4 dígitos (5 é CEP), a rua não atravessa `(`, `@` nem `·`
 * (vira outro pedaço do resultado, como "69 likes"), e "corrida de rua" não é endereço.
 */
const ENDERECO =
  /(?<!\bde )\b(?:(?:rua|avenida|av\.?|travessa|alameda|rodovia|pra[çc]a)\s+|r[.:]\s*)[^,<\n(@·]{3,60}?,?\s*(?:n[º°o.]?\s*)?\b\d{1,4}\b(?![-.]?\d)/i
const DATAS = /\b(20\d\d)-(\d\d)(?:-(\d\d))?\b|\b(\d\d)\/(\d\d)\/(20\d\d)\b/g

/** As entidades de nome que aparecem em site brasileiro; as numéricas são convertidas à parte. */
const ENTIDADES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  lt: '<',
  gt: '>',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
  ccedil: 'ç',
  Ccedil: 'Ç',
}
for (const [letra, marcas] of Object.entries({
  a: 'acute grave circ tilde',
  e: 'acute circ',
  i: 'acute',
  o: 'acute circ tilde',
  u: 'acute',
})) {
  for (const marca of marcas.split(' ')) {
    const acento = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303' }[marca]!
    ENTIDADES[`${letra}${marca}`] = `${letra}${acento}`.normalize('NFC')
    ENTIDADES[`${letra.toUpperCase()}${marca}`] = `${letra.toUpperCase()}${acento}`.normalize('NFC')
  }
}

/** O texto visível de um HTML, sem script, estilo e marcação. */
export function textoDoHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex: string, n: string) =>
      String.fromCodePoint(parseInt(n, hex ? 16 : 10)),
    )
    .replace(/&([a-z]+);/gi, (todo, nome: string) => ENTIDADES[nome] ?? todo)
    .replace(/\s+/g, ' ')
}

/**
 * O que o código tira de um site sem modelo: o primeiro endereço com número, a data mais
 * recente (ISO ou dd/mm/aaaa), as modalidades escritas e, para o juiz, o texto em volta do
 * endereço e da primeira modalidade. Site raramente tem data. Data depois de `hoje` é de evento
 * anunciado, não de publicação, e fica fora (Toca Escalada, 19/09/2026: "30/10/2026").
 */
export function extrairDoSite(
  html: string,
  hoje = '9999-12-31',
): {
  endereco: string
  data: string
  esportes: string[]
  foraDoCatalogo: string[]
  trecho: string
} {
  const texto = textoDoHtml(html)
  const datas: string[] = []
  for (const m of texto.matchAll(DATAS)) {
    const data = m[1] ? [m[1], m[2], m[3]].filter(Boolean).join('-') : `${m[6]}-${m[5]}-${m[4]}`
    if (dataDoSinal(data) && data <= hoje) datas.push(data)
  }
  const endereco = ENDERECO.exec(texto)
  const modalidade = ESPORTES.map((e) => MODALIDADES[e].exec(texto)).find(Boolean)
  const emVolta = (i: number | undefined) =>
    i === undefined ? '' : texto.slice(Math.max(0, i - 150), i + 150).trim()
  return {
    endereco: endereco?.[0].trim() ?? '',
    data: datas.sort().at(-1) ?? '',
    esportes: modalidadesEm(texto),
    foraDoCatalogo: foraDoCatalogoEm(texto),
    trecho: [emVolta(endereco?.index), emVolta(modalidade?.index)].filter(Boolean).join(' … '),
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
    'FISICO ENSINO SERVICOS COMERCIO VITORIA VILA VELHA CARIACICA SERRA ES ESPIRITO SANTO UNIDADE ' +
    'GRUPO ASSOCIACAO ASSESSORIA ESPORTIVA PERSONAL TRAINER TRAINING SPORT SPORTS AND CORP ' +
    'CROSSFIT PILATES BOXE MUSCULACAO NATACAO FUTEBOL FUTSAL VOLEI TENIS BEACH TENNIS SURF SKATE ' +
    'YOGA JIU JITSU JUDO KARATE CORRIDA CICLISMO ESCALADA FUNCIONAL CAPOEIRA GINASTICA'
  ).split(' '),
)

/**
 * O que distingue o nome: sem palavra genérica e com pelo menos 3 letras. O que vem depois de
 * " - " costuma ser a unidade ou o bairro ("CROSSFIT VOICE - JARDIM CAMBURI"), e só conta
 * se antes dele não sobrar nada.
 */
export function palavrasDistintivas(nome: string): string[] {
  const [marca = ''] = nome.split(' - ')
  if (marca !== nome && palavrasDistintivas(marca).length > 0) return palavrasDistintivas(marca)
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
   * código dele; as outras, da data que o Google mostra. `proprio` quando o resultado diz que
   * o autor é o local ("<perfil> on <data>", "Photo by <nome>", "<nome> on Instagram").
   */
  posts: Post[]
  endereco: string
  enderecoUrl: string
  esportes: string[]
  foraDoCatalogo: string[]
  /** Título e trecho de cada resultado que contou, para o juiz ler. */
  trechos: Trecho[]
}

export type Trecho = { url: string; texto: string }
export type Post = Trecho & { data: string; proprio: boolean }

/**
 * O que o resultado de uma busca diz do local, sem modelo. Só conta o resultado que traz as
 * palavras distintivas do nome — todas, até duas — no título ou no trecho; sem palavra
 * distintiva, nada conta.
 */
export function lerBusca(
  resultados: readonly ResultadoDeBusca[],
  nome: string,
  hoje: string,
  enderecoDoCnpj = '',
): Achado {
  const achado: Achado = {
    site: '',
    instagram: '',
    facebook: '',
    posts: [],
    endereco: '',
    enderecoUrl: '',
    esportes: [],
    foraDoCatalogo: [],
    trechos: [],
  }
  const distintivas = palavrasDistintivas(nome).slice(0, 2)
  if (distintivas.length === 0) return achado
  const enderecos: { endereco: string; url: string; texto: string; ehPost: boolean }[] = []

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

    // Sem a consulta (`?hl=pt`); `/<perfil>/reels/` é o perfil.
    const limpo = link.replace(/[?#].*$/, '')
    const post = /instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]+)/.exec(limpo)
    const perfil = /instagram\.com\/([\w.]+)\/?(?:reels\/?)?$/.exec(limpo)
    const facebook = /(^|\.)facebook\.com$/.test(host)
      ? /^\/([\w.-]+)\/?(posts|videos|photos|reel)?/.exec(new URL(link).pathname)
      : null
    const data = (post && dataDoPost(post[1]!)) || dataDaBusca(r.date ?? '', hoje)
    if (post) {
      // O post do Instagram só entra pela data, que vem dele mesmo.
    } else if (
      perfil &&
      !['p', 'reel', 'reels', 'explore', 'stories', 'popular'].includes(perfil[1]!)
    ) {
      achado.instagram ||= `https://www.instagram.com/${perfil[1]}/`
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
    const ehPost = Boolean(post) || Boolean(facebook?.[2])
    if (data) achado.posts.push({ url: link, texto, data, proprio: false })
    achado.trechos.push({ url: link, texto })
    // O regex acha "Rua X, 10"; sem "Rua" no texto, só o endereço do CNPJ é reconhecido.
    const doRegex = ENDERECO.exec(texto)?.[0].trim() ?? ''
    const endereco =
      doRegex && enderecoDoCnpj && mesmoEndereco(doRegex, enderecoDoCnpj)
        ? doRegex
        : enderecoDoCnpjEm(texto, enderecoDoCnpj) || doRegex
    if (endereco) enderecos.push({ endereco, url: link, texto, ehPost })
  }
  const perfil = /instagram\.com\/([\w.]+)/.exec(achado.instagram)?.[1]?.toLowerCase()
  for (const post of achado.posts) post.proprio = doProprioLocal(post.texto, perfil, distintivas)
  // Endereço de post só vale se o post for do local (post de loja, evento ou aluno traz o
  // endereço de outro lugar). Vale o primeiro, ou o primeiro que for o do CNPJ: o local pode
  // ter unidades.
  const validos = enderecos.filter((e) => !e.ehPost || doProprioLocal(e.texto, perfil, distintivas))
  const escolhido =
    validos.find((e) => enderecoDoCnpj && mesmoEndereco(e.endereco, enderecoDoCnpj)) ?? validos[0]
  if (escolhido) {
    achado.endereco = escolhido.endereco
    achado.enderecoUrl = escolhido.url
  }
  achado.posts.sort((a, b) => b.data.localeCompare(a.data))
  const todos = achado.trechos.map((t) => t.texto).join(' ')
  achado.esportes = modalidadesEm(todos)
  achado.foraDoCatalogo = foraDoCatalogoEm(todos)
  return achado
}

/**
 * O resultado diz que o autor é o local? O Google às vezes mostra "<perfil> on April 22",
 * "Photo by <nome>" ou "<nome> on Instagram"; muitas vezes não mostra nada, e aí o juiz lê o
 * trecho. "@<perfil>" sozinho é menção, não autoria.
 */
export function doProprioLocal(
  texto: string,
  perfil: string | undefined,
  distintivas: readonly string[],
): boolean {
  const minusculo = texto.toLowerCase()
  if (perfil && new RegExp(`(^|[^@\\w.])${perfil.replace(/\./g, '\\.')} on `).test(minusculo))
    return true
  const autor = /photo by (.{3,60}?) on |^(.{3,80}?) on instagram/i.exec(texto)
  const nome = autor && normalizar(autor[1] ?? autor[2] ?? '')
  return Boolean(nome && distintivas.every((p) => nome.includes(p)))
}

/** Palavras de logradouro que não distinguem uma rua de outra. */
const DO_LOGRADOURO = new Set(
  'RUA AVENIDA AV TRAVESSA ALAMEDA RODOVIA PRACA DOUTOR DR PROFESSOR PROF GOVERNADOR PRESIDENTE DE DA DO DAS DOS'.split(
    ' ',
  ),
)

/** O endereço sem CEP ("29090-120", "CEP: 29075-030", "290090100"), que confunde o número. */
export function semCep(texto: string): string {
  return texto.replace(/(CEP:?\s*)?\b\d{2}\.?\d{3}-?\d{3,4}\b/gi, '').trim()
}

/**
 * O endereço achado é o do CNPJ? Mesmo número e uma palavra da rua em comum. O do CNPJ vem
 * como "RUA JOSE TEIXEIRA, 918, CASA"; o achado termina no número ("R:José Teixeira 918").
 */
export function mesmoEndereco(achado: string, doCnpj: string): boolean {
  achado = semCep(achado)
  const [ruaDoCnpj = '', numeroDoCnpj = ''] = doCnpj.split(',').map((p) => p.trim())
  const numero = /(\d{1,5})\D*$/.exec(achado)?.[1]
  // Número como número: "7" e "07" são o mesmo.
  if (!numero || Number(numero) !== Number(numeroDoCnpj.replace(/\D/g, '') || NaN)) return false
  const palavras = (texto: string) =>
    normalizar(texto)
      .split(' ')
      .filter((p) => p.length >= 3 && !DO_LOGRADOURO.has(p) && !/\d/.test(p))
  const daRua = new Set(palavras(ruaDoCnpj))
  return palavras(achado.replace(/\d{1,5}\D*$/, '')).some((p) => daRua.has(p))
}

/**
 * O endereço do CNPJ escrito no texto sem "Rua" ou "Av." ("Waldir Soares de Mello, 55 -
 * Jardim Camburi"): uma palavra da rua do CNPJ e, logo depois, o número dele. Só confirma o
 * endereço do CNPJ; o trecho volta sem acento.
 */
export function enderecoDoCnpjEm(texto: string, doCnpj: string): string {
  const [rua = '', numero = ''] = doCnpj.split(',').map((p) => p.trim())
  const n = numero.replace(/\D/g, '')
  if (!n) return ''
  const semAcento = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const achados = normalizar(rua)
    .split(' ')
    .filter((p) => p.length >= 4 && !DO_LOGRADOURO.has(p))
    .map((p) =>
      new RegExp(
        `\\b${p}\\b[^,\\n()@·]{0,40}?,?\\s*(?:n[º°o.]?\\s*)?${n}\\b(?![-.]?\\d)`,
        'i',
      ).exec(semAcento),
    )
    .filter((m): m is RegExpExecArray => m !== null)
    .sort((a, b) => a.index - b.index)
  return achados[0]?.[0].trim() ?? ''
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

/** O que o juiz lê de um candidato `aberto`: só trechos com a URL, montados pelo código. */
export type Evidencia = {
  cnpj: string
  nome: string
  endereco_cnpj: string
  endereco: Trecho & { achado: string }
  /** `autor_conferido`: o código já viu que o post é do próprio local. */
  sinal: Trecho & { data: string; autor_conferido: boolean }
  esportes: string[]
  /** Musculação pela regra da academia (`musculacaoPorAcademia`), não escrita nos trechos. */
  musculacao_por_regra: boolean
  trechos: Trecho[]
}

/** O pedido ao juiz: o modelo de `prompts/julgar.md` com a cidade e o lote de evidências. */
export function pedidoDoJuiz(modelo: string, cidade: string, lote: readonly Evidencia[]): string {
  return modelo
    .replaceAll('{cidade}', cidade)
    .replace('{candidatos}', JSON.stringify(lote, null, 1))
}

export type Julgamento = {
  cnpj: string
  endereco_ok: boolean
  sinal_ok: boolean
  esportes: string[]
  observacao: string
}

/** O array JSON do juiz, que às vezes vem entre crases; `null` se não houver. */
export function lerJulgamento(texto: string): Julgamento[] | null {
  const achado = /\[[\s\S]*\]/.exec(texto)
  if (!achado) return null
  try {
    const bruto = JSON.parse(achado[0]) as Partial<Julgamento>[]
    if (!Array.isArray(bruto)) return null
    return bruto.map((j) => ({
      cnpj: String(j.cnpj ?? ''),
      endereco_ok: j.endereco_ok === true,
      sinal_ok: j.sinal_ok === true,
      esportes: Array.isArray(j.esportes) ? j.esportes.map(String) : [],
      observacao: String(j.observacao ?? ''),
    }))
  } catch {
    return null
  }
}

/**
 * O `aberto` depois do juiz: rebaixa o que ele não aceitou e fica com os esportes que ele leu
 * nos trechos. Quem classifica é o código; sem julgamento, o mantenedor confere à mão.
 */
export function julgar(r: Resultado, j: Julgamento | undefined, e: Evidencia): Resultado {
  if (!j) return { ...r, classificacao: 'pendente-manual', observacao: 'juiz não respondeu' }
  const observacao = `[juiz] ${j.observacao}`.trim()
  if (!j.endereco_ok) return { ...r, classificacao: 'endereco-nao-confirmado', observacao }
  if (!j.sinal_ok && !e.sinal.autor_conferido)
    return { ...r, classificacao: 'sem-evidencia-recente', observacao }
  const esportes = j.esportes.filter((x) => (ESPORTES as readonly string[]).includes(x))
  // Sem esporte escrito, nem do catálogo nem de fora, a modalidade segue desconhecida: o
  // mantenedor confere, em vez de o local sumir como `aberto` sem arquivo.
  if (esportes.length === 0 && r.fora_do_catalogo.length === 0)
    return {
      ...r,
      esportes,
      classificacao: 'pendente-manual',
      observacao: `Falta modalidade: conferir à mão em ${r.prova_url} ${observacao}`,
    }
  return { ...r, esportes, observacao }
}

/**
 * O que o perfil do Instagram (bio, categoria e legendas dos posts do próprio dono) diz do
 * local, por código: os trechos para o juiz, os posts datados (do próprio local), o endereço
 * — o do CNPJ, se aparecer, senão o primeiro com número — e as modalidades.
 */
export function lerPerfil(
  perfil: {
    username: string
    biography?: string
    businessCategoryName?: string | null
    latestPosts?: { url?: string; caption?: string; timestamp?: string; ownerUsername?: string }[]
  },
  enderecoDoCnpj: string,
): {
  trechos: Trecho[]
  posts: Post[]
  endereco: string
  enderecoUrl: string
  esportes: string[]
  foraDoCatalogo: string[]
} {
  const url = `https://www.instagram.com/${perfil.username}/`
  const bio = [perfil.biography, perfil.businessCategoryName].filter(Boolean).join(' · ')
  const doDono = (perfil.latestPosts ?? []).filter(
    (p) => p.url && (!p.ownerUsername || p.ownerUsername === perfil.username),
  )
  const trechos: Trecho[] = [
    ...(bio ? [{ url, texto: bio }] : []),
    ...doDono.filter((p) => p.caption).map((p) => ({ url: p.url!, texto: p.caption! })),
  ]
  const posts: Post[] = doDono
    .filter((p) => dataDoSinal((p.timestamp ?? '').slice(0, 10)))
    .map((p) => ({
      url: p.url!,
      texto: p.caption ?? '',
      data: p.timestamp!.slice(0, 10),
      proprio: true,
    }))
  const achados = trechos
    .map((t) => ({
      url: t.url,
      endereco:
        enderecoDoCnpjEm(t.texto, enderecoDoCnpj) || ENDERECO.exec(t.texto)?.[0].trim() || '',
    }))
    .filter((e) => e.endereco)
  const escolhido = achados.find((e) => mesmoEndereco(e.endereco, enderecoDoCnpj)) ?? achados[0]
  const todos = trechos.map((t) => t.texto).join(' ')
  return {
    trechos,
    posts,
    endereco: escolhido?.endereco ?? '',
    enderecoUrl: escolhido?.url ?? '',
    esportes: modalidadesEm(todos),
    foraDoCatalogo: foraDoCatalogoEm(todos),
  }
}

/** Palavras que tornam "academia" ambígua: o local pode não ter sala de musculação. */
export const AMBIGUO =
  /pilates|funcional|crossfit|\bcross\b|cross ?training|luta|muay|jiu|jud[ôo]|boxe|dan[çc]a|ballet|bal[ée]\b|fisioterap|reabilita|nata[çc][ãa]o|hidro|personal|nutri/i

/**
 * Musculação sem a palavra escrita (decisão de 19/09/2026, issue #37): CNAE de condicionamento
 * físico (9313100) e "academia" escrito, sem nenhuma palavra que a torne ambígua. O dono de
 * academia raramente escreve "musculação"; o juiz ainda confere.
 */
export function musculacaoPorAcademia(cnae: string, textos: readonly string[]): boolean {
  const texto = textos.join(' \n ')
  return cnae === '9313100' && /\bacademia\b/i.test(texto) && !AMBIGUO.test(texto)
}
