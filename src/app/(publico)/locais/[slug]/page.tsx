import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { cepDaConta } from '@/features/auth/queries'
import { BuscaPorCep } from '@/features/locations/components/busca-por-cep'
import { PertoDeMim } from '@/features/locations/components/perto-de-mim'
import { ResultadoDaBusca } from '@/features/locations/components/resultado-da-busca'
import { pontoDoCep } from '@/features/locations/ceps'
import { avisoDeCobertura, RAIOS, raioOferecido } from '@/features/locations/domain/distancia'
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const sport = findSport(slug)
  if (!sport) return {}

  return {
    title: `Onde praticar ${sport.name}`,
    description: `Locais de ${sport.name.toLowerCase()} em Vitória, Vila Velha, Cariacica e Serra, com endereço e distância a partir de onde você está ou do seu CEP.`,
    alternates: { canonical: `/locais/${sport.slug}` },
  }
}

export default async function LocaisPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { cep: cepDigitado, raio } = await searchParams
  const sport = findSport(slug)
  if (!sport) notFound()

  // Sem `cep` na URL, o CEP da conta de quem tem sessão. É o que faz a tela abrir já listando
  // em vez de pedir de novo, a cada visita, um dado que a pessoa já deu (issue #37, e o
  // critério 31 da #64). Quem não tem sessão, ou não tem CEP gravado, vê o campo vazio.
  //
  // `cepDigitado === undefined` e não `!cepDigitado`: enviar o formulário em branco manda
  // `?cep=`, e aí a pessoa pediu para trocar de origem — a conta não deve reescrever isso.
  const conta = await cepDaConta()
  const doPerfil = cepDigitado === undefined ? (conta?.postalCode ?? null) : null
  const informado = cepDigitado ?? doPerfil ?? ''

  // O CEP vem da URL, então pode vir qualquer coisa: "29060-900", "29060900" ou lixo.
  const digitos = digitosDoCep(informado)
  const cepValido = cepBemFormado(digitos)
  const origem = cepValido ? await pontoDoCep(digitos) : null
  const raioEmKm = raioOferecido(raio)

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

      {/* A `key` desmonta a busca pela localização quando a URL muda — voltar pelo histórico
          para outra busca por CEP não pode deixar na tela a lista da localização. */}
      <PertoDeMim
        key={`${cepDigitado ?? ''}|${raio ?? ''}`}
        esporte={sport.slug}
        busca={
          <BuscaPorCep
            esporte={sport.slug}
            cep={informado}
            erro={erroDoCep}
            dePerfil={veioDoPerfil}
            comConta={conta !== null}
          />
        }
      >
        {origem ? (
          <ResultadoDaBusca
            locais={locais}
            raioEmKm={raioEmKm}
            origem={origem}
            resumo={`A partir de ${origem.bairro}, ${origem.cidade}${veioDoPerfil ? ', o endereço do seu perfil' : ''}.`}
            aviso={aviso}
            // Aumentar o raio é um link, e não um botão com estado: a busca por CEP inteira
            // já vive na URL, e assim continua funcionando sem JavaScript.
            outrosRaios={RAIOS.filter((r) => r !== raioEmKm).map((r) => (
              <Link
                key={r}
                href={`/locais/${sport.slug}?cep=${digitos}&raio=${r}`}
                className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Procurar a até {r} km
              </Link>
            ))}
          />
        ) : (
          <p className="text-text-3 text-sm">
            Toque em “Ver perto de mim” ou digite o CEP para ver os locais, do mais próximo ao mais
            distante.
          </p>
        )}
      </PertoDeMim>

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
