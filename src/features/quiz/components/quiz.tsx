'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import { classesDeBotao, CirculoDoBotao } from '@/components/ui/button'
import {
  IconeAlerta,
  IconeAvancar,
  IconeCarregando,
  IconeCheck,
  IconeRefazer,
  IconeVoltar,
} from '@/components/ui/icones'
import { Topo } from '@/components/ui/topo'
import { comProximo, ROTA_DO_QUIZ } from '@/features/auth/proximo'
import { cn } from '@/lib/cn'

import { responderQuiz } from '../actions'
import { QUIZ_QUESTIONS } from '../domain/questions'
import {
  passoParaRetomar,
  respostasEmBranco,
  type RespostasEmAndamento,
} from '../domain/respostas-em-andamento'
import { ESTADO_INICIAL_DO_QUIZ, type EstadoDoQuiz } from '../estado'
import { apagarRespostas, guardarRespostas, lerRespostas } from '../respostas-no-navegador'
import { FundoDaPergunta } from './fundo-da-pergunta'

const TOTAL = QUIZ_QUESTIONS.length

/**
 * O estado da action, mais o caso que a action não tem como devolver: o envio nem chegou ao
 * servidor. Quem sabe disso é só o navegador, então o tipo mora aqui, e não em `estado.ts`.
 */
type EstadoNaTela = EstadoDoQuiz | { status: 'sem-conexao'; mensagem?: undefined }

/**
 * Chama a action e transforma a falha de rede em estado, em vez de deixá-la derrubar a tela.
 *
 * Sem isto, um envio sem internet sobe como exceção até o error boundary, e a pessoa perde a
 * tela com as dez respostas marcadas justamente no último toque — o que D30 promete que não
 * acontece. `unstable_rethrow` devolve ao Next o que é dele: o sucesso da action é um
 * `redirect`, que chega aqui como exceção e precisa seguir viagem para a navegação acontecer.
 *
 * Só `TypeError` (o `fetch` que não saiu) ou o navegador sabidamente offline viram "sem
 * conexão". Qualquer outra falha é do servidor, e dizer "sem conexão" a quem está com a
 * internet boa mandaria a pessoa procurar o problema no lugar errado.
 */
async function enviar(anterior: EstadoNaTela, formData: FormData): Promise<EstadoNaTela> {
  try {
    return await responderQuiz(anterior as EstadoDoQuiz, formData)
  } catch (erro) {
    unstable_rethrow(erro)

    if (erro instanceof TypeError || !navigator.onLine) return { status: 'sem-conexao' }

    return {
      status: 'erro',
      mensagem: 'Não foi possível salvar seu resultado agora. Tente de novo em instantes.',
    }
  }
}

/** Vidro sobre a foto: o fundo das pílulas e dos avisos do design. */
const VIDRO = 'border-on-media/26 bg-on-media/14 border backdrop-blur-glass'

/**
 * "Voltar", "Continuar" e "Ver meu resultado" são idênticos no design: pílulas de vidro no
 * tamanho do conteúdo. Abaixo de 390 px o espaço interno encolhe, porque "Voltar" e "Ver meu
 * resultado" lado a lado não cabem em 360 px com o espaçamento de 390 (nota do design).
 */
const PILULA = cn(
  VIDRO,
  'rounded-pill text-on-media focus-visible:outline-on-media inline-flex items-center gap-2 px-4 py-3.75',
  'text-base leading-[1.2] font-medium whitespace-nowrap transition-colors',
  'enabled:hover:bg-on-media/20 disabled:cursor-not-allowed min-[390px]:gap-2.5 min-[390px]:px-5.5',
)

/**
 * Um link ou botão no meio de uma frase, com a área de toque esticada para 44 px por um
 * pseudo-elemento: crescer o próprio elemento empurraria as linhas do aviso.
 */
const LINK_NO_TEXTO =
  "focus-visible:outline-on-media relative font-semibold underline underline-offset-3 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']"

