import Link from 'next/link'

import { ROTA_DA_PAGINA_INICIAL } from '@/features/auth/proximo'

/**
 * Moldura das telas de entrada. O grupo `(auth)` não vira segmento de URL — serve
 * para `/entrar` e `/cadastro` dividirem esta casca sem virarem `/auth/entrar`.
 *
 * O logo aponta para `ROTA_DA_PAGINA_INICIAL`, como nas outras molduras: aqui quase
 * sempre não há sessão e ele leva à landing, mas em `/nova-senha` há, e ele leva à página
 * inicial.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-6 py-16">
      <Link
        href={ROTA_DA_PAGINA_INICIAL}
        prefetch={false}
        className="text-2xl font-black tracking-tight"
      >
        SPORT<span className="text-accent">FY</span>
      </Link>
      {children}
    </main>
  )
}
