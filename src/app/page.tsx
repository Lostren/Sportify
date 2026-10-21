import Link from 'next/link'

import {
  BOTAO_DE_ENTRADA,
  COLUNA_DE_ENTRADA,
  FUNDO_DE_ENTRADA,
  LINK_DE_ENTRADA,
  LinhaDeLink,
  LogoDeEntrada,
  MioloDoBotaoDeEntrada,
} from '@/features/auth/components/visual-de-entrada'
import { VideoDeFundo } from '@/features/auth/components/video-de-fundo'
import { QUIZ_QUESTIONS } from '@/features/quiz/domain/questions'
import { SPORTS_COUNT } from '@/features/sports/catalog'
import { cn } from '@/lib/cn'

import { inter, spaceGrotesk } from './fontes/entrada'

/**
 * Landing.
 *
 * Não tem design próprio: é a porta do fluxo de entrada, então segue o visual escuro do
 * cadastro (critério 38 da #71) — a mesma coluna, o mesmo logo, o mesmo botão branco com o
 * bloco limão e o mesmo "Já tem conta? Entrar".
 *
 * O fundo é um vídeo (`VideoDeFundo`), e só aqui: as telas de formulário ficam no fundo liso.
 * `isolate` cria o contexto de empilhamento que põe o vídeo, em `-z-10`, à frente da cor de
 * fundo desta `div` e atrás do conteúdo.
 *
 * Os números vêm do catálogo e do quiz, nunca escritos à mão — o protótipo anunciava
 * "14 esportes mapeados" com 20 no banco e 18 na lista rolante da mesma tela.
 *
 * É só para quem não tem sessão: com sessão, o middleware leva à página inicial — a home, ou
 * o quiz para quem ainda não tem resultado. Por isso a página não lê a sessão, e o "Sair"
 * mora no perfil.
 */
export default function Home() {
  const stats = [
    { value: SPORTS_COUNT, label: 'esportes mapeados' },
    { value: QUIZ_QUESTIONS.length, label: 'perguntas' },
    { value: '3min', label: 'para descobrir' },
  ]

  return (
    <div className={cn(spaceGrotesk.variable, inter.variable, FUNDO_DE_ENTRADA, 'isolate')}>
      <main className={cn(COLUNA_DE_ENTRADA, 'min-h-dvh')}>
        <LogoDeEntrada />

        <div className="flex flex-1 flex-col justify-center gap-10 py-8">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-[52px] leading-[0.92] font-bold tracking-[-0.02em] uppercase">
              Descubra seu esporte ideal.
            </h1>
            <p className="text-auth-text-2 text-[17px] leading-normal">
              Dez perguntas honestas e um match que você consegue conferir — a porcentagem mede
              afinidade de verdade, não entusiasmo.
            </p>
          </div>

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

      <VideoDeFundo />
    </div>
  )
}
