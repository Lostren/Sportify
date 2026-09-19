import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { classesDeBotao } from '@/components/ui/button'
import { SPORTS, findSport } from '@/features/sports/catalog'
import { Eixos } from '@/features/sports/components/eixos'
import { REQUIREMENT_META } from '@/features/sports/domain/axes'

type Props = { params: Promise<{ slug: string }> }

/**
 * As 20 páginas saem prontas no build. O conteúdo é editorial e vive no repositório,
 * então não há query nenhuma para servir esta rota — nem ao banco, nem à sessão.
 */
export function generateStaticParams() {
  return SPORTS.map((sport) => ({ slug: sport.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const sport = findSport(slug)

  if (!sport) return {}

  return {
    title: sport.name,
    description: `${sport.tag}. ${sport.fact}`,
    alternates: { canonical: `/esporte/${sport.slug}` },
    openGraph: {
      title: `${sport.name} · Sportify`,
      description: sport.tag,
      type: 'article',
    },
  }
}

export default async function EsportePage({ params }: Props) {
  const { slug } = await params
  const sport = findSport(slug)

  // Slug inventado é 404 de verdade, não uma página vazia: o buscador precisa da
  // diferença, e o usuário também.
  if (!sport) notFound()

  return (
    <article className="space-y-12">
      <header className="space-y-4">
        <span className="text-6xl" aria-hidden="true">
          {sport.emoji}
        </span>
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-balance">{sport.name}</h1>
          <p className="text-accent text-lg font-semibold">{sport.tag}</p>
        </div>

        {sport.requires.length > 0 ? (
          <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
            {sport.requires.map((requisito) => REQUIREMENT_META[requisito].label).join(', ')} — sem
            isso, o quiz não recomenda este esporte por melhor que seja o encaixe no resto.
          </p>
        ) : null}

        <p className="text-text-2 text-lg leading-relaxed">{sport.description}</p>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">Como é na prática</h2>
        <p className="text-text-3 text-sm">
          Os mesmos seis eixos que descrevem você no quiz. É por isso que a porcentagem do resultado
          dá para conferir a olho.
        </p>
        <Eixos vetor={sport.axes} cor={sport.color} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">O que ele te dá</h2>
        <ul className="text-text-2 space-y-2">
          {sport.benefits.map((beneficio) => (
            <li key={beneficio} className="flex gap-3">
              <span aria-hidden="true" className="text-accent">
                •
              </span>
              {beneficio}
            </li>
          ))}
        </ul>
      </section>

      <p
        className="border-border bg-surface-raised rounded-2xl border p-5 text-base"
        style={{ borderLeft: `4px solid ${sport.color}` }}
      >
        {sport.fact}
      </p>

      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight">Como começar</h2>
        <p className="text-text-2 leading-relaxed">{sport.howToStart}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight">Onde se pratica</h2>
        <ul className="text-text-2 flex flex-wrap gap-2 text-sm">
          {sport.where.map((lugar) => (
            <li key={lugar} className="border-border rounded-full border px-3 py-1">
              {lugar}
            </li>
          ))}
        </ul>
        {/* O link só existe porque a base de locais existe (issue #37): o protótipo tinha
            botão morto aqui, e prometer o que não há é o que esta linha evita. */}
        <p className="text-sm">
          <Link
            href={`/locais/${sport.slug}`}
            className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Ver locais de {sport.name.toLowerCase()} perto de você
          </Link>
        </p>
      </section>

      <div className="border-border flex flex-wrap items-center gap-4 border-t pt-6">
        <Link href="/quiz" className={classesDeBotao()}>
          Ver se combina com você
        </Link>
        <p className="text-text-3 text-sm">Dez perguntas, três minutos.</p>
      </div>
    </article>
  )
}
