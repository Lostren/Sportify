/**
 * Checa na web os candidatos de uma cidade (issue #37), em camadas: cada candidato sobe só
 * até onde precisa, e as camadas de modelo são sessões novas do Claude Code (`claude -p`,
 * cada uma com o próprio limite de buscas), várias ao mesmo tempo.
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json> [--paralelo 5] [--saida <arquivo>]
 *
 * 1. Achar os links (Haiku, 1 busca, sem abrir página); sem Instagram, mais 1 busca por ele.
 * 2. Site lido por código: endereço, data e modalidades, sem modelo.
 * 3. Instagram lido pelo Haiku (1 página), só para o que o site não deu. Se não abrir, o
 *    candidato fica `pendente-manual`, com o link, para alguém conferir à mão.
 * 4. Sem data ainda: 1 busca por notícia ou post datado.
 * 5. Conferência por código (`verificacao.ts`); o `aberto` que sobra vai ao Sonnet, que abre
 *    a prova, e é conferido de novo.
 *
 * Medido em 18/09/2026, em dança: as camadas 1 a 4 gastam de 4 a 12 mil tokens por
 * candidato, contra 26 mil do fluxo de um Haiku só.
 *
 * Candidatos com `descarte` não são checados; os que dividem CEP e endereço são o mesmo local
 * e são checados uma vez. O resultado vai para `~/.cache/sportify-locais/verificacao-<cidade>.json`
 * (ou `--saida`) a cada candidato, e o que já está lá não é refeito.
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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
  montarPedido,
  type Resultado,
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

async function checar(c: Candidato, mesmoLocal: string[]): Promise<Registro> {
  let custo = 0
  let tokens = ZERO
  const camadas: string[] = []
  const pedir = async (
    camada: string,
    modelo: 'haiku' | 'sonnet',
    nomeDoPrompt: string,
    ferramentas: string[],
    extra: Record<string, string> = {},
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

  // Camada 1: os links.
  const links = lerJson(await pedir('links', 'haiku', 'achar-links', ['WebSearch'])) ?? {}
  const site = texto(links.site)
  let instagram = texto(links.instagram)

  const achado = { endereco: '', data: '', esportes: [] as string[] }
  let provaUrl = ''
  let sinalUrl = ''

  // Camada 2: o site, por código.
  if (site) {
    const doSite = extrairDoSite(await baixarSite(site))
    camadas.push('site')
    if (doSite.endereco) {
      achado.endereco = doSite.endereco
      provaUrl = site
    }
    if (dataDoSinal(doSite.data)) {
      achado.data = doSite.data
      sinalUrl = site
    }
    achado.esportes = doSite.esportes
  }

  const falta = () => !achado.endereco || !achado.data || achado.esportes.length === 0
  if (!instagram && falta()) {
    const busca = lerJson(await pedir('busca-instagram', 'haiku', 'achar-instagram', ['WebSearch']))
    instagram = texto(busca?.instagram)
  }
  if (instagram && !instagram.startsWith('http')) {
    instagram = `https://www.instagram.com/${instagram.replace(/^@/, '')}/`
  }

  // Camada 3: o Instagram, pelo Haiku, só para o que falta.
  let pendente = false
  if (instagram && falta()) {
    const lido = lerJson(
      await pedir('instagram', 'haiku', 'extrair-instagram', ['WebFetch'], { url: instagram }),
    )
    const vazio =
      !lido ||
      lido.abriu === false ||
      (!texto(lido.endereco) && !texto(lido.data) && !(lido.modalidades as unknown[])?.length)
    if (vazio) pendente = true
    else {
      if (!achado.endereco && texto(lido.endereco)) {
        achado.endereco = texto(lido.endereco)
        provaUrl = instagram
      }
      if (!achado.data && dataDoSinal(texto(lido.data))) {
        achado.data = texto(lido.data)
        sinalUrl = instagram
      }
      if (achado.esportes.length === 0 && Array.isArray(lido.modalidades)) {
        achado.esportes = modalidadesEm(lido.modalidades.join(' '))
      }
    }
  }

  // Camada 4: uma busca por data, se ainda falta e o resto já apareceu.
  if (!pendente && achado.endereco && !achado.data) {
    const busca = lerJson(await pedir('busca-data', 'haiku', 'achar-data', ['WebSearch']))
    if (busca && dataDoSinal(texto(busca.data))) {
      achado.data = texto(busca.data)
      sinalUrl = texto(busca.url)
    }
  }

  let resultado: Resultado = {
    classificacao: pendente
      ? 'pendente-manual'
      : !site && !instagram
        ? 'nao-encontrado'
        : !achado.endereco
          ? 'endereco-nao-confirmado'
          : !achado.data
            ? 'sem-evidencia-recente'
            : 'aberto',
    esportes: achado.esportes,
    fora_do_catalogo: [],
    prova_url: provaUrl || site || instagram,
    endereco_prova: achado.endereco,
    sinal_url: sinalUrl,
    sinal_ativo: '',
    sinal_ativo_data: achado.data,
    observacao: pendente ? `Instagram não abriu: conferir à mão em ${instagram}` : '',
  }
  resultado = conferir(resultado, desde, hoje)

  // Camada 5: segunda opinião do Sonnet, só no `aberto`.
  if (resultado.classificacao === 'aberto') {
    const resposta = await pedir('sonnet', 'sonnet', 'confirmar', ['WebSearch', 'WebFetch'], {
      anterior: JSON.stringify(resultado),
    })
    resultado = conferir(
      lerResposta(resposta) ?? { ...resultado, classificacao: 'pendente-manual' },
      desde,
      hoje,
    )
  }

  return {
    cnpj: c.cnpj,
    nome: c.nome_fantasia ?? '',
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
const fila = [...grupos.values()].filter(([primeiro]) => !feitos[primeiro!.cnpj])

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
