/**
 * Checa na web os candidatos de uma cidade (issue #37), com uma sessão nova do Claude Code
 * por candidato — cada uma com o próprio limite de buscas —, várias ao mesmo tempo:
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/verificar.ts -- <cidade> <candidatos.json> [--paralelo 5]
 *
 * 1. Haiku em todos (barato; ~US$ 0,09 por candidato no teste de 18/09/2026).
 * 2. Conferência por código (`verificacao.ts`), que rebaixa o `aberto` sem prova que preste.
 * 3. Sonnet só nos `aberto` que sobraram, abrindo a prova; e a conferência de novo.
 *
 * Candidatos com `descarte` não são checados. Os que dividem CEP e endereço são o mesmo local
 * (troca de dono, filial nova) e são checados uma vez: o resultado vale para o grupo. O
 * resultado vai para `~/.cache/sportify-locais/verificacao-<cidade>.json` a cada candidato, e
 * o que já está lá não é refeito — rodar de novo continua de onde parou.
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { CIDADES, normalizar, type Candidato, type PastaDaCidade } from './candidatos'
import { conferir, dozeMesesAntes, lerResposta, montarPedido, type Resultado } from './verificacao'

const AQUI = dirname(fileURLToPath(import.meta.url))
const CACHE = join(homedir(), '.cache', 'sportify-locais')

const args = process.argv.slice(2).filter((a) => a !== '--')
const iParalelo = args.indexOf('--paralelo')
const paralelo = iParalelo >= 0 ? Number(args[iParalelo + 1]) : 5
const [pasta, arquivo] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--paralelo')

if (!pasta || !(pasta in CIDADES) || !arquivo || !existsSync(arquivo)) {
  console.error('Uso: verificar.ts <cidade> <candidatos.json> [--paralelo 5]')
  process.exit(2)
}
const cidade = CIDADES[pasta as PastaDaCidade].nome
const hoje = new Date().toISOString().slice(0, 10)
const desde = dozeMesesAntes(hoje)
const modeloVerificar = readFileSync(join(AQUI, 'prompts', 'verificar.md'), 'utf8')
const modeloConfirmar = readFileSync(join(AQUI, 'prompts', 'confirmar.md'), 'utf8')

type Registro = Resultado & {
  cnpj: string
  nome: string
  /** Outros CNPJs no mesmo endereço, que herdam este resultado. */
  mesmo_local: string[]
  etapa: 'haiku' | 'sonnet'
  custo_usd: number
  conferido_em: string
}

const saida = join(CACHE, `verificacao-${pasta}.json`)
const feitos: Record<string, Registro> = existsSync(saida)
  ? (JSON.parse(readFileSync(saida, 'utf8')) as Record<string, Registro>)
  : {}

/** Uma sessão sem tela, só com busca e leitura de página, e sem nada do projeto carregado. */
function sessao(
  modelo: 'haiku' | 'sonnet',
  pedido: string,
): Promise<{ texto: string; custo: number }> {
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
        'WebSearch',
        'WebFetch',
        '--allowedTools',
        'WebSearch',
        'WebFetch',
        '--strict-mcp-config',
        '--disable-slash-commands',
        '--no-session-persistence',
        '--setting-sources',
        'user',
        '--max-budget-usd',
        '0.5',
        '--system-prompt',
        'Você verifica estabelecimentos esportivos na web e responde só JSON.',
        '--output-format',
        'json',
      ],
      { cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], timeout: 10 * 60 * 1000 },
    )
    let saidaFilho = ''
    filho.stdout.on('data', (parte: Buffer) => (saidaFilho += parte.toString()))
    filho.on('close', () => {
      try {
        const r = JSON.parse(saidaFilho) as { result?: string; total_cost_usd?: number }
        resolve({ texto: r.result ?? '', custo: r.total_cost_usd ?? 0 })
      } catch {
        resolve({ texto: saidaFilho, custo: 0 })
      }
    })
  })
}

const falhou = (texto: string): Resultado => ({
  classificacao: 'nao-encontrado',
  esportes: [],
  fora_do_catalogo: [],
  prova_url: '',
  endereco_prova: '',
  sinal_url: '',
  sinal_ativo: '',
  sinal_ativo_data: '',
  observacao: `[resposta ilegível] ${texto.slice(0, 120)}`,
})

async function checar(c: Candidato, mesmoLocal: string[]): Promise<Registro> {
  const primeira = await sessao('haiku', montarPedido(modeloVerificar, c, cidade, desde))
  let resultado = conferir(lerResposta(primeira.texto) ?? falhou(primeira.texto), desde, hoje)
  let custo = primeira.custo
  let etapa: Registro['etapa'] = 'haiku'

  if (resultado.classificacao === 'aberto') {
    const pedido = montarPedido(modeloConfirmar, c, cidade, desde).replace(
      '{anterior}',
      JSON.stringify(resultado),
    )
    const segunda = await sessao('sonnet', pedido)
    resultado = conferir(lerResposta(segunda.texto) ?? falhou(segunda.texto), desde, hoje)
    custo += segunda.custo
    etapa = 'sonnet'
  }

  return {
    cnpj: c.cnpj,
    nome: c.nome_fantasia ?? '',
    mesmo_local: mesmoLocal,
    ...resultado,
    etapa,
    custo_usd: Math.round(custo * 1000) / 1000,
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
    console.error(
      `  ${++feitosAgora}. ${registro.nome || registro.cnpj}: ${registro.classificacao} (US$ ${registro.custo_usd})`,
    )
  }
}
await Promise.all(Array.from({ length: paralelo }, trabalhador))

const todos = Object.values(feitos)
const custo = todos.reduce((soma, r) => soma + r.custo_usd, 0)
const porClasse = todos.reduce<Record<string, number>>((conta, r) => {
  conta[r.classificacao] = (conta[r.classificacao] ?? 0) + 1
  return conta
}, {})
console.error(
  `Pronto: ${JSON.stringify(porClasse)}; US$ ${custo.toFixed(2)} no cache de ${cidade}.`,
)
