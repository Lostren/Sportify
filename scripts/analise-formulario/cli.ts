/**
 * Lê a exportação CSV do Google Forms e escreve o relatório agregado da issue #34.
 *
 * Uso:
 *
 *   npx vite-node -c vitest.config.ts scripts/analise-formulario/cli.ts -- <respostas.csv> [--saida <arquivo.md>]
 *
 * Sem `--saida`, o relatório vai para a saída padrão. Sai com 0 quando leu, e com 2
 * quando a entrada não serve (arquivo ilegível ou pergunta sem coluna). A exportação
 * bruta tem contato pessoal: ela fica fora do repositório, e o relatório não a repete.
 */
import { readFileSync, writeFileSync } from 'node:fs'

import { lerCsv } from './csv'
import { lerFormulario } from './formulario'
import { relatorio } from './relatorio'

const args = process.argv.slice(2).filter((a) => a !== '--')
const iSaida = args.indexOf('--saida')
const saida = iSaida >= 0 ? args[iSaida + 1] : undefined
const entrada = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--saida')

if (!entrada) {
  console.error('Uso: cli.ts <respostas.csv> [--saida <arquivo.md>]')
  process.exit(2)
}

let texto: string
try {
  texto = readFileSync(entrada, 'utf8')
} catch (erro) {
  console.error(`Não consegui ler ${entrada}: ${(erro as Error).message}`)
  process.exit(2)
}

const leitura = lerFormulario(lerCsv(texto))
if (leitura.colunasComProblema.length > 0) {
  console.error('O CSV não bate com o formulário da issue #34:')
  for (const problema of leitura.colunasComProblema) console.error(`  - ${problema}`)
  process.exit(2)
}

const md = relatorio(leitura)
if (saida) {
  writeFileSync(saida, md + '\n')
  console.error(`Relatório escrito em ${saida}.`)
} else {
  console.log(md)
}
