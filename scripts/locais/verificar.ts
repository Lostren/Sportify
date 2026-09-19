/**
 * Checa na web os candidatos de uma cidade (issue #37), em camadas: cada candidato sobe só
 * até onde precisa, e as camadas de modelo são sessões novas do Claude Code (`claude -p`,
 * cada uma com o próprio limite de buscas), várias ao mesmo tempo.
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json> [--paralelo 5] [--saida <arquivo>]
 *
 * As camadas de busca (1, a busca do Instagram e 4) vão em lotes de 5 candidatos por chamada:
 * a base de cada chamada é paga uma vez para o lote.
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
  lerLista,
  montarPedido,
  montarPedidoLote,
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
const TAMANHO_DO_LOTE = 5

/** O que se sabe de um candidato enquanto ele sobe pelas camadas. */
type Andamento = {
  c: Candidato
  mesmoLocal: string[]
  camadas: string[]
  custo: number
  tokens: Tokens
  site: string
  instagram: string
  endereco: string
  data: string
  esportes: string[]
  provaUrl: string
  sinalUrl: string
  pendente: boolean
}

const falta = (a: Andamento) => !a.endereco || !a.data || a.esportes.length === 0

/** Uma chamada para o lote todo; os tokens e o custo são divididos por igual. */
async function pedirLote(camada: string, nomeDoPrompt: string, lote: Andamento[]) {
  const r = await sessao(
    'haiku',
    montarPedidoLote(
      prompt(nomeDoPrompt),
      lote.map((a) => a.c),
      cidade,
      desde,
    ),
    ['WebSearch'],
  )
  const parte = (n: number) => n / lote.length
  for (const a of lote) {
    a.camadas.push(camada)
    a.custo += parte(r.custo)
    a.tokens = somar(a.tokens, {
      entrada: parte(r.tokens.entrada),
      cache_escrita: parte(r.tokens.cache_escrita),
      cache_leitura: parte(r.tokens.cache_leitura),
      saida: parte(r.tokens.saida),
    })
  }
  return lerLista(r.texto, lote.length)
}

/** Uma chamada só deste candidato (leitura do Instagram, Sonnet). */
async function pedirUm(
  a: Andamento,
  camada: string,
  modelo: 'haiku' | 'sonnet',
  nomeDoPrompt: string,
  ferramentas: string[],
  extra: Record<string, string>,
) {
  const r = await sessao(
    modelo,
    montarPedido(prompt(nomeDoPrompt), a.c, cidade, desde, extra),
    ferramentas,
  )
  a.camadas.push(camada)
  a.custo += r.custo
  a.tokens = somar(a.tokens, r.tokens)
  return r.texto
}

async function lerInstagram(a: Andamento) {
  const lido = lerJson(
    await pedirUm(a, 'instagram', 'haiku', 'extrair-instagram', ['WebFetch'], { url: a.instagram }),
  )
  const vazio =
    !lido ||
    lido.abriu === false ||
    (!texto(lido.endereco) && !texto(lido.data) && !(lido.modalidades as unknown[])?.length)
  if (vazio) {
    a.pendente = true
    return
  }
  if (!a.endereco && texto(lido.endereco)) {
    a.endereco = texto(lido.endereco)
    a.provaUrl = a.instagram
  }
  if (!a.data && dataDoSinal(texto(lido.data))) {
    a.data = texto(lido.data)
    a.sinalUrl = a.instagram
  }
  if (a.esportes.length === 0 && Array.isArray(lido.modalidades)) {
    a.esportes = modalidadesEm(lido.modalidades.join(' '))
  }
}

async function concluir(a: Andamento): Promise<Registro> {
  let resultado: Resultado = conferir(
    {
      classificacao: a.pendente
        ? 'pendente-manual'
        : !a.site && !a.instagram
          ? 'nao-encontrado'
          : !a.endereco
            ? 'endereco-nao-confirmado'
            : !a.data
              ? 'sem-evidencia-recente'
              : 'aberto',
      esportes: a.esportes,
      fora_do_catalogo: [],
      prova_url: a.provaUrl || a.site || a.instagram,
      endereco_prova: a.endereco,
      sinal_url: a.sinalUrl,
      sinal_ativo: '',
      sinal_ativo_data: a.data,
      observacao: a.pendente ? `Instagram não abriu: conferir à mão em ${a.instagram}` : '',
    },
    desde,
    hoje,
  )

  // Camada 5: segunda opinião do Sonnet, só no `aberto`.
  if (resultado.classificacao === 'aberto') {
    const resposta = await pedirUm(a, 'sonnet', 'sonnet', 'confirmar', ['WebSearch', 'WebFetch'], {
      anterior: JSON.stringify(resultado),
    })
    resultado = conferir(
      lerResposta(resposta) ?? { ...resultado, classificacao: 'pendente-manual' },
      desde,
      hoje,
    )
  }

  return {
    cnpj: a.c.cnpj,
    nome: a.c.nome_fantasia ?? '',
    mesmo_local: a.mesmoLocal,
    ...resultado,
    camadas: a.camadas,
    custo_usd: Math.round(a.custo * 1000) / 1000,
    tokens: {
      entrada: Math.round(a.tokens.entrada),
      cache_escrita: Math.round(a.tokens.cache_escrita),
      cache_leitura: Math.round(a.tokens.cache_leitura),
      saida: Math.round(a.tokens.saida),
    },
    conferido_em: hoje,
  }
}

