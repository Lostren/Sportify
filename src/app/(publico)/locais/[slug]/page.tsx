import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { cepDoPerfil } from '@/features/auth/queries'
import { BuscaPorCep } from '@/features/locations/components/busca-por-cep'
import { ListaDeLocais } from '@/features/locations/components/lista-de-locais'
import { Mapa } from '@/features/locations/components/mapa'
import { pontoDoCep } from '@/features/locations/ceps'
import { avisoDeCobertura } from '@/features/locations/domain/distancia'
import {
  CEP_DE_FORA,
  CEP_MAL_FORMADO,
  cepBemFormado,
  digitosDoCep,
} from '@/features/locations/endereco'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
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

  // Sem `cep` na URL, o CEP do perfil de quem tem sessão. É o que faz a tela abrir já
  // listando em vez de pedir de novo, a cada visita, um dado que a pessoa já deu no cadastro
  // (issue #37). Quem não tem sessão, ou não tem CEP gravado, continua vendo o campo vazio.
  //
  // `cepDigitado === undefined` e não `!cepDigitado`: enviar o formulário em branco manda
  // `?cep=`, e aí a pessoa pediu para trocar de origem — o perfil não deve reescrever isso.
  const doPerfil = cepDigitado === undefined ? await cepDoPerfil() : null
  const informado = cepDigitado ?? doPerfil ?? ''

  // O CEP vem da URL, então pode vir qualquer coisa: "29060-900", "29060900" ou lixo.
  const digitos = digitosDoCep(informado)
  const cepValido = cepBemFormado(digitos)
  const origem = cepValido ? await pontoDoCep(digitos) : null
  const raioEmKm = RAIOS.find((r) => String(r) === raio) ?? RAIOS[0]

  // Só o que foi digitado vira erro na tela. Um CEP gravado que não resolve mais é problema
  // do perfil, e acusá-lo aqui seria culpar a pessoa por algo que ela não acabou de fazer.
  const erroDoCep = !cepDigitado
    ? undefined
    : !cepValido
      ? CEP_MAL_FORMADO
      : !origem
        ? CEP_DE_FORA
        : undefined

  const veioDoPerfil = Boolean(doPerfil) && Boolean(origem)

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

      <BuscaPorCep
        acao={`/locais/${sport.slug}`}
        cep={informado}
        erro={erroDoCep}
        dePerfil={veioDoPerfil}
      />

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
            A partir de {origem.bairro}, {origem.cidade}
            {veioDoPerfil ? ', o endereço do seu perfil' : null}.
          </p>

          {aviso ? (
            <p className="border-border text-text-2 rounded-xl border border-dashed px-4 py-3 text-sm">
              {aviso}
            </p>
          ) : null}

          {/* O mapa responde "qual desses fica do meu lado da cidade", que a ordem por distância
              sozinha não responde — o terceiro mais perto pode estar do lado oposto. A lista
              continua sendo a informação: ela tem endereço, horário e site, funciona sem
              JavaScript e é o que o leitor de tela lê. */}
          {locais.length > 0 ? (
            <>
              <Mapa origem={origem} locais={locais} />
              <ListaDeLocais locais={locais} />
            </>
          ) : null}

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

      <p className="border-border flex flex-wrap gap-x-6 gap-y-2 border-t pt-6 text-sm">
        <Link
          href={`/esporte/${sport.slug}`}
          className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Ver como é praticar {sport.name.toLowerCase()}
        </Link>

        {/* Saber onde praticar e não saber com quem é metade da resposta. O filtro por
            esporte já existe na comunidade, então o link leva direto para os grupos
            deste esporte — sem inventar rota nova. */}
        <Link
          href={`${ROTA_DA_COMUNIDADE}?esporte=${sport.slug}`}
          className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Ver grupos de {sport.name.toLowerCase()}
        </Link>
      </p>
    </article>
  )
}
