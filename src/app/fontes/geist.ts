import localFont from 'next/font/local'

/**
 * Geist, a fonte de todas as telas, pelo layout raiz. As três fontes do design (#71) são
 * servidas de arquivos deste repositório.
 *
 * Eram do `next/font/google`, que baixa as fontes do Google no build. No CI, o Google às vezes
 * devolve o CSS com URLs sem extensão, o `next/font` quebra, e o build cai sem o código ter
 * mudado. Com os arquivos aqui, o build não depende de rede.
 *
 * Cada arquivo é a versão variável do subconjunto latino (Fontsource 5.3.0, licença OFL ao
 * lado): cobre todo o português, e nenhum texto do app usa letra do latin-ext. Um arquivo
 * só serve os quatro pesos que o design usa.
 *
 * Em dois arquivos porque o `next/font` pré-carrega toda fonte do módulo que a rota importa:
 * juntas, as telas do app baixariam também as duas fontes da entrada.
 */

export const geist = localFont({
  src: './geist.woff2',
  weight: '100 900',
  variable: '--fonte-geist',
  display: 'swap',
})
