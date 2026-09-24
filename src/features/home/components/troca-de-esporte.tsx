'use client'

import Image from 'next/image'
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from 'react'

import { Folha } from '@/components/ui/folha'
import { IconeAlerta, IconeCarregando, IconeTrocar } from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { trocarEsporteAtivo } from '../actions'
import { rotuloDaPosicao } from '../domain/home'

/** Um esporte na lista "Trocar esporte", já na forma que atravessa do servidor para cá. */
export type OpcaoDeEsporte = {
  slug: string
  nome: string
  emoji: string
  cor: string
  foto: string | null
  /** `null` para quem o quiz tirou por requisito. */
  posicao: number | null
  porcentagem: number | null
  motivo: string | null
}

type EstadoDaTroca = {
  /** O esporte que está sendo gravado agora, ou `null`. */
  trocandoPara: OpcaoDeEsporte | null
  falhou: boolean
  anuncio: string
  escolher: (opcao: OpcaoDeEsporte) => void
}

const Contexto = createContext<EstadoDaTroca | null>(null)

function useTroca(): EstadoDaTroca {
  const estado = useContext(Contexto)
  if (!estado) throw new Error('useTroca fora de <ControleDaTroca>')
  return estado
}

/**
 * O estado da troca de esporte ativo, que três lugares da home leem: o botão "Trocar esporte",
 * no topo; o aviso de falha, logo abaixo dele; e a região viva que anuncia o esporte novo.
 *
 * A troca não é otimista. A escolha fecha a lista, o botão diz "Trocando para…", e só quando a
 * action grava é que a tela muda — a resposta dela já traz a home redesenhada pelo servidor,
 * com o esporte novo nos blocos 3 e 4. Se não gravar, nada muda de lugar: o esporte anterior
 * continua na tela porque continua ativo (critério 15 da #71), em vez de aparecer e sumir.
 */
export function ControleDaTroca({ children }: { children: ReactNode }) {
  const [pendente, iniciar] = useTransition()
  const [alvo, setAlvo] = useState<OpcaoDeEsporte | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [anuncio, setAnuncio] = useState('')

  function escolher(opcao: OpcaoDeEsporte) {
    setFalhou(false)
    setAnuncio('')
    setAlvo(opcao)

    iniciar(async () => {
      let gravou = false
      try {
        gravou = (await trocarEsporteAtivo(opcao.slug)).ok
      } catch {
        // Rede caída ou resposta que não chegou: para a pessoa, é a mesma falha.
        gravou = false
      }

      if (gravou) {
        setAnuncio(
          `Esporte ativo: ${opcao.nome}${opcao.posicao ? `, ${rotuloDaPosicao(opcao.posicao)}` : ''}.`,
        )
      } else {
        setFalhou(true)
      }
    })
  }

  return (
    <Contexto.Provider value={{ trocandoPara: pendente ? alvo : null, falhou, anuncio, escolher }}>
      {children}
    </Contexto.Provider>
  )
}

/**
 * O aviso de que a troca não gravou e a região viva do anúncio. Fica logo abaixo do topo, onde
 * o design o pôs, e fora dele: sobre a foto, uma faixa de erro competiria com o nome do esporte.
 */
export function AvisoDaTroca() {
  const { falhou, anuncio } = useTroca()

  return (
    <>
      {falhou ? (
        <p
          role="alert"
          className="bg-surface-inverse text-text-inverse rounded-chip mx-5 mt-4 flex items-center gap-2.5 px-4 py-3 text-sm leading-[1.4]"
        >
          <IconeAlerta tamanho={18} className="shrink-0" />
          Não conseguimos trocar agora. Tente de novo.
        </p>
      ) : null}
      {/* Sempre no DOM, mesmo vazia: a região viva precisa existir antes de o anúncio chegar,
          ou o leitor de tela não o lê. */}
      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </>
  )
}

/**
 * "Trocar esporte": o botão de vidro do topo e a lista em tela cheia que ele abre (D12,
 * critério 9).
 */
