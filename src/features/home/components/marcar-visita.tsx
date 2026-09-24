'use client'

import { useEffect } from 'react'

import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'

import { COOKIE_DA_VISITA } from '../visita'

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365

/**
 * Anota, depois que a home aparece, que este resultado já foi mostrado. A próxima visita lê o
 * cookie no servidor e diz "Seu esporte continua sendo…" em vez de "Seu esporte, pelo quiz,
 * é…".
 *
 * Escreve no navegador, e não no servidor, porque um Server Component não grava cookie — e
 * gravar depois de pintar é o certo aqui: a visita que conta é a que a pessoa viu.
 *
 * O caminho é o da home: o cookie não viaja nas outras telas, que não têm o que fazer com ele.
 */
export function MarcarVisita({ resultadoId }: { resultadoId: string }) {
  useEffect(() => {
    const seguro = window.location.protocol === 'https:' ? '; secure' : ''
    document.cookie = `${COOKIE_DA_VISITA}=${encodeURIComponent(resultadoId)}; path=${ROTA_DA_PAGINA_INICIAL}; max-age=${UM_ANO_EM_SEGUNDOS}; samesite=lax${seguro}`
  }, [resultadoId])

  return null
}
