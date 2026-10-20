'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type UIEvent,
} from 'react'

import {
  IconeCheck,
  IconeFechar,
  IconeInicio,
  IconeSeta,
  IconeSetaParaBaixo,
} from '@/components/ui/icones'
import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'
import { cn } from '@/lib/cn'

/**
 * Um dos três cards do resultado, já na forma que a tela desenha. Montado no servidor
 * (`resultado.tsx`), para que o cliente receba texto pronto e não o catálogo inteiro.
 */
export type CardDoResultado = {
  slug: string
  nome: string
  emoji: string
  /** A cor do esporte, do catálogo. Entra como `--esporte`, nunca escrita numa classe. */
  cor: string
  foto: string | null
  /** 1, 2 ou 3. */
  posicao: number
  porcentagem: number
  /** A frase curta do esporte: "Dançar com o oceano". */
  frase: string
  resumo: string | null
  resumoCurto: string | null
  /** O nome do outro esporte do pódio com a mesma porcentagem, se houver. */
  empateCom: string | null
  encontros: readonly { ponto: string; texto: string }[]
  afasta: { ponto: string; texto: string } | null
  /** "Conheça o esporte", já na ordem da tela. Ver `paraCard`, em `resultado.tsx`. */
  apresentacao: readonly BlocoDaApresentacao[]
}

/**
 * Um bloco de "Conheça o esporte". O parágrafo vai sem título, como sempre foi; a orientação e
 * as dúvidas precisam de um, porque não se explicam sozinhas no meio do texto.
 */
export type BlocoDaApresentacao =
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'orientacao'; texto: string; autor: string }
  | { tipo: 'duvidas'; itens: readonly { pergunta: string; resposta: string }[] }

/** A distância, em px, a partir da qual um arrasto vira troca de card, e não toque. */
const ARRASTO_MINIMO = 40

/**
 * Os três cards sobrepostos e o card aberto em tela cheia (#71, critérios 21 e 22).
 *
 * Fechado, é a pilha do protótipo: o ativo no centro, os outros dois atrás, um de cada lado.
 * Arrastar para os lados troca o ativo; tocar num lateral o traz ao centro; tocar no do centro
 * abre. Selecionar e abrir são gestos diferentes e parecem diferentes: só o ativo mostra
 * "Por que combina". O arrasto nunca é o único caminho — há os marcadores 1º 2º 3º embaixo e
 * as setas do teclado.
 *
 * Aberto, é a versão 2 do design: a foto parada ocupando a tela e o texto rolando por cima,
 * com a troca de esporte fixa no topo. É um `<dialog>` modal, e não uma troca de conteúdo na
 * página, porque é isso que ele é para quem usa teclado e leitor de tela: o resto da página
 * fica inerte, o foco não escapa, e Esc fecha.
 */
