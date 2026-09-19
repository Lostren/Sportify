/**
 * O SQL da carga de `data/locais/<cidade>/<esporte>.json` em `sport_locations` e
 * `city_sport_coverage` (issue #37), sem IO. As tabelas são de referência: leitura pública e
 * escrita só por migration ou importação feita como `postgres` (migration 007). Por isso a
 * carga sai em SQL, para o `psql`, e não pela API.
 *
 * A carga é idempotente: o `id` do arquivo nunca muda e entra como `source_external_id`, com
 * `source = 'manual'`, então o `on conflict` atualiza o local em vez de duplicá-lo.
 */
import type { ArquivoDeLocais } from '../../data/locais/validacao'

/** Texto em literal do Postgres, com aspas simples dobradas. `undefined` vira `null`. */
export function literal(valor: string | undefined): string {
  return valor === undefined ? 'null' : `'${valor.replaceAll("'", "''")}'`
}

/** O ponto como `geography`, no estilo da migration 007 (longitude primeiro). */
export function ponto(latitude: number, longitude: number): string {
  return `extensions.st_setsrid(extensions.st_makepoint(${longitude}, ${latitude}), 4326)::extensions.geography`
}

/** As colunas que a carga escreve, na ordem dos `values`. */
const COLUNAS = [
  'sport_slug',
  'city_id',
  'name',
  'location',
  'address',
  'phone',
  'website',
  'opening_hours',
  'kind',
  'source',
  'source_external_id',
]

/**
 * O SQL de uma transação só: os locais de todos os arquivos e a cobertura de cada par cidade ×
 * esporte. A cidade vira `cities.id` pelo nome dentro do próprio SQL, e o esporte é o slug, que
 * já é a chave de `sports`. Local que sai de um arquivo continua no banco: quem apaga é o
 * `--podar` do `carregar.ts`, nunca a carga sozinha.
 */
export function sqlDaCarga(arquivos: readonly ArquivoDeLocais[]): string {
  const cidade = (nome: string) => `(select id from public.cities where name = ${literal(nome)})`
  const linhas: string[] = ['begin;', '']

  const locais = arquivos.flatMap((a) =>
    a.locais.map((l) =>
      [
        literal(a.esporte),
        cidade(a.cidade),
        literal(l.nome),
        ponto(l.latitude, l.longitude),
        literal(l.endereco),
        literal(l.telefone),
        literal(l.site),
        literal(l.horario),
        literal(l.ramo),
        `'manual'`,
        literal(l.id),
      ].join(', '),
    ),
  )
  if (locais.length > 0) {
    linhas.push(
      `insert into public.sport_locations (${COLUNAS.join(', ')})`,
      'values',
      locais.map((v) => `  (${v})`).join(',\n'),
      'on conflict (source, source_external_id) do update set',
      COLUNAS.filter((c) => c !== 'source' && c !== 'source_external_id')
        .map((c) => `  ${c} = excluded.${c}`)
        .join(',\n'),
      ';',
      '',
    )
  }

  const cobertura = arquivos.map(
    (a) =>
      `  (${cidade(a.cidade)}, ${literal(a.esporte)}, ${literal(a.cobertura)}, ${literal(a.pesquisado_em)}::timestamptz)`,
  )
  if (cobertura.length > 0) {
    linhas.push(
      'insert into public.city_sport_coverage (city_id, sport_slug, status, last_imported_at)',
      'values',
      cobertura.join(',\n'),
      'on conflict (city_id, sport_slug) do update set',
      '  status = excluded.status,',
      '  last_imported_at = excluded.last_imported_at',
      ';',
      '',
    )
  }

  linhas.push('commit;')
  return `${linhas.join('\n')}\n`
}

/**
 * O SQL que apaga os locais da carga que não estão mais em arquivo nenhum (`--podar`). Só
 * mexe no que a carga escreveu (`source = 'manual'`); sem nenhum id, não apaga nada.
 */
export function sqlDaPoda(ids: readonly string[]): string {
  if (ids.length === 0) return ''
  return [
    'delete from public.sport_locations',
    `where source = 'manual'`,
    `  and source_external_id is not null`,
    `  and source_external_id not in (${ids.map((id) => literal(id)).join(', ')})`,
    ';',
    '',
  ].join('\n')
}
