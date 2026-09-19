/**
 * Checa na web os candidatos de uma cidade (issue #37), em camadas: cada candidato sobe só
 * até onde precisa, e o modelo só entra onde script não resolve.
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json> [--paralelo 5] [--saida <arquivo>]
 *
 * 1. Uma busca no Serper (script, zero token): o resultado lido por código dá o site, o
 *    Instagram, os posts do próprio local com a data tirada do código do post, e às vezes o
 *    endereço e a modalidade. Sem nome fantasia, o nome vem da razão social (BrasilAPI).
 * 2. O site, lido por código.
 * 3. O Instagram, lido pelo Haiku (1 página), só se ainda faltar endereço, data ou
 *    modalidade. Se não abrir, o candidato fica `pendente-manual`, com o link.
 * 4. Conferência por código (`verificacao.ts`); o `aberto` vai ao Sonnet, que abre a prova,
 *    e é conferido de novo.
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

import { CIDADES, normalizar, type Candidato, type PastaDaCidade } from './candidatos'
import {
  conferir,
  dataDoSinal,
  dozeMesesAntes,
  extrairDoSite,
  lerJson,
  lerResposta,
  modalidadesEm,
  lerBusca,
  montarPedido,
  type Resultado,
  type ResultadoDeBusca,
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
}

const saida =
  opcao('--saida') ?? join(homedir(), '.cache', 'sportify-locais', `verificacao-${pasta}.json`)
const feitos: Record<string, Registro> = existsSync(saida)
  ? (JSON.parse(readFileSync(saida, 'utf8')) as Record<string, Registro>)
  : {}

/**
 * Uma sessão sem tela, sem nada do projeto carregado e só com as ferramentas pedidas. O Haiku
 * roda sem pensamento (`MAX_THINKING_TOKENS=0`): no teste, o pensamento era a maior parte
 * da saída, que é o token mais caro.
 */
