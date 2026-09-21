import { describe, expect, it } from 'vitest'

import {
  contagemDeMembros,
  DIAS,
  ehDia,
  ehNivel,
  ehPapel,
  horarioEscrito,
  NIVEIS,
  ondeTreina,
  PAPEIS,
  rotuloDoNivel,
  rotuloDoPapel,
} from './grupo'

describe('níveis e papéis', () => {
  it('cobrem exatamente o que o check da migration 010 aceita', () => {
    expect([...NIVEIS]).toEqual(['iniciante', 'intermediario', 'avancado', 'todos'])
    expect([...PAPEIS]).toEqual(['membro', 'admin'])
  })

  it('recusam o que vier fora da lista, inclusive o que não é string', () => {
    expect(ehNivel('avancado')).toBe(true)
    expect(ehNivel('avançado')).toBe(false)
    expect(ehNivel(null)).toBe(false)
    expect(ehPapel('admin')).toBe(true)
    expect(ehPapel('dono')).toBe(false)
  })

  it('todo nível tem rótulo, e nenhum deles é o texto cru da coluna', () => {
    for (const nivel of NIVEIS) {
      expect(rotuloDoNivel(nivel)).not.toBe(nivel)
      expect(rotuloDoNivel(nivel).length).toBeGreaterThan(0)
    }
  })

  it('distingue "não informou" de "aceita todo mundo"', () => {
    expect(rotuloDoNivel(null)).not.toBe(rotuloDoNivel('todos'))
  })

  it('todo papel tem rótulo, e nenhum deles é o texto cru da coluna', () => {
    for (const papel of PAPEIS) {
      expect(rotuloDoPapel(papel)).not.toBe(papel)
      expect(rotuloDoPapel(papel).length).toBeGreaterThan(0)
    }
  })

  it('escreve o papel na voz de quem lê o próprio perfil, e separa os dois', () => {
    // Não é o crachá da lista de membros: lá "admin" fica ao lado do nome de outra
    // pessoa. Aqui a frase é sobre quem está lendo, e as duas nunca coincidem.
    expect(rotuloDoPapel('admin')).not.toBe(rotuloDoPapel('membro'))
    expect(rotuloDoPapel('admin')).toMatch(/^Você /)
    expect(rotuloDoPapel('membro')).toMatch(/^Você /)
  })
})

describe('onde treina', () => {
  it('junta local e cidade quando o grupo se ancorou num local', () => {
    expect(ondeTreina('Pista da Praia', 'Vitória')).toBe('Pista da Praia · Vitória')
  })

  // A decisão B do data-model §8: `location_id` é nullable, e a interface degrada
  // para o nível cidade sem sobrar separador nem rótulo vazio.
  it('cai para a cidade sozinha quando não há local', () => {
    expect(ondeTreina(null, 'Cariacica')).toBe('Cariacica')
  })
})

describe('contagem de membros', () => {
  it('concorda em número', () => {
    expect(contagemDeMembros(1)).toBe('1 pessoa')
    expect(contagemDeMembros(2)).toBe('2 pessoas')
    expect(contagemDeMembros(12)).toBe('12 pessoas')
  })

  // O trigger põe quem criou dentro do grupo, então zero só acontece se o último
  // membro sair. "0 pessoas" seria verdade e mesmo assim leria como defeito.
  it('não escreve "0 pessoas" quando o grupo esvazia', () => {
    expect(contagemDeMembros(0)).toBe('Sem ninguém ainda')
    expect(contagemDeMembros(-1)).toBe('Sem ninguém ainda')
  })
})

describe('horário escrito', () => {
  it('junta os dias no plural e a hora como se fala', () => {
    expect(horarioEscrito([2, 4], '06:00:00')).toBe('Terças e quintas, 6h')
    expect(horarioEscrito([6], '07:30:00')).toBe('Sábados, 7h30')
    expect(horarioEscrito([1, 3, 5], '19:00:00')).toBe('Segundas, quartas e sextas, 19h')
  })

  // "Segundas, terças, quartas, quintas e sextas, 6h" é uma frase que ninguém termina.
  it('encurta os dois casos que ficariam ilegíveis por extenso', () => {
    expect(horarioEscrito([1, 2, 3, 4, 5], '06:00')).toBe('De segunda a sexta, 6h')
    expect(horarioEscrito([1, 2, 3, 4, 5, 6, 7], '06:00')).toBe('Todo dia, 6h')
  })

  it('não depende da ordem em que os dias vierem do banco', () => {
    expect(horarioEscrito([4, 2], '06:00')).toBe(horarioEscrito([2, 4], '06:00'))
  })

  // As duas colunas andam juntas por constraint (`groups_encontro_completo`), mas a
  // função é o que a tela chama, e tela não deve quebrar por dado inesperado.
  it('devolve null quando não há horário para escrever', () => {
    expect(horarioEscrito(null, null)).toBeNull()
    expect(horarioEscrito([2, 4], null)).toBeNull()
    expect(horarioEscrito(null, '06:00')).toBeNull()
    expect(horarioEscrito([], '06:00')).toBeNull()
    expect(horarioEscrito([9], '06:00')).toBeNull()
    expect(horarioEscrito([2], 'seis da manhã')).toBeNull()
    expect(horarioEscrito([2], '99:99')).toBeNull()
  })

  it('cobre os sete dias sem buraco', () => {
    for (const dia of DIAS) {
      expect(ehDia(dia)).toBe(true)
      expect(horarioEscrito([dia], '06:00')).toMatch(/, 6h$/)
    }
    expect(ehDia(0)).toBe(false)
    expect(ehDia('2')).toBe(false)
  })
})
