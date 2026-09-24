'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'
import { cidadeDaLocalizacao } from '@/features/locations/ceps'
import { distanciaEscrita, RAIOS } from '@/features/locations/domain/distancia'
import { locaisProximos } from '@/features/locations/queries'
import { findSport } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

/**
 * Troca o esporte ativo da conta pela escolha da pessoa na home (D12, critério 9 da #71).
 *
 * O update vai com a sessão da própria pessoa: a política "profiles: edito o meu" limita a
 * linha, o grant de coluna da migration 013 limita a coluna, e a chave estrangeira para
 * `sports` recusa slug fora do catálogo. O `findSport` aqui só poupa a ida ao banco com um
 * slug que já se sabe inválido.
 *
 * Quem redesenha a tela é o `revalidatePath`: a resposta da action já traz a home com o
 * esporte novo nos blocos 3 e 4 — e com a contagem de grupos dele —, sem uma segunda leitura
 * pelo cliente. E invalida a cópia da home que o roteador guardou, para que o voltar do
 * navegador não reabra a home com o esporte de antes.
 *
 * Não diz por que falhou: para a pessoa, sessão expirada, rede e banco dão no mesmo "Não
 * conseguimos trocar agora. Tente de novo.", e o esporte anterior continua ativo.
 */
export async function trocarEsporteAtivo(slug: string): Promise<{ ok: boolean }> {
  const esporte = typeof slug === 'string' ? findSport(slug) : undefined
  if (!esporte) return { ok: false }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false }

  const { error } = await supabase
    .from('profiles')
    .update({ active_sport_slug: esporte.slug })
    .eq('id', user.id)

  if (error) {
    console.error('[home] falha ao trocar o esporte ativo', { message: error.message })
    return { ok: false }
  }

  revalidatePath(ROTA_DA_PAGINA_INICIAL)
  return { ok: true }
}

const esquemaDaLocalizacao = z.object({
  esporte: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

/** Quantos locais "Onde praticar" mostra: os três mais perto (canvas da home, #71). */
const LOCAIS_NA_HOME = 3

export type LocalPertoDaHome = { id: string; nome: string; distancia: string }

export type LocaisPertoDaHome =
  | { status: 'ok'; locais: LocalPertoDaHome[] }
  /** Fora de Vitória, Vila Velha, Cariacica e Serra. */
  | { status: 'fora' }
  | { status: 'falha' }

/**
 * Os três locais do esporte ativo mais perto da localização atual, para "Onde praticar".
 *
 * É a mesma busca de `buscarPelaLocalizacao`, da tela de locais, com duas diferenças: vai
 * direto ao maior raio oferecido, porque a home mostra três e não tem como trocar de raio, e
 * devolve só o que o atalho mostra — nome e distância. A lista completa, com mapa, é a da tela
 * de locais, a um toque em "Ver todos".
 *
 * A localização vale só para esta busca, como lá (decisão normativa da #64): chega no corpo
 * da action, não vai para a URL, não é gravada nem registrada em log.
 */
export async function locaisPertoDaHome(entrada: {
  esporte: string
  latitude: number
  longitude: number
}): Promise<LocaisPertoDaHome> {
  const dados = esquemaDaLocalizacao.safeParse(entrada)
  const esporte = dados.success ? findSport(dados.data.esporte) : undefined
  if (!dados.success || !esporte) return { status: 'falha' }

  const { latitude, longitude } = dados.data

  if (!(await cidadeDaLocalizacao(latitude, longitude))) return { status: 'fora' }

  try {
    // O maior raio oferecido: a Grande Vitória inteira, para que "os três mais perto" quase
    // sempre sejam três.
    const raioEmKm = Math.max(...RAIOS)
    const locais = await locaisProximos(esporte.slug, latitude, longitude, raioEmKm * 1000)

    return {
      status: 'ok',
      locais: locais.slice(0, LOCAIS_NA_HOME).map((local) => ({
        id: local.id,
        nome: local.name,
        distancia: distanciaEscrita(local.distance_meters),
      })),
    }
  } catch (erro) {
    console.error('[home] falha na busca dos locais perto', {
      message: erro instanceof Error ? erro.message : String(erro),
    })
    return { status: 'falha' }
  }
}
