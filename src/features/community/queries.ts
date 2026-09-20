import { SPORTS } from '@/features/sports/catalog'
import type { Sport } from '@/features/sports/domain/sport'
import { createClient } from '@/lib/supabase/server'

import { ehNivel, ehPapel, type Nivel, type Papel } from './domain/grupo'
import { esquemaDeIdDeGrupo, type FiltrosDaBusca } from './schemas'

/**
 * As leituras da comunidade.
 *
 * Duas convenções valem em todas, e são as mesmas do resto do projeto:
 *
 *   - **lista que falha lança.** Erro numa listagem é falha de infraestrutura, não caso
 *     de uso, e devolver `[]` diria "não existe grupo" — que é mentira e parece tela
 *     funcionando. Lançar deixa o Next mostrar o boundary;
 *   - **leitura por id devolve `null`.** Id malformado, grupo inexistente e erro de
 *     leitura viram a mesma coisa, porque a tela trata os três como 404.
 *
 * E uma que é específica daqui: `group_members` tem RLS por participação, então
 * `select` sem filtro de usuário devolve **todo mundo dos meus grupos**, não as minhas
 * linhas. Onde a pergunta for sobre mim, o `eq('user_id', …)` não é a redundância
 * deliberada da regra 3 — é o que faz a consulta responder o que foi perguntada.
 */

export type LocalDoGrupo = {
  id: string
  nome: string
}

export type Grupo = {
  id: string
  nome: string
  /** O slug gravado, sempre. Serve de rótulo quando o catálogo não resolver. */
  esporteSlug: string
  /**
   * O esporte do catálogo, quando ele tem o slug.
   *
   * `null` não deveria acontecer: `groups.sport_slug` tem FK para `sports`, e o
   * `e2e/catalogo-no-banco.spec.ts` compara a tabela com o array a cada CI. Mas as duas
   * cópias podem divergir por alguns minutos durante um deploy, e um grupo sumir da
   * lista por causa disso seria pior do que aparecer com o slug no lugar do nome.
   */
  esporte: Sport | null
  nivel: Nivel | null
  /** Como é o treino e como participar. `null` = o grupo ainda não disse. */
  descricao: string | null
  /**
   * Link de convite do WhatsApp ou do Instagram, já filtrado por allowlist no banco e
   * na action (migration 012). É a ponte para onde o grupo de fato conversa — chat
   * dentro do Sportify é v4, e por decisão de produto.
   */
  contato: string | null
  /** Dias em ISO-8601 (1 = segunda). Anda junto com `horario`, por constraint. */
  dias: number[] | null
  /** Hora de relógio, "HH:MM:SS". Sem fuso de propósito — ver a migration 012. */
  horario: string | null
  cidade: string
  /** `null` quando o grupo é só da cidade — decisão B do data-model §8. */
  local: LocalDoGrupo | null
  membros: number
}

export type GrupoComPapel = Grupo & { meuPapel: Papel }

export type DetalheDoGrupo = Grupo & {
  criadoEm: string
  souMembro: boolean
  /** `null` para quem não entrou. Quem criou é `'admin'`, por trigger. */
  meuPapel: Papel | null
}

export type Membro = {
  id: string
  nome: string
  avatarPath: string | null
  papel: Papel
  entrouEm: string
}

/** As colunas do grupo que toda listagem precisa, escritas uma vez só. */
const COLUNAS_DO_GRUPO =
  'id, name, sport_slug, level, description, contact_url, meets_days, meets_time, created_at, cities(name), sport_locations(id, name)'

const POR_SLUG = new Map(SPORTS.map((esporte) => [esporte.slug, esporte]))

/** A forma que o `select` acima entrega, antes de virar `Grupo`. */
type LinhaDeGrupo = {
  id: string
  name: string
  sport_slug: string
  level: string | null
  description: string | null
  contact_url: string | null
  meets_days: number[] | null
  meets_time: string | null
  created_at: string
  cities: { name: string } | null
  sport_locations: { id: string; name: string } | null
}

function paraGrupo(linha: LinhaDeGrupo, membros: number): Grupo {
  return {
    id: linha.id,
    nome: linha.name,
    esporteSlug: linha.sport_slug,
    esporte: POR_SLUG.get(linha.sport_slug) ?? null,
    nivel: ehNivel(linha.level) ? linha.level : null,
    descricao: linha.description,
    contato: linha.contact_url,
    dias: linha.meets_days,
    horario: linha.meets_time,
    // `city_id` é `not null`, então o embed só viria nulo se a cidade sumisse da
    // tabela de referência — que nenhuma migration faz. A queda é para string vazia
    // em vez de `!` para o tipo continuar honesto.
    cidade: linha.cities?.name ?? '',
    local: linha.sport_locations
      ? { id: linha.sport_locations.id, nome: linha.sport_locations.name }
      : null,
    membros,
  }
}