export function Quiz({ jaTemResultado }: { jaTemResultado: boolean }) {
  const [estado, acao, pendente] = useActionState<EstadoNaTela, FormData>(
    enviar,
    ESTADO_INICIAL_DO_QUIZ,
  )
  const [passo, setPasso] = useState(0)
  const [respostas, setRespostas] = useState<RespostasEmAndamento>(respostasEmBranco)
  /** A pergunta em que a pessoa parou na visita anterior, se voltou com respostas guardadas. */
  const [retomadaEm, setRetomadaEm] = useState<number | null>(null)
  /** Se o efeito de retomada já leu o navegador. Antes disso, "em branco" não quer dizer nada. */
  const [leuONavegador, setLeuONavegador] = useState(false)
  /**
   * O último estado de envio que a pessoa já deixou para trás, voltando ou trocando de
   * resposta. Guardar o estado dispensado, em vez de um "mostrar erro" ligado e desligado,
   * dispensa um efeito para religar o aviso: cada envio devolve um objeto novo, que por
   * definição ainda não foi dispensado.
   */
  const [dispensado, setDispensado] = useState<EstadoNaTela | null>(null)
  const [anuncio, setAnuncio] = useState('')

  const titulo = useRef<HTMLHeadingElement>(null)
  const formulario = useRef<HTMLFormElement>(null)

  /**
   * Retoma o quiz de onde a pessoa parou (critério 17 da #64): recarregou a página, fechou
   * a aba ou perdeu a sessão no envio e entrou de novo.
   *
   * Num efeito, e não no `useState` inicial: o servidor não enxerga o `localStorage`, então
   * ler no primeiro render faria o HTML do servidor e o do cliente divergirem na hidratação.
   * O custo é a primeira pergunta aparecer por um instante antes de a tela pular para a
   * certa.
   */
  useEffect(() => {
    const guardadas = lerRespostas()
    setLeuONavegador(true)

    if (guardadas.every((opcao) => opcao === null)) return

    const onde = passoParaRetomar(guardadas)
    setRespostas(guardadas)
    setPasso(onde)
    setRetomadaEm(onde + 1)
  }, [])

  /**
   * Reaplica no DOM as respostas marcadas depois de um envio recusado.
   *
   * O React 19 limpa o formulário ao fim de uma Server Action, e um rádio controlado não
   * sobrevive a isso: o reset volta cada um ao `defaultChecked`, e o React não reescreve o
   * `checked` porque a prop não mudou. Sem isto, quem perdeu a sessão, entrou em outra aba e
   * tentou enviar de novo mandaria um formulário vazio. Sem lista de dependências pelo mesmo
   * motivo de `useCaixasDoServidor`: o render que precisa disto é o que nada mudou para o
   * React.
   */
  useEffect(() => {
    for (const radio of formulario.current?.querySelectorAll<HTMLInputElement>(
      'input[type="radio"]',
    ) ?? []) {
      const indice = QUIZ_QUESTIONS.findIndex((pergunta) => pergunta.id === radio.name)
      const deveria = respostas[indice] === Number(radio.value)
      if (radio.checked !== deveria) radio.checked = deveria
    }
  })

  const respondida = respostas[passo] !== null
  const ultima = passo === TOTAL - 1
  const emBranco = respostas.every((opcao) => opcao === null)

  // A mensagem de envio só existe na décima pergunta, que é de onde se envia: voltar para a
  // quarta com "sua sessão expirou" no topo falaria de uma ação que a pessoa não está fazendo.
  const erroNaTela = ultima && estado.status !== 'inicial' && estado !== dispensado ? estado : null
  const sessaoExpirada = erroNaTela?.status === 'sem-sessao'

  /**
   * Trocar de pergunta não recarrega a página, então quem navega por leitor de tela ou
   * por teclado ficaria com o foco preso no botão "Continuar", sem saber que o conteúdo
   * mudou. Mandar o foco para o enunciado novo faz o leitor anunciá-lo.
   */
  function irPara(novoPasso: number, aviso = `Pergunta ${novoPasso + 1} de ${TOTAL}`) {
    setPasso(novoPasso)
    setAnuncio(aviso)
    requestAnimationFrame(() => titulo.current?.focus())
  }

  /** Cada resposta vai para o navegador no momento em que é dada (critério 16 da #64). */
  function responder(indice: number, opcao: number) {
    const novas = respostas.map((valor, i) => (i === indice ? opcao : valor))
    setRespostas(novas)
    guardarRespostas(novas)
    setDispensado(estado)
    setAnuncio(`Escolhido: ${QUIZ_QUESTIONS[indice]?.options[opcao]?.text ?? ''}`)
  }

  function voltar() {
    setDispensado(estado)
    irPara(passo - 1)
  }

  /**
   * "Recomeçar do zero" apaga de verdade, no navegador também: se só limpasse a tela, a
   * próxima visita retomaria as respostas que a pessoa pediu para esquecer.
   */
  function recomecar() {
    setRespostas(respostasEmBranco())
    apagarRespostas()
    setRetomadaEm(null)
    setDispensado(estado)
    irPara(0, `Respostas apagadas. Pergunta 1 de ${TOTAL}.`)
  }

  return (
    <div className="text-on-media bg-media-fallback relative isolate flex min-h-dvh flex-col pt-2 pb-7">
      <FundoDaPergunta passo={passo} total={TOTAL} />

      <Topo tom="foto" className="px-5" />

      {/* A barra de progresso, a pergunta e a navegação dividem a altura que sobra: a barra
          presa em cima, a navegação embaixo e a pergunta no meio, com o espaço repartido entre
          as duas. O `gap-7` é o mínimo quando a tela é baixa e não sobra nada. As perguntas que
          não são a atual estão `hidden` e não contam no espaçamento. */}
      <form
        ref={formulario}
        action={acao}
        className="mx-5 flex grow flex-col justify-between gap-7"
      >
        {/*
          Sem JavaScript o passo a passo não existe: o React nunca hidrata, e as perguntas
          seguintes ficariam escondidas para sempre. Aqui elas aparecem todas de uma vez,
          os controles de navegação somem e o formulário vira uma página só — mais feia,
          mas inteira. O `<form>` continua sendo um form de verdade, então o POST funciona
          igual.
        */}
        <noscript>
          <style>{`
            [data-passo][hidden] { display: block !important; }
            [data-navegacao] { display: none !important; }
            [data-envio][hidden] { display: inline-flex !important; }
          `}</style>
        </noscript>

        <div className="mt-3.5 flex flex-col gap-2.5">
          {retomadaEm !== null ? (
            <Aviso icone={<IconeCheck tamanho={18} />}>
              Suas respostas estão guardadas neste aparelho. Você parou na pergunta {retomadaEm}.{' '}
              <button type="button" onClick={recomecar} className={LINK_NO_TEXTO}>
                Recomeçar do zero
              </button>
            </Aviso>
          ) : null}

          {/* Quem veio de "Refazer o quiz" (D28). Some na primeira resposta: depois dela, a
              pessoa já decidiu refazer, e o aviso só ocuparia o lugar da pergunta. */}
          {jaTemResultado && leuONavegador && retomadaEm === null && emBranco ? (
            <Aviso icone={<IconeRefazer tamanho={18} />}>
              Refazer não apaga seus resultados anteriores. Eles continuam em{' '}
              <Link href="/resultados" className={LINK_NO_TEXTO}>
                Seus resultados
              </Link>
              .
            </Aviso>
          ) : null}

          <div className="flex flex-col gap-2 pt-1">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">
                Pergunta {passo + 1} de {TOTAL}
              </span>
              <span aria-hidden="true" className="text-on-media/82">
                {Math.round(((passo + 1) / TOTAL) * 100)}%
              </span>
            </div>
            <div
              role="progressbar"
              // Sem nome, o leitor de tela anuncia "barra de progresso, 30%" e não diz de
              // quê: `aria-valuetext` descreve o valor, nunca o elemento.
              aria-label="Progresso do quiz"
              aria-valuemin={0}
              aria-valuemax={TOTAL}
              aria-valuenow={passo + 1}
              aria-valuetext={`Pergunta ${passo + 1} de ${TOTAL}`}
              className="bg-on-media/24 rounded-pill h-1.5 overflow-hidden"
            >
              <span
                style={{ '--progresso': `${((passo + 1) / TOTAL) * 100}%` } as CSSProperties}
                className="bg-on-media rounded-pill block h-full w-(--progresso) transition-[width] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
              />
            </div>
          </div>

          {erroNaTela ? <ErroDeEnvio estado={erroNaTela} /> : null}
        </div>

        {QUIZ_QUESTIONS.map((pergunta, indice) => (
          <fieldset
            key={pergunta.id}
            data-passo
            hidden={indice !== passo}
            className="min-w-0 border-0 p-0"
          >
            <div className="flex flex-col gap-2.5">
              {/* `tabIndex={-1}` torna o enunciado focável por código sem entrar na ordem do
                  Tab — o foco chega aqui ao trocar de pergunta, não ao tabular. */}
              <h2
                id={`enunciado-${pergunta.id}`}
                tabIndex={-1}
                ref={indice === passo ? titulo : null}
                className="focus-visible:outline-on-media text-[32px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-shadow-[0_1px_12px_color-mix(in_oklab,var(--color-scrim)_18%,transparent)]"
              >
                {pergunta.prompt}
              </h2>
              <p id={`apoio-${pergunta.id}`} className="text-on-media/86 text-base leading-[1.45]">
                {pergunta.microcopy}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-labelledby={`enunciado-${pergunta.id}`}
              aria-describedby={`apoio-${pergunta.id}`}
              className="mt-9 flex flex-col gap-2.5"
            >
              {pergunta.options.map((opcao, posicao) => (
                <Opcao
                  key={opcao.text}
                  nome={pergunta.id}
                  valor={posicao}
                  texto={opcao.text}
                  marcada={respostas[indice] === posicao}
                  travada={pendente}
                  aoEscolher={() => responder(indice, posicao)}
                />
              ))}
            </div>
          </fieldset>
        ))}

        <nav
          aria-label="Navegação do quiz"
          className="flex items-center justify-between gap-2 min-[390px]:gap-2.5"
        >
          <button
            type="button"
            data-navegacao
            onClick={voltar}
            disabled={passo === 0 || pendente}
            className={cn(PILULA, 'disabled:opacity-35')}
          >
            <IconeVoltar tamanho={18} />
            Voltar
          </button>

          {ultima ? null : (
            <button
              type="button"
              data-navegacao
              onClick={() => irPara(passo + 1)}
              disabled={!respondida}
              className={cn(PILULA, 'disabled:opacity-35')}
            >
              Continuar
              <IconeAvancar tamanho={18} />
            </button>
          )}

          {/*
            O submit fica no DOM desde o começo, só escondido: assim o `noscript` acima o
            revela sem precisar de JavaScript. Com a sessão expirada ele trava, porque a ação
            da tela passa a ser "Entrar": enviar de novo só repetiria o mesmo aviso.
          */}
          <button
            type="submit"
            data-envio
            hidden={!ultima}
            disabled={!respondida || pendente || sessaoExpirada}
            aria-busy={pendente}
            // Enviando, o botão trava mas não apaga: é o instante antes do resultado, e o
            // "Calculando…" precisa ser lido, não parecer indisponível.
            className={cn(PILULA, !pendente && 'disabled:opacity-35')}
          >
            {pendente ? 'Calculando…' : 'Ver meu resultado'}
            {pendente ? (
              <IconeCarregando tamanho={18} className="animate-girar" />
            ) : (
              <IconeAvancar tamanho={18} />
            )}
          </button>
        </nav>
      </form>

      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </div>
  )
}

