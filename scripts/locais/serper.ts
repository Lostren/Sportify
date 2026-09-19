/**
 * Uma busca no Serper (issue #37), por script: zero token de modelo. A resposta inteira fica
 * em cache, uma por consulta: a cota é pequena (2.500 buscas grátis), e mudar a leitura da
 * busca (`lerBusca`) não deve custar outra busca.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { ResultadoDeBusca } from './verificacao'

/** Os resultados da consulta e se ela gastou uma busca da cota. */
export async function buscar(
  q: string,
  chave: string,
  pasta: string,
): Promise<{ resultados: ResultadoDeBusca[]; nova: boolean }> {
  const arquivo = join(pasta, `${createHash('sha1').update(q).digest('hex').slice(0, 16)}.json`)
  const ler = (bruto: string) =>
    ((JSON.parse(bruto) as { organic?: ResultadoDeBusca[] }).organic ?? []) as ResultadoDeBusca[]
  if (existsSync(arquivo)) return { resultados: ler(readFileSync(arquivo, 'utf8')), nova: false }

  const resposta = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': chave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, gl: 'br', hl: 'pt-br', num: 10 }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!resposta.ok) throw new Error(`Serper respondeu ${resposta.status}`)
  const bruto = await resposta.text()
  mkdirSync(pasta, { recursive: true })
  writeFileSync(arquivo, bruto)
  return { resultados: ler(bruto), nova: true }
}
