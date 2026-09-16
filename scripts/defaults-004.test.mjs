import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * O `scripts/defaults-004.sql` é uma cópia do fim de uma migration, e cópia diverge. Este
 * teste é o que impede: ele não sabe quais são os comandos certos, só que os do arquivo
 * têm de ser, palavra por palavra, os últimos comandos da migration que é a fonte.
 *
 * Se a `004` mudar de defaults e o arquivo não, o `npm run verify` acusa — e o alvo de uma
 * restauração deixaria de nascer com os privilégios padrão que a produção tem.
 */
const AQUI = dirname(fileURLToPath(import.meta.url))
const ARQUIVO = join(AQUI, 'defaults-004.sql')
const MIGRATION = join(AQUI, '..', 'supabase', 'migrations', '20260908000004_grants_explicitos.sql')

/** Comandos, sem comentário de linha inteira, sem linha vazia e com espaço normalizado. */
const comandos = (sql) =>
  sql
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== '' && !linha.startsWith('--'))
    .join(' ')
    .split(';')
    .map((comando) => comando.trim().replace(/\s+/g, ' '))
    .filter((comando) => comando !== '')

describe('scripts/defaults-004.sql', () => {
  const doArquivo = comandos(readFileSync(ARQUIVO, 'utf8'))
  const daMigration = comandos(readFileSync(MIGRATION, 'utf8'))

  it('traz só comandos de ALTER DEFAULT PRIVILEGES', () => {
    expect(doArquivo.length).toBeGreaterThan(0)
    for (const comando of doArquivo) {
      expect(comando).toMatch(/^alter default privileges\b/i)
    }
  })

  it('é exatamente o fim da migration 004, na mesma ordem', () => {
    expect(doArquivo).toEqual(daMigration.slice(-doArquivo.length))
  })

  it('não deixa para trás um ALTER DEFAULT PRIVILEGES da migration', () => {
    const naMigration = daMigration.filter((comando) =>
      /^alter default privileges\b/i.test(comando),
    )
    expect(doArquivo).toEqual(naMigration)
  })

  it('é idempotente por construção: só revoga, nunca concede', () => {
    for (const comando of doArquivo) {
      expect(comando).toMatch(/\brevoke\b/i)
      expect(comando).not.toMatch(/\bgrant\b/i)
    }
  })
})
