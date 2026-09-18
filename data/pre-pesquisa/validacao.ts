import { z } from 'zod'

import { data, texto, url } from '../locais/validacao'

/**
 * As regras do data/pre-pesquisa/README.md, como código. O teste ao lado as roda no
 * `npm run verify` e no CI.
 *
 * Pega erro de forma e buraco de prova: fonte sem termos, tipo de local sem exemplo, fonte
 * citada que não existe no catálogo. Não pega afirmação errada — isso é revisão no PR.
 */

const kebab = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case sem acento')

export const DADOS = ['nome', 'coordenadas', 'endereco', 'telefone', 'site', 'horario'] as const

const fonte = z
  .object({
    id: kebab,
    nome: texto,
    url,
    tipo: z.enum([
      'mapa-colaborativo',
      'diretorio',
      'rede-social',
      'oficial',
      'federacao',
      'site-proprio',
      'agregador',
    ]),
    uso: z.enum(['sim', 'com-condicao', 'nao', 'nao-verificado']),
    condicao: texto.optional(),
    termos_url: url.optional(),
    termos_consultados_em: data.optional(),
    dados: z.array(z.enum(DADOS)),
    confiabilidade: z.enum(['alta', 'media', 'baixa']),
    confiabilidade_motivo: texto,
    acesso: texto,
  })
  .strict()
  .superRefine((item, contexto) => {
    if (item.uso === 'com-condicao' && !item.condicao) {
      contexto.addIssue({ code: 'custom', message: 'uso "com-condicao" sem condicao' })
    }
    if (item.uso !== 'nao-verificado' && (!item.termos_url || !item.termos_consultados_em)) {
      contexto.addIssue({
        code: 'custom',
        message: `uso "${item.uso}" sem termos_url e termos_consultados_em — sem ler os termos, é "nao-verificado"`,
      })
    }
  })

export const catalogoDeFontes = z
  .object({ fontes: z.array(fonte).min(1), duvidas: z.array(texto).optional() })
  .strict()

export type CatalogoDeFontes = z.infer<typeof catalogoDeFontes>

const tipoDeLocal = z
  .object({
    tipo: kebab,
    descricao: texto,
    conta_como_local: z.boolean(),
    motivo: texto,
    geometria: z.enum(['ponto', 'linha', 'area']),
    termos_de_busca: z.array(texto),
    fontes: z.array(kebab),
    sinais_de_ativo: z.array(texto),
    exemplos: z.array(z.object({ nome: texto, cidade: texto, fonte_url: url }).strict()),
  })
  .strict()

export const arquivoDeEsporte = z
  .object({
    esporte: texto,
    pesquisado_em: data,
    tipos_de_local: z.array(tipoDeLocal).min(1),
    por_cidade: z.array(
      z
        .object({
          cidade: texto,
          expectativa: z.enum(['ha', 'pouco', 'nao-ha', 'desconhecido']),
          nota: texto.optional(),
        })
        .strict(),
    ),
    criterio_de_completo: texto,
    duvidas: z.array(texto),
  })
  .strict()

function problemasDoZod(erro: z.ZodError): string[] {
  return erro.issues.map((item) => `${item.path.join('.') || '(raiz)'}: ${item.message}`)
}

/**
 * Valida o `fontes.json`. Devolve os problemas e, quando a forma passa, os ids — todos, e
 * os das fontes que a pesquisa pode usar (`sim` e `com-condicao`).
 */
