import Image from 'next/image'

import { cn } from '@/lib/cn'

import { QUIZ_QUESTIONS } from '../domain/questions'
import { fotoDaPergunta } from '../fotos-das-perguntas'

/**
 * A foto em tela cheia atrás de cada pergunta (#71). No design ela faz o papel que o emoji
 * fazia ao lado do enunciado: dá a cada pergunta uma cara própria sem disputar com o texto.
 *
 * É a foto de um esporte, escolhida pelo assunto da pergunta — o mapa está em
 * `fotos-das-perguntas.ts`.
 *
 * Monta a foto atual e as duas vizinhas, e só a atual fica visível. A seguinte já vem
 * carregando enquanto a pessoa lê, e trocar de pergunta vira um cruzamento de opacidade entre
 * duas fotos prontas, em vez de um clarão do fundo de espera. Montar as dez de uma vez
 * baixaria mais de 1 MB antes da primeira resposta.
 *
 * `fixed`, e não `absolute`: no computador a coluna do app é estreita, e a foto cobre a
 * janela inteira em vez de uma faixa no meio do fundo claro.
 */
export function FundoDaPergunta({ passo, total }: { passo: number; total: number }) {
  const montadas = [passo - 1, passo, passo + 1].filter((indice) => indice >= 0 && indice < total)

  return (
    <div aria-hidden="true" className="bg-media-fallback fixed inset-0 -z-10">
      {montadas.map((indice) => {
        const foto = fotoDaPergunta(QUIZ_QUESTIONS[indice]?.id ?? '')
        if (!foto) return null

        return (
          <Image
            key={indice}
            src={foto}
            alt=""
            fill
            sizes="100vw"
            // A primeira pergunta é onde quase todo mundo chega: vale pedir a foto antes do
            // resto da página. As outras entram pela vizinhança.
            priority={indice === 0}
            loading={indice === 0 ? undefined : 'eager'}
            className={cn(
              'object-cover transition-opacity duration-400',
              indice === passo ? 'opacity-100' : 'opacity-0',
            )}
          />
        )
      })}
      {/* O escurecimento: mais forte embaixo, onde ficam as opções e a navegação, e em cima,
          onde fica o progresso. É o que segura o contraste do texto branco sobre qualquer
          foto. O meio é mais escuro que no design (30%), que foi desenhado sobre fundos
          lisos: as fotos dos esportes têm gente e detalhe atrás das opções. */}
      <span className="from-scrim/50 via-scrim/45 to-scrim/60 absolute inset-0 bg-linear-to-b via-45%" />
    </div>
  )
}