/** A caixa de vidro dos avisos informativos: retomada e refazendo. */
function Aviso({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <p
      className={cn(
        VIDRO,
        'rounded-tile flex items-start gap-2.5 px-3.5 py-3 text-sm leading-[1.45]',
      )}
    >
      <span className="mt-px shrink-0">{icone}</span>
      <span>{children}</span>
    </p>
  )
}

const TEXTO_DA_SESSAO_EXPIRADA =
  'Sua sessão expirou, mas suas respostas estão guardadas. Entre de novo e você volta para cá para ver o seu resultado.'

const TEXTO_SEM_CONEXAO =
  'Sem conexão. Suas respostas estão guardadas; tente de novo quando a internet voltar.'

/**
 * A mensagem de um envio que não deu certo, no topo da décima pergunta.
 *
 * A sessão expirada tem outra cara de propósito: caixa clara e o botão principal "Entrar",
 * porque não é erro — está tudo guardado, e a pessoa só precisa entrar de novo (critério 19
 * da #64). O texto é o do design, e não o que a action devolve: a action só diz *o que*
 * aconteceu, e a tela decide como contar. Sem conexão e falha ao gravar são erro de verdade,
 * na caixa escura com o ícone de alerta.
 */
function ErroDeEnvio({ estado }: { estado: EstadoNaTela }) {
  const sessao = estado.status === 'sem-sessao'
  const texto = sessao
    ? TEXTO_DA_SESSAO_EXPIRADA
    : estado.status === 'sem-conexao'
      ? TEXTO_SEM_CONEXAO
      : estado.mensagem

  return (
    <div
      role="alert"
      className={cn(
        'border-on-media/30 rounded-row mt-1.5 flex flex-col gap-3 border px-4 py-3.5 backdrop-blur-glass',
        sessao ? 'bg-on-media/94 text-text-1' : 'bg-media-fallback/55 text-on-media',
      )}
    >
      <p className="flex items-start gap-2.5 text-sm leading-[1.45]">
        <IconeAlerta
          tamanho={18}
          className={cn('mt-px shrink-0', sessao ? 'text-text-1' : 'text-danger-on-media')}
        />
        <span>{texto}</span>
      </p>

      {/* Volta ao quiz depois de entrar, e as respostas guardadas trazem a pessoa de volta à
          última pergunta, pronta para enviar. */}
      {sessao ? (
        <Link
          href={comProximo('/entrar', ROTA_DO_QUIZ)}
          className={classesDeBotao('principal', 'min-h-14 py-1 pr-1 pl-5.5 text-base')}
        >
          Entrar
          <CirculoDoBotao>
            <IconeAvancar tamanho={20} />
          </CirculoDoBotao>
        </Link>
      ) : null}
    </div>
  )
}

