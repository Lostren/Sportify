import { Button, CirculoDoBotao } from '@/components/ui/button'
import { IconeMais } from '@/components/ui/icones'

import { entrarNoGrupo, sairDoGrupo } from '../actions'

/**
 * Entrar e sair.
 *
 * Um `<form>` com Server Action, e não um botão com `onClick` — Server Component puro,
 * sem `'use client'`. Funciona sem JavaScript, que é o que o protótipo não fazia, e não
 * há estado de cliente para dessincronizar do banco.
 *
 * Não há confirmação ao sair de propósito: a ação é reversível com um clique, e o
 * `data-model` §8 decidiu que entrar é livre. Um `confirm()` aqui bloquearia a extensão
 * do navegador e não protegeria nada que valha proteger.
 *
 * ⚠️ Quem é o último admin também vê "Sair". O banco permite (a policy de delete é
 * `auth.uid() = user_id`, sem exceção para admin) e não existe tela de promover outra
 * pessoa — esconder o botão prenderia quem criou o grupo dentro dele. O aviso fica no
 * texto, e a decisão de fechar esse caminho é de produto.
 *
 * Entrar é a ação principal da página de quem ainda não está no grupo, e por isso usa o
 * botão com o círculo verde; sair é secundária e fica contornada.
 */
export function AcoesDoGrupo({
  grupoId,
  souMembro,
  souUnicoAdmin,
}: {
  grupoId: string
  souMembro: boolean
  souUnicoAdmin: boolean
}) {
  if (!souMembro) {
    return (
      <form action={entrarNoGrupo}>
        <input type="hidden" name="grupo" value={grupoId} />
        <Button type="submit" variante="principal" className="w-full">
          <span>Entrar no grupo</span>
          <CirculoDoBotao>
            <IconeMais tamanho={20} traco={2.2} />
          </CirculoDoBotao>
        </Button>
      </form>
    )
  }

  return (
    <form action={sairDoGrupo} className="flex flex-col gap-2">
      <input type="hidden" name="grupo" value={grupoId} />
      <Button type="submit" variante="contorno" className="self-start">
        Sair do grupo
      </Button>
      {souUnicoAdmin ? (
        <p className="text-text-2 text-[13px] leading-[1.45]">
          Você é a única pessoa que administra este grupo. Se sair, ninguém mais poderá editá-lo.
        </p>
      ) : null}
    </form>
  )
}
