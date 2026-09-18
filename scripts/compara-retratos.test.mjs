import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

import { caminhoDoCarimbo, compara, hashDe, leCarimbo, leExcecoes } from './compara-retratos.mjs'

const ORIGEM = '0-identidade|cluster=111|banco=postgres|oid=5|servidor=2600:1f1e::a'
const ALVO = '0-identidade|cluster=222|banco=postgres|oid=5|servidor=2600:1f1e::b'

/** Um retrato mínimo, na forma que o verifica-banco.sql imprime. */
const retrato = ({
  identidade = ORIGEM,
  versao = '0-versao|PostgreSQL 17.6',
  extensaoVersao = '1-extensao-versao|postgis|3.3.7',
  estrutura = [
    '2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=supabase_admin',
    '4-grant|public.profiles|(dono)|SELECT',
    '6-default-acl|public|postgres|tipo=r|[postgres=arwdDxtm/postgres]',
  ],
  contagens = ['A-contagem|auth.users|3', 'A-contagem|public.profiles|3'],
  orfaos = ['B-orfao|public.profiles|profiles_id_fkey|0'],
} = {}) =>
  [
    identidade,
    '0-leitor|role=postgres|superuser=false|bypassrls=true',
    '0-servidor|127.0.0.1:5432',
    versao,
    extensaoVersao,
    ...estrutura,
    ...contagens,
    ...orfaos,
    'B-reverso|auth.users|sem-perfil|0',
    'Z-fim|retrato completo',
    '',
  ].join('\n')

/**
 * Uma linha do registro que a trava do alvo acrescenta a cada vez que abre. `excecoes` é o
 * conteúdo do arquivo naquele instante, ou `null` quando ele não existia.
 */
const entrada = (identidade = ALVO, em = '2026-09-12T20:00:00Z', carga = true, excecoes = null) =>
  `${identidade.replace('|banco=postgres', '')}|excecoes=${excecoes === null ? '-' : hashDe(excecoes)}|em=${em}${carga ? '|carga' : ''}`

const carimbo = (...entradas) => `${(entradas.length > 0 ? entradas : [entrada()]).join('\n')}\n`

const OUTRO_ALVO = '0-identidade|cluster=333|banco=postgres|oid=5|servidor=2600:1f1e::c'

const antes = retrato()
const depois = retrato({ identidade: ALVO })
const base = { antes, depois, carimbo: carimbo() }

