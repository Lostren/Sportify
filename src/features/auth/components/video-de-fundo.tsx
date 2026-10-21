'use client'

import { useEffect, useRef, useState } from 'react'

import { IconePausar, IconeTocar } from '@/components/ui/icones'

/**
 * O vídeo em tela cheia atrás da landing. Só a landing tem vídeo: em `/entrar` e
 * `/cadastro` o movimento disputaria a atenção com o formulário.
 *
 * O servidor entrega só o `poster`, um quadro do próprio vídeo, e é ele que aparece primeiro.
 * As fontes do vídeo entram depois da hidratação, e só para quem pode tocá-lo: quem pediu
 * menos movimento ao sistema ou ativou a economia de dados fica com a imagem parada e não
 * baixa o vídeo.
 *
 * O botão de pausar é a WCAG 2.2.2: movimento automático de mais de 5 s precisa de um jeito de
 * parar. Vem depois do conteúdo no DOM, para ser a última parada do Tab, e não a primeira.
 *
 * `fixed`, e não `absolute`, pelo mesmo motivo do fundo do quiz: no computador a coluna é
 * estreita, e o vídeo cobre a janela inteira.
 *
 * O vídeo em `public/landing/` é uma montagem de esportes de 7,4 s, em 720p e sem áudio, e o
 * `fundo-poster.jpg` é o primeiro quadro dele, para a troca da imagem pelo vídeo não pular.
 * Para trocar, basta substituir os três arquivos mantendo os nomes, e medir de novo o
 * contraste do escurecimento abaixo.
 */
export function VideoDeFundo() {
  const video = useRef<HTMLVideoElement>(null)
  const [tocavel, setTocavel] = useState(false)
  const [pausado, setPausado] = useState(false)

  useEffect(() => {
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)')
    const economia = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData
    if (menosMovimento.matches || economia) return

    setTocavel(true)

    // Quem liga "reduzir movimento" com a página aberta vê o vídeo parar ali mesmo.
    const aoMudar = (evento: MediaQueryListEvent) => {
      if (!evento.matches) return
      video.current?.pause()
      setPausado(true)
    }
    menosMovimento.addEventListener('change', aoMudar)
    return () => menosMovimento.removeEventListener('change', aoMudar)
  }, [])

  // Fontes acrescentadas depois da montagem não carregam sozinhas: é o `load()` que faz o
  // elemento olhar para elas. O `muted` vai pela propriedade porque o React não o escreve
  // como atributo, e sem ele o navegador recusa tocar sozinho.
  useEffect(() => {
    const elemento = video.current
    if (!tocavel || !elemento) return
    elemento.muted = true
    elemento.load()
    elemento.play().catch(() => setPausado(true))
  }, [tocavel])

  function alternar() {
    const elemento = video.current
    if (!elemento) return
    if (elemento.paused) {
      elemento.play().then(
        () => setPausado(false),
        () => setPausado(true),
      )
    } else {
      elemento.pause()
      setPausado(true)
    }
  }

  return (
    <>
      <div aria-hidden="true" className="bg-auth-surface fixed inset-0 -z-10">
        <video
          ref={video}
          poster="/landing/fundo-poster.jpg"
          muted
          loop
          playsInline
          preload="none"
          className="size-full object-cover"
        >
          {tocavel && (
            <>
              <source src="/landing/fundo.webm" type="video/webm" />
              <source src="/landing/fundo.mp4" type="video/mp4" />
            </>
          )}
        </video>
        {/* O escurecimento que segura o contraste do texto. Os valores foram medidos quadro a
            quadro, a 390 e a 1440 de largura: com eles, o texto cinza (`auth-text-2`) fica acima
            de 4,5:1 até sobre o trecho mais claro do vídeo, o céu atrás do corredor. O meio é o
            mais escuro porque é onde ficam o parágrafo e o "Já tem conta?". Vídeo novo, medição
            nova: um vídeo mais claro pode pedir mais. */}
        <span className="from-scrim/65 via-scrim/75 to-scrim/85 absolute inset-0 bg-linear-to-b via-45%" />
      </div>

      {tocavel && (
        <button
          type="button"
          onClick={alternar}
          aria-label={pausado ? 'Tocar o vídeo de fundo' : 'Pausar o vídeo de fundo'}
          className="bg-scrim/60 text-auth-text-1 fixed right-4 bottom-4 inline-flex size-11 items-center justify-center rounded-full"
        >
          {pausado ? <IconeTocar /> : <IconePausar />}
        </button>
      )}
    </>
  )
}
