'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

import type { EstadoDoGrupo } from './estado'
import { ROTA_DA_COMUNIDADE, rotaDoGrupo } from './rotas'
import { esquemaDeGrupoEditado, esquemaDeGrupoNovo, esquemaDeIdDeGrupo } from './schemas'

/**
 * As escritas da comunidade.
 *
 * Regra 2 do rebuild-plan: o cliente nunca chama `insert` direto, e o Zod valida na
 * entrada. Regra 3: a autorização é conferida aqui **também**, não só pela RLS.
 *
 * Aqui a regra 3 tem uma forma concreta e vale dizer qual. A policy de insert de
 * `groups` exige `auth.uid() = created_by`, então o `created_by` precisa vir escrito no
 * payload — sem ele o Postgres recusa com `42501`, que é a mensagem errada para a tela.
 * Quem o escreve é esta action, a partir do `getUser()`, nunca o formulário: campo
 * oculto com id de usuário é a mesma ideia de mandar o preço no carrinho.
 */

/** Uma entrada duplicada em `group_members` — a PK composta da migration 010. */
const CHAVE_DUPLICADA = '23505'

/**
 * Cria o grupo e leva quem criou para a página dele.
 *
 * O papel de admin **não** é inserido aqui: quem o dá é o trigger
 * `groups_creator_admin`, na mesma transação do insert. É o que permite a policy de
 * `group_members` exigir `role = 'membro'` em todo insert vindo do cliente — sem essa
 * divisão, "entrar em nome próprio" viraria "entrar como admin em qualquer grupo".
 */
