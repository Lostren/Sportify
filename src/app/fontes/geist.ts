import localFont from 'next/font/local'

/**
 * Geist, a fonte de todas as telas, pelo layout raiz, servida de um arquivo deste repositório.
 * Até outubro de 2026 a landing e as telas de entrada tinham também Space Grotesk e Inter, e
 * passaram para a Geist com o resto do app.
 *
 * Era do `next/font/google`, que baixa as fontes do Google no build. No CI, o Google às vezes
 * devolve o CSS com URLs sem extensão, o `next/font` quebra, e o build cai sem o código ter
 * mudado. Com os arquivos aqui, o build não depende de rede.
 *
 * O arquivo é a versão variável do subconjunto latino (Fontsource 5.3.0, licença OFL ao
 * lado): cobre todo o português, e nenhum texto do app usa letra do latin-ext. Um arquivo
 * só serve os quatro pesos que o design usa.
 */

export const geist = localFont({
  src: './geist.woff2',
  weight: '100 900',
  variable: '--fonte-geist',
  display: 'swap',
})