export function ResultadoCards({
  cards,
  inicial = 0,
}: {
  cards: readonly CardDoResultado[]
  inicial?: number
}) {
  const [ativo, setAtivo] = useState(() => Math.min(Math.max(inicial, 0), cards.length - 1))
  const [aberto, setAberto] = useState(false)
  // Só depois de uma troca: anunciar o card inicial repetiria o título que o leitor acabou de ler.
  const [anuncio, setAnuncio] = useState('')

  const botoes = useRef<(HTMLButtonElement | null)[]>([])
  const inicioDoArrasto = useRef<number | null>(null)
  const arrastou = useRef(false)

  const total = cards.length

  function irPara(indice: number, { focar = false } = {}) {
    const proximo = (indice + total) % total
    const card = cards[proximo]
    if (!card) return

    setAtivo(proximo)
    setAnuncio(`${card.posicao}º lugar, ${card.nome}, ${card.porcentagem}%`)
    if (focar) botoes.current[proximo]?.focus()
  }

  function tocar(indice: number) {
    // O `click` que o navegador dispara no fim de um arrasto não é toque.
    if (arrastou.current) {
      arrastou.current = false
      return
    }

    if (indice === ativo) {
      // O card aberto já diz qual esporte é, pelo nome do diálogo: o anúncio da última troca,
      // se sobrasse, seria lido de novo lá dentro.
      setAnuncio('')
      setAberto(true)
    } else irPara(indice)
  }

  function comecarArrasto(evento: PointerEvent) {
    inicioDoArrasto.current = evento.clientX
    arrastou.current = false
  }

  function terminarArrasto(evento: PointerEvent) {
    if (inicioDoArrasto.current === null) return
    const distancia = evento.clientX - inicioDoArrasto.current
    inicioDoArrasto.current = null

    if (Math.abs(distancia) > ARRASTO_MINIMO) {
      arrastou.current = true
      // Arrastar para a esquerda puxa o próximo, como numa pilha de cartas.
      irPara(ativo + (distancia < 0 ? 1 : -1))
    }
  }

  function teclasDaPilha(evento: KeyboardEvent) {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault()
      irPara(ativo + 1, { focar: true })
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault()
      irPara(ativo - 1, { focar: true })
    }
  }

  function aoFechar() {
    setAberto(false)
    setAnuncio('')
  }

  // Chamado quando o diálogo já fechou: antes disso a página ainda está inerte e não aceita
  // foco. O foco vai ao card que ficou no centro, que pode não ser o que abriu — dentro do card
  // aberto a pessoa pode ter passado para o 2º ou o 3º.
  function focarAtivo() {
    botoes.current[ativo]?.focus()
  }

  if (total === 0) return null

  return (
    <>
      <div
        className="relative mt-5 h-106 touch-pan-y overflow-x-clip"
        onPointerDown={comecarArrasto}
        onPointerUp={terminarArrasto}
        onPointerCancel={() => (inicioDoArrasto.current = null)}
        onKeyDown={teclasDaPilha}
      >
        <ul aria-label="Seus três esportes" className="relative h-106">
          {cards.map((card, indice) => {
            // 0 no centro, 1 à direita, 2 à esquerda: a pilha gira, e o seguinte fica sempre à
            // direita, de onde o arrasto para a esquerda o traz.
            const lugar = (indice - ativo + total) % total
            const noCentro = lugar === 0

            return (
              <li key={card.slug}>
                <button
                  ref={(elemento) => {
                    botoes.current[indice] = elemento
                  }}
                  type="button"
                  data-esporte={card.slug}
                  aria-current={noCentro ? 'true' : undefined}
                  aria-label={`${rotuloDoCard(card)}. ${noCentro ? 'Por que combina' : 'Trazer para o centro'}`}
                  onClick={() => tocar(indice)}
                  style={{ '--esporte': card.cor } as CSSProperties}
                  className={cn(
                    'rounded-card absolute inset-x-0 top-2 mx-auto h-101 w-71.5 overflow-hidden bg-(--esporte) text-left',
                    'shadow-card-soft transition-transform duration-450 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
                    noCentro && 'z-3',
                    lugar === 1 && 'z-2 translate-x-15.25 scale-88',
                    lugar === 2 && 'z-1 -translate-x-15.25 scale-88',
                  )}
                >
                  <FotoOuEmoji
                    card={card}
                    tamanho="286px"
                    prioridade
                    className="top-16 text-[124px]"
                  />

                  <span
                    aria-hidden="true"
                    className="from-scrim/85 via-scrim/50 absolute inset-0 bg-linear-to-t from-0% via-36% to-transparent to-60%"
                  />

                  <span
                    aria-hidden="true"
                    className="bg-on-media/26 text-on-media rounded-pill absolute top-3.5 left-3.5 flex h-8.5 items-center px-3.5 text-sm font-semibold backdrop-blur-md"
                  >
                    {card.posicao}º
                  </span>

                  <span
                    aria-hidden="true"
                    className="text-on-media absolute inset-x-4 bottom-4 flex flex-col gap-1.5"
                  >
                    <span className="text-on-media/85 pl-1 text-[13px]">{card.posicao}º lugar</span>
                    <span className="pl-1 text-4xl leading-none font-semibold tracking-[-0.035em]">
                      {card.nome}
                    </span>
                    <span className="mt-1 flex items-center gap-2 pl-1">
                      <span className="border-on-media/55 rounded-pill flex h-6.5 shrink-0 items-center border px-2.5 text-[13px]">
                        {card.porcentagem}%
                      </span>
                      <span className="text-on-media/85 truncate text-[13px]">
                        {card.empateCom ? `Empate com ${card.empateCom}` : card.resumoCurto}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'bg-surface-inverse/60 border-on-media/14 rounded-pill mt-3 flex h-14.5 items-center justify-between border pr-1.5 pl-5.5 backdrop-blur-lg transition-opacity duration-300',
                        noCentro ? 'opacity-100' : 'opacity-0',
                      )}
                    >
                      <span className="text-[15px]">Por que combina</span>
                      <span className="bg-surface-card text-text-1 rounded-pill flex size-11.5 items-center justify-center">
                        <IconeSeta tamanho={18} traco={2.2} />
                      </span>
                    </span>
                  </span>

                  {/* Os de trás ficam mais escuros: é o que diz, sem texto, qual está ativo. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'bg-surface-inverse absolute inset-0 transition-opacity duration-300',
                      noCentro ? 'opacity-0' : 'opacity-28',
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <nav aria-label="Escolher esporte" className="mt-2.5 flex justify-center">
        {cards.map((card, indice) => {
          const marcado = indice === ativo

          return (
            <button
              key={card.slug}
              type="button"
              aria-pressed={marcado}
              aria-label={`${card.posicao}º lugar, ${card.nome}`}
              onClick={() => irPara(indice)}
              className="flex size-11 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'rounded-pill block h-2 transition-[width,background-color] duration-300',
                  marcado ? 'bg-text-1 w-6' : 'bg-text-3 w-2',
                )}
              />
            </button>
          )
        })}
      </nav>

      {/* As duas regiões vivas ficam sempre montadas — uma região que nasce já com texto não é
          anunciada —, e cada uma só fala quando é a que está à vista. */}
      <p aria-live="polite" className="sr-only">
        {aberto ? '' : anuncio}
      </p>

      <CardAberto
        cards={cards}
        ativo={ativo}
        aberto={aberto}
        anuncio={anuncio}
        irPara={irPara}
        aoFechar={aoFechar}
        focarAtivo={focarAtivo}
      />
    </>
  )
}

function rotuloDoCard(card: CardDoResultado) {
  const base = `${card.posicao}º lugar, ${card.nome}, ${card.porcentagem}%`
  return card.empateCom ? `${base}, empate com ${card.empateCom}` : base
}

/** A foto do esporte, ou o emoji sobre a cor dele quando a foto ainda não existe (#71). */
function FotoOuEmoji({
  card,
  tamanho,
  prioridade = false,
  className,
}: {
  card: CardDoResultado
  tamanho: string
  prioridade?: boolean
  /** Posição e tamanho do emoji. */
  className: string
}) {
  if (card.foto) {
    return (
      <Image
        src={card.foto}
        alt=""
        fill
        sizes={tamanho}
        priority={prioridade}
        className="object-cover object-[center_30%]"
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn('absolute inset-x-0 text-center leading-none', className)}
    >
      {card.emoji}
    </span>
  )
}

/**
 * O card aberto, em tela cheia, sobre a foto do esporte (versão 2 do design).
 *
 * Como a `Folha` de `components/ui`, o voltar do navegador fecha: abrir empurra uma entrada no
 * histórico, e fechar por dentro (✕, Esc) a desfaz. Não usa a `Folha` porque o desenho é
 * outro: o fechar é um círculo à esquerda, ao lado da troca de esporte, e não o ✕ no canto.
 */
function CardAberto({
  cards,
  ativo,
  aberto,
  anuncio,
  irPara,
  aoFechar,
  focarAtivo,
}: {
  cards: readonly CardDoResultado[]
  ativo: number
  aberto: boolean
  anuncio: string
  irPara: (indice: number) => void
  aoFechar: () => void
  focarAtivo: () => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const rolagem = useRef<HTMLDivElement>(null)
  const temEntrada = useRef(false)
  const aoFecharRef = useRef(aoFechar)
  aoFecharRef.current = aoFechar
  const focarAtivoRef = useRef(focarAtivo)
  focarAtivoRef.current = focarAtivo
  const inicioDoArrasto = useRef<number | null>(null)
  const [escurecer, setEscurecer] = useState(0)
  const idDoTitulo = useId()

  const card = cards[ativo]
  const proximo = cards[(ativo + 1) % cards.length]

  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento) return

    if (aberto && !elemento.open) {
      elemento.showModal()
      document.documentElement.style.overflow = 'hidden'
      window.history.pushState(window.history.state, '')
      temEntrada.current = true
    } else if (!aberto && elemento.open) {
      elemento.close()
    }
  }, [aberto])

  useEffect(() => {
    if (!aberto) return

    function aoVoltar() {
      temEntrada.current = false
      aoFecharRef.current()
    }

    window.addEventListener('popstate', aoVoltar)
    return () => window.removeEventListener('popstate', aoVoltar)
  }, [aberto])

  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento) return

    // O `close` é o ponto único de saída, venha o fechamento de onde vier. Chega depois de o
    // navegador devolver o foco a quem abriu, então o foco escolhido aqui prevalece.
    function aoFecharDialogo() {
      document.documentElement.style.overflow = ''
      focarAtivoRef.current()
    }

    elemento.addEventListener('close', aoFecharDialogo)
    return () => {
      elemento.removeEventListener('close', aoFecharDialogo)
      document.documentElement.style.overflow = ''
    }
  }, [])

  // Trocar de esporte, ou abrir de novo, recomeça a leitura do topo do card (nota do design).
  useEffect(() => {
    if (!aberto) return
    rolagem.current?.scrollTo({ top: 0 })
    setEscurecer(0)
  }, [aberto, ativo])

  function fechar() {
    if (temEntrada.current) {
      temEntrada.current = false
      window.history.back()
    }
    aoFecharRef.current()
  }

  function aoRolar(evento: UIEvent<HTMLDivElement>) {
    // A foto escurece à medida que o texto sobe por cima dela: parada e clara no começo, como
    // o design desenhou, e escura o bastante para o texto ser lido quando ele a cobre.
    const topo = evento.currentTarget.scrollTop
    setEscurecer(Math.min(1, topo / 320))
  }

  function comecarArrasto(evento: PointerEvent) {
    inicioDoArrasto.current = evento.clientX
  }

  function terminarArrasto(evento: PointerEvent) {
    if (inicioDoArrasto.current === null) return
    const distancia = evento.clientX - inicioDoArrasto.current
    inicioDoArrasto.current = null
    if (Math.abs(distancia) > ARRASTO_MINIMO) irPara(ativo + (distancia < 0 ? 1 : -1))
  }

  function teclas(evento: KeyboardEvent) {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault()
      irPara(ativo + 1)
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault()
      irPara(ativo - 1)
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idDoTitulo}
      onCancel={(evento) => {
        // Esc: o nativo fecharia sem desfazer a entrada do histórico.
        evento.preventDefault()
        fechar()
      }}
      onKeyDown={teclas}
      className="bg-surface-inverse text-on-media backdrop:bg-surface-inverse fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none p-0"
    >
      {card ? (
        <div
          style={{ '--esporte': card.cor } as CSSProperties}
          className="relative mx-auto h-full max-w-120 overflow-hidden bg-(--esporte) transition-colors duration-350"
        >
          <FotoOuEmoji
            key={card.slug}
            card={card}
            tamanho="(min-width: 480px) 480px, 100vw"
            className="top-[30%] text-[176px]"
          />
          <span aria-hidden="true" className="bg-scrim/25 absolute inset-0" />
          <span
            aria-hidden="true"
            style={{ opacity: escurecer }}
            className="bg-scrim/45 pointer-events-none absolute inset-0"
          />

          {/* O topo vem antes da rolagem no DOM: o primeiro Tab cai no fechar, e a troca de
              esporte fica ao alcance sem atravessar o texto inteiro. */}
          <div className="pointer-events-none absolute inset-x-4 top-3 z-10 flex h-11 items-center justify-center">
            <button
              type="button"
              aria-label="Fechar"
              onClick={fechar}
              className="border-on-media/30 bg-on-media/22 rounded-pill focus-visible:outline-on-media pointer-events-auto absolute top-0 left-0 flex size-11 items-center justify-center border backdrop-blur-md"
            >
              <IconeFechar tamanho={18} />
            </button>

            <nav
              aria-label="Trocar de esporte"
              className="bg-surface-inverse/32 border-on-media/24 rounded-pill pointer-events-auto flex max-w-[calc(100%-96px)] gap-0.5 border p-1 backdrop-blur-lg"
            >
              {cards.map((outro, indice) => {
                const marcado = indice === ativo

                return (
                  <button
                    key={outro.slug}
                    type="button"
                    aria-pressed={marcado}
                    aria-label={`${outro.posicao}º lugar, ${outro.nome}`}
                    onClick={() => irPara(indice)}
                    className={cn(
                      // 36 px de pílula, como no design, e 44 px de alvo: o `after` estende o
                      // toque para cima e para baixo sem mudar o desenho.
                      'rounded-pill focus-visible:outline-on-media relative h-9 min-w-0 truncate px-2.25 text-[13px] font-semibold transition-colors duration-200',
                      'after:absolute after:inset-x-0 after:-inset-y-1',
                      marcado ? 'bg-surface-card text-text-1' : 'text-on-media',
                    )}
                  >
                    {outro.nome}
                  </button>
                )
              })}
            </nav>
          </div>

          <div
            ref={rolagem}
            onScroll={aoRolar}
            onPointerDown={comecarArrasto}
            onPointerUp={terminarArrasto}
            onPointerCancel={() => (inicioDoArrasto.current = null)}
            className="absolute inset-0 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none]"
          >
            <div aria-hidden="true" className="h-[max(160px,calc(100dvh-262px))]" />

            <div className="text-shadow-scrim/18 flex flex-col gap-10 px-5 pb-12 text-shadow-lg">
              <div className="flex flex-col gap-2">
                <p className="text-on-media/88 text-xs font-semibold tracking-[0.08em] uppercase">
                  {card.posicao}º lugar
                </p>
                <h2
                  id={idDoTitulo}
                  className="text-[64px] leading-[0.95] font-semibold tracking-[-0.045em]"
                >
                  {card.nome}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="bg-on-media/24 rounded-pill flex h-7.5 items-center px-3 text-sm font-semibold text-shadow-none backdrop-blur-sm">
                    {card.porcentagem}%
                  </span>
                  <span className="text-on-media/92 text-[15px]">
                    {card.empateCom ? `${card.frase} · Empate com ${card.empateCom}` : card.frase}
                  </span>
                </p>
                <p
                  aria-hidden="true"
                  className="text-on-media/80 mt-5.5 flex items-center gap-1.5 text-[13px]"
                >
                  <IconeSetaParaBaixo />
                  Role para ver por que combina
                </p>
              </div>

              <section aria-labelledby={`${idDoTitulo}-porque`} className="flex flex-col gap-3">
                <h3
                  id={`${idDoTitulo}-porque`}
                  className="text-[26px] font-semibold tracking-[-0.03em]"
                >
                  Por que combina com você
                </h3>
                <p className="text-on-media/92 mb-1 text-base leading-normal">
                  {card.resumo ??
                    'Nenhum ponto bate em cheio, mas no conjunto dos seis é dos que ficam mais perto.'}
                </p>

                {card.encontros.length > 0 ? (
                  <ul className="flex flex-col gap-2.5">
                    {card.encontros.map((encontro) => (
                      <li
                        key={encontro.ponto}
                        className="bg-on-media/16 border-on-media/20 rounded-row backdrop-blur-glass flex items-start gap-3.5 border p-4 text-shadow-none"
                      >
                        <span className="bg-surface-card text-text-1 rounded-pill flex size-10 shrink-0 items-center justify-center">
                          <IconeCheck tamanho={18} traco={2.4} />
                        </span>
                        <span className="flex flex-col gap-0.75">
                          <span className="text-base font-semibold">{encontro.ponto}</span>
                          <span className="text-on-media/90 text-[15px] leading-[1.45]">
                            {encontro.texto}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {card.afasta ? (
                  <>
                    <h4 className="text-on-media/85 mt-2.5 text-xs font-semibold tracking-[0.08em] uppercase">
                      Onde vocês se afastam
                    </h4>
                    <div className="border-on-media/45 bg-scrim/12 rounded-row backdrop-blur-glass flex items-start gap-3.5 border p-4 text-shadow-none">
                      <span className="border-on-media rounded-pill flex size-10 shrink-0 items-center justify-center border-[1.5px]">
                        <IconeAfastar />
                      </span>
                      <span className="flex flex-col gap-0.75">
                        <span className="text-base font-semibold">{card.afasta.ponto}</span>
                        <span className="text-on-media/90 text-[15px] leading-[1.45]">
                          {card.afasta.texto}
                        </span>
                      </span>
                    </div>
                  </>
                ) : null}
              </section>

              {card.apresentacao.length > 0 ? (
                <section aria-labelledby={`${idDoTitulo}-conheca`} className="flex flex-col gap-3">
                  <h3
                    id={`${idDoTitulo}-conheca`}
                    className="text-[26px] font-semibold tracking-[-0.03em]"
                  >
                    Conheça o esporte
                  </h3>
                  {card.apresentacao.map((bloco, i) => (
                    <BlocoDoConheca key={`${bloco.tipo}-${i}`} bloco={bloco} />
                  ))}
                </section>
              ) : null}

              <div className="flex gap-2.5">
                {proximo && proximo !== card ? (
                  <button
                    type="button"
                    onClick={() => irPara(ativo + 1)}
                    className="border-on-media/30 bg-surface-inverse/50 rounded-pill focus-visible:outline-on-media flex h-15 min-w-0 grow items-center justify-between gap-2 border pr-1.75 pl-6 text-base font-medium text-shadow-none backdrop-blur-lg"
                  >
                    <span className="truncate">
                      Próximo: {proximo.posicao}º {proximo.nome}
                    </span>
                    <span className="bg-surface-card text-text-1 rounded-pill flex size-11.5 shrink-0 items-center justify-center">
                      <IconeSeta tamanho={18} traco={2.2} />
                    </span>
                  </button>
                ) : null}

                {/* Quem terminou de ler vai para a home sem ter de fechar o card antes. `replace`
                    troca a entrada que o card pôs no histórico ao abrir: sem ele, o voltar da
                    home cairia nessa entrada, uma cópia do resultado, e seria preciso voltar
                    duas vezes. Sem prefetch, como o logo: o destino depende de uma consulta
                    que só vale a pena pagar no clique. */}
                <Link
                  href={ROTA_DA_PAGINA_INICIAL}
                  replace
                  prefetch={false}
                  aria-label="Ir para a home"
                  className="border-on-media/30 bg-surface-inverse/50 rounded-pill focus-visible:outline-on-media text-on-media flex size-15 shrink-0 items-center justify-center border backdrop-blur-lg"
                >
                  <IconeInicio tamanho={22} />
                </Link>
              </div>
            </div>
          </div>

          {/* Dentro do diálogo: com ele aberto, o resto da página é inerte, e uma região viva lá
              fora não seria anunciada. */}
          <p aria-live="polite" className="sr-only">
            {aberto ? anuncio : ''}
          </p>
        </div>
      ) : null}
    </dialog>
  )
}

/**
 * Um bloco de "Conheça o esporte", com o texto, o título e a caixa de vidro que o card aberto
 * já usa: o título como o de "Onde vocês se afastam", a caixa como a de cada ponto que combina.
 */
function BlocoDoConheca({ bloco }: { bloco: BlocoDaApresentacao }) {
  const titulo = 'text-on-media/85 mt-2.5 text-xs font-semibold tracking-[0.08em] uppercase'
  const caixa =
    'bg-on-media/16 border-on-media/20 rounded-row backdrop-blur-glass flex flex-col gap-0.75 border p-4 text-shadow-none'

  switch (bloco.tipo) {
    case 'paragrafo':
      return <p className="text-on-media/92 text-base leading-[1.6]">{bloco.texto}</p>

    case 'orientacao':
      return (
        <>
          <h4 className={titulo}>Orientação para iniciante</h4>
          <figure className={caixa}>
            <blockquote className="text-base leading-normal">{bloco.texto}</blockquote>
            <figcaption className="text-on-media/80 text-[13px]">— {bloco.autor}</figcaption>
          </figure>
        </>
      )

    case 'duvidas':
      return (
        <>
          <h4 className={titulo}>Dúvidas de quem começa</h4>
          <dl className="flex flex-col gap-2.5">
            {bloco.itens.map((item) => (
              <div key={item.pergunta} className={caixa}>
                <dt className="text-base font-semibold">{item.pergunta}</dt>
                <dd className="text-on-media/90 text-[15px] leading-[1.45]">{item.resposta}</dd>
              </div>
            ))}
          </dl>
        </>
      )
  }
}

/** As duas setas que se afastam, do "Onde vocês se afastam". Só existe aqui. */
function IconeAfastar() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 12h16" />
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
    </svg>
  )
}
