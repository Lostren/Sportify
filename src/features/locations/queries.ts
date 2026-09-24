import type { Database } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'

import type { Cobertura } from './domain/distancia'

/** Uma linha da RPC `nearby_locations` (migration 008). */
export type LocalProximo = Database['public']['Functions']['nearby_locations']['Returns'][number]

/**
 * Os locais de um esporte perto de um ponto, do mais perto ao mais longe.
 *
 * A RPC é `security invoker` e tem grant para `anon`: local de esporte é informação pública, e
 * a tela não exige sessão. Ela já ordena por distância e corta em 50.
 *
 * Erro aqui é falha de infraestrutura, não caso de uso: lançar deixa o Next mostrar o boundary
 * em vez de uma lista vazia, que nesta tela significa "não existe local" e seria mentira.
 */
export async function locaisProximos(
  esporte: string,
  latitude: number,
  longitude: number,
  raioEmMetros: number,
): Promise<LocalProximo[]> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('nearby_locations', {
    p_sport_slug: esporte,
    p_lat: latitude,
    p_lng: longitude,
    p_radius_meters: raioEmMetros,
  })

  if (error) {
    throw new Error(`Falha ao buscar os locais: ${error.message}`)
  }

  return data ?? []
}

/**
 * Quanto da base existe para esse par cidade × esporte (`city_sport_coverage`). `null` quando
 * o par nunca foi pesquisado — o que a tela diz com outras palavras que "não existe local".
 */
export async function coberturaDoEsporte(cidade: string, esporte: string): Promise<Cobertura> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('city_sport_coverage')
    .select('status, cities!inner(name)')
    .eq('sport_slug', esporte)
    .eq('cities.name', cidade)
    .maybeSingle()

  if (error) {
    throw new Error(`Falha ao carregar a cobertura: ${error.message}`)
  }

  return (data?.status as Cobertura) ?? null
}

/**
 * Se o esporte tem ao menos um local em alguma das quatro cidades.
 *
 * Existe para o estado "esporte sem nenhum local" do design (W2-L01): cinco esportes do
 * catálogo ainda não têm local nenhum, e o esporte ativo da home pode ser qualquer um dos 20.
 * Sem esta pergunta, a tela pediria o CEP ou a localização para só então dizer que não há nada.
 *
 * `head: true` com `count`: a resposta é só o número, sem linha nenhuma.
 */
export async function esporteTemLocais(esporte: string): Promise<boolean> {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('sport_locations')
    .select('id', { count: 'exact', head: true })
    .eq('sport_slug', esporte)

  if (error) {
    throw new Error(`Falha ao contar os locais: ${error.message}`)
  }

  return (count ?? 0) > 0
}
