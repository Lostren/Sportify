/**
 * Checa na web os candidatos de uma cidade (issue #37), em camadas: cada candidato sobe só
 * até onde precisa, e o modelo só entra onde script não resolve.
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json> [--paralelo 5] [--saida <arquivo>]
 *
 * 1. Uma busca no Serper (script, zero token, resposta em cache): o resultado lido por código
 *    dá o site, o Instagram, o Facebook, as páginas do próprio local com data (a do post do
 *    Instagram tirada do código dele; as outras, a que o Google mostra), e às vezes o
 *    endereço e a modalidade. Sem nome fantasia, o nome vem da razão social (BrasilAPI).
 * 2. O site, lido por código.
 * 3. Sem endereço, uma 2ª busca no Serper voltada a ele (`<nome> <cidade> ES endereço`).
 *    Se ainda faltar endereço, data ou modalidade e houver Instagram ou Facebook, o
 *    candidato fica `pendente-manual`, com o link, para o mantenedor conferir à mão.
 * 4. Conferência por código (`verificacao.ts`). O `aberto` vai ao Sonnet, em lotes de 5 e sem
 *    ferramentas: ele julga só os trechos que o código juntou (`evidencia`, salva no
 *    registro), e o código rebaixa o que ele não aceitar.
 *
 * Candidatos com `descarte` não são checados; os que dividem CEP e endereço são o mesmo local
 * e são checados uma vez. O resultado vai para `~/.cache/sportify-locais/verificacao-<cidade>.json`
 * (ou `--saida`) a cada candidato, e o que já está lá não é refeito. A chave do Serper vem de
 * `SERPER_API_KEY` ou de `~/.serper-chave`.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  CIDADES,
  coordenadaDoTexto,
  normalizar,
  type Candidato,
  type Coordenada,
  type PastaDaCidade,
} from './candidatos'
import { lerCnefe } from './cnefe'
import { perfilDoInstagram } from './apify'
import { buscar } from './serper'
import {
  conferir,
  dataDoSinal,
  dentroDaJanela,
  dozeMesesAntes,
  extrairDoSite,
  julgar,
  lerPerfil,
  lerBusca,
  lerJulgamento,
  mesmoEndereco,
  musculacaoPorAcademia,
  pedidoDoJuiz,
  type Evidencia,
  type Resultado,
  type Trecho,
} from './verificacao'

const AQUI = dirname(fileURLToPath(import.meta.url))

const args = process.argv.slice(2).filter((a) => a !== '--')
const opcao = (nome: string) => {
  const i = args.indexOf(nome)
  return i >= 0 ? args[i + 1] : undefined
}
const paralelo = Number(opcao('--paralelo') ?? 5)
const [pasta, arquivo] = args.filter(
  (a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'),
)

if (!pasta || !(pasta in CIDADES) || !arquivo || !existsSync(arquivo)) {
  console.error('Uso: verificar.ts <cidade> <candidatos.json> [--paralelo 5] [--saida <arquivo>]')
  process.exit(2)
}
const cidade = CIDADES[pasta as PastaDaCidade].nome
const hoje = new Date().toISOString().slice(0, 10)
const desde = dozeMesesAntes(hoje)
const prompt = (nome: string) => readFileSync(join(AQUI, 'prompts', `${nome}.md`), 'utf8')

type Tokens = { entrada: number; cache_escrita: number; cache_leitura: number; saida: number }
const ZERO: Tokens = { entrada: 0, cache_escrita: 0, cache_leitura: 0, saida: 0 }
const somar = (a: Tokens, b: Tokens): Tokens => ({
  entrada: a.entrada + b.entrada,
  cache_escrita: a.cache_escrita + b.cache_escrita,
  cache_leitura: a.cache_leitura + b.cache_leitura,
  saida: a.saida + b.saida,
})

type Registro = Resultado & {
  cnpj: string
  nome: string
  /** Outros CNPJs no mesmo endereço, que herdam este resultado. */
  mesmo_local: string[]
  /** As camadas por onde passou, na ordem. */
  camadas: string[]
  custo_usd: number
  tokens: Tokens
  conferido_em: string
  /** A coordenada do endereço da prova, quando ele não é o do CNPJ (CNEFE pela rua e número). */
  coordenada?: Coordenada
}

