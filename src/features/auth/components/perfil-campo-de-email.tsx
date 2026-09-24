import { IconeCadeado } from '@/components/ui/icones'

/**
 * O e-mail na edição do perfil: visível, travado e com o cadeado (#71).
 *
 * Fica fora do `TextField` porque o cadeado mora dentro da caixa, e o campo compartilhado não
 * tem lugar para ícone. Não tem `name`: não viaja no envio, e a action nem o conhece — trocar
 * e-mail exigiria confirmar o endereço novo antes de ele valer, e isso não é desta tela (D32).
 *
 * `readOnly`, e não `disabled`: continua no Tab e legível pelo leitor de tela, que anuncia o
 * valor e a linha de baixo, que diz por que não dá para editar.
 */
export function CampoDeEmail({ email }: { email: string | null }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="email" className="block text-sm font-semibold">
        E-mail
      </label>
      <div className="relative">
        <input
          id="email"
          type="email"
          value={email ?? ''}
          readOnly
          aria-describedby="email-dica"
          className="border-border bg-surface-raised text-text-soft h-13 w-full rounded-2xl border-[1.5px] border-dashed pr-11 pl-4 text-[17px] focus:border-text-1 focus:shadow-[0_0_0_2px_var(--color-text-1)] focus:outline-none"
        />
        <IconeCadeado
          tamanho={18}
          className="text-text-2 pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        />
      </div>
      <p id="email-dica" className="text-text-soft text-[13px] leading-[1.45]">
        O e-mail não é editado aqui. Para trocar a senha, saia da conta e use &quot;Esqueci minha
        senha&quot; em Entrar.
      </p>
    </div>
  )
}
