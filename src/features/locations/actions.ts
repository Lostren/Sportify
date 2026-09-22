'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { enderecoDaConta } from '@/features/auth/endereco-da-conta'
import { findSport } from '@/features/sports/catalog'
import { createClient } from '@/lib/supabase/server'

import { cidadeDaLocalizacao } from './ceps'
import { avisoDeCobertura, RAIOS, type Raio } from './domain/distancia'
import { resolverCep } from './endereco'
import { coberturaDoEsporte, locaisProximos, type LocalProximo } from './queries'

/**
 * A busca por CEP da tela de locais.
 *
 * Era um `<form method="get">`, e virou action porque agora ela grava (critério 30 da issue
 * #64): com sessão, o CEP válido e reconhecido passa a ser o CEP da conta, e escrita não
 * acontece em GET — abrir um link compartilhado com o CEP de outra pessoa trocaria o seu.
 *
 * A busca continua na URL, para o link ser compartilhável: a action grava e redireciona para
 * `?cep=`. O CEP recusado vai para a URL como foi digitado, e a página o recusa lá, com a
 * mesma mensagem de antes. Sem JavaScript, o formulário continua funcionando.
 */
export async function buscarPorCep(formData: FormData): Promise<void> {
  const esporte = findSport(String(formData.get('esporte') ?? ''))
  if (!esporte) redirect('/')

  const digitado = String(formData.get('cep') ?? '').trim()
  const cep = await resolverCep(digitado)

  // `resolverCep` aceita vazio como "sem CEP", que no perfil apaga o CEP. Aqui vazio é só
  // uma busca sem origem, e não pode apagar nada: só grava quem trouxe um CEP de verdade.
  if (cep.ok && cep.postalCode) {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const { error } = await supabase
        .from('profiles')
        .update(await enderecoDaConta(cep))
        .eq('id', user.id)

      // A busca vale mais que a gravação: falhar em guardar não impede de listar.
      if (error) {
        console.error('[locais] falha ao gravar o CEP da busca', { message: error.message })
      }
    }
  }

  const naUrl = cep.ok && cep.postalCode ? cep.postalCode : digitado
  redirect(`/locais/${esporte.slug}?${new URLSearchParams({ cep: naUrl })}`)
}

const esquemaDaLocalizacao = z.object({
  esporte: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  raioEmKm: z.number().refine((r): r is Raio => (RAIOS as readonly number[]).includes(r)),
})

export type BuscaPelaLocalizacao =
  | { status: 'ok'; locais: LocalProximo[]; aviso: string | null; raioEmKm: number }
  /** Fora de Vitória, Vila Velha, Cariacica e Serra (critério 29). */
  | { status: 'fora' }
  | { status: 'falha' }

/**
 * A busca a partir da localização atual.
 *
 * A localização vale só para esta busca (decisão normativa da issue #64): ela chega aqui no
 * corpo de uma action, e não na URL, e não é gravada nem registrada em log. A tela a guarda na
 * memória da página para trocar de raio, e mais nada.
 */
export async function buscarPelaLocalizacao(entrada: {
  esporte: string
  latitude: number
  longitude: number
  raioEmKm: number
}): Promise<BuscaPelaLocalizacao> {
  const dados = esquemaDaLocalizacao.safeParse(entrada)
  const esporte = dados.success ? findSport(dados.data.esporte) : undefined
  if (!dados.success || !esporte) return { status: 'falha' }

  const { latitude, longitude, raioEmKm } = dados.data

  const cidade = await cidadeDaLocalizacao(latitude, longitude)
  if (!cidade) return { status: 'fora' }

  try {
    const [locais, cobertura] = await Promise.all([
      locaisProximos(esporte.slug, latitude, longitude, raioEmKm * 1000),
      coberturaDoEsporte(cidade, esporte.slug),
    ])

    return {
      status: 'ok',
      locais,
      aviso: avisoDeCobertura(cobertura, esporte.name.toLowerCase(), cidade, locais.length),
      raioEmKm,
    }
  } catch (erro) {
    // Na busca por CEP, a falha de infraestrutura vai para o boundary do Next. Aqui a página
    // já está aberta e o CEP continua ao lado: dizer isso é melhor que derrubar a tela.
    console.error('[locais] falha na busca pela localização', {
      message: erro instanceof Error ? erro.message : String(erro),
    })
    return { status: 'falha' }
  }
}
