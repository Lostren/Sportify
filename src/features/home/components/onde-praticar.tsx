'use client'

import Link from 'next/link'
import { useRef, useState, useTransition } from 'react'

import { IconeLocal } from '@/components/ui/icones'

import { RAIOS } from '@/features/locations/domain/distancia'

import { locaisPertoDaHome, type LocalPertoDaHome } from '../actions'

/**
 * As mensagens de quando a localização não serve. Todas dizem o que fazer, e o que fazer é
 * "Ver todos": a tela de locais busca pelo CEP, que não depende do aparelho. Nenhuma mostra o
 * erro do navegador.
 */
const NEGADA = 'Sem permissão para usar a sua localização. Em “Ver todos”, dá para buscar pelo CEP.'
const INDISPONIVEL =
  'Não foi possível descobrir a sua localização. Em “Ver todos”, dá para buscar pelo CEP.'
const DEMOROU = 'A localização demorou demais para responder.'
const FORA =
  'Você está fora de Vitória, Vila Velha, Cariacica e Serra. Em “Ver todos”, dá para buscar pelo CEP de onde você vai treinar.'
const FALHA = 'Não foi possível buscar os locais agora.'

/** As mesmas esperas de `perto-de-mim.tsx`, da tela de locais, e pelo mesmo motivo. */
const TIMEOUT_DO_NAVEGADOR = 10_000
const ESPERA_MAXIMA = 20_000

type Estado =
  | { fase: 'parado' }
  | { fase: 'localizando' }
  /** `repetir`: se tentar de novo pode dar outro resultado (demora, falha do servidor). */
  | { fase: 'aviso'; mensagem: string; repetir: boolean }
  | { fase: 'listando'; locais: LocalPertoDaHome[] }

/**
 * "Onde praticar": os três locais do esporte ativo mais perto de você, e "Ver todos", que abre
 * a tela de locais (`/locais/<esporte>`).
 *
 * A localização só é pedida ao navegador no toque, nunca ao abrir a home (D03, D22, D42): o
 * quadro tracejado é o convite para isso. Ela vale só para a busca da vez, como na tela de
 * locais — vai no corpo da action e some com a página.
 *
 * Quem troca o esporte ativo troca também esta lista: a home a monta de novo com `key` no
 * esporte, e a lista do esporte anterior não fica na tela com o nome do novo.
 */
