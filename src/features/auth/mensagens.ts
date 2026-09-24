/**
 * Mensagens de erro que chegam pela URL, vindas do callback.
 *
 * O callback manda um **código**, nunca a frase pronta. Renderizar texto vindo da query
 * string transformaria `/entrar?erro=…` em um cartaz editável por qualquer um: o JSX
 * escapa o HTML, então não é XSS, mas nada impede "Sua conta foi bloqueada, ligue para
 * 0800-…" numa página com a nossa marca. Código desconhecido não vira mensagem nenhuma.
 */
const ERROS_DE_LINK = {
  'link-expirado': 'Esse link expirou.',
  'link-invalido': 'Esse link não vale mais ou já foi usado.',
  'senha-alterada': 'Senha alterada. Entre com a nova.',
} as const

export type CodigoDeAvisoDeLink = keyof typeof ERROS_DE_LINK

/**
 * Os avisos que trazem "Pedir novo link" dentro da própria mensagem (brief W3-S03). Antes a
 * frase dizia "Peça um novo abaixo", e abaixo só havia o login: a saída tem que estar onde o
 * aviso está.
 */
const PEDEM_NOVO_LINK: ReadonlySet<string> = new Set<CodigoDeAvisoDeLink>([
  'link-expirado',
  'link-invalido',
])

export function avisoPedeNovoLink(codigo: string | undefined): boolean {
  return codigo !== undefined && PEDEM_NOVO_LINK.has(codigo)
}

/**
 * A frase do cadastro para e-mail que já tem conta. A tela a reconhece para marcar o campo de
 * e-mail e pôr o link "Entrar" dentro da caixa (estado 3 do design). Tem que ser idêntica à que
 * `mensagemDoErro`, em `actions.ts`, devolve para `user_already_exists`.
 */
export const MENSAGEM_EMAIL_JA_CADASTRADO = 'Esse e-mail já tem conta. Entre em vez de criar outra.'

export function avisoDeLink(codigo: string | undefined): string | undefined {
  if (codigo === undefined) return undefined

  return Object.hasOwn(ERROS_DE_LINK, codigo)
    ? ERROS_DE_LINK[codigo as CodigoDeAvisoDeLink]
    : undefined
}
