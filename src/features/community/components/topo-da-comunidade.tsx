import Image from 'next/image'
import type { ReactNode } from 'react'

import { IconeBusca, IconeLocal, IconeNivel, IconeSetaParaBaixo } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'

/**
 * O topo da comunidade (W2-C01, `TopoComunidade`): a foto com o gradiente, a moldura
 * ("Sportify" e "Perfil"), o título e a frase de que os grupos são abertos. A barra de
 * filtros entra por `children`, presa embaixo — e fica de fora no lançamento, quando não
 * há o que filtrar.
 *
 * A foto é de um grupo treinando, nunca de um grupo ou local específico: não pode sugerir
 * que mostra as pessoas de algum dos grupos da lista (brief W2-C01).
 *
 * `z-10` põe a lista aberta do filtro por cima dos cards que vêm depois; o recorte
 * arredondado mora só na camada da foto, para não cortar a lista junto.
 */
export function TopoDaComunidade({ children }: { children?: ReactNode }) {
  return (
    <section
      aria-labelledby="comunidade-titulo"
      className="text-on-media relative z-10 flex min-h-76 flex-col pb-5.5"
    >
      <div
        aria-hidden="true"
        className="rounded-b-sheet bg-surface-inverse absolute inset-0 overflow-hidden"
      >
        <Image
          src="/comunidade/topo.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 480px) 480px, 100vw"
          className="object-cover object-[center_45%]"
        />
        {/* Mais escuro em cima, onde fica a moldura, e embaixo, onde fica a barra: é o que
            garante o contraste do texto branco com qualquer foto. */}
        <span className="from-scrim/50 via-scrim/25 to-scrim/55 absolute inset-0 bg-linear-to-b" />
      </div>

      <Topo tom="foto" className="relative px-5" />

      <div className="relative flex flex-col gap-3.5 px-5 pt-3.5">
        <h1
          id="comunidade-titulo"
          className="text-5xl leading-[1.08] font-medium tracking-[-0.035em]"
        >
          Comunidade
        </h1>
        <p className="text-on-media/86 text-sm leading-[1.45]">
          Grupos de treino na Grande Vitória. Todos são abertos - não precisa de autorização para
          entrar.
        </p>
      </div>

      {children}
    </section>
  )
}

/**
 * A barra enquanto a lista carrega: o mesmo vidro e as mesmas três pílulas, paradas. O
 * design mantém o filtro visível no carregamento para que nada pule quando a lista chegar.
 * É decorativa — as pílulas de verdade chegam junto com as opções delas.
 */
function BarraParada() {
  const pilulas = [
    { titulo: 'Esporte', Icone: IconeBusca },
    { titulo: 'Cidade', Icone: IconeLocal },
    { titulo: 'Nível', Icone: IconeNivel },
  ]

  return (
    <div aria-hidden="true" className="relative mx-5 mt-auto pt-6">
      <div className="rounded-pill border-on-media/18 bg-on-media/10 flex h-17 items-center border pr-1 pl-4.5 backdrop-blur-xs">
        {pilulas.map(({ titulo, Icone }) => (
          <span key={titulo} className="flex h-11 min-w-0 flex-1 items-center gap-1 px-1.5">
            <Icone tamanho={15} className="shrink-0 max-[379px]:hidden" />
            <span className="truncate text-[13px] tracking-[-0.02em]">{titulo}</span>
            <IconeSetaParaBaixo tamanho={12} traco={2.4} className="shrink-0" />
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * O carregamento: o topo inteiro e os cards em esqueleto, no tamanho dos de verdade. Quem
 * anuncia a espera é o contêiner, com `aria-busy` e uma frase só para leitor de tela.
 */
export function ComunidadeCarregando() {
  return (
    <div className="pb-14">
      <TopoDaComunidade>
        <BarraParada />
      </TopoDaComunidade>

      <div aria-busy="true" className="mx-5 mt-8 flex flex-col gap-2.5">
        <p className="sr-only">Carregando os grupos…</p>
        <span aria-hidden="true" className="bg-skeleton rounded-bar mb-1 h-6 w-45" />
        {[0, 1, 2].map((indice) => (
          <div
            key={indice}
            aria-hidden="true"
            className="bg-surface-raised rounded-card animate-pulsar flex min-h-30 flex-col justify-center gap-7 px-4 py-3.5"
          >
            <span className="flex justify-between">
              <span className="bg-skeleton rounded-bar h-3.5 w-36" />
              <span className="bg-skeleton rounded-bar h-3.5 w-12" />
            </span>
            <span className="bg-skeleton-2 rounded-bar h-6 w-[70%]" />
            <span className="flex justify-between">
              <span className="bg-skeleton rounded-bar h-3 w-40" />
              <span className="bg-skeleton rounded-bar h-3 w-24" />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