export function validarFontes(conteudo: unknown): {
  problemas: string[]
  ids: string[]
  utilizaveis: string[]
} {
  const lido = catalogoDeFontes.safeParse(conteudo)
  if (!lido.success) return { problemas: problemasDoZod(lido.error), ids: [], utilizaveis: [] }

  const problemas: string[] = []
  const ids = lido.data.fontes.map((item) => item.id)

  for (const id of new Set(ids.filter((id, indice) => ids.indexOf(id) !== indice))) {
    problemas.push(`id "${id}" repetido`)
  }

  const utilizaveis = lido.data.fontes.filter(
    (item) => item.uso === 'sim' || item.uso === 'com-condicao',
  )
  const daCoordenadas = utilizaveis.some((item) => item.dados.includes('coordenadas'))
  if (!daCoordenadas && !lido.data.duvidas?.length) {
    problemas.push(
      'nenhuma fonte utilizável dá coordenadas, e não há duvidas dizendo isso — a pesquisa da #37 não teria de onde tirar coordenada',
    )
  }

  return { problemas, ids, utilizaveis: utilizaveis.map((item) => item.id) }
}

/** Valida um `esportes/<slug>.json`. `caminho` é relativo a `data/pre-pesquisa/`. */
export function validarEsporte(
  caminho: string,
  conteudo: unknown,
  idsDeFontes: readonly string[],
  idsUtilizaveis: readonly string[],
  cidades: readonly string[],
  slugs: readonly string[],
): string[] {
  const slug = /^esportes\/([a-z0-9-]+)\.json$/.exec(caminho)?.[1]
  if (!slug) return ['caminho fora do padrão esportes/<slug>.json']

  const problemas: string[] = []
  if (!slugs.includes(slug)) problemas.push(`"${slug}" não é slug do catálogo`)

  const lido = arquivoDeEsporte.safeParse(conteudo)
  if (!lido.success) return [...problemas, ...problemasDoZod(lido.error)]
  const arquivo = lido.data

  if (arquivo.esporte !== slug) {
    problemas.push(`esporte "${arquivo.esporte}" não é o do nome do arquivo ("${slug}")`)
  }

  const hoje = new Date().toISOString().slice(0, 10)
  if (arquivo.pesquisado_em > hoje) problemas.push('pesquisado_em está no futuro')

  const tipos = arquivo.tipos_de_local.map((item) => item.tipo)
  for (const tipo of new Set(tipos.filter((tipo, indice) => tipos.indexOf(tipo) !== indice))) {
    problemas.push(`tipo "${tipo}" repetido`)
  }

  for (const item of arquivo.tipos_de_local) {
    const onde = `tipos_de_local "${item.tipo}"`

    for (const fonteCitada of item.fontes) {
      if (!idsDeFontes.includes(fonteCitada)) {
        problemas.push(`${onde}: fonte "${fonteCitada}" não está no fontes.json`)
      }
    }
    for (const exemplo of item.exemplos) {
      if (!cidades.includes(exemplo.cidade)) {
        problemas.push(`${onde}: exemplo em "${exemplo.cidade}", que não é cidade do alvos.json`)
      }
    }

    if (!item.conta_como_local) continue

    if (item.termos_de_busca.length === 0) problemas.push(`${onde}: conta, sem termos_de_busca`)
    if (!item.fontes.some((id) => idsUtilizaveis.includes(id))) {
      problemas.push(`${onde}: conta, sem nenhuma fonte de uso "sim" ou "com-condicao"`)
    }
    if (item.exemplos.length === 0) {
      problemas.push(`${onde}: conta, sem exemplo real — sem prova, conta_como_local é false`)
    }
    if (item.geometria === 'linha' && arquivo.duvidas.length === 0) {
      problemas.push(
        `${onde}: linha que conta como local não cabe na sport_locations — registre em duvidas`,
      )
    }
  }

  const declaradas = arquivo.por_cidade.map((item) => item.cidade)
  if ([...declaradas].sort().join('|') !== [...cidades].sort().join('|')) {
    problemas.push(`por_cidade precisa das quatro cidades, uma vez cada: ${cidades.join(', ')}`)
  }
  for (const item of arquivo.por_cidade) {
    if (item.expectativa === 'nao-ha' && !item.nota) {
      problemas.push(`por_cidade "${item.cidade}": "nao-ha" sem nota dizendo por quê`)
    }
  }

  return problemas
}
