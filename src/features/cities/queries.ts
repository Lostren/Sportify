import type { Database } from '@/lib/database.types'
import { createClient } from '@/lib/supabase/server'

export type Cidade = Pick<Database['public']['Tables']['cities']['Row'], 'id' | 'name' | 'state'>

/**
 * As cidades atendidas, para o select do cadastro e do perfil.
 *
 * Leitura pública por RLS (migration 001), então não exige sessão — o que importa,
 * porque quem está se cadastrando ainda não tem uma.
 *
 * Erro aqui é falha de infraestrutura, não caso de uso: lançar deixa o Next mostrar
 * o boundary de erro em vez de renderizar um select vazio que parece "sem cidades".
 */
export async function listarCidades(): Promise<Cidade[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('cities')
    .select('id, name, state')
    .order('name', { ascending: true })

  if (error) {
    throw new Error(`Falha ao carregar as cidades: ${error.message}`)
  }

  return data
}
