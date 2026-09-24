'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { comProximo, ROTA_DO_QUIZ } from '@/features/auth/proximo'

import { responderQuiz } from '../actions'
import { QUIZ_QUESTIONS } from '../domain/questions'
import {
  passoParaRetomar,
  respostasEmBranco,
  type RespostasEmAndamento,
} from '../domain/respostas-em-andamento'
import { ESTADO_INICIAL_DO_QUIZ } from '../estado'
import { guardarRespostas, lerRespostas } from '../respostas-no-navegador'

const TOTAL = QUIZ_QUESTIONS.length

export function Quiz() {
  const [estado, acao, pendente] = useActionState(responderQuiz, ESTADO_INICIAL_DO_QUIZ)
  const [passo, setPasso] = useState(0)
  const [respostas, setRespostas] = useState<RespostasEmAndamento>(respostasEmBranco)

  const titulo = useRef<HTMLLegendElement>(null)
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

    if (guardadas.every((opcao) => opcao === null)) return

    setRespostas(guardadas)
    setPasso(passoParaRetomar(guardadas))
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

  /**
   * Trocar de pergunta não recarrega a página, então quem navega por leitor de tela ou
   * por teclado ficaria com o foco preso no botão "Avançar", sem saber que o conteúdo
   * mudou. Mandar o foco para o enunciado novo faz o leitor anunciá-lo.
   */
  function irPara(novoPasso: number) {
    setPasso(novoPasso)
    requestAnimationFrame(() => titulo.current?.focus())
  }

  /** Cada resposta vai para o navegador no momento em que é dada (critério 16 da #64). */
  function responder(indice: number, opcao: number) {
    const novas = respostas.map((valor, i) => (i === indice ? opcao : valor))
    setRespostas(novas)
    guardarRespostas(novas)
  }

  return (
    <form ref={formulario} action={acao} className="space-y-8">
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
          [data-envio] { display: block !important; }
        `}</style>
      </noscript>

      <div className="space-y-2">
        <div className="text-text-3 flex items-center justify-between text-sm font-semibold">
          <span>
            Pergunta {passo + 1} de {TOTAL}
          </span>
          <span aria-hidden="true">{Math.round(((passo + 1) / TOTAL) * 100)}%</span>
        </div>
        <div
          role="progressbar"
          // Sem nome, o leitor de tela anuncia "barra de progresso, 30%" e não diz de
          // quê: `aria-valuetext` descreve o valor, nunca o elemento.
          aria-label="Progresso do quiz"
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={passo + 1}
          aria-valuetext={`Pergunta ${passo + 1} de ${TOTAL}`}
          className="bg-surface-raised border-border h-2 overflow-hidden rounded-full border"
        >
          <div
            className="bg-accent h-full transition-[width] duration-300"
            style={{ width: `${((passo + 1) / TOTAL) * 100}%` }}
          />
        </div>
      </div>

      {estado.status === 'erro' && estado.mensagem ? (
        <p
          role="alert"
          className="border-danger/40 bg-danger/10 text-danger rounded-xl border px-4 py-3 text-sm"
        >
          {estado.mensagem}
        </p>
      ) : null}

      {/* A sessão caiu no envio (critério 19 da #64). O link volta ao quiz depois de entrar,
          e as respostas guardadas trazem a pessoa de volta à última pergunta, pronta para
          enviar. */}
      {estado.status === 'sem-sessao' && estado.mensagem ? (
        <p
          role="alert"
          className="border-border bg-surface-raised text-text-2 rounded-xl border px-4 py-3 text-sm"
        >
          {estado.mensagem}{' '}
          <Link
            href={comProximo('/entrar', ROTA_DO_QUIZ)}
            className="text-text-1 font-semibold underline underline-offset-4"
          >
            Entrar
          </Link>
        </p>
      ) : null}

      {QUIZ_QUESTIONS.map((pergunta, indice) => (
        <fieldset
          key={pergunta.id}
          data-passo
          hidden={indice !== passo}
          className="space-y-4 border-0 p-0"
        >
          <legend
            // `tabIndex={-1}` torna o enunciado focável por código sem entrar na
            // ordem do Tab — o foco chega aqui ao avançar, não ao tabular.
            tabIndex={-1}
            ref={indice === passo ? titulo : null}
            className="space-y-2 focus-visible:outline-none"
          >
            <span className="text-3xl" aria-hidden="true">
              {pergunta.emoji}
            </span>
            <span className="block text-2xl font-black tracking-tight text-balance">
              {pergunta.prompt}
            </span>
            <span className="text-text-3 block text-sm">{pergunta.microcopy}</span>
          </legend>

          <div className="space-y-3">
            {pergunta.options.map((opcao, posicao) => (
              // O `<label>` envolve o rádio: a área clicável passa a ser o cartão
              // inteiro, e não só o círculo de 16px — sem depender de `htmlFor`, que
              // exigiria um id único por opção.
              <label
                key={opcao.text}
                className="border-border bg-surface-raised has-[:checked]:border-text-1 has-[:checked]:bg-surface-card has-[:focus-visible]:outline-text-1 flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
              >
                <input
                  type="radio"
                  name={pergunta.id}
                  value={posicao}
                  required
                  checked={respostas[indice] === posicao}
                  onChange={() => responder(indice, posicao)}
                  className="accent-text-1 mt-1 size-4 shrink-0"
                />
                <span className="text-text-1 text-base">{opcao.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div data-navegacao className="flex items-center justify-between gap-3">
        <Button
          variante="contorno"
          onClick={() => irPara(passo - 1)}
          disabled={passo === 0 || pendente}
        >
          Voltar
        </Button>

        {ultima ? null : (
          <Button onClick={() => irPara(passo + 1)} disabled={!respondida}>
            Avançar
          </Button>
        )}
      </div>

      {/*
        O submit fica no DOM desde o começo, só escondido: assim o `noscript` acima o
        revela sem precisar de JavaScript, e o Enter dentro do formulário continua
        submetendo o que o navegador já faria.
      */}
      <div data-envio hidden={!ultima}>
        <Button
          type="submit"
          disabled={!respondida || pendente}
          aria-busy={pendente}
          className="w-full"
        >
          {pendente ? 'Calculando…' : 'Ver meu resultado'}
        </Button>
      </div>
    </form>
  )
}
