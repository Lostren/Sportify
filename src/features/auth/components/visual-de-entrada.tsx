import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

import {
  IconeAlerta,
  IconeCarregando,
  IconeDiagonal,
  IconeEmail,
  IconeInfo,
  IconeSemConexao,
} from '@/components/ui/icones'
import { cn } from '@/lib/cn'

import { ROTA_DA_PAGINA_INICIAL } from '../proximo'

/**
 * As peças do visual escuro das telas de entrada (W1-S02 do design, #71): cadastro, entrar,
 * recuperar senha, nova senha e a landing. O design só desenhou o cadastro, e as outras são o
 * mesmo fluxo; por isso as peças moram juntas, e não cada tela com a sua cópia.
 *
 * Não estão em `src/components/ui/` de propósito: fora destas telas nada é escuro, e um campo
 * `auth` ao lado do `TextField` claro convidaria a usar o errado. Nenhuma tem estado, então
 * servem tanto às páginas (Server Components) quanto aos formulários (cliente).
 */

/**
 * O fundo das telas de entrada, de ponta a ponta da janela — a coluna de 480 px fica dentro.
 *
 * - `[color-scheme:dark]` faz o navegador desenhar em escuro o que é dele: o preenchimento
 *   automático dos campos, a barra de rolagem e o ícone de mostrar senha.
 * - O anel de foco global é da cor do texto claro do app (`text-1`, quase preto), que some
 *   sobre este fundo. Aqui ele vira limão, como no design; a regra global usa `:where`, então
 *   qualquer classe vence.
 */
export const FUNDO_DE_ENTRADA = cn(
  'bg-auth-surface text-auth-text-1 font-body-auth min-h-dvh [color-scheme:dark]',
  '[&_a:focus-visible]:outline-accent [&_button:focus-visible]:outline-accent',
  '[&_a:focus-visible]:outline-2 [&_button:focus-visible]:outline-2',
)

/** A coluna das telas de entrada: 20 px nas laterais e 20 px entre os blocos, como no design. */
export const COLUNA_DE_ENTRADA = 'mx-auto flex w-full max-w-120 flex-col gap-5 px-5 pt-3 pb-6'

/**
 * "SPORTIFY", que leva à página inicial. O middleware resolve o destino: a landing para quem
 * não tem sessão, a página inicial para quem tem (em `/nova-senha` há sessão). Sem prefetch
 * pelo mesmo motivo do `<Topo>`: o destino custa uma consulta que só vale pagar no clique.
 */
export function LogoDeEntrada() {
  return (
    <Link
      href={ROTA_DA_PAGINA_INICIAL}
      prefetch={false}
      aria-label="Sportify, ir para a home"
      className="font-display text-auth-text-1 inline-flex h-11 items-center self-start text-lg font-medium tracking-[0.02em] uppercase"
    >
      Sportify
    </Link>
  )
}

/** Título em caixa alta e a frase de apoio; `children` é o que o design põe logo abaixo. */
export function CabecalhoDeEntrada({
  titulo,
  frase,
  children,
}: {
  titulo: string
  frase: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-[44px] leading-[0.95] font-bold tracking-[-0.02em] uppercase">
        {titulo}
      </h1>
      <p className="text-auth-text-2 text-[15px] leading-normal">{frase}</p>
      {children}
    </div>
  )
}

/**
 * O link verde em caixa alta: "Entrar", "Criar conta", "Pedir novo link". O padding vertical
 * com a margem negativa do mesmo tamanho dá os 44 px de alvo sem empurrar a linha.
 */
export const LINK_DE_ENTRADA =
  'font-display text-accent -my-3.5 inline-block py-3.5 font-bold underline underline-offset-4 hover:decoration-2'

/** "Já tem conta? Entrar" e parentes: a pergunta em cinza e o link verde. */
export function LinhaDeLink({
  pergunta,
  children,
  centralizada = false,
}: {
  pergunta?: string
  /** O link. */
  children: ReactNode
  centralizada?: boolean
}) {
  return (
    <p
      className={cn(
        'font-display text-auth-text-2 text-[13px] leading-normal font-semibold tracking-[0.06em] uppercase',
        centralizada && 'py-3.5 text-center',
      )}
    >
      {pergunta ? <>{pergunta} </> : null}
      {children}
    </p>
  )
}

/**
 * A caixa no topo do formulário.
 *
 * - `erro`: vermelha, com `role="alert"`, porque aparece depois de um envio e o leitor de tela
 *   precisa ouvir na hora — sem isso, a pessoa só descobriria o erro tabulando o formulário.
 * - `sem-conexao`: a mesma caixa, com o ícone de rede cortada do design.
 * - `aviso`: neutra, com `role="status"`, para o que não é erro (link vencido, senha trocada).
 */
export function AlertaDeEntrada({
  tom = 'erro',
  children,
}: {
  tom?: 'erro' | 'sem-conexao' | 'aviso'
  children: ReactNode
}) {
  const aviso = tom === 'aviso'

  return (
    <div
      role={aviso ? 'status' : 'alert'}
      className={cn(
        'rounded-field text-auth-text-1 flex items-start gap-2.5 border p-3.5 text-sm leading-[1.45] font-medium',
        aviso
          ? 'bg-auth-field border-auth-border'
          : 'bg-auth-danger-surface border-auth-danger-border',
      )}
    >
      {tom === 'erro' ? (
        <IconeAlerta tamanho={20} className="text-auth-danger mt-px shrink-0" />
      ) : tom === 'sem-conexao' ? (
        <IconeSemConexao tamanho={20} className="text-auth-danger mt-px shrink-0" />
      ) : (
        <IconeInfo tamanho={20} className="text-accent mt-px shrink-0" />
      )}
      <p>{children}</p>
    </div>
  )
}

