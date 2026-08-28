import Link from 'next/link'

/**
 * Moldura das telas de entrada. O grupo `(auth)` não vira segmento de URL — serve
 * para `/entrar` e `/cadastro` dividirem esta casca sem virarem `/auth/entrar`.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-6 py-16">
      <Link href="/" className="text-2xl font-black tracking-tight">
        SPORT<span className="text-accent">FY</span>
      </Link>
      {children}
    </main>
  )
}