describe('compara', () => {
  it('aprova quando a identidade diverge, o depois é o banco carimbado e o resto coincide', () => {
    const r = compara(base)
    expect(r.falhas).toEqual([])
    expect(r.ok).toBe(true)
  })

  it('recusa dois retratos do mesmo banco, que é o diff limpo que não prova nada', () => {
    const r = compara({ ...base, depois: antes, carimbo: carimbo(entrada(ORIGEM)) })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/mesmo banco/)
  })

  it('aceita o mesmo cluster quando o banco é outro', () => {
    const outro = '0-identidade|cluster=111|banco=alvo|oid=16384|servidor=2600:1f1e::a'
    const r = compara({
      antes,
      depois: retrato({ identidade: outro }),
      carimbo: carimbo(entrada(outro)),
    })
    expect(r.ok).toBe(true)
  })

  it('recusa retrato de depois que não vem do banco carimbado', () => {
    const r = compara({
      ...base,
      depois: retrato({
        identidade: '0-identidade|cluster=333|banco=postgres|oid=5|servidor=2600:1f1e::c',
      }),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não vem do banco que a trava do alvo carimbou/)
  })

  it('recusa identidade que não se pode ler', () => {
    const r = compara({
      ...base,
      depois: retrato({
        identidade: '0-identidade|cluster=?|banco=postgres|oid=5|servidor=2600:1f1e::b',
      }),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não comprovável/)
  })

  // A leva da §7.8: produção e um projeto novo com o mesmo `system_identifier` e o mesmo oid.
  const MESMA_LEVA = '0-identidade|cluster=111|banco=postgres|oid=5|servidor=2600:1f1e::d'

  it('aceita alvo da mesma leva que a origem quando o servidor é outro', () => {
    const r = compara({
      antes,
      depois: retrato({ identidade: MESMA_LEVA }),
      carimbo: carimbo(entrada(MESMA_LEVA)),
    })
    expect(r.falhas).toEqual([])
  })

  it('distingue dois alvos da mesma leva no carimbo pelo servidor', () => {
    const r = compara({
      ...base,
      depois: retrato({ identidade: MESMA_LEVA }),
      carimbo: carimbo(entrada(MESMA_LEVA.replace('::d', '::e'))),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não vem do banco que a trava do alvo carimbou/)
  })

  it('recusa quando o servidor do banco carimbado mudou antes do retrato de depois', () => {
    const r = compara({ ...base, depois: retrato({ identidade: ALVO.replace('::b', '::f') }) })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não vem do banco que a trava do alvo carimbou/)
  })

  it('recusa retrato sem servidor na identidade, que é o formato de antes da Fase I.1', () => {
    const antigo = '0-identidade|cluster=222|banco=postgres|oid=5'
    const r = compara({ ...base, depois: retrato({ identidade: antigo }) })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não comprovável/)
    expect(() => compara({ ...base, carimbo: carimbo(entrada(antigo)) })).toThrow(/ilegível/)
  })

  it('recusa arquivo vazio, truncado ou que não é retrato', () => {
    expect(compara({ ...base, antes: '' }).falhas.join()).toMatch(/vazio/)
    const truncado = depois.replace('Z-fim|retrato completo\n', '')
    expect(compara({ ...base, depois: truncado }).falhas.join()).toMatch(/abortou no meio/)
    expect(
      compara({ ...base, antes: 'qualquer coisa\nZ-fim|retrato completo' }).falhas.join(),
    ).toMatch(/primeira linha/)
  })

  it('recusa contagem diferente: numa restauração, igualdade é a prova', () => {
    const r = compara({
      ...base,
      depois: retrato({
        identidade: ALVO,
        contagens: ['A-contagem|auth.users|2', 'A-contagem|public.profiles|3'],
      }),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas).toContain('só no antes: `A-contagem|auth.users|3`')
    expect(r.falhas).toContain('só no depois: `A-contagem|auth.users|2`')
  })

  it('recusa contagem bloqueada, mesmo quando os dois lados bloquearam igual', () => {
    const cego = { contagens: ['A-contagem|auth.users|?rls', 'A-contagem|public.profiles|?rls'] }
    const r = compara({
      ...base,
      antes: retrato(cego),
      depois: retrato({ ...cego, identidade: ALVO }),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não se pode confiar/)
  })

  it('recusa órfão no depois, ainda que o antes tivesse o mesmo', () => {
    const sujo = { orfaos: ['B-orfao|public.profiles|profiles_id_fkey|1'] }
    const r = compara({
      ...base,
      antes: retrato(sujo),
      depois: retrato({ ...sujo, identidade: ALVO }),
    })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/órfão/)
  })

  it('não compara órfãos entre os lados: FK nova da plataforma no alvo não é defeito', () => {
    const r = compara({
      ...base,
      depois: retrato({
        identidade: ALVO,
        orfaos: [
          'B-orfao|public.profiles|profiles_id_fkey|0',
          'B-orfao|auth.oauth_consents|oauth_consents_user_id_fkey|0',
        ],
      }),
    })
    expect(r.falhas).toEqual([])
  })

  it('não compara versão de extensão nem de Postgres', () => {
    const r = compara({
      ...base,
      depois: retrato({
        identidade: ALVO,
        versao: '0-versao|PostgreSQL 17.9',
        extensaoVersao: '1-extensao-versao|postgis|3.5.0',
      }),
    })
    expect(r.ok).toBe(true)
  })

  const trocaDeDono = retrato({
    identidade: ALVO,
    estrutura: [
      '2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=postgres',
      '4-grant|public.profiles|(dono)|SELECT',
      '6-default-acl|public|postgres|tipo=r|[postgres=arwdDxtm/postgres]',
    ],
  })

  it('recusa divergência estrutural não declarada — a troca de dono aparece numa linha só', () => {
    const r = compara({ ...base, depois: trocaDeDono })
    expect(r.ok).toBe(false)
    expect(r.falhas).toEqual([
      'só no antes: `2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=supabase_admin`',
      'só no depois: `2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=postgres`',
    ])
  })

  it('aceita a troca de dono declarada antes, no sentido do OWNER TO comentado', () => {
    const excecoes = [
      '# o ensaio comentou o ALTER ... OWNER TO "supabase_admin" de profiles',
      '- 2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=supabase_admin',
      '+ 2-relacao|public.profiles|tipo=r|rls=on|forcada=off|opcoes=-|dono=postgres',
    ].join('\n')
    const r = compara({
      ...base,
      depois: trocaDeDono,
      excecoes,
      carimbo: carimbo(entrada(ALVO, undefined, true, excecoes)),
    })
    expect(r.falhas).toEqual([])
    expect(r.usadas).toHaveLength(2)
  })

  const umaExcecao = '+ 1-extensao|pg_graphql|graphql|dono=supabase_admin'

  it('recusa exceção que não é a registrada na carga', () => {
    const naCarga = (conteudo) => carimbo(entrada(ALVO, undefined, true, conteudo))
    expect(compara({ ...base, excecoes: umaExcecao, carimbo: naCarga(umaExcecao) }).ok).toBe(true)
    const inexistente = compara({ ...base, excecoes: umaExcecao, carimbo: naCarga(null) })
    expect(inexistente.ok).toBe(false)
    expect(inexistente.falhas.join()).toMatch(/ele não existia/)
    const mudou = compara({ ...base, excecoes: umaExcecao, carimbo: naCarga('') })
    expect(mudou.ok).toBe(false)
    expect(mudou.falhas.join()).toMatch(/o conteúdo mudou/)
    // O hash é dos bytes: um espaço a mais no fim da linha já é outro arquivo.
    const comEspaco = { ...base, excecoes: `${umaExcecao} `, carimbo: naCarga(umaExcecao) }
    expect(compara(comEspaco).ok).toBe(false)
  })

  it('aceita arquivo de exceções vazio criado depois da carga: ele não declara nada', () => {
    expect(compara({ ...base, excecoes: '' }).ok).toBe(true)
    expect(compara({ ...base, excecoes: '# nada previsto' }).ok).toBe(true)
  })

  it('não reabre as exceções com alvo novo: escritas olhando a recusa do primeiro não valem no segundo', () => {
    const registro = carimbo(
      entrada(ALVO, '2026-09-12T20:00:00Z', false),
      entrada(ALVO, '2026-09-12T20:05:00Z'),
      entrada(OUTRO_ALVO, '2026-09-12T21:00:00Z', true, umaExcecao),
    )
    const segundo = { ...base, depois: retrato({ identidade: OUTRO_ALVO }), carimbo: registro }
    const r = compara({ ...segundo, excecoes: umaExcecao })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/ele não existia/)
    // Entre a trava avulsa da §5.3 e a da corrente da §5.4, no primeiro alvo, ainda vale.
    const entreAsTravas = carimbo(
      entrada(ALVO, '2026-09-12T20:00:00Z', false),
      entrada(ALVO, '2026-09-12T20:05:00Z', true, umaExcecao),
      entrada(OUTRO_ALVO, '2026-09-12T21:00:00Z', true, umaExcecao),
    )
    expect(compara({ ...segundo, carimbo: entreAsTravas, excecoes: umaExcecao }).ok).toBe(true)
  })

  it('não fixa as exceções num alvo abandonado antes da carga: linha avulsa não conta', () => {
    const registro = carimbo(
      entrada(ALVO, '2026-09-12T20:00:00Z', false),
      entrada(OUTRO_ALVO, '2026-09-12T21:00:00Z', false),
      entrada(OUTRO_ALVO, '2026-09-12T21:05:00Z', true, umaExcecao),
    )
    const r = compara({
      ...base,
      depois: retrato({ identidade: OUTRO_ALVO }),
      carimbo: registro,
      excecoes: umaExcecao,
    })
    expect(r.falhas).toEqual([])
  })

  it('recusa carimbo sem linha de carga: a trava da corrente não abriu', () => {
    const avulsa = carimbo(entrada(ALVO, '2026-09-12T20:00:00Z', false))
    expect(() => compara({ ...base, carimbo: avulsa })).toThrow(/linha de carga/)
  })

  it('exige o retrato de depois do banco da última linha do carimbo', () => {
    const r = compara({ ...base, carimbo: carimbo(entrada(ALVO), entrada(OUTRO_ALVO)) })
    expect(r.ok).toBe(false)
    expect(r.falhas.join()).toMatch(/não vem do banco que a trava do alvo carimbou/)
  })

  it('avisa exceção que não cobriu nada, sem mudar o veredito', () => {
    const r = compara({
      ...base,
      excecoes: umaExcecao,
      carimbo: carimbo(entrada(ALVO, undefined, true, umaExcecao)),
    })
    expect(r.ok).toBe(true)
    expect(r.avisos).toHaveLength(1)
  })

  it('valida as exceções e o carimbo antes de qualquer veredito', () => {
    expect(() => compara({ ...base, antes: '', excecoes: 'lixo' })).toThrow(/esperado/)
    expect(() => compara({ ...base, carimbo: 'confirmado-em|ontem' })).toThrow(/carimbo/)
    expect(() => compara({ ...base, carimbo: '' })).toThrow(/vazio/)
    const semHora = `${entrada()}\n0-identidade|cluster=222|oid=5|servidor=2600:1f1e::b|excecoes=-\n`
    expect(() => compara({ ...base, carimbo: semHora })).toThrow(/ilegível/)
    // O formato de antes da Fase I.1, sem o hash das exceções.
    const semHash =
      '0-identidade|cluster=222|oid=5|servidor=2600:1f1e::b|em=2026-09-12T20:00:00Z|carga\n'
    expect(() => compara({ ...base, carimbo: semHash })).toThrow(/ilegível/)
  })

  it('não depende da ordem das linhas nem do fim de linha', () => {
    const linhas = depois.trimEnd().split('\n')
    const embaralhado = [linhas[0], ...linhas.slice(1, -1).reverse(), linhas.at(-1)].join('\r\n')
    expect(compara({ ...base, depois: embaralhado }).ok).toBe(true)
  })
})

