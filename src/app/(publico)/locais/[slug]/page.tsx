import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BuscaPorCep } from '@/features/locations/components/busca-por-cep'
import { ListaDeLocais } from '@/features/locations/components/lista-de-locais'
import { pontoDoCep } from '@/features/locations/ceps'
import { avisoDeCobertura } from '@/features/locations/domain/distancia'
import { coberturaDoEsporte, locaisProximos } from '@/features/locations/queries'
import { findSport } from '@/features/sports/catalog'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ cep?: string; raio?: string }>
}

/** Os raios oferecidos, em quilômetros. 5 é o padrão da RPC; 15 cobre a Grande Vitória. */
const RAIOS = [5, 15] as const

/** O `limit 50` da `nearby_locations` (migration 008), que a tela precisa dizer em voz alta. */
const LIMITE_DA_RPC = 50

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const sport = findSport(slug)
  if (!sport) return {}

  return {
    title: `Onde praticar ${sport.name}`,
    description: `Locais de ${sport.name.toLowerCase()} em Vitória, Vila Velha, Cariacica e Serra, com endereço e distância a partir do seu CEP.`,
    alternates: { canonical: `/locais/${sport.slug}` },
  }
}

export default async function LocaisPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { cep: cepDigitado, raio } = await searchParams
  const sport = findSport(slug)
  if (!sport) notFound()

  // O CEP vem da URL, então pode vir qualquer coisa: "29060-900", "29060900" ou lixo.
  const digitos = (cepDigitado ?? '').replace(/\D/g, '')
  const cepValido = /^\d{8}$/.test(digitos)
  const origem = cepValido ? await pontoDoCep(digitos) : null
  const raioEmKm = RAIOS.find((r) => String(r) === raio) ?? RAIOS[0]

  const erroDoCep = !cepDigitado
    ? undefined
    : !cepValido
      ? 'Escreva os oito números do CEP, como 29060-900.'
      : !origem
        ? 'Esse CEP não é de Vitória, Vila Velha, Cariacica ou Serra — as cidades que pesquisamos.'
        : undefined

  const [locais, cobertura] = origem
    ? await Promise.all([
        locaisProximos(sport.slug, origem.latitude, origem.longitude, raioEmKm * 1000),
        coberturaDoEsporte(origem.cidade, sport.slug),
      ])
    : [[], null]

  const aviso = origem
    ? avisoDeCobertura(cobertura, sport.name.toLowerCase(), origem.cidade, locais.length)
    : null

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight text-balance">
          Onde praticar {sport.name}
        </h1>
        <p className="text-text-2 leading-relaxed">
          Locais reais em Vitória, Vila Velha, Cariacica e Serra. Cada um entrou com prova de que
          existe e está aberto — nenhum veio de palpite.
        </p>
      </header>

      <BuscaPorCep acao={`/locais/${sport.slug}`} cep={cepDigitado} erro={erroDoCep} />

      {origem ? (
        <section className="space-y-4">
          {/* A RPC corta em 50 (migration 008): dizer "50 locais" faria passar por total o que
              é só o começo da lista. */}
          <h2 className="text-lg font-bold tracking-tight">
            {locais.length === 0
              ? `Nenhum local a até ${raioEmKm} km`
              : locais.length === LIMITE_DA_RPC
                ? `Os ${LIMITE_DA_RPC} locais mais perto, a até ${raioEmKm} km`
                : `${locais.length} ${locais.length === 1 ? 'local' : 'locais'} a até ${raioEmKm} km`}
          </h2>
          <p className="text-text-3 text-sm">
            A partir de {origem.bairro}, {origem.cidade}.
          </p>

          {aviso ? (
            <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
              {aviso}
            </p>
          ) : null}

          {locais.length > 0 ? <ListaDeLocais locais={locais} /> : null}

          {/* Aumentar o raio é um link, e não um botão com estado: a busca inteira já vive na
              URL, e assim continua funcionando sem JavaScript. */}
          <p className="text-text-3 text-sm">
            {RAIOS.filter((r) => r !== raioEmKm).map((r) => (
              <Link
                key={r}
                href={`/locais/${sport.slug}?cep=${digitos}&raio=${r}`}
                className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Procurar a até {r} km
              </Link>
            ))}
          </p>
        </section>
      ) : (
        <p className="text-text-3 text-sm">
          Digite o CEP para ver os locais mais perto de você, do mais próximo ao mais distante.
        </p>
      )}

      <p className="border-border border-t pt-6 text-sm">
        <Link
          href={`/esporte/${sport.slug}`}
          className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Ver como é praticar {sport.name.toLowerCase()}
        </Link>
      </p>
    </article>
  )
}
