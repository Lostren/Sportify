/**
 * Mensagens de erro que chegam pela URL, vindas do callback.
 *
 * O callback manda um **código**, nunca a frase pronta. Renderizar texto vindo da query
 * string transformaria `/entrar?erro=…` em um cartaz editável por qualquer um: o JSX
 * escapa o HTML, então não é XSS, mas nada impede "Sua conta foi bloqueada, ligue para
 * 0800-…" numa página com a nossa marca. Código desconhecido não vira mensagem nenhuma.
 */
const ERROS_DE_LINK = {
  'link-expirado': 'Esse link expirou. Peça um novo abaixo.',
  'link-invalido': 'Esse link não vale mais — ou já foi usado. Peça um novo abaixo.',
  'senha-alterada': 'Senha alterada. Entre com a nova.',
} as const

export type CodigoDeAvisoDeLink = keyof typeof ERROS_DE_LINK

export function avisoDeLink(codigo: string | undefined): string | undefined {
  if (codigo === undefined) return undefined

  return Object.hasOwn(ERROS_DE_LINK, codigo)
    ? ERROS_DE_LINK[codigo as CodigoDeAvisoDeLink]
    : undefined
}