describe('leExcecoes', () => {
  it('recusa linha fora do formato', () => {
    expect(() => leExcecoes('2-relacao|public.profiles')).toThrow(/esperado/)
  })

  it.each([
    '0-identidade|cluster=1|banco=postgres|oid=5|servidor=127.0.0.1',
    '1-extensao-versao|postgis|3.3.7',
    'A-contagem|auth.users|3',
    'B-orfao|x|y|1',
    'Z-fim|retrato completo',
  ])('recusa exceção em seção que não aceita: %s', (linha) => {
    expect(() => leExcecoes(`+ ${linha}`)).toThrow(/não aceita exceção/)
  })
})

describe('leCarimbo e caminhoDoCarimbo', () => {
  it('lê a identidade da última linha e as exceções da última linha do primeiro alvo', () => {
    expect(leCarimbo(carimbo())).toEqual({
      identidade: '222|5|2600:1f1e::b',
      excecoes: '-',
      em: Date.parse('2026-09-12T20:00:00Z'),
    })
    const registro = carimbo(
      entrada(ALVO, '2026-09-12T20:00:00Z'),
      entrada(ALVO, '2026-09-12T20:05:00.250Z', true, 'a'),
      entrada(OUTRO_ALVO, '2026-09-12T21:00:00Z', true, 'b'),
    )
    expect(leCarimbo(registro)).toEqual({
      identidade: '333|5|2600:1f1e::c',
      excecoes: hashDe('a'),
      em: Date.parse('2026-09-12T20:05:00.250Z'),
    })
  })

  it('deriva o carimbo do nome do retrato de antes, e recusa outro nome', () => {
    expect(caminhoDoCarimbo(join('cofre', 'retrato-20260912-antes.txt'))).toBe(
      join('cofre', 'carimbo-20260912-alvo.txt'),
    )
    expect(() => caminhoDoCarimbo('antes.txt')).toThrow(/retrato-<DATA>-antes.txt/)
  })
})

