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
import { cn } from '@/lib/cn'

/**
 * Landing.
 *
 * Não tem design próprio: é a porta do fluxo de entrada, então segue o visual escuro do
 * cadastro (critério 38 da #71) — a mesma coluna, o mesmo logo, a mesma pílula branca com o
 * círculo limão e o mesmo "Já tem conta? Entrar".
 *
 * O fundo é um vídeo (`VideoDeFundo`), e só aqui: as telas de formulário ficam no fundo liso.
 * `isolate` cria o contexto de empilhamento que põe o vídeo, em `-z-10`, à frente da cor de
 * fundo desta `div` e atrás do conteúdo.
 *
 * É só para quem não tem sessão: com sessão, o middleware leva à página inicial — a home, ou
 * o quiz para quem ainda não tem resultado. Por isso a página não lê a sessão, e o "Sair"
 * mora no perfil.
 */
export default function Home() {
  return (
    <div className={cn(FUNDO_DE_ENTRADA, 'isolate')}>
      <main className={cn(COLUNA_DE_ENTRADA, 'min-h-dvh')}>
        <LogoDeEntrada />

        {/* Embaixo da tela, perto do polegar. O `pb-6` daqui com o `pb-6` da coluna dá os 48 px
            entre o bloco e o fim da página. */}
        <div className="flex flex-1 flex-col justify-end gap-8 pt-8 pb-6">
          <div className="flex flex-col gap-3.5">
            <h1 className="text-[56px] leading-[1.08] font-medium tracking-[-0.035em] text-balance">
              Descubra seu esporte ideal
            </h1>
            <p className="text-auth-text-2 text-[17px] leading-normal">
              Dez perguntas, três minutos. O esporte certo e onde praticar perto de casa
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
        </div>
      </main>

      <VideoDeFundo />
    </div>
  )
}