const saida =
  opcao('--saida') ?? join(homedir(), '.cache', 'sportify-locais', `verificacao-${pasta}.json`)
const feitos: Record<string, Registro> = existsSync(saida)
  ? (JSON.parse(readFileSync(saida, 'utf8')) as Record<string, Registro>)
  : {}
// `--refazer pendente-manual`: checa de novo os que têm essa classificação (as buscas do
// Serper saem do cache).
const refazer = opcao('--refazer')
if (refazer)
  for (const [cnpj, r] of Object.entries(feitos))
    if (r.classificacao === refazer) delete feitos[cnpj]

/**
 * Uma sessão do Sonnet sem tela, sem ferramentas e sem nada do projeto carregado: ele só lê
 * a evidência que vai no pedido.
 */
function sessao(pedido: string): Promise<{ texto: string; custo: number; tokens: Tokens }> {
  return new Promise((resolve) => {
    const filho = spawn(
      'claude',
      [
        '-p',
        pedido,
        '--model',
        'sonnet',
        '--effort',
        'low',
        '--tools',
        '',
        '--strict-mcp-config',
        '--disable-slash-commands',
        '--no-session-persistence',
        '--setting-sources',
        'user',
        '--max-budget-usd',
        '0.5',
        '--system-prompt',
        'Você confere estabelecimentos esportivos pelos trechos dados e responde só JSON.',
        '--output-format',
        'json',
      ],
      {
        cwd: tmpdir(),
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 10 * 60 * 1000,
      },
    )
    let bruto = ''
    filho.stdout.on('data', (parte: Buffer) => (bruto += parte.toString()))
    filho.on('close', () => {
      try {
        const r = JSON.parse(bruto) as {
          result?: string
          total_cost_usd?: number
          usage?: Record<string, number>
        }
        const u = r.usage ?? {}
        resolve({
          texto: r.result ?? '',
          custo: r.total_cost_usd ?? 0,
          tokens: {
            entrada: u.input_tokens ?? 0,
            cache_escrita: u.cache_creation_input_tokens ?? 0,
            cache_leitura: u.cache_read_input_tokens ?? 0,
            saida: u.output_tokens ?? 0,
          },
        })
      } catch {
        resolve({ texto: bruto, custo: 0, tokens: ZERO })
      }
    })
  })
}

async function baixarSite(url: string): Promise<string> {
  try {
    const resposta = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(20_000),
    })
    return resposta.ok ? await resposta.text() : ''
  } catch {
    return ''
  }
}

// Os caches (Serper, BrasilAPI) ficam sempre aqui, mesmo com `--saida`: um teste não refaz busca.
const CACHE = join(homedir(), '.cache', 'sportify-locais')
/** O CNEFE da cidade: a coordenada do endereço da prova quando ele não é o do CNPJ. */
const CNEFE = await lerCnefe(join(CACHE, `cnefe-${CIDADES[pasta as PastaDaCidade].ibge}.csv`))

/** A chave do Serper: `SERPER_API_KEY`, ou o arquivo `~/.serper-chave` (umask 077). */
const CHAVE_SERPER =
  process.env.SERPER_API_KEY ?? readFileSync(join(homedir(), '.serper-chave'), 'utf8').trim()
/** A chave da Apify (`APIFY_TOKEN` ou `~/.apify-token`); sem ela, a camada do perfil não roda. */
const CHAVE_APIFY =
  process.env.APIFY_TOKEN ??
  (existsSync(join(homedir(), '.apify-token'))
    ? readFileSync(join(homedir(), '.apify-token'), 'utf8').trim()
    : '')
let buscasFeitas = 0

/**
 * Sem nome fantasia, o nome de busca é a razão social, da BrasilAPI (com cache). Ela recusa
 * pedidos em rajada: tenta de novo com espera e, se não der, falha — o candidato não é
 * gravado e volta na próxima rodada, em vez de virar `nao-encontrado` sem ter sido buscado.
 */
