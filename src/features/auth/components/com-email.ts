/**
 * `caminho` com o e-mail digitado na query, para a tela seguinte já abrir com ele: do cadastro
 * para Entrar (e-mail que já tem conta) e de Entrar para Recuperar senha. Sem e-mail, o
 * caminho volta como veio — um `?email=` vazio só poluiria o link.
 *
 * Aceita um `caminho` que já tenha query, porque ele quase sempre sai de `comProximo`.
 */
export function comEmail(caminho: string, email: string | null | undefined): string {
  const aparado = email?.trim()
  if (!aparado) return caminho

  const separador = caminho.includes('?') ? '&' : '?'
  return `${caminho}${separador}email=${encodeURIComponent(aparado)}`
}

/**
 * O `?email=` que chega pela URL, pronto para virar o valor inicial de um campo. Só string, e
 * no tamanho de um e-mail: o JSX já escapa o que for, mas não há por que desenhar um campo com
 * um parâmetro de quilobytes.
 */
export function emailDaUrl(valor: string | string[] | undefined): string | undefined {
  if (typeof valor !== 'string') return undefined
  const aparado = valor.trim()
  return aparado.length > 0 && aparado.length <= 254 ? aparado : undefined
}
