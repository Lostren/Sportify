/**
 * As rotas da comunidade, num módulo à parte pelo mesmo motivo de `auth/proximo.ts`:
 * o middleware precisa delas para saber o que é rota privada, e importar `actions.ts`
 * de lá arrastaria o `'use server'` inteiro para o edge.
 *
 * Toda a comunidade exige sessão — grupo é aberto para quem tem conta, não para quem
 * não tem (decisão A, §8), e as policies comparam com `auth.uid()`.
 */
export const ROTA_DA_COMUNIDADE = '/comunidade'

export const ROTA_DO_GRUPO_NOVO = `${ROTA_DA_COMUNIDADE}/novo`

export function rotaDoGrupo(id: string): string {
  return `${ROTA_DA_COMUNIDADE}/${id}`
}
