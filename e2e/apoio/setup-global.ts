import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { ARQUIVO_DE_CHAVES, type Chaves } from './chaves'

/**
 * O que torna a suíte determinística.
 *
 * Roda **uma vez**, antes do servidor e dos testes: confere que o Supabase local está
 * de pé, recria o banco do zero e guarda as chaves para os workers. Sem o reset, um
 * teste que grava histórico passa na primeira execução e falha na segunda, quando as
 * tentativas anteriores ainda estão lá — o tipo de vermelho que ninguém reproduz.
 *
 * `E2E_SKIP_DB_RESET=1` pula o reset para quem está iterando num teste só.
 */
export default async function globalSetup(): Promise<void> {
  const status = statusDoSupabase()

  if (!process.env.E2E_SKIP_DB_RESET) {
    console.log('[e2e] recriando o banco local…')
    supabase('db reset')
    // A tela de locais só existe com locais: o reset esvazia `sport_locations`, e sem esta
    // carga o teste dela mediria a tela vazia. É também o único lugar onde a carga roda no CI.
    console.log('[e2e] carregando os locais de data/locais…')
    execSync('npm run db:locais', { stdio: 'inherit' })
  }

  await esperarOAuth(exigir(status, 'API_URL'))

  const chaves: Chaves = {
    url: exigir(status, 'API_URL'),
    anon: exigir(status, 'ANON_KEY'),
    serviceRole: exigir(status, 'SERVICE_ROLE_KEY'),
    mailpit: exigir(status, 'MAILPIT_URL'),
  }

  mkdirSync(dirname(ARQUIVO_DE_CHAVES), { recursive: true })
  writeFileSync(ARQUIVO_DE_CHAVES, JSON.stringify(chaves, null, 2))
}

/**
 * Espera o servidor de auth voltar a servir.
 *
 * O `db reset` **reinicia os containers**, e a CLI devolve o controle assim que o
 * comando termina — não quando o GoTrue volta a responder. Nesse intervalo o Kong
 * devolve 502, e a primeira fixture que tenta criar usuário morre com
 * `não consegui criar o usuário: {}`: um objeto de erro vazio, que não diz nada sobre
 * a causa e parece defeito do produto.
 *
 * Normalmente a janela fecha sozinha porque o `npm run build` do `webServer` demora
 * mais que o boot. Ela abre quando o build está quentinho — execuções seguidas — e o
 * sintoma é uma suíte quase inteira vermelha, de vez em quando. Foi assim que apareceu.
 *
 * Esperar por prontidão antes de começar é a correção certa mesmo que a causa fosse
 * outra: um teste não deve ser o primeiro a descobrir que a dependência subiu.
 */
async function esperarOAuth(apiUrl: string, limiteMs = 90_000): Promise<void> {
  const fim = Date.now() + limiteMs
  let ultimo = 'sem resposta'

  for (;;) {
    try {
      const resposta = await fetch(`${apiUrl}/auth/v1/health`)
      if (resposta.ok) return
      ultimo = `HTTP ${resposta.status}`
    } catch (erro) {
      ultimo = erro instanceof Error ? erro.message : String(erro)
    }

    if (Date.now() > fim) {
      throw new Error(
        `[e2e] o servidor de auth não respondeu em ${limiteMs}ms (último: ${ultimo}). ` +
          'Os containers do Supabase podem estar reiniciando — `npm run db:start` e tente de novo.',
      )
    }

    await new Promise((resolve) => setTimeout(resolve, 500))
  }
}

type Status = {
  API_URL?: string
  ANON_KEY?: string
  SERVICE_ROLE_KEY?: string
  MAILPIT_URL?: string
}

function exigir(status: Status, campo: keyof Status): string {
  const valor = status[campo]
  if (!valor) throw new Error(`[e2e] o \`supabase status\` não trouxe \`${campo}\`.`)
  return valor
}

function statusDoSupabase(): Status {
  let bruto: string

  try {
    bruto = supabase('status -o json')
  } catch {
    throw new Error(
      '[e2e] o Supabase local não respondeu. Suba o Docker Desktop e rode `npm run db:start`.',
    )
  }

  // O `-o json` imprime o objeto indentado, em várias linhas, e a CLI ainda antecede
  // tudo com avisos de versão nova e de serviços parados. Recortar da primeira `{` até
  // a última `}` atravessa os dois casos; procurar "a linha que abre com {" acharia só
  // a chave de abertura.
  const inicio = bruto.indexOf('{')
  const fim = bruto.lastIndexOf('}')

  if (inicio === -1 || fim <= inicio) {
    throw new Error(`[e2e] não achei JSON na saída do \`supabase status\`:\n${bruto}`)
  }

  return JSON.parse(bruto.slice(inicio, fim + 1)) as Status
}

/**
 * Comando em string, e não `execFileSync` com `shell: true`: no Windows o `npx` é um
 * `.cmd` e não roda sem shell, e passar argumentos separados junto com `shell: true`
 * dispara o DEP0190 do Node. O que entra aqui são constantes deste arquivo, nunca
 * entrada de fora.
 */
function supabase(comando: string): string {
  return execSync(`npx --no-install supabase ${comando}`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}
