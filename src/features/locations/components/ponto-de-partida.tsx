'use client'

import { useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from 'react'

import { IconeAlerta, IconeCarregando } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { buscarPelaLocalizacao, type BuscaPelaLocalizacao } from '../actions'
import { RAIOS } from '../domain/distancia'
import {
  DA_LOCALIZACAO,
  LOCALIZACAO_DEMOROU,
  LOCALIZACAO_FORA,
  LOCALIZACAO_INDISPONIVEL,
  LOCALIZACAO_NEGADA,
} from '../textos'
import { CarregandoLocais, ErroDaBusca, Introducao } from './estados'
import { ResultadoDaBusca, TrocaDeRaio } from './resultado-da-busca'
import { TentarDeNovo } from './tentar-de-novo'

/**
 * Quanto a tela espera pela localização. O `timeout` do navegador só começa a contar depois
 * que a pessoa responde ao pedido de permissão — e há navegador que, com o pedido dispensado,
 * não chama callback nenhum. Sem esta espera própria, a aba ficaria procurando para sempre.
 */
const TIMEOUT_DO_NAVEGADOR = 10_000
const ESPERA_MAXIMA = 20_000

type Ponto = { latitude: number; longitude: number }

type Estado =
  | { fase: 'parado' }
  | { fase: 'localizando' }
  | { fase: 'aviso'; mensagem: string }
  | { fase: 'falhou'; ponto: Ponto; raioEmKm: number }
  | { fase: 'listando'; ponto: Ponto; resultado: Extract<BuscaPelaLocalizacao, { status: 'ok' }> }

type Aba = 'loc' | 'cep'

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'loc', rotulo: 'Perto de mim' },
  { id: 'cep', rotulo: 'Seu CEP' },
]

/**
 * O ponto de partida, em duas abas (D47): "Perto de mim", a localização atual, e "Seu CEP".
 * Localização e CEP respondem à mesma pergunta — de onde a distância é medida — e só vale um
 * de cada vez; por isso abas, e não os dois empilhados.
 *
 * No design, tocar em "Perto de mim" já é o pedido: a aba é a ação principal da tela, e não
 * existe um segundo botão "Ver perto de mim" dentro dela. A localização só é pedida nesse toque,
 * nunca ao abrir a tela (critérios 24 a 29 da issue #64). Ela vale só para a busca da vez: vai
 * para a action no corpo da requisição, fica na memória da página para trocar de raio e some com
 * ela — não entra na URL nem na conta.
 *
 * A tela abre em "Seu CEP", como o design desenhou: ela só passa a "Perto de mim" quando a
 * pessoa pede a localização. Com CEP guardado, é nela que a lista já vem.
 *
 * `busca` é o formulário do CEP e `children` o resultado dele, que a página renderiza no
 * servidor. A lista da localização toma o lugar da do CEP; voltar à aba "Seu CEP" devolve a
 * tela a ela.
 */
