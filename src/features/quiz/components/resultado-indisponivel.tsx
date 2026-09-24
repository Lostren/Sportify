import Link from 'next/link'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { classesDeBotao } from '@/components/ui/button'
import { Topo } from '@/components/ui/topo'

import { saidaDoResultado, type OrigemDoResultado } from '../resultado-origem'

/**
 * O resultado existe e não abriu (brief do S08, estado 6).
 *
 * Tem de ser diferente de "você nunca respondeu": antes, uma falha do banco caía no mesmo
 * caminho e levava ao quiz em branco, e a pessoa concluía que tinha perdido tudo. Aqui a frase
 * diz que ele continua guardado, e "Tentar de novo" pede a mesma página outra vez.
 *
 * "Tentar de novo" é link para a própria URL, e não botão com `router.refresh()`: funciona sem
 * JavaScript e leva o `?de=` junto.
 */
export function ResultadoIndisponivel({
  caminho,
  origem,
}: {
  /** A URL desta página, com a busca, para tentar de novo. */
  caminho: string
  origem: OrigemDoResultado | null
}) {
  const volta = saidaDoResultado(origem)

  return (
    <div className="flex flex-col gap-6 px-5 pt-2 pb-10">
      <Topo />
      <h1 className="sr-only">Seu resultado</h1>
      <AvisoDeErro mensagem="Não conseguimos abrir seu resultado agora. Ele continua guardado.">
        <Link href={caminho} className={classesDeBotao('escura')}>
          Tentar de novo
        </Link>
        <Link
          href={volta.href}
          prefetch={false}
          className="text-text-1 text-[15px] font-medium underline underline-offset-4"
        >
          {origem === 'resultados' ? volta.rotulo : 'Voltar para a home'}
        </Link>
      </AvisoDeErro>
    </div>
  )
}
