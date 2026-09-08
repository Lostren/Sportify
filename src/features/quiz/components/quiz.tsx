'use client'

import { useActionState, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'

import { responderQuiz } from '../actions'
import { QUIZ_QUESTIONS } from '../domain/questions'
import { ESTADO_INICIAL_DO_QUIZ } from '../estado'

const TOTAL = QUIZ_QUESTIONS.length

export function Quiz() {
  const [estado, acao, pendente] = useActionState(responderQuiz, ESTADO_INICIAL_DO_QUIZ)
  const [passo, setPasso] = useState(0)
  const [respostas, setRespostas] = useState<readonly (number | null)[]>(() =>
    Array.from({ length: TOTAL }, () => null),
  )

  const titulo = useRef<HTMLLegendElement>(null)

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

  function responder(indice: number, opcao: number) {
    setRespostas((atuais) => atuais.map((valor, i) => (i === indice ? opcao : valor)))
  }

  return (
    <form action={acao} className="space-y-8">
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
                className="border-border bg-surface-raised has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:outline-accent flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
              >
                <input
                  type="radio"
                  name={pergunta.id}
                  value={posicao}
                  required
                  checked={respostas[indice] === posicao}
                  onChange={() => responder(indice, posicao)}
                  className="accent-accent mt-1 size-4 shrink-0"
                />
                <span className="text-text-1 text-base">{opcao.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div data-navegacao className="flex items-center justify-between gap-3">
        <Button
          variante="secundaria"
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