export function PontoDePartida({
  esporte,
  busca,
  children,
}: {
  esporte: string
  busca: ReactNode
  children: ReactNode
}) {
  const [aba, setAba] = useState<Aba>('cep')
  const [estado, setEstado] = useState<Estado>({ fase: 'parado' })
  const [buscando, iniciar] = useTransition()
  const botoes = useRef<Record<Aba, HTMLButtonElement | null>>({ loc: null, cep: null })

  // Cada pedido ganha um número, e só o mais recente pode mudar a tela: uma resposta que chega
  // depois da espera máxima, ou depois de a pessoa voltar ao CEP, já não é o que ela pediu.
  const pedido = useRef(0)

  function listar(ponto: Ponto, raioEmKm: number) {
    const este = ++pedido.current

    iniciar(async () => {
      const resultado = await buscarPelaLocalizacao({ esporte, ...ponto, raioEmKm })
      if (este !== pedido.current) return

      if (resultado.status === 'ok') setEstado({ fase: 'listando', ponto, resultado })
      else if (resultado.status === 'fora') setEstado({ fase: 'aviso', mensagem: LOCALIZACAO_FORA })
      else setEstado({ fase: 'falhou', ponto, raioEmKm })
    })
  }

  function pedirLocalizacao() {
    setAba('loc')

    if (!('geolocation' in navigator)) {
      setEstado({ fase: 'aviso', mensagem: LOCALIZACAO_INDISPONIVEL })
      return
    }

    const este = ++pedido.current
    setEstado({ fase: 'localizando' })

    const espera = window.setTimeout(() => {
      if (este !== pedido.current) return
      pedido.current += 1
      setEstado({ fase: 'aviso', mensagem: LOCALIZACAO_DEMOROU })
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
            ? LOCALIZACAO_NEGADA
            : erro.code === erro.TIMEOUT
              ? LOCALIZACAO_DEMOROU
              : LOCALIZACAO_INDISPONIVEL
        setEstado({ fase: 'aviso', mensagem })
      },
      { timeout: TIMEOUT_DO_NAVEGADOR, maximumAge: 60_000 },
    )
  }

  function voltarAoCep() {
    pedido.current += 1
    setAba('cep')
    setEstado({ fase: 'parado' })
  }

  function escolher(id: Aba) {
    if (id === 'loc') pedirLocalizacao()
    else voltarAoCep()
  }

  // Ativação manual: as setas só movem o foco entre as abas, e quem escolhe é Enter ou espaço.
  // Com ativação automática, passar pela aba "Perto de mim" com o teclado pediria a localização
  // — um pedido que a pessoa não fez.
  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    const teclas: Record<string, Aba | undefined> = {
      ArrowLeft: 'loc',
      ArrowRight: 'cep',
      Home: 'loc',
      End: 'cep',
    }
    const destino = teclas[evento.key]
    if (!destino) return
    evento.preventDefault()
    botoes.current[destino]?.focus()
  }

  const procurando = estado.fase === 'localizando' || buscando

  let resultado: ReactNode
  if (aba === 'cep') resultado = children
  else if (procurando) resultado = <CarregandoLocais />
  else if (estado.fase === 'listando') {
    const { ponto, resultado: achado } = estado
    resultado = (
      <ResultadoDaBusca
        locais={achado.locais}
        raioEmKm={achado.raioEmKm}
        origem={ponto}
        deOnde={DA_LOCALIZACAO}
        aviso={achado.aviso}
        trocaDeRaio={RAIOS.filter((r) => r !== achado.raioEmKm).map((r) => (
          // Botão, e não link como na busca por CEP: a localização não vai para a URL.
          <TrocaDeRaio
            key={r}
            paraKm={r}
            destaque={achado.locais.length === 0}
            aoTrocar={() => listar(ponto, r)}
          />
        ))}
      />
    )
  } else if (estado.fase === 'falhou') {
    const { ponto, raioEmKm } = estado
    resultado = (
      <ErroDaBusca>
        <TentarDeNovo aoTentar={() => listar(ponto, raioEmKm)} />
      </ErroDaBusca>
    )
  } else resultado = <Introducao />

  return (
    <>
      <section aria-label="Ponto de partida" className="mt-5.5 flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Como buscar"
          onKeyDown={aoTeclar}
          className="bg-surface-inverse grid grid-cols-2 gap-1 rounded-[22px] p-1.25"
        >
          {ABAS.map(({ id, rotulo }) => {
            const selecionada = aba === id
            const esperando = id === 'loc' && procurando
            return (
              <button
                key={id}
                ref={(elemento) => {
                  botoes.current[id] = elemento
                }}
                type="button"
                role="tab"
                id={`aba-${id}`}
                aria-controls={`painel-${id}`}
                aria-selected={selecionada}
                aria-busy={esperando || undefined}
                tabIndex={selecionada ? 0 : -1}
                onClick={() => escolher(id)}
                className={cn(
                  'flex h-12 items-center justify-center gap-2 rounded-[18px] px-3 text-[15px] font-medium transition-colors',
                  'focus-visible:outline-accent',
                  selecionada ? 'bg-accent text-accent-ink' : 'text-text-inverse/72',
                )}
              >
                {esperando ? <IconeCarregando traco={2.4} className="animate-girar" /> : null}
                {esperando ? 'Procurando…' : rotulo}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id="painel-loc"
          aria-labelledby="aba-loc"
          hidden={aba !== 'loc'}
          className="flex flex-col gap-2.5 px-1"
        >
          <p className="text-text-soft text-[13px] leading-[1.45]">
            Usa sua localização só para esta busca. Ela não fica guardada.
          </p>
          {/* Sempre no DOM, mesmo vazio: a região viva precisa existir antes de a mensagem
              chegar, ou o leitor de tela não a anuncia. */}
          <div role="status">
            {procurando ? <span className="sr-only">Procurando locais perto de você…</span> : null}
            {estado.fase === 'aviso' ? (
              <p className="bg-surface-raised flex items-start gap-2.5 rounded-[18px] px-3.5 py-3 text-sm leading-[1.45]">
                <IconeAlerta tamanho={18} className="mt-px shrink-0" />
                <span>{estado.mensagem}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* O formulário fica montado com a aba escondida, para o CEP digitado não se perder na
            troca. Enviá-lo cancela o pedido de localização que ainda estiver no ar. */}
        <div
          role="tabpanel"
          id="painel-cep"
          aria-labelledby="aba-cep"
          hidden={aba !== 'cep'}
          onSubmitCapture={voltarAoCep}
        >
          {busca}
        </div>
      </section>

      {resultado}
    </>
  )
}