/**
 * A contagem de membros de vários grupos de uma vez.
 *
 * Existe como consulta separada por uma limitação medida, não por preferência: **o
 * PostgREST não embute `group_stats` a partir de `groups`.** Não há FK entre as duas —
 * `group_stats.group_id` deriva da PK de `groups`, e o PostgREST precisa de uma chave
 * estrangeira para montar o embed. O pedido volta `PGRST200`, nos dois sentidos e
 * também com hint explícito de FK:
 *
 *   Could not find a relationship between 'groups' and 'group_stats'
 *
 * (Curiosamente ele embute `group_stats` a partir de `group_members`, que **tem** FK
 * para `groups`. Depender dessa assimetria daria um caminho diferente para cada tela,
 * então todas passam por aqui.)
 *
 * Grupo sem linha no mapa conta zero. Isso só acontece se o último membro sair, já que
 * o trigger `groups_creator_admin` põe quem criou lá dentro.
 */
async function contagensDeMembros(ids: readonly string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map()

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('group_stats')
    .select('group_id, member_count')
    .in('group_id', ids)

  if (error) {
    throw new Error(`Falha ao contar os membros: ${error.message}`)
  }

  return new Map(
    data.flatMap((linha) =>
      linha.group_id === null ? [] : [[linha.group_id, linha.member_count ?? 0] as const],
    ),
  )
}

async function comContagem(linhas: readonly LinhaDeGrupo[]): Promise<Grupo[]> {
  const contagens = await contagensDeMembros(linhas.map((linha) => linha.id))
  return linhas.map((linha) => paraGrupo(linha, contagens.get(linha.id) ?? 0))
}

/**
 * Os grupos que qualquer conta autenticada descobre — a tela de busca.
 *
 * Sem filtro de participação de propósito: grupo é aberto (decisão A, §8), e a política
 * `groups: qualquer autenticado descobre` já é a regra inteira. O que não aparece aqui é
 * a lista de nomes, que exige entrar; a contagem vem junto, e é exatamente para isso que
 * `group_stats` existe.
 */
export async function listarGrupos(filtros: FiltrosDaBusca = {}, limite = 50): Promise<Grupo[]> {
  const supabase = await createClient()

  let consulta = supabase.from('groups').select(COLUNAS_DO_GRUPO)

  if (filtros.esporte) consulta = consulta.eq('sport_slug', filtros.esporte)
  if (filtros.cidadeId) consulta = consulta.eq('city_id', filtros.cidadeId)
  if (filtros.nivel) consulta = consulta.eq('level', filtros.nivel)

  const { data, error } = await consulta.order('created_at', { ascending: false }).limit(limite)

  if (error) {
    throw new Error(`Falha ao carregar os grupos: ${error.message}`)
  }

  return comContagem(data)
}

/**
 * Quem treina nesta quadra.
 *
 * É o cruzamento da v2 com a v3, e a razão de `groups.location_id` existir: a base de
 * 961 locais é o que nenhum concorrente genérico copia, e esta é a consulta que a
 * transforma em comunidade. Vive aqui, e não em `features/locations`, porque o que ela
 * devolve é grupo — a tela de local a chama.
 */
export async function gruposDoLocal(locationId: string, limite = 20): Promise<Grupo[]> {
  const local = esquemaDeIdDeGrupo.safeParse(locationId)

  if (!local.success) return []

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('groups')
    .select(COLUNAS_DO_GRUPO)
    .eq('location_id', local.data)
    .order('created_at', { ascending: false })
    .limit(limite)

  if (error) {
    throw new Error(`Falha ao carregar os grupos do local: ${error.message}`)
  }

  return comContagem(data)
}

/**
 * Os grupos de quem está logado, com o papel em cada um.
 *
 * O `eq('user_id', …)` é obrigatório aqui, não decorativo: a policy de select de
 * `group_members` é `is_member(group_id)`, então sem ele a consulta devolve uma linha
 * por pessoa de cada grupo meu — o mesmo grupo repetido tantas vezes quantos forem os
 * membros. Foi medido contra o banco antes de virar código.
 */
export async function meusGrupos(): Promise<GrupoComPapel[]> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return []

  const { data, error } = await supabase
    .from('group_members')
    .select(`role, groups(${COLUNAS_DO_GRUPO})`)
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false })

  if (error) {
    throw new Error(`Falha ao carregar seus grupos: ${error.message}`)
  }

  const linhas = data.flatMap((linha) => (linha.groups ? [linha.groups as LinhaDeGrupo] : []))
  const grupos = await comContagem(linhas)
  const papeis = new Map(
    data.flatMap((linha) => (linha.groups ? [[linha.groups.id, linha.role] as const] : [])),
  )

  return grupos.map((grupo) => ({
    ...grupo,
    meuPapel: ehPapel(papeis.get(grupo.id)) ? (papeis.get(grupo.id) as Papel) : 'membro',
  }))
}