export function BotaoTrocarEsporte({
  opcoes,
  ativo,
}: {
  opcoes: readonly OpcaoDeEsporte[]
  ativo: string
}) {
  const { trocandoPara, escolher } = useTroca()
  const [aberta, setAberta] = useState(false)
  // A escolha espera a lista fechar para ir ao servidor. Ver `aoEscolher`.
  const escolhida = useRef<OpcaoDeEsporte | null>(null)
  const reserva = useRef<number | undefined>(undefined)

  function aoFechar() {
    window.clearTimeout(reserva.current)
    setAberta(false)

    const opcao = escolhida.current
    escolhida.current = null
    if (opcao && opcao.slug !== ativo) escolher(opcao)
  }

  /**
   * Escolher fecha a lista pelo mesmo caminho do voltar do navegador: a folha pôs uma entrada
   * no histórico ao abrir, e só ela sabe desfazê-la. Fechar por `aberta = false` deixaria a
   * entrada para trás, e o próximo voltar da pessoa não faria nada. O `history.back()` dispara
   * o `popstate` que a folha escuta, ela chama `aoFechar`, e só então a troca vai ao servidor —
   * depois de o roteador do Next ter tratado o mesmo `popstate`, e não no meio dele.
   *
   * A reserva cobre o navegador que não entregar o `popstate`: a lista fecha do mesmo jeito.
   */
  function aoEscolher(opcao: OpcaoDeEsporte) {
    escolhida.current = opcao
    window.history.back()
    reserva.current = window.setTimeout(aoFechar, 400)
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        // `aria-disabled`, e não `disabled`: é para este botão que o foco volta quando a lista
        // fecha, e um botão desabilitado jogaria o foco no começo da página.
        aria-disabled={trocandoPara ? true : undefined}
        onClick={() => {
          if (!trocandoPara) setAberta(true)
        }}
        className="border-on-media/22 bg-on-media/18 text-on-media focus-visible:outline-on-media rounded-pill mt-2.5 flex w-full items-center justify-between border py-1 pr-1.5 pl-7 backdrop-blur-md"
      >
        <span className="text-base">
          {trocandoPara ? `Trocando para ${trocandoPara.nome}…` : 'Trocar esporte'}
        </span>
        <span
          aria-hidden="true"
          className="bg-surface-card text-text-1 rounded-pill flex size-16 shrink-0 items-center justify-center"
        >
          {trocandoPara ? <IconeCarregando className="animate-girar" /> : <IconeTrocar />}
        </span>
      </button>

      <Folha aberta={aberta} aoFechar={aoFechar} idDoTitulo="troca-titulo" telaCheia>
        <div className="flex h-full flex-col">
          <div className="pt-3 pr-15 pl-5">
            <h2
              id="troca-titulo"
              className="flex h-11 items-center text-[22px] font-semibold tracking-[-0.03em]"
            >
              Trocar esporte
            </h2>
          </div>
          {aberta ? <Roda opcoes={opcoes} ativo={ativo} aoEscolher={aoEscolher} /> : null}
        </div>
      </Folha>
    </>
  )
}

/**
 * A medida de cada item pela distância até o do centro: o do centro é o card grande, com
 * foto; os três de cada lado encolhem; os demais se recolhem. Os valores são os do design.
 */
const ALTURA = ['h-70', 'h-21', 'h-14', 'h-11'] as const
const ALTURA_EM_PX = [280, 84, 56, 44] as const
const LARGURA = [
  'w-[calc(100%-40px)]',
  'w-[calc(100%-80px)]',
  'w-[calc(100%-128px)]',
  'w-[calc(100%-176px)]',
] as const
const RAIO = ['rounded-card', 'rounded-row', 'rounded-tile', 'rounded-chip'] as const
const FONTE = ['text-[38px]', 'text-[17px]', 'text-[13px]', 'text-[11px]'] as const
const VIZINHOS = 3
const ESPACO_ENTRE_ITENS = 10

/** Um passo de roda de mouse por vez: sem isto, um giro de trackpad atravessa a lista. */
const INTERVALO_DA_RODA_EM_MS = 260
/** Quanto o dedo anda para contar como arrasto, e quanto anda para cada esporte. */
const ARRASTO_MINIMO = 30
const ARRASTO_POR_ITEM = 70
const CLIQUE_DO_ARRASTO_EM_MS = 300

