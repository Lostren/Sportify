/**
 * Escreve o Google Apps Script que monta o formulário da issue #34.
 *
 * Uso:
 *
 *   npx vite-node -c vitest.config.ts scripts/analise-formulario/gera-apps-script.ts -- <saida.gs>
 *
 * Depois: abrir script.google.com, criar um projeto, colar o conteúdo, rodar
 * `criarFormulario` e autorizar. Os links de edição e de resposta saem no registro.
 */
import { writeFileSync } from 'node:fs'

import { appsScript } from './google-forms'

const saida = process.argv.slice(2).find((a) => a !== '--')
if (!saida) {
  console.error('Uso: gera-apps-script.ts <saida.gs>')
  process.exit(2)
}
writeFileSync(saida, appsScript())
console.error(`Apps Script escrito em ${saida}.`)
