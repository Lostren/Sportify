import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export type Chaves = {
  url: string
  anon: string
  serviceRole: string
  mailpit: string
}

/**
 * Cada worker do Playwright é um processo próprio, então `process.env` gravado no
 * `globalSetup` não chega até eles. O arquivo é a ponte — e fica fora do Git, porque
 * é artefato de execução, não configuração.
 *
 * O caminho sai do `cwd`, não de `import.meta.url`: o Playwright transpila estes
 * arquivos para CommonJS enquanto o `package.json` não declarar `"type": "module"`, e
 * `import.meta` ali é erro de sintaxe. O `npm run e2e` roda sempre na raiz do pacote,
 * qualquer que seja o diretório do shell.
 */
export const ARQUIVO_DE_CHAVES = resolve(process.cwd(), '.playwright/chaves.json')

let memoria: Chaves | null = null

export function chaves(): Chaves {
  memoria ??= JSON.parse(readFileSync(ARQUIVO_DE_CHAVES, 'utf8')) as Chaves
  return memoria
}
