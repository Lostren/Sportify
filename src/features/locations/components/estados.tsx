import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

import { Esqueleto } from '@/components/ui/esqueleto'
import { IconeGrupo, IconeLivro } from '@/components/ui/icones'
import { LinhaDeAtalho } from '@/components/ui/linha-de-atalho'
import { ROTA_DA_COMUNIDADE } from '@/features/community/rotas'
import type { Sport } from '@/features/sports/domain/sport'
import { fotoDoEsporte } from '@/features/sports/fotos'
import { cn } from '@/lib/cn'

import { FALHA_NA_BUSCA } from '../textos'

/**
 * Os estados da tela de locais que não são a lista: antes do ponto de partida, carregando,
 * falha, esporte sem local nenhum e os próximos passos. Sem estado e sem servidor, para a
 * página e o `PontoDePartida` usarem os mesmos.
 */

/**
 * Antes do ponto de partida não existe lista: a busca ordena por distância a partir de um
 * ponto, e sem ele não há o que ordenar. A frase diz o que vai aparecer.
 */
export function Introducao() {
  return (
    <div className="mx-1 mt-4.5 flex flex-col gap-2">
      <p className="text-[15px] leading-normal">
        Use sua localização ou digite o CEP para ver os locais mais perto de você, do mais próximo
        ao mais distante.
      </p>
      <p className="text-text-2 text-[13px] leading-normal">
        Não sabe o seu CEP? Use o de um lugar por perto, como o do trabalho ou da faculdade.
      </p>
    </div>
  )
}

/**
 * O esqueleto no tamanho do que vem: resumo, a prévia do mapa e três cards. Quem anuncia a
 * espera é o contêiner, com `aria-busy` e a frase só para o leitor de tela.
 */
export function CarregandoLocais({ className }: { className?: string }) {
  return (
    <div aria-busy="true" className={cn('mt-7 flex flex-col gap-2.5', className)}>
      <p className="sr-only">Buscando os locais…</p>
      <Esqueleto parado className="h-6 w-50 rounded-lg" />
      <Esqueleto parado className="h-3.5 w-60 rounded-md" />
      <Esqueleto className="rounded-row mt-2 h-45" />
      {[0, 1, 2].map((indice) => (
        <Esqueleto key={indice} className="h-30 rounded-[26px]" />
      ))}
    </div>
  )
}

/**
 * A busca falhou — não é "não há locais". Precisa parecer diferente do vazio, porque uma lista
 * vazia aqui quer dizer "não existe local", e isso seria mentira. É a caixa escura do design, e
 * não a `AvisoDeErro` cinza das outras telas: o design de locais a desenhou assim.
 */
export function ErroDaBusca({ children }: { children: ReactNode }) {
  return (
    <section
      role="alert"
      className="bg-surface-inverse text-text-inverse rounded-card mt-6 flex flex-col gap-3.5 px-5 py-5.5"
    >
      <p className="text-[17px] leading-[1.45] font-medium">{FALHA_NA_BUSCA}</p>
      <div className="flex">{children}</div>
    </section>
  )
}

/**
 * O esporte ainda sem local nenhum nas quatro cidades. A tela diz isso antes de pedir o CEP ou
 * a localização, que seriam pedidos só para ouvir "não há nada". Sem foto, o emoji sobre a cor
 * do esporte (#71).
 */
export function SemLocais({
  esporte,
}: {
  esporte: Pick<Sport, 'slug' | 'name' | 'emoji' | 'color'>
}) {
  const foto = fotoDoEsporte(esporte.slug)

  return (
    <section aria-labelledby="sem-locais" className="mt-5.5 flex flex-col gap-3.5">
      <div
        style={{ '--esporte': esporte.color } as CSSProperties}
        className="relative h-65 overflow-hidden rounded-[32px] bg-(--esporte)"
      >
        {foto ? (
          <Image
            src={foto}
            alt=""
            fill
            sizes="(max-width: 480px) 100vw, 440px"
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true" className="absolute top-5 left-5 text-5xl">
            {esporte.emoji}
          </span>
        )}
        <span
          aria-hidden="true"
          className="from-scrim/88 via-scrim/45 to-scrim/10 absolute inset-0 bg-linear-to-t"
        />
        <h2
          id="sem-locais"
          className="text-on-media absolute inset-x-5 bottom-5 text-2xl leading-[1.15] font-semibold tracking-[-0.03em]"
        >
          Ainda não temos locais de {esporte.name} cadastrados na Grande Vitória.
        </h2>
      </div>
      <p className="text-text-soft mx-1 text-[15px] leading-normal">
        Cada local entra com prova de que existe e está aberto, e a pesquisa de {esporte.name} ainda
        não terminou.
      </p>
    </section>
  )
}

/**
 * O passo seguinte com o mesmo esporte: com quem ir e o que é o esporte. Ficam no fim porque
 * vêm depois da busca, não no lugar dela. Os grupos usam o filtro que a comunidade já tem.
 */
export function ProximosPassos({
  esporte,
  junto = false,
}: {
  esporte: Pick<Sport, 'slug' | 'name'>
  /** No esporte sem locais as saídas viram o conteúdo da tela, e sobem. */
  junto?: boolean
}) {
  return (
    <section
      aria-label="Próximos passos com o esporte"
      className={cn('flex flex-col gap-2.5', junto ? 'mt-5' : 'mt-9')}
    >
      <LinhaDeAtalho
        href={`${ROTA_DA_COMUNIDADE}?esporte=${esporte.slug}`}
        icone={<IconeGrupo tamanho={20} />}
        titulo={`Grupos de ${esporte.name}`}
      />
      <LinhaDeAtalho
        href={`/esportes?aberto=${esporte.slug}`}
        icone={<IconeLivro tamanho={20} />}
        titulo={`Conhecer ${esporte.name}`}
      />
    </section>
  )
}
