import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'

import { IconeEscudo } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { cepDaConta } from '@/features/auth/queries'
import { BuscaPorCep } from '@/features/locations/components/busca-por-cep'
import {
  ErroDaBusca,
  Introducao,
  ProximosPassos,
  SemLocais,
} from '@/features/locations/components/estados'
import { PontoDePartida } from '@/features/locations/components/ponto-de-partida'
import { ResultadoDaBusca, TrocaDeRaio } from '@/features/locations/components/resultado-da-busca'
import { TentarDeNovo } from '@/features/locations/components/tentar-de-novo'
import { pontoDoCep } from '@/features/locations/ceps'
import { avisoDeCobertura, RAIOS, raioOferecido } from '@/features/locations/domain/distancia'
import { CEP_MAL_FORMADO, cepBemFormado, digitosDoCep } from '@/features/locations/endereco'
import { coberturaDoEsporte, esporteTemLocais, locaisProximos } from '@/features/locations/queries'
import { CEP_NAO_ENCONTRADO, doCep, ORIENTACAO_DO_CEP_DE_FORA } from '@/features/locations/textos'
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

/*
 * A busca por CEP é uma action que redireciona para esta mesma rota, e a tela nova passa pelo
 * `Suspense` do `loading.tsx`. No Next 15.5, isso às vezes deixava a tela parada no CEP
 * digitado para sempre; quem resolve é `scripts/ping-perdido-do-react.cjs`.
 *
 * O esporte desconhecido já foi barrado pelo `layout.tsx`, antes do esqueleto. O `notFound()`
 * daqui não dispara mais, e fica só para o TypeScript saber que `sport` existe.
 */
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
        ? CEP_NAO_ENCONTRADO
        : undefined

  // "O último CEP que você buscou": o da conta, venha ele de abrir a tela sem `?cep=` ou da
  // busca que acabou de gravá-lo (a action grava e redireciona para `?cep=` com o mesmo CEP).
  const guardado = Boolean(origem) && conta?.postalCode === digitos

  /*
   * A falha de infraestrutura vira o estado de erro do design, e não o boundary do Next: a
   * busca por CEP continua na tela, com o CEP digitado, e o "Tentar de novo" pede a página de
   * novo. Uma lista vazia aqui quer dizer "não existe local", então a falha nunca pode virar
   * lista vazia — ela tem a sua própria caixa.
   */
  let busca: { temLocais: boolean; conteudo: ReactNode }
  try {
    const [temLocais, locais, cobertura] = await Promise.all([
      esporteTemLocais(sport.slug),
      origem
        ? locaisProximos(sport.slug, origem.latitude, origem.longitude, raioEmKm * 1000)
        : Promise.resolve([]),
      origem ? coberturaDoEsporte(origem.cidade, sport.slug) : Promise.resolve(null),
    ])

    busca = {
      temLocais,
      conteudo: origem ? (
        <ResultadoDaBusca
          locais={locais}
          raioEmKm={raioEmKm}
          origem={origem}
          deOnde={doCep(origem.bairro, origem.cidade)}
          aviso={avisoDeCobertura(cobertura, sport.name, origem.cidade, locais.length)}
          // Aumentar o raio é um link, e não um botão com estado: a busca por CEP inteira
          // já vive na URL, e assim continua funcionando sem JavaScript.
          trocaDeRaio={RAIOS.filter((r) => r !== raioEmKm).map((r) => (
            <TrocaDeRaio
              key={r}
              paraKm={r}
              destaque={locais.length === 0}
              href={`/locais/${sport.slug}?cep=${digitos}&raio=${r}`}
            />
          ))}
        />
      ) : (
        <Introducao />
      ),
    }
  } catch (erro) {
    console.error('[locais] falha na busca por CEP', {
      message: erro instanceof Error ? erro.message : String(erro),
    })
    busca = {
      // Sem saber se há locais, a tela mostra a busca: esconder o CEP por causa de uma falha
      // tiraria da pessoa o caminho de tentar de novo.
      temLocais: true,
      conteudo: (
        <ErroDaBusca>
          <TentarDeNovo />
        </ErroDaBusca>
      ),
    }
  }

  return (
    <div className="px-5 pt-2 pb-14">
      <Topo />

      <header className="mt-3.5 flex flex-col gap-2">
        <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance">
          Onde praticar {sport.name}
        </h1>
        <p className="text-text-2 flex items-start gap-2 text-sm leading-normal">
          <IconeEscudo className="text-text-soft mt-0.5 shrink-0" />
          <span>Locais reais na Grande Vitória</span>
        </p>
      </header>

      {busca.temLocais ? (
        // A `key` desmonta a busca pela localização quando a URL muda — voltar pelo histórico
        // para outra busca por CEP não pode deixar na tela a lista da localização.
        <PontoDePartida
          key={`${cepDigitado ?? ''}|${raio ?? ''}`}
          esporte={sport.slug}
          busca={
            <BuscaPorCep
              esporte={sport.slug}
              cep={informado}
              erro={erroDoCep}
              orientacao={erroDoCep === CEP_NAO_ENCONTRADO ? ORIENTACAO_DO_CEP_DE_FORA : undefined}
              guardado={guardado}
              comConta={conta !== null}
            />
          }
        >
          {busca.conteudo}
        </PontoDePartida>
      ) : (
        <SemLocais esporte={sport} />
      )}

      <ProximosPassos esporte={sport} junto={!busca.temLocais} />
    </div>
  )
}
