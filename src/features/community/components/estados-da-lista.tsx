import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { Button, CirculoDoBotao, classesDeBotao } from '@/components/ui/button'
import { IconeMais } from '@/components/ui/icones'
import type { Sport } from '@/features/sports/domain/sport'
import { fotoDoEsporte } from '@/features/sports/fotos'
import { cn } from '@/lib/cn'

import { urlDoGrupoNovo } from '../domain/lista'
import { ROTA_DA_COMUNIDADE } from '../rotas'
import type { FiltrosDaBusca } from '../schemas'

/**
 * Os estados da lista que não são a lista (W2-C01). O produto está sendo lançado e quase
 * todo filtro vai estar vazio no começo: cada vazio aqui é um convite com um próximo passo,
 * e nenhum leva a outro vazio.
 */

/** O link sublinhado que volta a lista para todos os esportes. */
function VerOutrosEsportes({ href, className }: { href: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'flex h-11 items-center px-3 text-[15px] font-medium underline underline-offset-4',
        className,
      )}
    >
      Ver grupos de outros esportes
    </Link>
  )
}

/**
 * Não há grupo nenhum, em esporte nenhum: o lançamento, que é o que a maioria vai ver nas
 * primeiras semanas. É desenhado como começo, não como falha — a foto do esporte, "Você
 * chegou cedo" e uma só ação, criar o primeiro. Sem "Ver grupos de outros esportes", que
 * levaria a outro vazio.
 *
 * O esporte é o do filtro, e sem filtro o ativo da conta: quem chegou pedindo Surf quer
 * criar o de Surf. Sem nenhum dos dois, o botão cria um grupo sem esporte escolhido.
 */
export function Lancamento({ esporte }: { esporte: Sport | null }) {
  const foto = esporte ? fotoDoEsporte(esporte.slug) : null

  return (
    <section aria-labelledby="comeco-titulo" className="mx-5 mt-6 flex flex-col gap-4">
      <div
        style={esporte ? ({ '--esporte': esporte.color } as CSSProperties) : undefined}
        className={cn(
          'rounded-card relative h-80 overflow-hidden',
          esporte ? 'bg-(--esporte)' : 'bg-surface-inverse',
        )}
      >
        {foto ? (
          <Image
            src={foto}
            alt=""
            fill
            sizes="(min-width: 480px) 440px, 100vw"
            className="object-cover"
          />
        ) : null}
        <span
          aria-hidden="true"
          className="from-scrim/88 via-scrim/45 to-scrim/10 absolute inset-0 bg-linear-to-t"
        />
        {/* O vidro do design era claro (26% de branco), e sobre céu ou espuma o texto branco
            sumia. O escuro mantém o vidro e passa o contraste com qualquer foto. */}
        <span className="bg-scrim/40 text-on-media rounded-pill absolute top-3.5 left-3.5 flex h-8 items-center px-3 text-xs backdrop-blur-md">
          Você chegou cedo
        </span>
        <h2
          id="comeco-titulo"
          className="text-on-media absolute inset-x-5 bottom-5 text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]"
        >
          Ainda não há nenhum grupo. O primeiro pode ser o seu.
        </h2>
      </div>

      <p className="text-text-soft mx-1 text-[15px] leading-normal">
        Quem cria vira administrador, e qualquer pessoa com conta entra depois, sem pedir
        autorização.
      </p>

      <Link href={urlDoGrupoNovo(esporte?.slug)} className={classesDeBotao('principal')}>
        <span>
          {esporte ? `Criar o primeiro grupo de ${esporte.name}` : 'Criar o primeiro grupo'}
        </span>
        <CirculoDoBotao>
          <IconeMais tamanho={20} traco={2.2} />
        </CirculoDoBotao>
      </Link>
    </section>
  )
}

/**
 * O esporte filtrado não tem grupo nenhum, mas outros esportes têm. As duas saídas cabem
 * na primeira dobra: criar o primeiro, que abre a criação já com o esporte escolhido, e
 * ver os outros esportes. O "Criar um grupo" contornado some neste estado, para não haver
 * duas ações de criar.
 */