async function checarLote(grupos: Candidato[][]): Promise<Registro[]> {
  const lote: Andamento[] = grupos.map(([c, ...outros]) => ({
    c: c!,
    mesmoLocal: outros.map((o) => o.cnpj),
    camadas: [],
    custo: 0,
    tokens: ZERO,
    site: '',
    instagram: '',
    endereco: '',
    data: '',
    esportes: [],
    provaUrl: '',
    sinalUrl: '',
    pendente: false,
  }))

  // Camada 1: os links, em lote.
  const links = await pedirLote('links', 'achar-links', lote)
  lote.forEach((a, i) => {
    a.site = texto(links[i]!.site)
    a.instagram = texto(links[i]!.instagram)
  })

  // Camada 2: o site, por código.
  await Promise.all(
    lote
      .filter((a) => a.site)
      .map(async (a) => {
        const doSite = extrairDoSite(await baixarSite(a.site))
        a.camadas.push('site')
        if (doSite.endereco) {
          a.endereco = doSite.endereco
          a.provaUrl = a.site
        }
        if (dataDoSinal(doSite.data)) {
          a.data = doSite.data
          a.sinalUrl = a.site
        }
        a.esportes = doSite.esportes
      }),
  )

  // Sem Instagram e ainda faltando algo: mais uma busca, em lote.
  const semInstagram = lote.filter((a) => !a.instagram && falta(a))
  if (semInstagram.length > 0) {
    const achados = await pedirLote('busca-instagram', 'achar-instagram', semInstagram)
    semInstagram.forEach((a, i) => (a.instagram = texto(achados[i]!.instagram)))
  }
  for (const a of lote) {
    if (a.instagram && !a.instagram.startsWith('http')) {
      a.instagram = `https://www.instagram.com/${a.instagram.replace(/^@/, '')}/`
    }
  }

  // Camada 3: o Instagram, pelo Haiku, um por um e só para o que falta.
  await Promise.all(lote.filter((a) => a.instagram && falta(a)).map(lerInstagram))

  // Camada 4: busca de data, em lote, para quem já tem endereço e não tem data.
  const semData = lote.filter((a) => !a.pendente && a.endereco && !a.data)
  if (semData.length > 0) {
    const datas = await pedirLote('busca-data', 'achar-data', semData)
    semData.forEach((a, i) => {
      if (dataDoSinal(texto(datas[i]!.data))) {
        a.data = texto(datas[i]!.data)
        a.sinalUrl = texto(datas[i]!.url)
      }
    })
  }

  return Promise.all(lote.map(concluir))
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
const pendentes = [...grupos.values()].filter((grupo) => !grupo.some((c) => feitos[c.cnpj]))
const lotes: Candidato[][][] = []
for (let i = 0; i < pendentes.length; i += TAMANHO_DO_LOTE) {
  lotes.push(pendentes.slice(i, i + TAMANHO_DO_LOTE))
}

console.error(
  `${cidade}: ${candidatos.length} candidatos em ${grupos.size} locais; ${pendentes.length} a checar, em ${lotes.length} lotes de até ${TAMANHO_DO_LOTE}, ${paralelo} lotes por vez.`,
)

let feitosAgora = 0
async function trabalhador() {
  for (let lote = lotes.shift(); lote; lote = lotes.shift()) {
    for (const registro of await checarLote(lote)) {
      feitos[registro.cnpj] = registro
      const total = Object.values(registro.tokens).reduce((a, b) => a + b, 0)
      console.error(
        `  ${++feitosAgora}. ${registro.nome || registro.cnpj}: ${registro.classificacao} [${registro.camadas.join(' > ')}] ${total} tokens, US$ ${registro.custo_usd}`,
      )
    }
    writeFileSync(saida, `${JSON.stringify(feitos, null, 1)}\n`)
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
