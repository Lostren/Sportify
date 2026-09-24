import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { findSport } from './catalog'
import { ESPORTES_COM_FOTO } from './fotos'

const PASTA = join(process.cwd(), 'public', 'esportes')

describe('fotos dos esportes', () => {
  const arquivos = readdirSync(PASTA)
    .filter((nome) => nome.endsWith('.jpg'))
    .map((nome) => nome.replace(/\.jpg$/, ''))

  it('toda foto da pasta está na lista', () => {
    expect(arquivos.filter((slug) => !ESPORTES_COM_FOTO.has(slug))).toEqual([])
  })

  it('toda entrada da lista tem foto na pasta', () => {
    expect([...ESPORTES_COM_FOTO].filter((slug) => !arquivos.includes(slug))).toEqual([])
  })

  it('toda foto é de um esporte do catálogo', () => {
    expect(arquivos.filter((slug) => !findSport(slug))).toEqual([])
  })
})
