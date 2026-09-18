/**
 * Leitor de CSV (RFC 4180): vírgula como separador, aspas duplas para campos com vírgula,
 * aspas ou quebra de linha, e "" como aspa escapada. É o formato que o Google Forms exporta.
 */
export function lerCsv(texto: string): string[][] {
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let entreAspas = false
  const fonte = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto

  for (let i = 0; i < fonte.length; i++) {
    const c = fonte[i]
    if (entreAspas) {
      if (c === '"' && fonte[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') {
        entreAspas = false
      } else {
        campo += c
      }
      continue
    }

    if (c === '"') {
      entreAspas = true
    } else if (c === ',') {
      linha.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && fonte[i + 1] === '\n') i++
      linha.push(campo)
      linhas.push(linha)
      linha = []
      campo = ''
    } else {
      campo += c
    }
  }

  if (campo !== '' || linha.length > 0) {
    linha.push(campo)
    linhas.push(linha)
  }
  return linhas.filter((l) => l.some((valor) => valor.trim() !== ''))
}