function Roda({
  opcoes,
  ativo,
  aoEscolher,
}: {
  opcoes: readonly OpcaoDeEsporte[]
  ativo: string
  aoEscolher: (opcao: OpcaoDeEsporte) => void
}) {
  const [foco, setFoco] = useState(() =>
    Math.max(
      0,
      opcoes.findIndex((opcao) => opcao.slug === ativo),
    ),
  )
  const botoes = useRef<(HTMLButtonElement | null)[]>([])
  const ultimoGiro = useRef(0)
  const inicioDoArrasto = useRef<number | null>(null)
  // Quando o último arrasto terminou. Ver `aoTocar`.
  const fimDoArrasto = useRef(0)

  // O foco acompanha o item do centro: é por ele que o teclado e o leitor de tela andam
  // (tabindex móvel). Espera um quadro porque, ao abrir, esta lista monta antes de a folha
  // chamar `showModal()`, e um elemento de diálogo fechado não recebe foco.
  useEffect(() => {
    const quadro = window.requestAnimationFrame(() => {
      botoes.current[foco]?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(quadro)
  }, [foco])

  function girar(passo: number) {
    setFoco((atual) => Math.max(0, Math.min(opcoes.length - 1, atual + passo)))
  }

  function aoTeclar(evento: KeyboardEvent) {
    const passos: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
      Home: -opcoes.length,
      End: opcoes.length,
    }
    const passo = passos[evento.key]
    if (passo === undefined) return
    evento.preventDefault()
    girar(passo)
  }

  function aoRolar(evento: WheelEvent) {
    const agora = Date.now()
    if (agora - ultimoGiro.current < INTERVALO_DA_RODA_EM_MS) return
    if (Math.abs(evento.deltaY) < 4) return
    ultimoGiro.current = agora
    girar(evento.deltaY > 0 ? 1 : -1)
  }

  function aoComecarArrasto(evento: PointerEvent) {
    inicioDoArrasto.current = evento.clientY
  }

  function aoTerminarArrasto(evento: PointerEvent) {
    if (inicioDoArrasto.current === null) return
    const distancia = evento.clientY - inicioDoArrasto.current
    inicioDoArrasto.current = null
    if (Math.abs(distancia) <= ARRASTO_MINIMO) return

    fimDoArrasto.current = Date.now()
    const itens = Math.max(1, Math.round(Math.abs(distancia) / ARRASTO_POR_ITEM))
    girar(distancia < 0 ? itens : -itens)
  }

  function aoTocar(indice: number) {
    // O toque que termina um arrasto também vira clique no item embaixo do dedo, logo em
    // seguida. Ignorá-lo é o que impede o arrasto de escolher um esporte sem querer; um clique
    // que chega depois (outro toque, o Enter) já é de propósito.
    if (Date.now() - fimDoArrasto.current < CLIQUE_DO_ARRASTO_EM_MS) return
    // Tocar no do centro escolhe; tocar num vizinho o traz para o centro, onde ele mostra a
    // porcentagem e o botão. É o mesmo que as setas fazem pelo teclado.
    if (indice === foco) aoEscolher(opcoes[indice]!)
    else setFoco(indice)
  }

  // Acima do item do centro há sempre três vagas, ocupadas por esporte ou por espaço vazio.
  // É o que mantém o card grande no mesmo lugar da tela, do 1º ao último.
  let espacoAcima = 0
  for (let distancia = 1; distancia <= VIZINHOS; distancia += 1) {
    if (foco - distancia < 0) espacoAcima += ALTURA_EM_PX[distancia]! + ESPACO_ENTRE_ITENS
  }

  const doResultado = opcoes.filter((opcao) => opcao.posicao !== null).length
  const grupo =
    foco < 3
      ? 'Seu top 3'
      : foco < doResultado
        ? 'Os outros, na ordem do seu resultado'
        : 'Ficaram de fora do seu resultado'

  return (
    <>
      <p className="text-text-2 mx-5 mt-0.5 text-xs font-semibold tracking-[0.08em] uppercase">
        {grupo}
      </p>
      <div
        onWheel={aoRolar}
        onPointerDown={aoComecarArrasto}
        onPointerUp={aoTerminarArrasto}
        onPointerCancel={() => (inicioDoArrasto.current = null)}
        className="grow touch-none overflow-hidden pt-3"
      >
        <div
          aria-hidden="true"
          style={{ height: espacoAcima }}
          className="transition-[height] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        />
        <ul aria-label="Esportes, na ordem do seu resultado" onKeyDown={aoTeclar}>
          {opcoes.map((opcao, indice) => {
            const distancia = Math.abs(indice - foco)
            const visivel = distancia <= VIZINHOS
            const noCentro = distancia === 0
            const eOAtivo = opcao.slug === ativo

            return (
              <li
                key={opcao.slug}
                className={cn(
                  'flex justify-center transition-[height,margin] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
                  visivel ? `${ALTURA[distancia]} mb-2.5` : 'h-0',
                )}
              >
                <button
                  ref={(botao) => {
                    botoes.current[indice] = botao
                  }}
                  type="button"
                  tabIndex={noCentro ? 0 : -1}
                  aria-current={eOAtivo ? 'true' : undefined}
                  aria-label={rotuloDoItem(opcao, eOAtivo, noCentro)}
                  onClick={() => aoTocar(indice)}
                  style={{ '--esporte': opcao.cor } as CSSProperties}
                  className={cn(
                    'relative h-full overflow-hidden bg-(--esporte) transition-[width,border-radius,opacity] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
                    visivel
                      ? `${LARGURA[distancia]} ${RAIO[distancia]}`
                      : 'rounded-chip pointer-events-none w-[calc(100%-200px)] opacity-0',
                    noCentro && 'shadow-card-soft',
                  )}
                >
                  {opcao.foto ? (
                    <Image src={opcao.foto} alt="" fill sizes="440px" className="object-cover" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-0 top-1/2 -translate-y-1/2 text-center leading-none opacity-40',
                        noCentro ? 'text-[120px]' : 'text-[28px]',
                      )}
                    >
                      {opcao.emoji}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-0 transition-colors',
                      // Sem foto, o do centro escurece mais, pelo mesmo motivo do topo da home.
                      noCentro ? (opcao.foto ? 'bg-scrim/28' : 'bg-scrim/40') : 'bg-scrim/42',
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'text-on-media absolute inset-0 flex items-center justify-center px-4 text-center leading-none font-bold tracking-[0.01em] uppercase',
                      visivel ? FONTE[distancia] : 'text-[10px]',
                    )}
                  >
                    {opcao.nome}
                  </span>
                  {noCentro ? <DetalheDoCentro opcao={opcao} eOAtivo={eOAtivo} /> : null}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

/** O que só o card do centro mostra: posição, porcentagem (ou o motivo) e o botão. */
function DetalheDoCentro({ opcao, eOAtivo }: { opcao: OpcaoDeEsporte; eOAtivo: boolean }) {
  return (
    <span aria-hidden="true">
      <span className="text-on-media absolute inset-x-3.5 top-3.5 flex flex-wrap gap-1.5 text-left text-[13px]">
        <span className="bg-on-media/26 rounded-pill flex h-7.5 items-center px-3 backdrop-blur-md">
          {opcao.posicao ? rotuloDaPosicao(opcao.posicao) : 'Fora do seu resultado'}
        </span>
        {opcao.porcentagem !== null ? (
          <span className="border-on-media/55 rounded-pill flex h-7.5 items-center border px-3">
            {opcao.porcentagem}%
          </span>
        ) : null}
        {opcao.motivo ? (
          <span className="w-full leading-snug normal-case">{opcao.motivo}</span>
        ) : null}
      </span>
      <span
        className={cn(
          'rounded-pill absolute inset-x-4 bottom-4 flex h-12 items-center justify-center text-[15px] font-medium normal-case backdrop-blur-md',
          eOAtivo ? 'bg-on-media/24 text-on-media' : 'bg-surface-card text-text-1',
        )}
      >
        {eOAtivo ? 'Seu esporte ativo' : `Escolher ${opcao.nome}`}
      </span>
    </span>
  )
}

/**
 * O nome do item para o leitor de tela: tudo o que o card do centro mostra, e o que o toque
 * vai fazer — escolher, no do centro; trazer para o centro, nos outros.
 */
function rotuloDoItem(opcao: OpcaoDeEsporte, eOAtivo: boolean, noCentro: boolean): string {
  const onde =
    opcao.posicao !== null
      ? `${rotuloDaPosicao(opcao.posicao)}, ${opcao.nome}, ${opcao.porcentagem}%`
      : `${opcao.nome}, fora do seu resultado. ${opcao.motivo ?? ''}`.trim()
  const acao = noCentro ? (eOAtivo ? 'Seu esporte ativo' : 'Escolher') : 'Trazer para o centro'

  return `${onde}${eOAtivo ? ', esporte ativo' : ''}. ${acao}`
}
