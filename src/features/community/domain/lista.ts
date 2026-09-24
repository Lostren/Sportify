/**
 * O que a lista da comunidade decide sem tocar em banco nem em React: em que situação a
 * tela está, como o filtro vira endereço e como o quando do grupo cabe numa linha do card.
 *
 * Fica fora do componente porque cada uma dessas regras tem um caso de borda que a tela
 * só mostra com o banco num estado específico (nenhum grupo em lugar nenhum, só os da
 * pessoa, um filtro que não existe) — e aqui cada um vira um teste de milissegundos.
 */
import { ROTA_DA_COMUNIDADE, ROTA_DO_GRUPO_NOVO } from '../rotas'
import type { FiltrosDaBusca } from '../schemas'
import { horarioEscrito, rotuloDoNivel, type Nivel } from './grupo'

/**
 * As situações da lista, na ordem em que o design (W2-C01) as desenhou.
 *
 * - `lancamento`: não há grupo nenhum, com ou sem filtro. A tela esconde o filtro, porque
 *   não há o que filtrar, e oferece criar o primeiro.
 * - `grupos`: há grupos de outras pessoas que passam no filtro.
 * - `vazioDoEsporte`: o esporte filtrado não tem grupo nenhum, nem da pessoa.
 * - `soOsSeus`: os únicos grupos que passam no filtro são os da própria pessoa.
 * - `vazioComFiltros`: cidade ou nível zeraram a lista.
 */
export type SituacaoDaLista =
  'lancamento' | 'grupos' | 'vazioDoEsporte' | 'soOsSeus' | 'vazioComFiltros'

export function situacaoDaLista({
  filtros,
  paraDescobrir,
  meusNoEsporte,
  existeAlgumGrupo,
}: {
  filtros: FiltrosDaBusca
  /** Os grupos que passam no filtro, sem os da pessoa (esses têm a seção deles). */
  paraDescobrir: number
  /** Quantos grupos da pessoa são do esporte filtrado (todos, sem filtro de esporte). */
  meusNoEsporte: number
  /** Se existe algum grupo no banco, sem filtro nenhum. */
  existeAlgumGrupo: boolean
}): SituacaoDaLista {
  if (!existeAlgumGrupo) return 'lancamento'
  if (paraDescobrir > 0) return 'grupos'

  // Cidade e nível vêm antes do esporte: com eles ligados, "não há grupo de Surf" seria
  // mentira — pode haver, só não em Serra. A saída certa é afrouxar, não criar.
  if (filtros.cidadeId || filtros.nivel) return 'vazioComFiltros'

  if (filtros.esporte) return meusNoEsporte > 0 ? 'soOsSeus' : 'vazioDoEsporte'

  // Sem filtro nenhum e sem nada para descobrir, mas com grupos no banco: todos os que
  // existem são da própria pessoa.
  return 'soOsSeus'
}

/**
 * O endereço da lista com estes filtros. O filtro vive na URL (brief W2-C01): o link pode
 * ser compartilhado e o voltar do navegador desfaz a última escolha.
 *
 * Os parâmetros saem sempre na mesma ordem e só quando têm valor, para que o mesmo filtro
 * dê sempre o mesmo endereço — o que o histórico e o cache do roteador agradecem.
 */
export function urlDaComunidade(filtros: FiltrosDaBusca): string {
  const busca = new URLSearchParams()

  if (filtros.esporte) busca.set('esporte', filtros.esporte)
  if (filtros.cidadeId) busca.set('cidadeId', filtros.cidadeId)
  if (filtros.nivel) busca.set('nivel', filtros.nivel)

  const texto = busca.toString()
  return texto ? `${ROTA_DA_COMUNIDADE}?${texto}` : ROTA_DA_COMUNIDADE
}

/**
 * A criação, já com o esporte escolhido quando a pessoa chega de um filtro dele: quem
 * tocou em "Criar o primeiro grupo de Surf" não deveria ter de escolher Surf de novo.
 */
