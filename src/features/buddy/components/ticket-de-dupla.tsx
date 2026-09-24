import { headers } from 'next/headers'

import { classesDeBotao } from '@/components/ui/button'
import type { Sport } from '@/features/sports/domain/sport'
import { origemDaRequisicao } from '@/lib/origem'

import { convitePeloWhatsapp } from '../convite'
import { localDoEsporte } from '../tickets'

/**
 * O buddy ticket, no resultado do quiz.
 *
 * Fica **depois do ranking inteiro e antes de "Seu perfil"**: o pódio é a resposta que
 * a pessoa veio buscar e não disputa atenção com nada, e o que vem abaixo do ticket é
 * método — os eixos, os excluídos, a avaliação. Assim o convite não é rodapé nem
 * interrompe o resultado.
 *
 * É Server Component e o botão é um `<a href>`: não há estado, e a ação é sair do site.
 * `headers()` torna a rota dinâmica, o que aqui não custa nada — as duas rotas que
 * mostram o resultado já leem a sessão e o banco.
 */
export async function TicketDeDupla({ esporte }: { esporte: Sport }) {
  const local = localDoEsporte(esporte.slug)

  // O catálogo e os locais andam juntos, e `convite.test.ts` garante isso a cada CI.
  // Ainda assim, um esporte novo sem local entra aqui — e some em silêncio, que é
  // melhor do que um ticket para um lugar que não existe.
  if (!local) return null

  const convite = convitePeloWhatsapp(origemDaRequisicao(await headers()), esporte, local)

  return (
    <section
      aria-labelledby="buddy-ticket"
      className="border-accent/40 bg-surface-raised overflow-hidden rounded-2xl border border-dashed"
    >
      <div className="space-y-2 p-5">
        <p className="text-text-1 text-xs font-bold tracking-widest uppercase">Buddy Ticket</p>

        <h2 id="buddy-ticket" className="text-xl font-black tracking-tight text-balance">
          <span aria-hidden="true">{esporte.emoji}</span> Sua primeira aula de {esporte.name} é de
          graça — e a de quem for com você também.
        </h2>

        <p className="text-text-2 text-sm">
          Ir sozinho na primeira vez é o que mais trava. O ticket vale para duas pessoas: chame
          alguém e vão juntos.
        </p>
      </div>

      {/* A linha picotada é o corte do ticket — e também a fronteira entre a promessa e o
          lugar onde ela é usada. */}
      <div className="border-border space-y-4 border-t border-dashed p-5">
        <div>
          <p className="font-semibold">{local.nome}</p>
          <p className="text-text-3 text-sm">
            {local.endereco} · {local.cidade}
          </p>
        </div>

        <p>
          <a href={convite} rel="noopener noreferrer" target="_blank" className={classesDeBotao()}>
            Chamar dupla
            <span className="sr-only"> (abre o WhatsApp em nova aba)</span>
          </a>
        </p>

        <p className="text-text-3 text-xs">
          A pessoa não precisa ter conta no Sportify. Depois é só um de vocês falar com o local para
          marcar o dia.
        </p>
      </div>
    </section>
  )
}
