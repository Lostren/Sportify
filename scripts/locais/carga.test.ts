import { describe, expect, it } from 'vitest'

import type { ArquivoDeLocais } from '../../data/locais/validacao'
import { literal, ponto, sqlDaCarga, sqlDaPoda } from './carga'

const arquivo: ArquivoDeLocais = {
  cidade: 'Vitória',
  esporte: 'surf',
  cobertura: 'parcial',
  pesquisado_em: '2026-09-19',
  locais: [
    {
      id: 'vitoria-surf-escola-do-ze',
      nome: "Escola do Zé D'Água",
      ramo: 'estabelecimento',
      latitude: -20.3,
      longitude: -40.29,
      coordenada_origem: 'cnefe',
      endereco: 'Rua A, 10',
      fontes: [{ url: 'https://exemplo.com', consultado_em: '2026-09-19' }],
    },
  ],
}

describe('carga dos locais', () => {
  it('escapa aspas e troca campo ausente por null', () => {
    expect(literal("Zé D'Água")).toBe("'Zé D''Água'")
    expect(literal(undefined)).toBe('null')
  })

  it('o ponto vai com longitude primeiro, como na migration 007', () => {
    expect(ponto(-20.3, -40.29)).toBe(
      'extensions.st_setsrid(extensions.st_makepoint(-40.29, -20.3), 4326)::extensions.geography',
    )
  })

  it('uma transação, com o local, a cidade pelo nome e a cobertura', () => {
    const sql = sqlDaCarga([arquivo])
    expect(sql.startsWith('begin;')).toBe(true)
    expect(sql.trimEnd().endsWith('commit;')).toBe(true)
    expect(sql).toContain("(select id from public.cities where name = 'Vitória')")
    expect(sql).toContain("'vitoria-surf-escola-do-ze'")
    expect(sql).toContain("'manual'")
    expect(sql).toContain('on conflict (source, source_external_id) do update set')
    expect(sql).toContain("'parcial'")
    // O telefone não veio no arquivo e não pode virar texto vazio.
    expect(sql).toContain("'Rua A, 10', null,")
  })

  it('arquivo sem local ainda grava a cobertura', () => {
    const sql = sqlDaCarga([{ ...arquivo, cobertura: 'ausente', locais: [] }])
    expect(sql).not.toContain('insert into public.sport_locations')
    expect(sql).toContain('insert into public.city_sport_coverage')
  })

  it('a poda só apaga o que a carga escreveu, e nada sem id', () => {
    expect(sqlDaPoda(['a', 'b'])).toContain("not in ('a', 'b')")
    expect(sqlDaPoda(['a'])).toContain("where source = 'manual'")
    expect(sqlDaPoda([])).toBe('')
  })
})