describe('linha de comando', () => {
  const script = fileURLToPath(new URL('./compara-retratos.mjs', import.meta.url))
  const pastas = []

  afterEach(() => {
    for (const pasta of pastas.splice(0)) rmSync(pasta, { recursive: true, force: true })
  })

  const t = 1_700_000_000
  const roda = (arquivos, argumentos) => {
    const pasta = mkdtempSync(join(tmpdir(), 'compara-retratos-'))
    pastas.push(pasta)
    for (const [nome, { texto, mtime }] of Object.entries(arquivos)) {
      const caminho = join(pasta, nome)
      writeFileSync(caminho, texto)
      utimesSync(caminho, mtime, mtime)
    }
    const r = spawnSync(
      process.execPath,
      [script, ...argumentos.map((a) => (a.startsWith('--') ? a : join(pasta, a)))],
      { encoding: 'utf8' },
    )
    return r.status
  }

  const cenario = (extra = {}) => ({
    'retrato-X-antes.txt': { texto: antes, mtime: t },
    'carimbo-X-alvo.txt': {
      texto: carimbo(entrada(ALVO, new Date((t + 60) * 1000).toISOString())),
      mtime: t + 60,
    },
    'retrato-X-depois.txt': { texto: depois, mtime: t + 120 },
    ...extra,
  })

  it('sai com 0 quando aprova, 1 quando recusa e 2 quando a entrada não serve', () => {
    expect(roda(cenario(), ['retrato-X-antes.txt', 'retrato-X-depois.txt'])).toBe(0)
    expect(
      roda(cenario({ 'retrato-X-depois.txt': { texto: antes, mtime: t + 120 } }), [
        'retrato-X-antes.txt',
        'retrato-X-depois.txt',
      ]),
    ).toBe(1)
    expect(roda(cenario(), ['retrato-X-antes.txt'])).toBe(2)
    expect(
      roda(cenario({ 'excecoes-X.txt': { texto: 'lixo', mtime: t } }), [
        'retrato-X-antes.txt',
        'retrato-X-depois.txt',
        '--excecoes',
        'excecoes-X.txt',
      ]),
    ).toBe(2)
  })

  it('sai com 2 sem o carimbo, e quando o retrato de antes não segue o nome da §3.3', () => {
    const semCarimbo = cenario()
    delete semCarimbo['carimbo-X-alvo.txt']
    expect(roda(semCarimbo, ['retrato-X-antes.txt', 'retrato-X-depois.txt'])).toBe(2)
    expect(
      roda({ a: { texto: antes, mtime: t }, d: { texto: depois, mtime: t } }, ['a', 'd']),
    ).toBe(2)
  })

  it('mede as exceções pelo hash do carimbo, não pela data de modificação', () => {
    const texto = '+ 1-extensao|x|extensions|dono=y'
    const args = ['retrato-X-antes.txt', 'retrato-X-depois.txt', '--excecoes', 'excecoes-X.txt']
    const comExcecao = ({ naCarga, noDisco, mtimeExcecoes, mtimeCarimbo = t + 60 }) =>
      cenario({
        'carimbo-X-alvo.txt': {
          texto: carimbo(entrada(ALVO, new Date((t + 60) * 1000).toISOString(), true, naCarga)),
          mtime: mtimeCarimbo,
        },
        'excecoes-X.txt': { texto: noDisco, mtime: mtimeExcecoes },
      })
    expect(roda(comExcecao({ naCarga: texto, noDisco: texto, mtimeExcecoes: t + 30 }), args)).toBe(
      0,
    )
    // Um `touch` nas exceções depois da carga não muda o conteúdo, e não recusa.
    expect(roda(comExcecao({ naCarga: texto, noDisco: texto, mtimeExcecoes: t + 600 }), args)).toBe(
      0,
    )
    // Uma data antiga forjada, ou um `touch` no carimbo, não faz passar conteúdo novo.
    expect(roda(comExcecao({ naCarga: null, noDisco: texto, mtimeExcecoes: t }), args)).toBe(1)
    const carimboTocado = { naCarga: '', noDisco: texto, mtimeExcecoes: t, mtimeCarimbo: t + 600 }
    expect(roda(comExcecao(carimboTocado), args)).toBe(1)
    // O `touch` da §6.2 depois da carga: arquivo vazio, que não existia na carga, não recusa.
    expect(roda(comExcecao({ naCarga: null, noDisco: '', mtimeExcecoes: t + 90 }), args)).toBe(0)
  })

  it('exige as exceções no nome e no lugar do snapshot', () => {
    const vazio = { texto: '', mtime: t }
    expect(
      roda(cenario({ 'outro.txt': vazio }), [
        'retrato-X-antes.txt',
        'retrato-X-depois.txt',
        '--excecoes',
        'outro.txt',
      ]),
    ).toBe(2)
    expect(
      roda(cenario({ 'excecoes-Y.txt': vazio }), [
        'retrato-X-antes.txt',
        'retrato-X-depois.txt',
        '--excecoes',
        'excecoes-Y.txt',
      ]),
    ).toBe(2)
  })
})