function sessao(
  modelo: 'haiku' | 'sonnet',
  pedido: string,
  ferramentas: string[],
): Promise<{ texto: string; custo: number; tokens: Tokens }> {
  return new Promise((resolve) => {
    const filho = spawn(
      'claude',
      [
        '-p',
        pedido,
        '--model',
        modelo,
        '--effort',
        'low',
        '--tools',
        ...ferramentas,
        '--allowedTools',
        ...ferramentas,
        '--strict-mcp-config',
        '--disable-slash-commands',
        '--no-session-persistence',
        '--setting-sources',
        'user',
        '--max-budget-usd',
        '0.5',
        '--system-prompt',
        'Você pesquisa estabelecimentos esportivos na web e responde só JSON.',
        '--output-format',
        'json',
      ],
      {
        cwd: tmpdir(),
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 10 * 60 * 1000,
        env: modelo === 'haiku' ? { ...process.env, MAX_THINKING_TOKENS: '0' } : process.env,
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

const texto = (valor: unknown) => (typeof valor === 'string' ? valor.trim() : '')
const CACHE = dirname(saida)

/** A chave do Serper: `SERPER_API_KEY`, ou o arquivo `~/.serper-chave` (umask 077). */
const CHAVE_SERPER =
  process.env.SERPER_API_KEY ?? readFileSync(join(homedir(), '.serper-chave'), 'utf8').trim()
let buscasFeitas = 0

/**
 * Uma busca no Serper, por script: zero token de modelo. O resultado só serve para achar as
 * páginas do próprio local; o que vai para o arquivo é a URL da página do local.
 */
async function buscar(q: string): Promise<ResultadoDeBusca[]> {
  buscasFeitas++
  const resposta = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': CHAVE_SERPER, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, gl: 'br', hl: 'pt-br', num: 10 }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!resposta.ok) throw new Error(`Serper respondeu ${resposta.status}`)
  return ((await resposta.json()) as { organic?: ResultadoDeBusca[] }).organic ?? []
}

/** Sem nome fantasia, o nome de busca é a razão social, da BrasilAPI (com cache). */
async function nomeDeBusca(c: Candidato): Promise<string> {
  if (c.nome_fantasia) return c.nome_fantasia
  const arquivo = join(CACHE, 'brasilapi', `${c.cnpj}.json`)
  if (!existsSync(arquivo)) {
    const resposta = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${c.cnpj}`, {
      signal: AbortSignal.timeout(30_000),
    })
    if (!resposta.ok) return ''
    mkdirSync(dirname(arquivo), { recursive: true })
    writeFileSync(arquivo, await resposta.text())
  }
  const dados = JSON.parse(readFileSync(arquivo, 'utf8')) as { razao_social?: string }
  return dados.razao_social ?? ''
}

async function checar(c: Candidato, mesmoLocal: string[]): Promise<Registro> {
  let custo = 0
  let tokens = ZERO
  const camadas: string[] = []
  const pedir = async (
    camada: string,
    modelo: 'haiku' | 'sonnet',
    nomeDoPrompt: string,
    ferramentas: string[],
    extra: Record<string, string>,
  ) => {
    const r = await sessao(
      modelo,
      montarPedido(prompt(nomeDoPrompt), c, cidade, desde, extra),
      ferramentas,
    )
    custo += r.custo
    tokens = somar(tokens, r.tokens)
    camadas.push(camada)
    return r.texto
  }

  // Camada 1: uma busca no Serper, lida por código.
  const nome = await nomeDeBusca(c)
  const achado = lerBusca(nome ? await buscar(`${nome} ${cidade} ES instagram`) : [], nome)
  camadas.push('serper')
  let { endereco, esportes } = achado
  let provaUrl = achado.enderecoUrl
  const ultimoPost = achado.posts[0]
  let data = ultimoPost?.data ?? ''
  let sinalUrl = ultimoPost?.url ?? ''

  // Camada 2: o site, por código.
  if (achado.site) {
    const doSite = extrairDoSite(await baixarSite(achado.site))
    camadas.push('site')
    if (!endereco && doSite.endereco) {
      endereco = doSite.endereco
      provaUrl = achado.site
    }
    if (dataDoSinal(doSite.data) && doSite.data > data) {
      data = doSite.data
      sinalUrl = achado.site
    }
    if (esportes.length === 0) esportes = doSite.esportes
  }

  // Camada 3: o Haiku lê o Instagram, só se ainda faltar endereço, data ou modalidade.
  let pendente = false
  if (achado.instagram && (!endereco || !data || esportes.length === 0)) {
    const lido = lerJson(
      await pedir('instagram', 'haiku', 'extrair-instagram', ['WebFetch'], {
        url: achado.instagram,
        nome,
      }),
    )
    const vazio =
      !lido ||
      lido.abriu === false ||
      (!texto(lido.endereco) && !texto(lido.data) && !(lido.modalidades as unknown[])?.length)
    if (vazio) pendente = true
    else {
      if (!endereco && texto(lido.endereco)) {
        endereco = texto(lido.endereco)
        provaUrl = achado.instagram
      }
      if (!data && dataDoSinal(texto(lido.data))) {
        data = texto(lido.data)
        sinalUrl = achado.instagram
      }
      if (esportes.length === 0 && Array.isArray(lido.modalidades)) {
        esportes = modalidadesEm(lido.modalidades.join(' '))
      }
    }
  }

  let resultado: Resultado = conferir(
    {
      classificacao: pendente
        ? 'pendente-manual'
        : !achado.site && !achado.instagram
          ? 'nao-encontrado'
          : !endereco
            ? 'endereco-nao-confirmado'
            : !data
              ? 'sem-evidencia-recente'
              : 'aberto',
      esportes,
      fora_do_catalogo: [],
      prova_url: provaUrl || achado.site || achado.instagram,
      endereco_prova: endereco,
      sinal_url: sinalUrl,
      sinal_ativo: '',
      sinal_ativo_data: data,
      observacao: pendente ? `Instagram não abriu: conferir à mão em ${achado.instagram}` : '',
    },
    desde,
    hoje,
  )

  // Camada 4: segunda opinião do Sonnet, só no `aberto`.
  if (resultado.classificacao === 'aberto') {
    const resposta = await pedir('sonnet', 'sonnet', 'confirmar', ['WebSearch', 'WebFetch'], {
      anterior: JSON.stringify(resultado),
      nome,
    })
    resultado = conferir(
      lerResposta(resposta) ?? { ...resultado, classificacao: 'pendente-manual' },
      desde,
      hoje,
    )
  }

  return {
    cnpj: c.cnpj,
    nome,
    mesmo_local: mesmoLocal,
    ...resultado,
    camadas,
    custo_usd: Math.round(custo * 1000) / 1000,
    tokens,
    conferido_em: hoje,
  }
}

const candidatos = (JSON.parse(readFileSync(arquivo, 'utf8')) as Candidato[]).filter(
  (c) => !c.descarte,
)
const grupos = new Map<string, Candidato[]>()
for (const c of candidatos) {
  const chave = `${c.cep}|${normalizar(c.endereco)}`
  grupos.set(chave, [...(grupos.get(chave) ?? []), c])
}
// Um grupo já checado por qualquer um dos seus CNPJs não volta à fila.
const fila = [...grupos.values()].filter((grupo) => !grupo.some((c) => feitos[c.cnpj]))

console.error(
  `${cidade}: ${candidatos.length} candidatos em ${grupos.size} locais; ${fila.length} a checar, ${paralelo} por vez.`,
)

let feitosAgora = 0
async function trabalhador() {
  for (let grupo = fila.shift(); grupo; grupo = fila.shift()) {
    const [primeiro, ...outros] = grupo
    const registro = await checar(
      primeiro!,
      outros.map((o) => o.cnpj),
    )
    feitos[registro.cnpj] = registro
    writeFileSync(saida, `${JSON.stringify(feitos, null, 1)}\n`)
    const total = Object.values(registro.tokens).reduce((a, b) => a + b, 0)
    console.error(
      `  ${++feitosAgora}. ${registro.nome || registro.cnpj}: ${registro.classificacao} [${registro.camadas.join(' > ')}] ${total} tokens, US$ ${registro.custo_usd}`,
    )
  }
}
await Promise.all(Array.from({ length: paralelo }, trabalhador))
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
