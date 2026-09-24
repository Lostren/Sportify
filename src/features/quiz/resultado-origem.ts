import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'

/**
 * De onde a pessoa reabriu um resultado, pelo `?de=` do link (#71, critério 24).
 *
 * A home e Seus resultados linkam para `/resultado/<id>?de=inicio` e `?de=resultados`, e o
 * botão do fim volta para a tela de origem em vez de dizer "Continuar". Pela URL, e não pelo
 * `Referer` ou pelo histórico do navegador: sobrevive a recarregar, e quem abriu o link
 * direto, sem origem, recebe o caminho da primeira vez, que também leva à home.
 */
export type OrigemDoResultado = 'inicio' | 'resultados'

export const ROTA_DE_SEUS_RESULTADOS = '/resultados'

export function origemDoResultado(valor: string | string[] | undefined): OrigemDoResultado | null {
  return valor === 'inicio' || valor === 'resultados' ? valor : null
}

/** O caminho e o texto da saída do resultado, para cada origem. */
export function saidaDoResultado(origem: OrigemDoResultado | null) {
  if (origem === 'resultados') {
    return {
      href: ROTA_DE_SEUS_RESULTADOS,
      rotulo: 'Voltar para Seus resultados',
      curto: 'Seus resultados',
    }
  }
  if (origem === 'inicio') {
    return { href: ROTA_DA_PAGINA_INICIAL, rotulo: 'Voltar para a home', curto: 'Home' }
  }
  return { href: ROTA_DA_PAGINA_INICIAL, rotulo: 'Continuar', curto: null }
}

/** O `?de=` para repassar a um link que continua dentro do resultado. */
export function comOrigem(caminho: string, origem: OrigemDoResultado | null): string {
  return origem ? `${caminho}?de=${origem}` : caminho
}