export function OndePraticar({ esporte, nome }: { esporte: string; nome: string }) {
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' })
  const [buscando, iniciar] = useTransition()
  const [anuncio, setAnuncio] = useState('')

  // Só o pedido mais recente muda a tela: uma resposta que chega depois da espera máxima já não
  // é o que a pessoa pediu.
  const pedido = useRef(0)

  const locais = `/locais/${esporte}`

  function avisar(mensagem: string, repetir: boolean) {
    setEstado({ fase: 'aviso', mensagem, repetir })
    setAnuncio(mensagem)
  }

  function listar(latitude: number, longitude: number, este: number) {
    iniciar(async () => {
      let resultado: Awaited<ReturnType<typeof locaisPertoDaHome>>
      try {
        resultado = await locaisPertoDaHome({ esporte, latitude, longitude })
      } catch {
        resultado = { status: 'falha' }
      }
      if (este !== pedido.current) return

      if (resultado.status === 'ok') {
        setEstado({ fase: 'listando', locais: resultado.locais })
        setAnuncio(
          resultado.locais.length > 0
            ? `${quantosLocais(resultado.locais.length)} mais perto de você.`
            : semLocais(nome),
        )
      } else if (resultado.status === 'fora') {
        avisar(FORA, false)
      } else {
        avisar(FALHA, true)
      }
    })
  }

  function localizar() {
    if (!('geolocation' in navigator)) {
      avisar(INDISPONIVEL, false)
      return
    }

    const este = ++pedido.current
    setEstado({ fase: 'localizando' })
    setAnuncio('')

    const espera = window.setTimeout(() => {
      if (este !== pedido.current) return
      pedido.current += 1
      avisar(DEMOROU, true)
    }, ESPERA_MAXIMA)

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        window.clearTimeout(espera)
        if (este !== pedido.current) return
        listar(coords.latitude, coords.longitude, este)
      },
      (erro) => {
        window.clearTimeout(espera)
        if (este !== pedido.current) return
        if (erro.code === erro.PERMISSION_DENIED) avisar(NEGADA, false)
        else if (erro.code === erro.TIMEOUT) avisar(DEMOROU, true)
        else avisar(INDISPONIVEL, false)
      },
      { timeout: TIMEOUT_DO_NAVEGADOR, maximumAge: 60_000 },
    )
  }

  const procurando = estado.fase === 'localizando' || buscando

  return (
    <section aria-labelledby="praticar-titulo" className="mx-5 mt-8 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="praticar-titulo" className="text-[22px] font-semibold tracking-[-0.03em]">
          Onde praticar
        </h2>
        <Link
          href={locais}
          className="flex h-11 items-center text-sm font-medium underline underline-offset-4"
        >
          Ver todos
          <span className="sr-only"> os locais de {nome}</span>
        </Link>
      </div>

      {estado.fase === 'listando' && estado.locais.length > 0 ? (
        <ol aria-label={`${quantosLocais(estado.locais.length)} de ${nome} mais perto de você`}>
          {estado.locais.map((local) => (
            <li key={local.id} className="mb-2 last:mb-0">
              <Link
                href={locais}
                className="bg-surface-raised flex min-h-16 items-center gap-3.5 rounded-row py-2.5 pr-4.5 pl-2.5 no-underline"
              >
                <span className="bg-surface-card rounded-pill flex size-11 shrink-0 items-center justify-center">
                  <IconeLocal tamanho={18} />
                </span>
                <span className="min-w-0 grow text-base font-medium tracking-[-0.01em]">
                  {local.nome}
                </span>
                <span className="text-text-soft shrink-0 text-sm">
                  <span className="sr-only">a </span>
                  {local.distancia}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className="border-border-strong rounded-card flex flex-col items-center justify-center gap-1 border-2 border-dashed px-4 py-5 text-center">
          {estado.fase === 'aviso' ? (
            <p className="text-text-3 px-3 text-[15px] leading-[1.35] text-balance">
              {estado.mensagem}
            </p>
          ) : null}
          {estado.fase === 'listando' ? (
            <p className="text-text-3 px-3 text-[15px] leading-[1.35] text-balance">
              {semLocais(nome)}
            </p>
          ) : null}

          {estado.fase === 'aviso' && !estado.repetir ? null : estado.fase === 'listando' ? null : (
            <button
              type="button"
              // `aria-disabled`, e não `disabled`: o foco fica no botão enquanto a busca corre, e
              // a pessoa ouve a região viva em vez de cair no começo da página.
              aria-disabled={procurando || undefined}
              onClick={() => {
                if (!procurando) localizar()
              }}
              className="text-text-3 min-h-11 px-3 py-2 text-[15px] leading-[1.35] text-balance aria-disabled:cursor-wait"
            >
              {procurando
                ? 'Buscando sua localização…'
                : estado.fase === 'aviso'
                  ? 'Tentar de novo'
                  : `Ver os locais de ${nome} mais perto de você`}
            </button>
          )}
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {procurando ? 'Buscando sua localização…' : anuncio}
      </p>
    </section>
  )
}

function quantosLocais(quantos: number): string {
  return quantos === 1 ? 'O local' : quantos === 2 ? 'Os dois locais' : 'Os três locais'
}

function semLocais(nome: string): string {
  return `Nenhum local de ${nome} a até ${Math.max(...RAIOS)} km de você. Em “Ver todos”, dá para buscar pelo CEP.`
}
