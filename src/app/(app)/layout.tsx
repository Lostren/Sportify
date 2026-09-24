/**
 * Moldura das telas com sessão. O grupo `(app)` não vira segmento de URL — `/quiz` e
 * `/resultado` só dividem esta casca.
 *
 * Não tem cabeçalho: no design (#71) cada tela põe o seu `<Topo>` num lugar diferente — sobre
 * a foto na home e na comunidade, sobre o fundo nas outras —, e o quiz e o resultado cobrem a
 * tela inteira com foto. O que sobra para a moldura é a coluna: celular primeiro, e no
 * computador a mesma coluna, centrada, em vez de um layout que ninguém desenhou.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto min-h-dvh w-full max-w-120">{children}</main>
}
