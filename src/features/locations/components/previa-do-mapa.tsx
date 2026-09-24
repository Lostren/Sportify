'use client'

import { useState } from 'react'

import { Folha } from '@/components/ui/folha'
import { IconeAmpliar } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import type { LocalProximo } from '../queries'
import { tipoDoLocal } from '../tipo'
import { Mapa } from './mapa'
import { MapaEmTelaCheia } from './mapa-em-tela-cheia'

const ID_DO_TITULO = 'titulo-do-mapa-dos-locais'

/**
 * A prévia do mapa na página e o mapa em tela cheia que ela abre (D48).
 *
 * A prévia é parada — não arrasta nem dá zoom — para não prender a rolagem da página: o mapa
 * responde "qual desses fica do meu lado da cidade", mas a informação é a lista, que vem logo
 * depois e é o que o leitor de tela lê. Tocar em qualquer parte dela, ou no botão de ampliar,
 * abre o mapa inteiro, com o carrossel.
 */
export function PreviaDoMapa({
  origem,
  locais,
  resumo,
}: {
  origem: { latitude: number; longitude: number }
  locais: LocalProximo[]
  /** "4 locais a até 5 km": o rótulo do mapa e o título do mapa em tela cheia. */
  resumo: string
}) {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <div className="bg-surface-raised rounded-row relative h-80 overflow-hidden">
        {/* O rótulo diz o que o mapa mostra e onde está a mesma informação em texto. O clique
            aqui é conveniência de toque; o caminho de teclado é o botão de ampliar. */}
        <div
          role="group"
          aria-label={`Mapa com você e ${resumo.toLowerCase()}. A lista abaixo tem os mesmos locais.`}
          className="absolute inset-0 cursor-pointer"
          onClick={(evento) => {
            // O crédito do OpenStreetMap fica dentro do mapa e abre com um toque: esse toque é
            // dele, e não um pedido de mapa em tela cheia.
            if ((evento.target as HTMLElement).closest('.maplibregl-ctrl')) return
            setAberto(true)
          }}
        >
          <Mapa
            origem={origem}
            locais={locais}
            interativo={false}
            mensagemDeFalha="Não foi possível carregar o mapa. A lista de locais abaixo continua completa."
          />
        </div>

        <button
          type="button"
          aria-label="Ver o mapa em tela cheia"
          onClick={() => setAberto(true)}
          className="rounded-pill bg-surface-card/95 shadow-card-soft absolute top-2.5 right-2.5 flex size-11 items-center justify-center"
        >
          <IconeAmpliar tamanho={17} />
        </button>

        <Legenda className="pointer-events-none absolute bottom-2.5 left-2.5" />
      </div>

      {/* A folha de tela cheia traz o ✕ dela; aqui o design desenhou "voltar" e "reduzir" no
          lugar, então o ✕ da folha sai de cena e os dois fecham pelo mesmo caminho do voltar do
          navegador, que a folha já trata. */}
      <Folha
        aberta={aberto}
        aoFechar={() => setAberto(false)}
        idDoTitulo={ID_DO_TITULO}
        telaCheia
        className="overflow-hidden [&>button[aria-label=Fechar]]:hidden"
      >
        {aberto ? (
          <MapaEmTelaCheia
            origem={origem}
            locais={locais}
            resumo={resumo}
            idDoTitulo={ID_DO_TITULO}
          />
        ) : null}
      </Folha>
    </>
  )
}

/** A legenda das cores: é desenho que repete o texto dos cards, então fica fora da leitura. */
function Legenda({ className }: { className?: string }) {
  const itens = [
    { rotulo: 'Você', ponto: 'bg-surface-inverse' },
    { rotulo: tipoDoLocal('publico').rotulo, ponto: tipoDoLocal('publico').ponto },
    { rotulo: tipoDoLocal('estabelecimento').rotulo, ponto: tipoDoLocal('estabelecimento').ponto },
  ]

  return (
    <div aria-hidden="true" className={cn('flex flex-wrap gap-1.5', className)}>
      {itens.map((item) => (
        <span
          key={item.rotulo}
          className="rounded-pill bg-surface-card/92 flex h-6.5 items-center gap-1.5 px-2.5 text-xs"
        >
          <span className={cn('rounded-pill size-2.5', item.ponto)} />
          {item.rotulo}
        </span>
      ))}
    </div>
  )
}
