/**
 * A carga dos arquivos `data/locais/<cidade>/<esporte>.json` no banco (issue #37):
 *
 *   npx vite-node -c vitest.config.ts scripts/locais/carregar.ts > carga.sql
 *   npx vite-node -c vitest.config.ts scripts/locais/carregar.ts -- --podar > carga.sql
 *
 * Escreve **só SQL** na saída padrão: uma transação com os locais e a cobertura. Quem executa
 * é o `psql`, como `postgres` — as duas tabelas revogam escrita de todo papel da API
 * (migration 007), então a service role não serve.
 *
 *   # local (Supabase deste repositório)
 *   npx vite-node -c vitest.config.ts scripts/locais/carregar.ts |
 *     docker exec -i supabase_db_Sportify psql -U postgres -d postgres -v ON_ERROR_STOP=1
 *
 * Cada arquivo passa pelo mesmo validador dos testes antes de virar SQL; um arquivo inválido
 * para a carga inteira, sem escrever nada. `--podar` acrescenta o `delete` dos locais da carga
 * que não estão mais em arquivo nenhum. O resumo vai para a saída de erro.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { arquivoDeLocais, type ArquivoDeLocais } from '../../data/locais/validacao'
import { sqlDaCarga, sqlDaPoda } from './carga'

const AQUI = dirname(fileURLToPath(import.meta.url))
const PASTA = join(AQUI, '..', '..', 'data', 'locais')
const podar = process.argv.slice(2).includes('--podar')

const arquivos: ArquivoDeLocais[] = []
for (const cidade of readdirSync(PASTA, { withFileTypes: true }).filter((e) => e.isDirectory()))
  for (const nome of readdirSync(join(PASTA, cidade.name)).filter((n) => n.endsWith('.json'))) {
    const caminho = join(PASTA, cidade.name, nome)
    const lido = arquivoDeLocais.safeParse(JSON.parse(readFileSync(caminho, 'utf8')))
    if (!lido.success) {
      console.error(`${caminho}: ${lido.error.issues.map((i) => i.message).join('; ')}`)
      process.exit(1)
    }
    arquivos.push(lido.data)
  }

const ids = arquivos.flatMap((a) => a.locais.map((l) => l.id))
const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i)
if (repetidos.length > 0) {
  console.error(`id repetido entre arquivos: ${[...new Set(repetidos)].join(', ')}`)
  process.exit(1)
}

process.stdout.write(sqlDaCarga(arquivos) + (podar ? sqlDaPoda(ids) : ''))

const porRamo = ids.length
  ? arquivos
      .flatMap((a) => a.locais)
      .reduce<Record<string, number>>((conta, l) => {
        conta[l.ramo] = (conta[l.ramo] ?? 0) + 1
        return conta
      }, {})
  : {}
console.error(
  `${arquivos.length} arquivos, ${ids.length} locais ${JSON.stringify(porRamo)}${podar ? ', com poda' : ''}.`,
)