export function urlDoGrupoNovo(esporte?: string | null): string {
  return esporte
    ? `${ROTA_DO_GRUPO_NOVO}?${new URLSearchParams({ esporte }).toString()}`
    : ROTA_DO_GRUPO_NOVO
}

/**
 * O quando do grupo em uma linha curta, como o card do design escreve: "Terças e quintas ·
 * 6h". É a mesma frase de `horarioEscrito`, com o ponto no lugar da última vírgula — a que
 * separa os dias da hora. As outras vírgulas são da lista de dias ("Segundas, quartas e
 * sextas") e ficam.
 */
export function horarioCurto(dias: readonly number[] | null, hora: string | null): string | null {
  const frase = horarioEscrito(dias, hora)

  if (frase === null) return null

  const corte = frase.lastIndexOf(', ')
  return corte === -1 ? frase : `${frase.slice(0, corte)} · ${frase.slice(corte + 2)}`
}

/**
 * Os níveis como a lista do filtro os oferece, e como a pílula mostra o escolhido.
 *
 * Mais curtos que `rotuloDoNivel` porque a pílula divide a largura do celular com outras
 * duas: "Para quem está começando" não cabe em um terço de 360 px, "Começando" cabe.
 */
const NIVEL_NO_FILTRO: Record<Nivel, { rotulo: string; curto: string }> = {
  iniciante: { rotulo: 'Para quem está começando', curto: 'Começando' },
  intermediario: { rotulo: 'Intermediário', curto: 'Intermediário' },
  avancado: { rotulo: 'Avançado', curto: 'Avançado' },
  todos: { rotulo: 'Todos os níveis', curto: 'Todos os níveis' },
}

export function nivelNoFiltro(nivel: Nivel): { rotulo: string; curto: string } {
  return NIVEL_NO_FILTRO[nivel]
}

/**
 * A ordem dos esportes na lista do filtro: o esporte ativo primeiro, com a marca "seu
 * esporte", e depois os outros na ordem do resultado mais recente (brief W2-C01). O que o
 * resultado não trouxer — conta sem quiz, catálogo com esporte novo — vai para o fim, em
 * ordem alfabética, para que nenhum esporte suma do filtro.
 */
export function ordemDosEsportes<T extends { slug: string; name: string }>({
  catalogo,
  doResultado,
  ativo,
}: {
  catalogo: readonly T[]
  /** Os slugs na ordem do ranking do resultado mais recente, ou vazio sem resultado. */
  doResultado: readonly string[]
  ativo: string | null
}): { ativo: T | null; outros: T[] } {
  const porSlug = new Map(catalogo.map((esporte) => [esporte.slug, esporte]))
  const doAtivo = ativo ? (porSlug.get(ativo) ?? null) : null

  const vistos = new Set<string>(doAtivo ? [doAtivo.slug] : [])
  const outros: T[] = []

  for (const slug of doResultado) {
    const esporte = porSlug.get(slug)
    if (!esporte || vistos.has(slug)) continue
    vistos.add(slug)
    outros.push(esporte)
  }

  const resto = catalogo
    .filter((esporte) => !vistos.has(esporte.slug))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  return { ativo: doAtivo, outros: [...outros, ...resto] }
}

/**
 * A frase que o leitor de tela ouve quando o filtro muda (NOTAS.md: "a mudança de filtro
 * é anunciada em `aria-live`"). Diz o filtro e quantos grupos vieram, que é o que quem
 * enxerga percebe de relance ao ver a lista trocar.
 */
export function anuncioDoFiltro({
  esporte,
  cidade,
  nivel,
  quantidade,
}: {
  esporte: string | null
  cidade: string | null
  nivel: Nivel | null
  quantidade: number
}): string {
  const partes = [`Mostrando grupos de ${esporte ?? 'todos os esportes'}`]

  if (cidade) partes.push(`em ${cidade}`)
  if (nivel) partes.push(`(${rotuloDoNivel(nivel).toLowerCase()})`)

  const contagem =
    quantidade === 0
      ? 'Nenhum grupo encontrado.'
      : quantidade === 1
        ? '1 grupo.'
        : `${quantidade} grupos.`

  return `${partes.join(' ')}. ${contagem}`
}
