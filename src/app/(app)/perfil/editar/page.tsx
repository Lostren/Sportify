import type { Metadata } from 'next'

import { AvisoDeErro } from '@/components/ui/aviso-de-erro'
import { classesDeBotao } from '@/components/ui/button'
import { Topo } from '@/components/ui/topo'
import { FormularioDePerfil } from '@/features/auth/components/formulario-perfil'
import { perfilDaConta } from '@/features/auth/perfil-da-conta'

export const metadata: Metadata = {
  title: 'Editar perfil',
  robots: { index: false },
}

/**
 * Até onde um valor que volta pela URL é aceito. Os limites são os do próprio campo: nada que
 * o formulário não deixaria digitar entra por aqui.
 */
const LIMITE_DO_NOME = 40
const LIMITE_DO_CEP = 9

/**
 * A edição do perfil (#71, W3-S10): nome, CEP opcional e o e-mail só para leitura.
 *
 * `nome` e `cep` na query são o que a pessoa tinha digitado quando a sessão expirou ao salvar:
 * o "Entrar" da mensagem guarda esta tela como destino, com os dois valores, e a pessoa volta
 * com o que digitou em vez do que estava gravado (D31). Só preenchem os campos — quem salva
 * continua sendo o botão, com a sessão nova.
 */
export default async function EditarPerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ nome?: string | string[]; cep?: string | string[] }>
}) {
  const [perfil, query] = await Promise.all([perfilDaConta(), searchParams])

  const nomeDigitado = primeiro(query.nome)?.slice(0, LIMITE_DO_NOME)
  const cepDigitado = primeiro(query.cep)?.slice(0, LIMITE_DO_CEP)

  return (
    <div className="px-5 pt-2 pb-14">
      <Topo noPerfil />

      {perfil ? (
        <div className="flex flex-col gap-4.5 pt-3.5">
          <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]">
            Editar perfil
          </h1>

          <FormularioDePerfil
            atual={{
              displayName: nomeDigitado ?? perfil.displayName,
              postalCode: cepDigitado ?? perfil.postalCode,
              email: perfil.email,
            }}
          />
        </div>
      ) : (
        // Um formulário sem os valores atuais salvaria por cima do que existe: sem leitura,
        // a tela diz que falhou e não mostra campo nenhum.
        <AvisoDeErro mensagem="Não foi possível carregar seu perfil agora." className="mt-5">
          {/* `<a>` e não `<Link>`: tentar de novo é pedir a página ao servidor outra vez. */}
          <a href="/perfil/editar" className={classesDeBotao('escura')}>
            Tentar de novo
          </a>
        </AvisoDeErro>
      )}
    </div>
  )
}

function primeiro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor
}
