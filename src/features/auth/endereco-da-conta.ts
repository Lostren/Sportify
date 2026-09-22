import { listarCidades } from '@/features/cities/queries'
import type { Database } from '@/lib/database.types'

type Perfil = Database['public']['Tables']['profiles']['Update']

/**
 * As colunas de endereço da conta para um CEP já resolvido por `resolverCep`.
 *
 * A conta tem um CEP só (issue #64): o perfil o edita e a busca de locais o grava, e os dois
 * caminhos passam por aqui. É o que mantém o critério 5 nos dois — a cidade da conta é sempre
 * a do CEP, e uma segunda cópia desta regra acabaria discordando da primeira.
 *
 * O nome da cidade vem de `data/ceps/*.json` e é o mesmo de `cities.name`: as quatro cidades
 * dos arquivos são as quatro da tabela. Se um dia divergirem, o CEP é gravado sem cidade, em
 * vez de recusar quem digitou um CEP válido.
 */
export async function enderecoDaConta(cep: {
  postalCode: string | null
  cidade: string | null
}): Promise<Required<Pick<Perfil, 'postal_code' | 'city_id'>>> {
  const cityId = cep.cidade
    ? ((await listarCidades()).find((cidade) => cidade.name === cep.cidade)?.id ?? null)
    : null

  return { postal_code: cep.postalCode, city_id: cityId }
}
