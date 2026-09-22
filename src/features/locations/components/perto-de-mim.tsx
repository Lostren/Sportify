'use client'

import { useRef, useState, useTransition, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

import { buscarPelaLocalizacao, type BuscaPelaLocalizacao } from '../actions'
import { RAIOS } from '../domain/distancia'
import { ResultadoDaBusca } from './resultado-da-busca'

/**
 * As mensagens de quando a localização não serve (critérios 28 e 29 da issue #64). Nenhuma
 * mostra o erro do navegador: todas dizem o que fazer, e o que fazer é a busca por CEP, que
 * fica logo abaixo do botão.
 */
const NEGADA = 'Sem permissão para usar a sua localização. Busque pelo CEP, logo abaixo.'
const INDISPONIVEL = 'Não foi possível descobrir a sua localização. Busque pelo CEP, logo abaixo.'
const DEMOROU =
  'A localização demorou demais para responder. Tente de novo ou busque pelo CEP, logo abaixo.'
const FORA =
  'Você está fora de Vitória, Vila Velha, Cariacica e Serra, as cidades que pesquisamos. Busque pelo CEP de onde você vai treinar, logo abaixo.'
const FALHA =
  'Não foi possível buscar os locais agora. Tente de novo em instantes ou busque pelo CEP, logo abaixo.'

/**
 * Quanto a tela espera pela localização. O `timeout` do navegador só começa a contar depois
 * que a pessoa responde ao pedido de permissão — e há navegador que, com o pedido dispensado,
 * não chama callback nenhum. Sem esta espera própria, o botão ficaria procurando para sempre.
 */
const TIMEOUT_DO_NAVEGADOR = 10_000
const ESPERA_MAXIMA = 20_000

type Ponto = { latitude: number; longitude: number }

type Estado =
  | { fase: 'parado' }
  | { fase: 'localizando' }
  | { fase: 'aviso'; mensagem: string }
  | { fase: 'listando'; ponto: Ponto; resultado: Extract<BuscaPelaLocalizacao, { status: 'ok' }> }

/**
 * "Ver perto de mim": a lista a partir da localização atual (critérios 24 a 29 da issue #64).
 *
 * A localização só é pedida ao navegador no toque no botão, nunca ao abrir a tela. Ela vale
 * só para a busca da vez: vai para a action no corpo da requisição, fica na memória da página
 * para trocar de raio e some com ela — não entra na URL nem na conta.
 *
 * Envolve a busca por CEP (`busca`) e o resultado dela (`children`), que a página renderiza no
 * servidor, porque a lista da localização toma o lugar da lista do CEP. Buscar por CEP de novo
 * devolve a tela a ele.
 */
export function PertoDeMim({
  esporte,
  busca,
  children,
}: {
  esporte: string
  busca: ReactNode
  children: ReactNode
}) {
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' })
  const [buscando, iniciar] = useTransition()

  // Cada pedido ganha um número, e só o mais recente pode mudar a tela: uma resposta que chega
  // depois da espera máxima, ou depois de uma busca por CEP, já não é o que a pessoa pediu.
  const pedido = useRef(0)

  function listar(ponto: Ponto, raioEmKm: number) {
    const este = ++pedido.current

    iniciar(async () => {
      const resultado = await buscarPelaLocalizacao({ esporte, ...ponto, raioEmKm })
      if (este !== pedido.current) return

      if (resultado.status === 'ok') setEstado({ fase: 'listando', ponto, resultado })
      else setEstado({ fase: 'aviso', mensagem: resultado.status === 'fora' ? FORA : FALHA })
    })
  }

  function verPertoDeMim() {
    if (!('geolocation' in navigator)) {
      setEstado({ fase: 'aviso', mensagem: INDISPONIVEL })
      return
    }

    const este = ++pedido.current
    setEstado({ fase: 'localizando' })

    const espera = window.setTimeout(() => {
      if (este !== pedido.current) return
      pedido.current += 1
      setEstado({ fase: 'aviso', mensagem: DEMOROU })
    }, ESPERA_MAXIMA)

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        window.clearTimeout(espera)
        if (este !== pedido.current) return
        listar({ latitude: coords.latitude, longitude: coords.longitude }, RAIOS[0])
      },
      (erro) => {
        window.clearTimeout(espera)
        if (este !== pedido.current) return
        const mensagem =
          erro.code === erro.PERMISSION_DENIED
            ? NEGADA
            : erro.code === erro.TIMEOUT
              ? DEMOROU
              : INDISPONIVEL
        setEstado({ fase: 'aviso', mensagem })
      },
      { timeout: TIMEOUT_DO_NAVEGADOR, maximumAge: 60_000 },
    )
  }

  function voltarAoCep() {
    pedido.current += 1
    setEstado({ fase: 'parado' })
  }

  const procurando = estado.fase === 'localizando' || buscando

  return (
    <>
      <div className="space-y-2">
        <Button onClick={verPertoDeMim}>Ver perto de mim</Button>
        <p className="text-text-3 text-xs">
          Usa a localização do aparelho só para esta busca. Ela não fica guardada.
        </p>
        {/* Sempre no DOM, mesmo vazio: a região viva precisa existir antes de a mensagem
            chegar, ou o leitor de tela não a anuncia. */}
        <p role="status" className="text-text-2 text-sm">
          {procurando
            ? 'Procurando locais perto de você…'
            : estado.fase === 'aviso'
              ? estado.mensagem
              : null}
        </p>
      </div>

      <div onSubmitCapture={voltarAoCep}>{busca}</div>

      {estado.fase === 'listando' ? (
        <ResultadoDaBusca
          locais={estado.resultado.locais}
          raioEmKm={estado.resultado.raioEmKm}
          origem={{ ...estado.ponto, bairro: 'sua localização atual' }}
          resumo="A partir da sua localização atual."
          aviso={estado.resultado.aviso}
          outrosRaios={RAIOS.filter((r) => r !== estado.resultado.raioEmKm).map((r) => (
            // Botão, e não link como na busca por CEP: a localização não vai para a URL.
            <button
              key={r}
              type="button"
              onClick={() => listar(estado.ponto, r)}
              className="text-accent focus-visible:outline-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Procurar a até {r} km
            </button>
          ))}
        />
      ) : (
        children
      )}
    </>
  )
}