/**
 * Um grupo pelo id, com a contagem e a minha situação nele.
 *
 * As três consultas são independentes e vão juntas: a página do grupo é uma só, e
 * encadeá-las somaria três idas ao banco em série para montar um cabeçalho.
 *
 * A consulta da participação lê a **minha** linha, e é assim que "sou membro?" se
 * responde sem uma chamada a mais: quem não entrou não enxerga linha nenhuma de
 * `group_members` daquele grupo, então zero linhas e "não sou membro" são a mesma
 * resposta — dada pela RLS, não por uma checagem no cliente.
 */
export async function grupoPorId(id: string): Promise<DetalheDoGrupo | null> {
  const identificador = esquemaDeIdDeGrupo.safeParse(id)

  if (!identificador.success) return null

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const [grupo, contagem, participacao] = await Promise.all([
    supabase.from('groups').select(COLUNAS_DO_GRUPO).eq('id', identificador.data).maybeSingle(),
    supabase
      .from('group_stats')
      .select('member_count')
      .eq('group_id', identificador.data)
      .maybeSingle(),
    supabase
      .from('group_members')
      .select('role')
      .eq('group_id', identificador.data)
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  if (grupo.error) {
    console.error('[comunidade] falha ao ler o grupo', { message: grupo.error.message })
    return null
  }

  if (!grupo.data) return null

  const papel = participacao.data?.role

  return {
    ...paraGrupo(grupo.data as LinhaDeGrupo, contagem.data?.member_count ?? 0),
    criadoEm: grupo.data.created_at,
    souMembro: participacao.data !== null,
    meuPapel: ehPapel(papel) ? papel : null,
  }
}

/**
 * Os membros do grupo, para a página dele.
 *
 * **Passa por `public_profiles`, nunca por `profiles`** — é a regra derivada da decisão
 * C (§8), e a que vale checar em revisão de código. A view devolve `display_name` e
 * `avatar_path` de quem divide grupo com a sessão; `birth_year`, `city_id`,
 * `neighborhood` e `postal_code` não estão nela.
 *
 * Para quem não é membro, a lista volta vazia: a policy de `group_members` é
 * `is_member(group_id)`. A tela usa isso como "entre para ver quem está aqui", e não
 * como erro — daí o `[]` em vez de exceção quando não há o que mostrar.
 */
export async function membrosDoGrupo(id: string, limite = 100): Promise<Membro[]> {
  const identificador = esquemaDeIdDeGrupo.safeParse(id)

  if (!identificador.success) return []

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('group_members')
    .select('role, joined_at, public_profiles(id, display_name, avatar_path)')
    .eq('group_id', identificador.data)
    .order('joined_at', { ascending: true })
    .limit(limite)

  if (error) {
    throw new Error(`Falha ao carregar os membros: ${error.message}`)
  }

  return data.flatMap((linha) => {
    const perfil = linha.public_profiles

    // Sem perfil visível não há nome para mostrar. Não deveria acontecer — quem está
    // na lista divide grupo comigo, que é exatamente o filtro da view —, mas pular a
    // linha é melhor do que renderizar um membro anônimo.
    if (!perfil?.id || !perfil.display_name) return []

    return [
      {
        id: perfil.id,
        nome: perfil.display_name,
        avatarPath: perfil.avatar_path,
        papel: ehPapel(linha.role) ? linha.role : 'membro',
        entrouEm: linha.joined_at,
      },
    ]
  })
}

/**
 * O local que o formulário de criar grupo vai ancorar, resolvido a partir do `?local=`.
 *
 * Devolve o esporte e a cidade junto porque é isso que o formulário usa para já vir
 * preenchido: quem escolheu a quadra de vôlei de Camburi não deveria ter de repetir
 * "vôlei" e "Vitória" logo em seguida.
 *
 * Não é autorização nem validação — `sport_locations` é leitura pública (migration 007)
 * e quem confere a coerência antes do insert é `conferirLocal()`, na action. Aqui é só
 * o nome, para a tela poder dizer qual local é em vez de mostrar um uuid.
 */
export async function localParaGrupo(
  id: string,
): Promise<{ id: string; nome: string; sportSlug: string; cityId: string } | null> {
  const identificador = esquemaDeIdDeGrupo.safeParse(id)

  if (!identificador.success) return null

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('sport_locations')
    .select('id, name, sport_slug, city_id')
    .eq('id', identificador.data)
    .maybeSingle()

  if (error) {
    console.error('[comunidade] falha ao ler o local', { message: error.message })
    return null
  }

  if (!data) return null

  return { id: data.id, nome: data.name, sportSlug: data.sport_slug, cityId: data.city_id }
}