export async function criarGrupo(
  _estadoAnterior: EstadoDoGrupo,
  formData: FormData,
): Promise<EstadoDoGrupo> {
  const bruto = camposDoFormulario(formData)

  // Devolvido em toda saída de erro, para ninguém redigitar o formulário inteiro. Os
  // dias saem como string única porque `valores` é um mapa de texto — o formulário os
  // remarca a partir daí.
  const valores = { ...bruto, meetsDays: bruto.meetsDays.join(',') }

  const resultado = esquemaDeGrupoNovo.safeParse(bruto)

  if (!resultado.success) {
    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros: resultado.error.flatten().fieldErrors,
      valores,
    }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // O middleware já barrou quem não tem sessão antes do render. Isto é a segunda linha,
  // para o caso de a action ser chamada fora da página que ela serve.
  if (!user) {
    return {
      status: 'erro',
      mensagem: 'Sua sessão expirou. Entre de novo para criar o grupo.',
      valores,
    }
  }

  // O banco não consegue dizer que a quadra de natação não serve para um grupo de
  // corrida: a FK só exige que o local exista. A coerência entre local, esporte e
  // cidade é regra de negócio, e é aqui que ela mora.
  if (resultado.data.locationId !== null) {
    const local = await conferirLocal(resultado.data)

    if (local !== null) {
      return {
        status: 'erro',
        mensagem: 'Confira os campos destacados.',
        erros: { locationId: [local] },
        valores,
      }
    }
  }

  const { data, error } = await supabase
    .from('groups')
    .insert({
      name: resultado.data.name,
      sport_slug: resultado.data.sportSlug,
      city_id: resultado.data.cityId,
      location_id: resultado.data.locationId,
      level: resultado.data.level,
      description: resultado.data.description,
      contact_url: resultado.data.contactUrl,
      // As duas colunas andam juntas por constraint: nenhum dia marcado é "não
      // informou", e aí a hora também é `null`, mesmo que o campo tenha algo.
      meets_days: resultado.data.meetsDays.length > 0 ? resultado.data.meetsDays : null,
      meets_time: resultado.data.meetsDays.length > 0 ? resultado.data.meetsTime : null,
      created_by: user.id,
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[comunidade] falha ao criar o grupo', { message: error?.message })
    return {
      status: 'erro',
      mensagem: 'Não foi possível criar o grupo agora. Tente de novo em instantes.',
      valores,
    }
  }

  revalidatePath(ROTA_DA_COMUNIDADE)
  redirect(rotaDoGrupo(data.id))
}

/**
 * Edita o grupo. Só admin.
 *
 * A autorização é conferida **aqui e** na policy `groups: só admin edita`, que chama
 * `is_admin()` — regra 3 do rebuild-plan, defesa em profundidade. E há uma terceira
 * barreira que não é código deste arquivo: o `grant update` é por coluna (migrations
 * 010 e 012), então `created_by` e `created_at` estão fora do alcance de qualquer
 * update vindo da API, admin ou não.
 *
 * O esporte, a cidade e o local **não** entram na edição. Mudá-los depois que gente
 * entrou transformaria o grupo em outro, sem avisar quem já está dentro — quem quer
 * outro esporte cria outro grupo, que é barato.
 */
export async function editarGrupo(
  _estadoAnterior: EstadoDoGrupo,
  formData: FormData,
): Promise<EstadoDoGrupo> {
  const id = esquemaDeIdDeGrupo.safeParse(texto(formData, 'grupo'))

  if (!id.success) {
    console.error('[comunidade] edição sem grupo válido')
    redirect(ROTA_DA_COMUNIDADE)
  }

  const bruto = camposDoFormulario(formData)
  const valores = { ...bruto, meetsDays: bruto.meetsDays.join(',') }
  const resultado = esquemaDeGrupoEditado.safeParse(bruto)

  if (!resultado.success) {
    return {
      status: 'erro',
      mensagem: 'Confira os campos destacados.',
      erros: resultado.error.flatten().fieldErrors,
      valores,
    }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      status: 'erro',
      mensagem: 'Sua sessão expirou. Entre de novo para salvar.',
      valores,
    }
  }

  const { data: admin } = await supabase.rpc('is_admin', { target_group: id.data })

  if (admin !== true) {
    return {
      status: 'erro',
      mensagem: 'Só quem administra o grupo pode editá-lo.',
      valores,
    }
  }

  const { error } = await supabase
    .from('groups')
    .update({
      name: resultado.data.name,
      level: resultado.data.level,
      description: resultado.data.description,
      contact_url: resultado.data.contactUrl,
      meets_days: resultado.data.meetsDays.length > 0 ? resultado.data.meetsDays : null,
      meets_time: resultado.data.meetsDays.length > 0 ? resultado.data.meetsTime : null,
    })
    .eq('id', id.data)

  if (error) {
    console.error('[comunidade] falha ao editar o grupo', { message: error.message })
    return {
      status: 'erro',
      mensagem: 'Não foi possível salvar agora. Tente de novo em instantes.',
      valores,
    }
  }

  revalidatePath(ROTA_DA_COMUNIDADE)
  revalidatePath(rotaDoGrupo(id.data))
  redirect(rotaDoGrupo(id.data))
}

/**
 * Entra no grupo, em nome próprio e como membro comum.
 *
 * `role: 'membro'` vai escrito mesmo sendo o default da coluna. Não é redundância
 * inútil: é o valor que a policy exige no `with check`, e deixá-lo implícito faria a
 * autorização depender de um default que um dia alguém pode mudar sem olhar a policy.
 *
 * Entrar duas vezes não é erro. A chave primária composta recusa a segunda com `23505`,
 * e a resposta certa para "clicou em Entrar de novo" é a mesma de "entrou": a pessoa
 * está no grupo. Era exatamente aqui que o protótipo tentava um `update({})` vazio como
 * contorno, que retornava sucesso sem afetar linha nenhuma e inflava a contagem.
 */
