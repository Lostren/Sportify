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
export default function globalSetup(): void {
  const status = statusDoSupabase()

  if (!process.env.E2E_SKIP_DB_RESET) {
    console.log('[e2e] recriando o banco local…')
    supabase('db reset')
  }

  const chaves: Chaves = {
    url: exigir(status, 'API_URL'),
    anon: exigir(status, 'ANON_KEY'),
    serviceRole: exigir(status, 'SERVICE_ROLE_KEY'),
    mailpit: exigir(status, 'MAILPIT_URL'),
  }

  mkdirSync(dirname(ARQUIVO_DE_CHAVES), { recursive: true })
  writeFileSync(ARQUIVO_DE_CHAVES, JSON.stringify(chaves, null, 2))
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