/**
 * Uma opção: o cartão de vidro de 80 px com o círculo à esquerda (#71).
 *
 * Por baixo é um rádio nativo, esticado sobre o cartão e transparente. O design desenha um
 * `role="radio"` em botão; o nativo dá o mesmo papel para o leitor de tela, as setas dentro
 * do grupo, o envio do `<form>` e o quiz de uma página só sem JavaScript, sem reimplementar
 * nada disso. A marca vem de `:checked` no CSS, e não do estado do React, pelo mesmo motivo.
 *
 * A escolhida não depende só de cor: o círculo enche de branco e ganha o check.
 */
function Opcao({
  nome,
  valor,
  texto,
  marcada,
  travada,
  aoEscolher,
}: {
  nome: string
  valor: number
  texto: string
  marcada: boolean
  travada: boolean
  aoEscolher: () => void
}) {
  return (
    <label
      className={cn(
        'group rounded-card border-on-media/22 bg-on-media/12 backdrop-blur-glass relative flex h-20 items-center gap-3.5 border pr-4.5 pl-3.5 transition-colors',
        'hover:bg-on-media/20 has-checked:bg-on-media/30 has-checked:hover:bg-on-media/30',
        'has-focus-visible:outline-on-media has-focus-visible:outline-3 has-focus-visible:outline-offset-3',
        'has-disabled:cursor-not-allowed',
      )}
    >
      <input
        type="radio"
        name={nome}
        value={valor}
        required
        checked={marcada}
        disabled={travada}
        onChange={aoEscolher}
        className="rounded-card absolute inset-0 z-10 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className="rounded-pill border-on-media/35 bg-on-media/10 text-text-1 group-has-checked:bg-on-media flex size-10 shrink-0 items-center justify-center border"
      >
        <IconeCheck tamanho={18} traco={2.6} className="opacity-0 group-has-checked:opacity-100" />
      </span>
      <span className="text-on-media/85 line-clamp-2 min-w-0 grow text-sm leading-[1.3]">
        {texto}
      </span>
    </label>
  )
}
