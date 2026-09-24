import Image from 'next/image'
import type { CSSProperties } from 'react'

import { IconeCheck } from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { cn } from '@/lib/cn'

import { frasePorQueCombina, rotuloDaPosicao, type EsporteNoResultado } from '../domain/home'
import { BotaoTrocarEsporte, type OpcaoDeEsporte } from './troca-de-esporte'

/**
 * Os blocos 1 a 3 da home, numa foto só: a moldura, a saudação e o esporte ativo (D11, D12).
 *
 * Ficam juntos porque o design os pôs sobre a mesma imagem — a do esporte ativo —, e é isso
 * que faz a primeira dobra responder "achei, era isso" antes de qualquer rolagem: o nome da
 * pessoa, o esporte e a porcentagem, onde ela deixou.
 *
 * Sem foto do esporte, o fundo é a cor dele com o emoji grande (#71). A cor entra como variável
 * CSS: é dado do catálogo, não token.
 */
export function TopoDoEsporte({
  nome,
  contexto,
  ativo,
  foto,
  opcoes,
}: {
  nome: string
  contexto: string
  ativo: EsporteNoResultado
  foto: string | null
  opcoes: readonly OpcaoDeEsporte[]
}) {
  const { esporte, posicao, porcentagem, pontos, motivo } = ativo
  const porQue = frasePorQueCombina(pontos)

  return (
    <section
      aria-label="Seu esporte"
      style={{ '--esporte': esporte.color } as CSSProperties}
      className="rounded-b-sheet relative h-135 w-full overflow-hidden bg-(--esporte) transition-colors duration-300"
    >
      {foto ? (
        <Image
          src={foto}
          alt=""
          fill
          priority
          sizes="(max-width: 480px) 100vw, 480px"
          className="object-cover object-[center_35%]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-47.5 text-center text-[130px] leading-none"
        >
          {esporte.emoji}
        </span>
      )}
      {/* Sem foto, o véu é mais escuro que o do design: sobre as cores mais claras do catálogo
          (azul, laranja), os 40% da foto deixavam o texto de apoio abaixo do AA. */}
      <span
        aria-hidden="true"
        className={cn('absolute inset-0', foto ? 'bg-scrim/40' : 'bg-scrim/50')}
      />

      <div className="text-on-media relative flex flex-col gap-2 px-5 pt-2">
        <Topo tom="foto" />
        <div className="flex flex-col gap-1.5 pt-3.5">
          <h1 className="text-2xl leading-[1.08] font-semibold tracking-[-0.035em]">
            Olá, {nome}.
          </h1>
          <p className="text-on-media/86 text-[15px] leading-[1.45]">{contexto}</p>
        </div>
      </div>

      <div className="text-on-media absolute inset-x-2.5 bottom-3 flex flex-col gap-1.5">
        {/* Só quando o ativo não é o 1º: diz à pessoa que foi ela quem escolheu (critério 10). */}
        {posicao !== 1 ? (
          <span className="bg-on-media/26 rounded-pill ml-1 flex h-7.5 items-center self-start px-3 text-[13px] backdrop-blur-md">
            {posicao ? rotuloDaPosicao(posicao) : 'Fora do seu resultado'}
          </span>
        ) : null}

        <h2 className="pl-1 text-[56px] leading-[0.98] font-medium tracking-[-0.04em] text-balance">
          {esporte.name}
        </h2>

        <div className="mt-2 flex w-full items-center justify-between gap-3 px-1">
          {porQue ? (
            <>
              <span className="sr-only">{porQue}</span>
              <span aria-hidden="true" className="text-on-media/72 flex items-center gap-1.5">
                <IconeCheck tamanho={15} traco={2.2} />
                <span className="text-base">{pontos[0]}</span>
              </span>
              {pontos[1] ? (
                <span aria-hidden="true" className="text-on-media/72 text-base">
                  {pontos[1]}
                </span>
              ) : null}
            </>
          ) : motivo ? (
            <span className="text-on-media/86 text-sm leading-snug">{motivo}</span>
          ) : (
            <span />
          )}
          {porcentagem !== null ? (
            <span className="bg-on-media/20 text-on-media/76 rounded-pill flex h-6 shrink-0 items-center px-2.5 text-[15px] backdrop-blur-md">
              {porcentagem}%
            </span>
          ) : null}
        </div>

        <BotaoTrocarEsporte opcoes={opcoes} ativo={esporte.slug} />
      </div>
    </section>
  )
}