/** A frase de quando o navegador diz que está sem rede. Uma só, para as quatro telas. */
export const MENSAGEM_SEM_CONEXAO = 'Sem conexão. Confira a internet e tente de novo.'

type CampoProps = {
  label: string
  name: string
  /** Formato do `flatten().fieldErrors` do Zod — a action devolve exatamente isso. */
  erro?: string[] | undefined
  dica?: string
  /**
   * Marca o campo sem mensagem própria embaixo, quando o problema está dito na caixa do topo
   * (o e-mail que já tem conta).
   */
  invalido?: boolean
} & Omit<ComponentProps<'input'>, 'name' | 'id'>

/**
 * O campo escuro do design: rótulo em caixa alta, 48 px de altura e raio de 12 px, erro
 * embaixo. O id sai do `name`, como no `TextField`.
 *
 * O foco é a borda limão mais um anel de 1 px da mesma cor. O design desenhou só a borda, mas
 * uma troca de cor de borda sozinha é fácil de não ver, e o teste de teclado de
 * `e2e/a11y.spec.ts` cobra um indicador de foco (contorno ou sombra) em cada parada do Tab.
 */
export function CampoDeEntrada({
  label,
  name,
  erro,
  dica,
  invalido = false,
  className,
  ...props
}: CampoProps) {
  const descricao =
    [erro ? `${name}-erro` : null, dica ? `${name}-dica` : null].filter(Boolean).join(' ') ||
    undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={name}
        className="font-display text-xs font-semibold tracking-[0.08em] uppercase"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={erro || invalido ? true : undefined}
        aria-describedby={descricao}
        className={cn(
          'rounded-field bg-auth-field text-auth-text-1 h-12 w-full border px-3.5 text-base',
          'border-auth-border placeholder:text-auth-text-3 aria-[invalid=true]:border-auth-danger',
          'focus:border-accent focus:shadow-[0_0_0_1px_var(--color-accent)] focus:outline-none',
          className,
        )}
        {...props}
      />
      {erro ? (
        <p id={`${name}-erro`} className="text-auth-danger text-[13px] leading-[1.4] font-semibold">
          {erro.join(' ')}
        </p>
      ) : null}
      {dica ? (
        <p id={`${name}-dica`} className="text-auth-text-3 text-[13px] leading-[1.4]">
          {dica}
        </p>
      ) : null}
    </div>
  )
}

/**
 * O botão do design: retângulo branco, sem raio, com o quadrado limão e a seta à direita.
 * Enviando, a seta vira o círculo girando.
 *
 * As classes existem sozinhas para a landing, onde a mesma forma é um link (`<a>`) e não um
 * `<button>`: navegação continua sendo link.
 */
export const BOTAO_DE_ENTRADA =
  'bg-auth-button text-auth-surface flex h-14 w-full items-stretch disabled:cursor-progress'

export function MioloDoBotaoDeEntrada({
  children,
  enviando = false,
}: {
  children: ReactNode
  enviando?: boolean
}) {
  return (
    <>
      <span className="flex grow items-center justify-center text-base tracking-[-0.01em]">
        {children}
      </span>
      <span aria-hidden="true" className="bg-accent flex w-14 shrink-0 items-center justify-center">
        {enviando ? (
          <IconeCarregando tamanho={22} traco={2} className="animate-girar" />
        ) : (
          <IconeDiagonal tamanho={24} traco={1.75} strokeLinecap="square" />
        )}
      </span>
    </>
  )
}

/**
 * O botão de envio. Desabilitado e com `aria-busy` enquanto a action roda: o clique duplo não
 * manda dois pedidos, e o leitor de tela anuncia que está ocupado.
 */
export function BotaoDeEntrada({
  enviando,
  texto,
  textoEnviando,
}: {
  enviando: boolean
  texto: string
  textoEnviando: string
}) {
  return (
    <button type="submit" disabled={enviando} aria-busy={enviando} className={BOTAO_DE_ENTRADA}>
      <MioloDoBotaoDeEntrada enviando={enviando}>
        {enviando ? textoEnviando : texto}
      </MioloDoBotaoDeEntrada>
    </button>
  )
}

/**
 * O cartão que substitui o formulário quando o próximo passo está no e-mail: a confirmação do
 * cadastro (desligada hoje) e o link de recuperação de senha.
 *
 * `role="status"` porque ele aparece no lugar do formulário depois do envio, e o leitor de tela
 * precisa saber que o envio deu certo sem procurar.
 */
export function CartaoConfiraEmail({
  titulo,
  children,
  rodape,
}: {
  titulo: string
  /** O texto principal. */
  children: ReactNode
  rodape: ReactNode
}) {
  return (
    <section
      role="status"
      aria-labelledby="confira-email-titulo"
      className="bg-auth-field border-auth-border mt-6 flex flex-col gap-4 rounded-2xl border px-5 py-6"
    >
      <span
        aria-hidden="true"
        className="bg-accent text-auth-surface rounded-pill flex size-14 items-center justify-center"
      >
        <IconeEmail tamanho={28} />
      </span>
      <h1
        id="confira-email-titulo"
        className="font-display text-[32px] leading-[0.98] font-bold tracking-[-0.02em] uppercase"
      >
        {titulo}
      </h1>
      <div className="text-auth-text-2 flex flex-col gap-2 text-[15px] leading-normal">
        {children}
      </div>
      <div className="bg-auth-border h-px" />
      <p className="text-auth-text-3 text-sm leading-normal">{rodape}</p>
    </section>
  )
}

/** O link verde de dentro do texto corrido do cartão, sem caixa alta. */
export const LINK_NO_TEXTO =
  'text-accent -my-3.5 inline-block py-3.5 font-bold underline underline-offset-[3px] hover:decoration-2'