export async function entrarNoGrupo(formData: FormData): Promise<void> {
  const grupo = esquemaDeIdDeGrupo.safeParse(texto(formData, 'grupo'))

  if (!grupo.success) {
    console.error('[comunidade] pedido de entrada sem grupo válido')
    redirect(ROTA_DA_COMUNIDADE)
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/entrar')

  const { error } = await supabase.from('group_members').insert({
    group_id: grupo.data,
    user_id: user.id,
    role: 'membro',
  })

  if (error && error.code !== CHAVE_DUPLICADA) {
    console.error('[comunidade] falha ao entrar no grupo', { message: error.message })
  }

  revalidatePath(ROTA_DA_COMUNIDADE)
  revalidatePath(rotaDoGrupo(grupo.data))
}

/**
 * Sai do grupo.
 *
 * O `eq('user_id', …)` é o que faz o delete ser sobre mim. A policy já impede apagar
 * linha alheia, mas sem o filtro o comando *pediria* para apagar a lista inteira do
 * grupo — e a diferença entre "a RLS aparou o pedido" e "o pedido era o certo" é a
 * regra 3 inteira.
 *
 * Sair de um grupo em que não se está não dá erro: o delete não afeta linha nenhuma e o
 * banco responde 204. A tela não precisa tratar isso, porque o estado final é o que a
 * pessoa pediu.
 *
 * ⚠️ O último admin pode sair, e o grupo fica sem ninguém que o edite. É o que o banco
 * permite (a policy de delete é `auth.uid() = user_id`, sem exceção para admin) e não há
 * tela de promover para oferecer como alternativa. Barrar aqui prenderia quem criou o
 * grupo dentro dele, sem saída — então o caminho fica aberto, e a decisão de fechá-lo é
 * de produto, não desta action.
 */
export async function sairDoGrupo(formData: FormData): Promise<void> {
  const grupo = esquemaDeIdDeGrupo.safeParse(texto(formData, 'grupo'))

  if (!grupo.success) {
    console.error('[comunidade] pedido de saída sem grupo válido')
    redirect(ROTA_DA_COMUNIDADE)
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/entrar')

  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', grupo.data)
    .eq('user_id', user.id)

  if (error) {
    console.error('[comunidade] falha ao sair do grupo', { message: error.message })
  }

  revalidatePath(ROTA_DA_COMUNIDADE)
  revalidatePath(rotaDoGrupo(grupo.data))
}

/**
 * O local escolhido serve para este grupo? Devolve a mensagem do erro, ou `null` quando
 * está tudo certo.
 *
 * Lê `sport_locations`, que é leitura pública por RLS (migration 007), então não há
 * autorização a conferir — só coerência.
 */
async function conferirLocal(campos: {
  locationId: string | null
  sportSlug: string
  cityId: string
}): Promise<string | null> {
  if (campos.locationId === null) return null

  const supabase = await createClient()

  const { data, error } = await supabase
    .from('sport_locations')
    .select('sport_slug, city_id')
    .eq('id', campos.locationId)
    .maybeSingle()

  if (error) {
    console.error('[comunidade] falha ao conferir o local', { message: error.message })
    return 'Não foi possível conferir o local agora. Tente de novo em instantes.'
  }

  if (!data) return 'Esse local não está na nossa base.'
  if (data.sport_slug !== campos.sportSlug) return 'Esse local não é desse esporte.'
  if (data.city_id !== campos.cityId) return 'Esse local não fica na cidade escolhida.'

  return null
}

/**
 * Os campos que criar e editar compartilham, lidos uma vez só.
 *
 * `getAll` para os dias: são um checkbox por dia, e `get` devolveria só o primeiro
 * marcado — o grupo de terça e quinta viraria grupo de terça, sem erro nenhum.
 */
function camposDoFormulario(formData: FormData) {
  return {
    name: texto(formData, 'name'),
    sportSlug: texto(formData, 'sportSlug'),
    cityId: texto(formData, 'cityId'),
    locationId: texto(formData, 'locationId'),
    level: texto(formData, 'level'),
    description: texto(formData, 'description'),
    contactUrl: texto(formData, 'contactUrl'),
    meetsDays: formData.getAll('meetsDays').filter((v): v is string => typeof v === 'string'),
    meetsTime: texto(formData, 'meetsTime'),
  }
}

/** `FormData.get` devolve `File | string | null`; as actions só querem texto. */
function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo)
  return typeof valor === 'string' ? valor : ''
}
