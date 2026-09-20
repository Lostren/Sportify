import type { EstadoDeFormulario } from '@/lib/formulario'

/**
 * Estado do formulário de grupo — o mesmo para criar e para editar.
 *
 * Em módulo próprio pela regra de sempre: um arquivo `'use server'` só exporta funções
 * assíncronas, então nem o tipo nem a constante inicial cabem em `actions.ts`.
 *
 * Entrar e sair não aparecem aqui. As duas são botão, não formulário: não têm campo
 * para errar nem valor para repovoar, e o que elas devolvem é a própria página
 * revalidada. Dar-lhes estado de formulário seria inventar uma tela de erro para um
 * caminho que não tem erro de usuário possível.
 */
export type EstadoDoGrupo = EstadoDeFormulario<
  | 'name'
  | 'sportSlug'
  | 'cityId'
  | 'locationId'
  | 'level'
  | 'description'
  | 'contactUrl'
  | 'meetsDays'
  | 'meetsTime',
  never
>

export const ESTADO_INICIAL_DO_GRUPO: EstadoDoGrupo = { status: 'inicial' }
