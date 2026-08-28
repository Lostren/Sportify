/**
 * Para onde vai quem acabou de entrar, quando não há destino guardado.
 * O middleware usa o mesmo alvo ao tirar da tela de entrada quem já tem sessão.
 */
export const DESTINO_PADRAO = '/quiz'

/**
 * Onde o link de recuperação aterrissa. Vive aqui, junto do destino padrão, para que a
 * action que monta o e-mail e o middleware que protege a rota leiam a mesma string —
 * um literal repetido nos dois lugares é a forma clássica de a proteção sair do lugar
 * quando a rota muda.
 */
export const ROTA_DA_NOVA_SENHA = '/nova-senha'

/**
 * Sanea o parâmetro `proximo` antes de redirecionar.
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
 * Na dúvida, devolve o destino padrão — falhar para dentro do site é sempre seguro.
 */
export function caminhoSeguro(valor: string | null | undefined): string {
  if (typeof valor !== 'string' || valor.length === 0) return DESTINO_PADRAO
  if (!valor.startsWith('/')) return DESTINO_PADRAO
  if (valor.startsWith('//') || valor.startsWith('/\\')) return DESTINO_PADRAO
  if (temCaractereDeControle(valor)) return DESTINO_PADRAO

  return valor
}

function temCaractereDeControle(valor: string): boolean {
  return Array.from(valor).some((caractere) => {
    const codigo = caractere.codePointAt(0) ?? 0
    return codigo < 0x20 || codigo === 0x7f
  })
}
