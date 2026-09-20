/**
 * A forma do estado que toda Server Action de formulário devolve para a tela.
 *
 * Mora em `lib/` e não dentro de uma feature porque duas já a usam — a de auth, que a
 * criou, e a da comunidade. Uma segunda cópia garantiria só que um dia as duas
 * discordariam, e o componente que lê `erros` e `valores` é o mesmo nas duas.
 *
 * Fica fora do arquivo da action porque um módulo `'use server'` só pode exportar
 * funções assíncronas — nem o tipo nem a constante de estado inicial caberiam lá.
 */
export type EstadoDeFormulario<Campo extends string, Status extends string> = {
  status: 'inicial' | 'erro' | Status
  /** Mensagem geral, anunciada por `role="alert"` no topo do formulário. */
  mensagem?: string
  /** Erros por campo, no formato do `flatten().fieldErrors` do Zod. */
  erros?: Partial<Record<Campo, string[]>>
  /**
   * O que o usuário digitou, devolvido para repovoar os campos. Senha nunca entra
   * aqui: voltaria no payload da resposta e no HTML da página.
   *
   * O React 19 limpa o formulário depois de uma action, então repovoar por
   * `defaultValue` é o que impede o usuário de redigitar tudo por causa de um erro.
   */
  valores?: Partial<Record<Campo, string>>
}
