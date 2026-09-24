import { Inter, Space_Grotesk } from 'next/font/google'
import Link from 'next/link'

import { BotaoDeSair } from '@/features/auth/components/botao-sair'
import {
  BOTAO_DE_ENTRADA,
  COLUNA_DE_ENTRADA,
  FUNDO_DE_ENTRADA,
  LINK_DE_ENTRADA,
  LinhaDeLink,
  LogoDeEntrada,
  MioloDoBotaoDeEntrada,
} from '@/features/auth/components/visual-de-entrada'
import { usuarioAtual } from '@/features/auth/queries'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS_COUNT } from '@/features/sports/catalog'
import { cn } from '@/lib/cn'

/**
 * As fontes do fluxo de entrada, carregadas de novo aqui porque a landing não mora na moldura
 * `(auth)`. O `next/font` junta as duas chamadas num arquivo só no build.
 */
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--fonte-space-grotesk',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--fonte-inter',
  display: 'swap',
})

/**
 * Landing.
 *
 * Não tem design próprio: é a porta do fluxo de entrada, então segue o visual escuro do
 * cadastro (critério 38 da #71) — a mesma coluna, o mesmo logo, o mesmo botão branco com o
 * bloco limão e o mesmo "Já tem conta? Entrar".
 *
 * Os números vêm do catálogo e do quiz, nunca escritos à mão — o protótipo anunciava
 * "14 esportes mapeados" com 20 no banco e 18 na lista rolante da mesma tela.
 *
 * Ler a sessão aqui torna a página dinâmica, e essa é uma escolha consciente: enquanto
 * não existe cabeçalho do app, é a única superfície onde quem está logado se reconhece
 * e consegue sair. Quando a indexação da landing importar (Fase 5), o trecho de sessão
 * sai para um cabeçalho próprio.
 */
export default async function Home() {
  const usuario = await usuarioAtual()

  const stats = [
    { value: SPORTS_COUNT, label: 'esportes mapeados' },
    { value: QUIZ_QUESTIONS.length, label: 'perguntas' },
    { value: '3min', label: 'para descobrir' },
  ]

  return (
    <div className={cn(spaceGrotesk.variable, inter.variable, FUNDO_DE_ENTRADA)}>
      <main className={cn(COLUNA_DE_ENTRADA, 'min-h-dvh')}>
        <LogoDeEntrada />

        <div className="flex flex-1 flex-col justify-center gap-10 py-8">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-[52px] leading-[0.92] font-bold tracking-[-0.02em] uppercase">
              Descubra seu esporte ideal.
            </h1>
            <p className="text-auth-text-2 text-[17px] leading-normal">
              {usuario
                ? `Olá, ${usuario.displayName}. Dez perguntas, e você vê o que combina com você.`
                : 'Dez perguntas honestas e um match que você consegue conferir — a porcentagem mede afinidade de verdade, não entusiasmo.'}
            </p>
          </div>

          {usuario ? (
            <div className="flex flex-col gap-3">
              <Link href="/quiz" className={BOTAO_DE_ENTRADA}>
                <MioloDoBotaoDeEntrada>Fazer o quiz</MioloDoBotaoDeEntrada>
              </Link>
              {/* O botão de sair é o do app, desenhado para o fundo claro: aqui o texto e a
                  borda trocam para os tons do fundo escuro, ou ele some. */}
              <BotaoDeSair className="[&_button]:border-auth-text-3 [&_button]:text-auth-text-1 self-center" />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <Link href="/cadastro" className={BOTAO_DE_ENTRADA}>
                <MioloDoBotaoDeEntrada>Criar conta</MioloDoBotaoDeEntrada>
              </Link>
              <LinhaDeLink pergunta="Já tem conta?" centralizada>
                <Link href="/entrar" className={`${LINK_DE_ENTRADA} px-1`}>
                  Entrar
                </Link>
              </LinhaDeLink>
            </div>
          )}

          <dl className="border-auth-border grid grid-cols-3 gap-4 border-t pt-6">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="font-display text-[32px] leading-none font-bold">{stat.value}</dt>
                <dd className="text-auth-text-2 mt-2 text-sm">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </main>
    </div>
  )
}