async function nomeDeBusca(c: Candidato): Promise<string> {
  if (c.nome_fantasia) return c.nome_fantasia
  const arquivo = join(CACHE, 'brasilapi', `${c.cnpj}.json`)
  for (let tentativa = 0; !existsSync(arquivo); tentativa++) {
    if (tentativa === 4) throw new Error(`BrasilAPI não respondeu para ${c.cnpj}`)
    if (tentativa > 0) await new Promise((r) => setTimeout(r, 5_000 * tentativa))
    // Sem User-Agent, a BrasilAPI responde 403 ao fetch do Node.
    const resposta = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${c.cnpj}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null)
    if (!resposta?.ok) continue
    mkdirSync(dirname(arquivo), { recursive: true })
    writeFileSync(arquivo, await resposta.text())
  }
  const dados = JSON.parse(readFileSync(arquivo, 'utf8')) as { razao_social?: string }
  if (!dados.razao_social) throw new Error(`BrasilAPI sem razão social para ${c.cnpj}`)
  return dados.razao_social
}

type Checado = { registro: Registro; evidencia?: Evidencia }

/** Fase 1, só código: Serper, site e 2ª busca. O `aberto` sai com a evidência para o juiz. */
async function checar(c: Candidato, mesmoLocal: string[]): Promise<Checado> {
  const camadas: string[] = []

  // Camada 1: uma busca no Serper, lida por código.
  const nome = await nomeDeBusca(c)
  const buscarDoLocal = async (termo: string) => {
    if (!nome) return lerBusca([], nome, hoje, c.endereco)
    const busca = await buscar(`${nome} ${cidade} ES ${termo}`, CHAVE_SERPER, join(CACHE, 'serper'))
    if (busca.nova) buscasFeitas++
    return lerBusca(busca.resultados, nome, hoje, c.endereco)
  }
  const achado = await buscarDoLocal('instagram')
  camadas.push('serper')
  // Busca direta: a página achada pelo esporte vale mesmo que a busca pelo nome não a traga.
  if (c.pagina) {
    if (/instagram\.com\//.test(c.pagina)) achado.instagram ||= c.pagina
    else if (/facebook\.com\//.test(c.pagina)) achado.facebook ||= c.pagina
    else achado.site ||= c.pagina
  }
  let { endereco, esportes } = achado
  let provaUrl = achado.enderecoUrl
  const posts = [...achado.posts]
  const trechos = [...achado.trechos]
  let enderecoTrecho = achado.trechos.find((t) => t.url === provaUrl)?.texto ?? ''
  let siteData = ''
  let siteTrecho = ''
  const foraDoCatalogo = new Set(achado.foraDoCatalogo)

  // Camada 2: o site, por código.
  if (achado.site) {
    const doSite = extrairDoSite(await baixarSite(achado.site), hoje)
    camadas.push('site')
    siteTrecho = doSite.trecho
    if (siteTrecho) trechos.push({ url: achado.site, texto: siteTrecho })
    if (!endereco && doSite.endereco) {
      endereco = doSite.endereco
      provaUrl = achado.site
      enderecoTrecho = siteTrecho
    }
    if (dataDoSinal(doSite.data)) siteData = doSite.data
    if (esportes.length === 0) esportes = doSite.esportes
    doSite.foraDoCatalogo.forEach((e) => foraDoCatalogo.add(e))
  }

  // Camada 3: sem endereço, uma 2ª busca voltada a ele. O Google mostra o trecho da bio do
  // Instagram mais perto das palavras buscadas, e é aí que o endereço costuma aparecer. Só se
  // a 1ª achou alguma página do local: sem ela, a 2ª não deu nenhum `aberto` em 103 casos de
  // Vitória e Vila Velha (19/09/2026), e a cota do Serper é pequena.
  // Na busca direta, o site é lido e o perfil do Instagram vai à Apify: a 2ª busca só serve à
  // página que é só Facebook.
  const soFacebook = !achado.site && !achado.instagram && Boolean(achado.facebook)
  if (
    !endereco &&
    nome &&
    (c.pagina ? soFacebook : achado.site || achado.instagram || achado.facebook)
  ) {
    const outra = await buscarDoLocal('endereço')
    camadas.push('serper-endereco')
    if (outra.endereco) {
      endereco = outra.endereco
      provaUrl = outra.enderecoUrl
      enderecoTrecho = outra.trechos.find((t) => t.url === provaUrl)?.texto ?? ''
    }
    posts.push(...outra.posts.filter((p) => !posts.some((q) => q.url === p.url)))
    trechos.push(...outra.trechos.filter((t) => !trechos.some((q) => q.url === t.url)))
    if (esportes.length === 0) esportes = outra.esportes
    outra.foraDoCatalogo.forEach((e) => foraDoCatalogo.add(e))
    achado.instagram ||= outra.instagram
    achado.facebook ||= outra.facebook
    achado.site ||= outra.site
  }

  // O sinal: o post mais recente do próprio local dentro da janela; senão, o mais recente,
  // que o juiz confere. A data do site só entra se for mais nova.
  //
  // Achado o endereço, faltou algo e há rede social: o mantenedor confere à mão, pelo link.
  // Sem endereço em página do próprio local, fica `endereco-nao-confirmado`, sem conferência
  // (decisão de 19/09/2026: quase sempre o endereço só está em agregador, ou não há sede).
  // O endereço que só veio da rede social tem de ser o do CNPJ: bio antiga ou de outra unidade
  // muda o pino. Local só com esporte fora do catálogo não entra em arquivo: nem conferência
  // à mão, nem juiz.
  const avaliar = () => {
    posts.sort((a, b) => b.data.localeCompare(a.data))
    const post = posts.find((p) => p.proprio && dentroDaJanela(p.data, desde)) ?? posts[0]
    const doSite = Boolean(siteData && siteData > (post?.data ?? ''))
    // Regra 1 (19/09/2026): academia de CNAE 9313100, sem ambiguidade, é musculação.
    const porAcademia =
      esportes.length === 0 &&
      musculacaoPorAcademia(c.cnae_principal, [
        nome,
        c.nome_fantasia ?? '',
        ...trechos.map((t) => t.texto),
      ])
    const soForaDoCatalogo = !porAcademia && esportes.length === 0 && foraDoCatalogo.size > 0
    const rede = soForaDoCatalogo ? '' : achado.instagram || achado.facebook
    const daRede = /(^|\.)(instagram|facebook)\.com/.test(provaUrl)
    // Regra 2 (19/09/2026): o endereço do perfil, outro que o do CNPJ, vale se tiver ponto no
    // CNEFE da cidade; a coordenada sai dele.
    // Sem CNPJ, nada garante a cidade: o endereço da prova, de onde vier, tem de ter ponto no
    // CNEFE dela.
    const outroEndereco =
      (daRede || !c.endereco) && Boolean(endereco) && !mesmoEndereco(endereco, c.endereco)
    const coordenada = outroEndereco ? coordenadaDoTexto(CNEFE, endereco) : null
    const data = doSite ? siteData : (post?.data ?? '')
    const faltam = [
      !data && 'data',
      esportes.length === 0 && !porAcademia && 'modalidade',
      outroEndereco &&
        !coordenada &&
        (c.endereco ? 'endereço igual ao do CNPJ' : 'endereço com ponto no CNEFE'),
    ]
      .filter(Boolean)
      .join(', ')
    return {
      data,
      porAcademia,
      coordenada,
      sinalUrl: doSite ? achado.site : (post?.url ?? ''),
      soForaDoCatalogo,
      rede,
      faltam,
      pendente: Boolean(endereco && (rede || c.pagina) && faltam),
    }
  }
  let avaliado = avaliar()

  // Camada 4: quem iria à conferência manual e tem Instagram: a Apify lê o perfil (bio,
  // categoria e legendas dos posts do dono). O endereço do perfil só substitui o achado se for
  // o do CNPJ; a regra do endereço não muda.
  // Sem CNPJ, o perfil também é lido quando falta o endereço: é a única prova que há.
  if ((avaliado.pendente || (c.pagina && !endereco)) && achado.instagram && CHAVE_APIFY) {
    const usuario = /instagram\.com\/([\w.]+)/.exec(achado.instagram)?.[1] ?? ''
    const perfil = usuario
      ? await perfilDoInstagram(usuario, CHAVE_APIFY, join(CACHE, 'apify', 'perfis'))
      : null
    camadas.push('apify')
    if (perfil && !perfil.private) {
      const lido = lerPerfil(perfil, c.endereco)
      trechos.push(...lido.trechos.filter((t) => !trechos.some((q) => q.url === t.url)))
      posts.push(...lido.posts.filter((p) => !posts.some((q) => q.url === p.url)))
      if (esportes.length === 0) esportes = lido.esportes
      lido.foraDoCatalogo.forEach((e) => foraDoCatalogo.add(e))
      const doCnpj = lido.endereco && mesmoEndereco(lido.endereco, c.endereco)
      if (!endereco || (doCnpj && !mesmoEndereco(endereco, c.endereco))) {
        endereco = lido.endereco || endereco
        provaUrl = lido.enderecoUrl || provaUrl
        enderecoTrecho = lido.trechos.find((t) => t.url === provaUrl)?.texto ?? enderecoTrecho
      }
      avaliado = avaliar()
    }
  }
  const { data, porAcademia, coordenada, sinalUrl, soForaDoCatalogo, rede, faltam, pendente } =
    avaliado
  if (porAcademia) esportes = ['musculacao']

  const resultado: Resultado = conferir(
    {
      classificacao: pendente
        ? 'pendente-manual'
        : !achado.site && !achado.instagram && !achado.facebook
          ? 'nao-encontrado'
          : !endereco
            ? 'endereco-nao-confirmado'
            : !data
              ? 'sem-evidencia-recente'
              : 'aberto',
      esportes,
      fora_do_catalogo: [...foraDoCatalogo],
      prova_url: provaUrl || achado.site || achado.instagram || achado.facebook,
      endereco_prova: endereco,
      sinal_url: sinalUrl,
      sinal_ativo: '',
      sinal_ativo_data: data,
      observacao: pendente
        ? `Falta ${faltam}: conferir à mão em ${rede || c.pagina}`
        : soForaDoCatalogo
          ? 'Só esporte fora do catálogo: não entra em arquivo, sem juiz.'
          : '',
    },
    desde,
    hoje,
  )

  const registro: Registro = {
    cnpj: c.cnpj,
    nome,
    mesmo_local: mesmoLocal,
    ...resultado,
    camadas,
    custo_usd: 0,
    tokens: ZERO,
    conferido_em: hoje,
    ...(coordenada && { coordenada }),
  }
  if (resultado.classificacao !== 'aberto' || soForaDoCatalogo) return { registro }
  const corta = (t: Trecho) => ({ url: t.url, texto: t.texto.slice(0, 300) })
  const sinal = posts.find((p) => p.url === sinalUrl)
  return {
    registro,
    evidencia: {
      cnpj: c.cnpj,
      nome,
      endereco_cnpj: c.endereco ? `${c.endereco}, ${c.bairro}` : 'sem CNPJ',
      endereco: { achado: endereco, ...corta({ url: provaUrl, texto: enderecoTrecho }) },
      sinal: {
        data,
        autor_conferido: sinal?.proprio ?? false,
        ...corta({ url: sinalUrl, texto: sinal?.texto ?? siteTrecho }),
      },
      esportes,
      musculacao_por_regra: porAcademia,
      trechos: trechos.slice(0, 8).map(corta),
    },
  }
}

/**
 * Fase 2: o Sonnet julga os `aberto` em lotes, sem ferramentas. O custo do lote se divide
 * entre os candidatos; lote que não volta inteiro é julgado um a um.
 */
async function julgarLote(lote: { registro: Registro; evidencia: Evidencia }[]): Promise<void> {
  const r = await sessao(
    pedidoDoJuiz(
      prompt('julgar'),
      cidade,
      lote.map((x) => x.evidencia),
    ),
  )
  const julgamentos = lerJulgamento(r.texto)
  const inteiro =
    julgamentos?.length === lote.length &&
    lote.every((x, i) => julgamentos[i]!.cnpj === x.registro.cnpj)
  if (!inteiro && lote.length > 1) {
    for (const x of lote) await julgarLote([x])
    return
  }
  const parte = (n: number) => n / lote.length
  lote.forEach((x, i) => {
    const julgado = julgar(x.registro, inteiro ? julgamentos![i] : undefined, x.evidencia)
    Object.assign(x.registro, conferir(julgado, desde, hoje), {
      evidencia: x.evidencia,
      camadas: [...x.registro.camadas, 'juiz'],
      custo_usd: Math.round((x.registro.custo_usd + parte(r.custo)) * 1000) / 1000,
      tokens: somar(x.registro.tokens, {
        entrada: parte(r.tokens.entrada),
        cache_escrita: parte(r.tokens.cache_escrita),
        cache_leitura: parte(r.tokens.cache_leitura),
        saida: parte(r.tokens.saida),
      }),
    })
  })
}

const candidatos = (JSON.parse(readFileSync(arquivo, 'utf8')) as Candidato[]).filter(
  (c) => !c.descarte,
)
const grupos = new Map<string, Candidato[]>()
for (const c of candidatos) {
  // Sem endereço (busca direta, sem CNPJ), cada candidato é um local.
  const chave = c.endereco ? `${c.cep}|${normalizar(c.endereco)}` : c.cnpj
  grupos.set(chave, [...(grupos.get(chave) ?? []), c])
}
// Um grupo já checado por qualquer um dos seus CNPJs não volta à fila.
const fila = [...grupos.values()].filter((grupo) => !grupo.some((c) => feitos[c.cnpj]))

console.error(
  `${cidade}: ${candidatos.length} candidatos em ${grupos.size} locais; ${fila.length} a checar, ${paralelo} por vez.`,
)

let feitosAgora = 0
const salvar = (registro: Registro) => {
  feitos[registro.cnpj] = registro
  writeFileSync(saida, `${JSON.stringify(feitos, null, 1)}\n`)
  const total = Math.round(Object.values(registro.tokens).reduce((a, b) => a + b, 0))
  console.error(
    `  ${++feitosAgora}. ${registro.nome || registro.cnpj}: ${registro.classificacao} [${registro.camadas.join(' > ')}] ${total} tokens, US$ ${registro.custo_usd}`,
  )
}
const aJulgar: { registro: Registro; evidencia: Evidencia }[] = []
async function trabalhador() {
  for (let grupo = fila.shift(); grupo; grupo = fila.shift()) {
    const [primeiro, ...outros] = grupo
    let checado: Checado
    try {
      checado = await checar(
        primeiro!,
        outros.map((o) => o.cnpj),
      )
    } catch (erro) {
      // Não grava: o candidato volta na próxima rodada.
      console.error(`  ! ${primeiro!.cnpj}: ${(erro as Error).message}`)
      continue
    }
    const { registro, evidencia } = checado
    if (evidencia) aJulgar.push({ registro, evidencia })
    else salvar(registro)
  }
}
await Promise.all(Array.from({ length: paralelo }, trabalhador))

const LOTE = 5
const lotes = Array.from({ length: Math.ceil(aJulgar.length / LOTE) }, (_, i) =>
  aJulgar.slice(i * LOTE, (i + 1) * LOTE),
)
console.error(`Ao juiz: ${aJulgar.length} aberto em ${lotes.length} lote(s).`)
async function juiz() {
  for (let lote = lotes.shift(); lote; lote = lotes.shift()) {
    await julgarLote(lote)
    lote.forEach((x) => salvar(x.registro))
  }
}
await Promise.all(Array.from({ length: paralelo }, juiz))
console.error(`Buscas no Serper nesta rodada: ${buscasFeitas}.`)

const todos = Object.values(feitos)
const custo = todos.reduce((soma, r) => soma + r.custo_usd, 0)
const tokens = todos.reduce((soma, r) => somar(soma, r.tokens ?? ZERO), ZERO)
const porClasse = todos.reduce<Record<string, number>>((conta, r) => {
  conta[r.classificacao] = (conta[r.classificacao] ?? 0) + 1
  return conta
}, {})
const total = tokens.entrada + tokens.cache_escrita + tokens.cache_leitura + tokens.saida
console.error(
  [
    `Pronto: ${JSON.stringify(porClasse)}; US$ ${custo.toFixed(2)} em ${saida}.`,
    `Tokens: ${total} no total — entrada ${tokens.entrada}, cache escrito ${tokens.cache_escrita}, cache lido ${tokens.cache_leitura}, saída ${tokens.saida}.`,
  ].join('\n'),
)
