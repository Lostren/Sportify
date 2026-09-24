/**
 * Onde o link de recuperação aterrissa. Vive aqui para que a action que monta o e-mail e o
 * middleware que protege a rota leiam a mesma string — um literal repetido nos dois
 * lugares é a forma clássica de a proteção sair do lugar quando a rota muda.
 */
export const ROTA_DA_NOVA_SENHA = '/nova-senha'

/** Para onde vai quem acabou de criar a conta sem destino guardado (critério 8 da #64). */
export const ROTA_DO_QUIZ = '/quiz'

/**
 * O endereço do logo, e a home (#71). O middleware decide antes do render: com sessão e
 * resultado, a home aparece; com sessão e sem resultado, vai para o quiz; sem sessão, para a
 * landing. Um endereço fixo é o que deixa o logo igual em todas as molduras — inclusive na
 * pública, que é estática e não pode ler a sessão para escolher o `href`.
 */
export const ROTA_DA_PAGINA_INICIAL = '/inicio'

/**
 * Sanea o parâmetro `proximo` antes de redirecionar. Devolve `null` quando não há destino
 * guardado ou quando o guardado foi descartado — e quem recebe `null` usa a página inicial.
 *
 * O middleware grava ali só caminho e query, mas o parâmetro chega pela URL e
 * portanto é entrada do usuário: `?proximo=https://outro.site` transformaria a tela
 * de login em trampolim de phishing hospedado no nosso domínio. Só passa caminho
 * relativo, e a lista de recusas é específica:
 *
 * - `//evil.com` e `/\evil.com` são URLs protocolo-relativas para o navegador,
 *   apesar de começarem com `/`;
 * - caracteres de controle (`\n`, `\r`, `\t`, NUL) são descartados por alguns
 *   parsers de URL, o que permite esconder um `//` de uma checagem ingênua.
 *
 * Na dúvida, descarta — falhar para dentro do site é sempre seguro.
 */
export function caminhoSeguro(valor: string | null | undefined): string | null {
  if (typeof valor !== 'string' || valor.length === 0) return null
  if (!valor.startsWith('/')) return null
  if (valor.startsWith('//') || valor.startsWith('/\\')) return null
  if (temCaractereDeControle(valor)) return null

  return valor
}

/**
 * `caminho` com o destino guardado na query, ou `caminho` puro quando não há destino.
 * É o que as telas de entrada usam para passar o `proximo` adiante entre si: um
 * `?proximo=` vazio seria lido como "sem destino" de qualquer jeito, mas polui o link.
 */
export function comProximo(caminho: string, proximo: string | null | undefined): string {
  return proximo ? `${caminho}?proximo=${encodeURIComponent(proximo)}` : caminho
}

function temCaractereDeControle(valor: string): boolean {
  return Array.from(valor).some((caractere) => {
    const codigo = caractere.codePointAt(0) ?? 0
    return codigo < 0x20 || codigo === 0x7f
  })
}
