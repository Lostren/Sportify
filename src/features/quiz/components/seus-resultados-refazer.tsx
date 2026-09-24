import Link from 'next/link'

import { classesDeBotao } from '@/components/ui/button'
import { IconeHistorico, IconeInfo, IconeRefazer } from '@/components/ui/icones'
import { ROTA_DO_QUIZ } from '@/features/auth/proximo'

/**
 * "Refazer o quiz" em Seus resultados (#71, W2-N03), nas duas formas do design.
 *
 * Nunca com o destaque de ação principal: aqui a ação principal é abrir um resultado, e o
 * convite a refazer é para daqui a meses, não agora. Por isso o botão é o contornado.
 *
 * O aviso de troca (D16) fica colado ao botão porque é ali que a consequência acontece: ao
 * refazer, o trigger da migration 013 devolve o esporte da home ao novo 1º lugar.
 */

function avisoDeTroca(esporte: string) {
  return `Ao refazer, o esporte da sua home volta a ser o novo 1º lugar. Hoje ele é ${esporte}.`
}

function LinkDeRefazer() {
  return (
    <Link href={ROTA_DO_QUIZ} className={classesDeBotao('contorno', 'w-full')}>
      <IconeRefazer />
      Refazer o quiz
    </Link>
  )
}

/**
 * Com um resultado só: a mensagem de curiosidade, e não um estado vazio. A tela não pode
 * parecer que falta algo — o gosto por esporte muda, e refazer daqui a um tempo mostra se
 * mudou (D27).
 */
export function SugestaoDeRefazer({ esporteTrocado }: { esporteTrocado: string | null }) {
  return (
    <section className="bg-surface-raised rounded-card mt-3.5 flex flex-col gap-3.5 p-5">
      <span
        aria-hidden="true"
        className="bg-surface-card rounded-pill flex size-11 items-center justify-center"
      >
        <IconeHistorico tamanho={20} />
      </span>
      <p className="text-[17px] leading-[1.45] font-medium tracking-[-0.01em]">
        Seu gosto por esporte muda com o tempo. Refaça o quiz daqui a alguns meses e veja se o seu
        esporte continua o mesmo.
      </p>
      {esporteTrocado ? (
        <p className="text-text-soft text-[13px] leading-normal">{avisoDeTroca(esporteTrocado)}</p>
      ) : null}
      <LinkDeRefazer />
    </section>
  )
}

/** Com vários resultados: o botão no fim da lista, com o aviso de troca em cima dele. */
export function RefazerOQuiz({ esporteTrocado }: { esporteTrocado: string | null }) {
  return (
    <div className="mt-5 flex flex-col gap-2.5">
      {esporteTrocado ? (
        <p className="bg-surface-raised rounded-tile flex items-start gap-2.5 px-3.5 py-3 text-sm leading-[1.45]">
          <IconeInfo tamanho={18} className="mt-px shrink-0" />
          <span>{avisoDeTroca(esporteTrocado)}</span>
        </p>
      ) : null}
      <LinkDeRefazer />
    </div>
  )
}
