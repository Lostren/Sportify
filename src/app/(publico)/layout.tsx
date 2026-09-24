/**
 * Moldura das telas públicas.
 *
 * Existe separada da moldura de `(app)` por um motivo concreto: aquela é o lugar natural de
 * ler a sessão, e ler a sessão torna a página dinâmica. Aqui nada no caminho consulta cookie,
 * para que as telas que são iguais para todo mundo possam sair estáticas do build.
 *
 * Como em `(app)`, o cabeçalho é de cada tela (`<Topo>`), e a moldura é só a coluna.
 */
export default function PublicoLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto min-h-dvh w-full max-w-120">{children}</main>
}