export function VazioDoEsporte({
  esporte,
  urlDosOutros,
}: {
  esporte: Sport
  urlDosOutros: string
}) {
  return (
    <div className="border-border-strong bg-surface-card rounded-card flex flex-col gap-3 border-[1.5px] border-dashed px-5 pt-5.5 pb-5">
      {/* O emoji sobre a cor, e não a foto: aqui ele é o selo do esporte, não a paisagem. */}
      <span
        aria-hidden="true"
        style={{ '--esporte': esporte.color } as CSSProperties}
        className="rounded-chip flex size-12 items-center justify-center bg-(--esporte) text-2xl"
      >
        {esporte.emoji}
      </span>
      <h3 className="text-[21px] leading-[1.2] font-semibold tracking-[-0.025em]">
        Nenhum grupo de {esporte.name} ainda.
      </h3>
      <p className="text-text-soft text-[15px] leading-normal">
        O primeiro pode ser o seu. Quem cria vira administrador, e qualquer pessoa com conta entra
        depois, sem pedir autorização.
      </p>
      <Link href={urlDoGrupoNovo(esporte.slug)} className={classesDeBotao('principal', 'mt-1')}>
        <span>Criar o primeiro grupo de {esporte.name}</span>
        <CirculoDoBotao>
          <IconeMais tamanho={20} traco={2.2} />
        </CirculoDoBotao>
      </Link>
      <VerOutrosEsportes href={urlDosOutros} className="self-center" />
    </div>
  )
}

/**
 * Os únicos grupos que passam no filtro são os da própria pessoa — que já estão em "Seus
 * grupos", logo abaixo. Dizer "nenhum grupo" seria mentira.
 *
 * Sem filtro de esporte, a frase perde o esporte e o link some: todos os grupos que existem
 * já são dela, e "ver outros esportes" levaria à mesma lista.
 */
export function SoOsSeus({
  esporte,
  urlDosOutros,
}: {
  esporte: string | null
  urlDosOutros: string
}) {
  return (
    <div className="bg-surface-raised rounded-row flex flex-col gap-1.5 px-5 py-4.5">
      <p className="text-[15px] leading-normal">
        {esporte
          ? `Além dos seus, ainda não há outros grupos de ${esporte}.`
          : 'Além dos seus, ainda não há outros grupos.'}
      </p>
      {esporte ? <VerOutrosEsportes href={urlDosOutros} className="-ml-3 self-start" /> : null}
    </div>
  )
}

/** Cidade ou nível zeraram a lista: a saída é afrouxar um deles, ou criar. */
export function VazioComFiltros() {
  return (
    <div className="bg-surface-raised rounded-row px-5 py-4.5">
      <p className="text-[15px] leading-normal">
        Nenhum grupo com esses filtros. Tente afrouxar um deles, ou crie o primeiro.
      </p>
    </div>
  )
}

/**
 * A lista não carregou. É diferente do vazio, porque "não há grupos" seria mentira — e por
 * isso não oferece criar nada.
 *
 * "Tentar de novo" é um formulário GET para o mesmo endereço, com os mesmos filtros: recarrega
 * a lista sem JavaScript e sem perder o que a pessoa tinha escolhido.
 */
export function ErroAoCarregar({ filtros }: { filtros: FiltrosDaBusca }) {
  return (
    <AvisoDeErro
      className="mx-5 mt-7"
      mensagem="Não conseguimos carregar os grupos agora. Tente de novo em instantes."
    >
      <form method="get" action={ROTA_DA_COMUNIDADE}>
        {Object.entries(filtros).map(([nome, valor]) =>
          valor ? <input key={nome} type="hidden" name={nome} value={valor} /> : null,
        )}
        <Button type="submit">Tentar de novo</Button>
      </form>
    </AvisoDeErro>
  )
}
