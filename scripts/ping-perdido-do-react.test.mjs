import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { corrigirPingPerdido } = require('./ping-perdido-do-react.cjs')

/**
 * Roda contra o react-dom que o Next instalado traz de verdade, e não contra uma cópia: é o
 * que faz este teste ser o aviso de que o Next mudou e o loader precisa ser revisto.
 */
const arquivo = (build) =>
  readFileSync(
    require.resolve(`next/dist/compiled/react-dom/cjs/react-dom-client.${build}.js`),
    'utf8',
  )

/** O corpo do `pingSuspendedRoot`, onde a correção tem de cair. */
const pingSuspendedRoot = (codigo) => {
  const inicio = codigo.indexOf('function pingSuspendedRoot(')
  return codigo.slice(inicio, codigo.indexOf('ensureRootIsScheduled(root)', inicio))
}

describe('corrigirPingPerdido', () => {
  it.each(['production', 'development'])(
    'no build de %s, o ping dentro da renderização passa a ser registrado',
    (build) => {
      const original = arquivo(build)
      const corrigido = corrigirPingPerdido(original)

      expect(corrigido).not.toBe(original)
      // A correção só mexe no pingSuspendedRoot, e o resto do arquivo fica igual.
      expect(corrigido.replace(pingSuspendedRoot(corrigido), '')).toBe(
        original.replace(pingSuspendedRoot(original), ''),
      )
      // O ramo do "dentro da renderização" agora registra o ping, em vez de não fazer nada.
      expect(pingSuspendedRoot(corrigido)).toMatch(
        /prepareFreshStack\(root, 0\) : \(workInProgressRootPingedLanes \|= pingedLanes\)/,
      )
    },
  )

  it('para o build quando não acha o trecho, em vez de seguir sem corrigir', () => {
    expect(() => corrigirPingPerdido('function pingSuspendedRoot() {}')).toThrow(/achei 0/)
  })

  it('para o build quando o trecho aparece mais de uma vez', () => {
    const trecho = '0 === (executionContext & 2) && prepareFreshStack(root, 0)'
    expect(() => corrigirPingPerdido(`${trecho};${trecho}`)).toThrow(/achei 2/)
  })
})
