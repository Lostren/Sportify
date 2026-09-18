import { z } from 'zod'

/**
 * As regras do data/locais/README.md, como código. O teste ao lado roda estas regras em
 * todo arquivo de `data/locais/`, no `npm run verify` e no CI — e a skill de pesquisa da
 * issue #37 roda o mesmo teste antes de entregar.
 *
 * O que isto pega é erro de forma: campo faltando, slug ou cidade errados, `id` fora do
 * padrão, coordenada longe da cidade. O que não pega é local inventado: isso é a revisão
 * das fontes, no PR.
 */

export type Cidade = { nome: string; pasta: string; latitude: number; longitude: number }

/**
 * Até onde um local pode estar do centro da cidade declarada. Folgado de propósito: pega
 * coordenada invertida ou de outro estado, não cidade vizinha trocada — Vitória e Vila
 * Velha se tocam, e o centro de uma fica a poucos quilômetros do da outra.
 */
export const RAIO_MAXIMO_KM = 35

export const texto = z.string().trim().min(1)
export const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'data no formato AAAA-MM-DD')
  // `Date.parse` aceita 30 de fevereiro e empurra para março; a volta ao texto é que pega.
  .refine((valor) => {
    const lida = new Date(`${valor}T00:00:00Z`)
    return !Number.isNaN(lida.getTime()) && lida.toISOString().startsWith(valor)
  }, 'data inexistente')
export const url = z
  .string()
  .url()
  .regex(/^https?:\/\//, 'URL http ou https')

const local = z
  .object({
    id: texto,
    nome: texto,
    ramo: z.enum(['estabelecimento', 'publico']),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    coordenada_origem: z.enum(['cnefe', 'cnefe-aproximada', 'fonte-oficial', 'manual']),
    percurso: z.literal(true).optional(),
    cnpj: z
      .string()
      .regex(/^\d{14}$/, 'CNPJ com 14 dígitos, sem pontuação')
      .optional(),
    endereco: texto.optional(),
    telefone: texto.optional(),
    site: url.optional(),
    horario: texto.optional(),
    fontes: z.array(z.object({ url, consultado_em: data }).strict()).min(1, 'pelo menos uma fonte'),
  })
  .strict()

export const arquivoDeLocais = z
  .object({
    cidade: texto,
    esporte: texto,
    cobertura: z.enum(['importado', 'parcial', 'ausente']),
    pesquisado_em: data,
    notas: texto.optional(),
    locais: z.array(local),
  })
  .strict()

export type ArquivoDeLocais = z.infer<typeof arquivoDeLocais>

/** Distância em linha reta, em km (haversine). */
export function distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (grau: number) => (grau * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

/**
 * Valida um arquivo já lido. `caminho` é relativo a `data/locais/`, como
 * `vitoria/surf.json`. Devolve a lista de problemas — vazia quando o arquivo está certo.
 */
export function validarArquivo(
  caminho: string,
  conteudo: unknown,
  cidades: readonly Cidade[],
  slugs: readonly string[],
): string[] {
  const problemas: string[] = []

  const partes = /^([a-z0-9-]+)\/([a-z0-9-]+)\.json$/.exec(caminho)
  const cidade = cidades.find((candidata) => candidata.pasta === partes?.[1])
  const slug = partes?.[2]

  if (!partes) return [`caminho fora do padrão <cidade>/<esporte>.json`]
  if (!cidade) problemas.push(`pasta "${partes[1]}" não é de nenhuma cidade do alvos.json`)
  if (!slug || !slugs.includes(slug)) problemas.push(`"${slug}" não é slug do catálogo`)

  const lido = arquivoDeLocais.safeParse(conteudo)
  if (!lido.success) {
    for (const erro of lido.error.issues) {
      problemas.push(`${erro.path.join('.') || '(raiz)'}: ${erro.message}`)
    }
    return problemas
  }

  const arquivo = lido.data

  if (cidade && arquivo.cidade !== cidade.nome) {
    problemas.push(`cidade "${arquivo.cidade}" não é a da pasta ("${cidade.nome}")`)
  }
  if (arquivo.esporte !== slug) {
    problemas.push(`esporte "${arquivo.esporte}" não é o do nome do arquivo ("${slug}")`)
  }

  if (arquivo.cobertura === 'ausente' && arquivo.locais.length > 0) {
    problemas.push('cobertura "ausente" com locais na lista')
  }
  if (arquivo.cobertura !== 'ausente' && arquivo.locais.length === 0) {
    problemas.push(`cobertura "${arquivo.cobertura}" sem nenhum local — use "ausente"`)
  }

  const hoje = new Date().toISOString().slice(0, 10)
  if (arquivo.pesquisado_em > hoje) problemas.push('pesquisado_em está no futuro')

  const prefixo = `${partes[1]}-${slug}-`
  for (const [indice, item] of arquivo.locais.entries()) {
    const onde = `locais.${indice} (${item.id})`

    if (!item.id.startsWith(prefixo) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id)) {
      problemas.push(`${onde}: id fora do padrão ${prefixo}<nome>, em kebab-case sem acento`)
    }
    if (cidade) {
      const km = distanciaKm(cidade.latitude, cidade.longitude, item.latitude, item.longitude)
      if (km > RAIO_MAXIMO_KM) {
        problemas.push(
          `${onde}: a ${Math.round(km)} km do centro de ${cidade.nome} — coordenada invertida ou de outra cidade?`,
        )
      }
    }
    for (const fonte of item.fontes) {
      if (fonte.consultado_em > hoje) problemas.push(`${onde}: fonte consultada no futuro`)
    }
  }

  return problemas
}
