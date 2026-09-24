import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { IconeTentarDeNovo } from './icones'

/**
 * A caixa de "não conseguimos carregar": o círculo escuro com as setas de tentar de novo, a
 * frase e as ações embaixo. É a mesma em toda tela que lê o banco (home, perfil, Seus
 * resultados, comunidade), para que a falha tenha sempre a mesma cara — e nunca a de "você
 * ainda não tem nada", que é o que a pessoa conclui de uma tela vazia.
 *
 * `role="alert"` porque aparece no lugar do conteúdo que a pessoa esperava: o leitor de tela
 * precisa saber na hora que ele não veio.
 */
export function AvisoDeErro({
  mensagem,
  children,
  className,
}: {
  mensagem: ReactNode
  /** As ações: "Tentar de novo" e, se houver, um caminho alternativo. */
  children?: ReactNode
  className?: string
}) {
  return (
    <section
      role="alert"
      className={cn('bg-surface-raised rounded-card flex flex-col gap-3.5 px-5 py-6', className)}
    >
      <span className="bg-surface-inverse text-text-inverse rounded-pill flex size-11 items-center justify-center">
        <IconeTentarDeNovo tamanho={20} />
      </span>
      <p className="text-[17px] leading-[1.45] font-medium">{mensagem}</p>
      {children ? <div className="flex flex-wrap items-center gap-4">{children}</div> : null}
    </section>
  )
}
