import type { ReactNode, SVGProps } from 'react'

/**
 * Os ícones do design (#71), desenhados em traço numa grade de 24 e pintados com a cor do
 * texto ao redor (`currentColor`). Ficam aqui, e não num pacote de ícones, porque o design
 * desenhou os seus e o projeto não tem dependência de ícones: são duas dúzias de caminhos.
 *
 * Todos são decorativos (`aria-hidden`): o nome da ação está sempre no texto do botão ou no
 * `aria-label` dele, nunca só no desenho.
 */
type Props = Omit<SVGProps<SVGSVGElement>, 'children'> & { tamanho?: number; traco?: number }

function Icone({ tamanho = 16, traco = 2, children, ...props }: Props & { children: ReactNode }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={traco}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export function IconePerfil(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </Icone>
  )
}

export function IconeInicio(props: Props) {
  return (
    <Icone {...props}>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9v10.5h4.5V14h3v5.5H18V9" />
    </Icone>
  )
}

export function IconeSeta(props: Props) {
  return (
    <Icone {...props}>
      <path d="m9 6 6 6-6 6" />
    </Icone>
  )
}

export function IconeSetaParaBaixo(props: Props) {
  return (
    <Icone {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icone>
  )
}

export function IconeAvancar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icone>
  )
}

export function IconeVoltar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Icone>
  )
}

export function IconeDiagonal(props: Props) {
  return (
    <Icone {...props}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </Icone>
  )
}

export function IconeCheck(props: Props) {
  return (
    <Icone {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icone>
  )
}

export function IconeFechar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </Icone>
  )
}

export function IconeMais(props: Props) {
  return (
    <Icone {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icone>
  )
}

export function IconePausar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M9 5v14" />
      <path d="M15 5v14" />
    </Icone>
  )
}

export function IconeTocar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M7 4.5v15l12-7.5-12-7.5Z" />
    </Icone>
  )
}

/** O círculo que se abre em seta: "carregando" quando gira (`animate-girar`). */
export function IconeCarregando(props: Props) {
  return (
    <Icone traco={2.4} {...props}>
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
    </Icone>
  )
}

export function IconeRefazer(props: Props) {
  return (
    <Icone {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </Icone>
  )
}

export function IconeTentarDeNovo(props: Props) {
  return (
    <Icone {...props}>
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
      <path d="M3 21v-5h5" />
    </Icone>
  )
}

export function IconeLocal(props: Props) {
  return (
    <Icone {...props}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </Icone>
  )
}

export function IconeGrupo(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4" />
      <path d="M18.5 14.8c1.6.7 2.6 2.4 3 5.2" />
    </Icone>
  )
}

export function IconeTicket(props: Props) {
  return (
    <Icone {...props}>
      <path d="M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6z" />
      <path d="M14 6v2.5" />
      <path d="M14 11v2" />
      <path d="M14 15.5V18" />
    </Icone>
  )
}

export function IconeConversa(props: Props) {
  return (
    <Icone {...props}>
      <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5z" />
    </Icone>
  )
}

export function IconeCalendario(props: Props) {
  return (
    <Icone {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M3.5 10h17" />
    </Icone>
  )
}

export function IconeDupla(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="8.5" cy="8" r="3.2" />
      <circle cx="16.5" cy="9" r="2.6" />
      <path d="M3 19.5c.8-3.4 3-5.2 5.5-5.2s4.7 1.8 5.5 5.2" />
      <path d="M14.5 14.6c.6-.2 1.3-.3 2-.3 2.2 0 3.9 1.5 4.5 4.2" />
    </Icone>
  )
}

export function IconeLivro(props: Props) {
  return (
    <Icone {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </Icone>
  )
}

export function IconeTrocar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M7 4 3 8l4 4" />
      <path d="M3 8h13" />
      <path d="m17 20 4-4-4-4" />
      <path d="M21 16H8" />
    </Icone>
  )
}

export function IconeResultados(props: Props) {
  return (
    <Icone {...props}>
      <path d="M8 4h8" />
      <path d="M7 9h10" />
      <rect x="4" y="13" width="16" height="7" rx="2" />
    </Icone>
  )
}

export function IconeEditar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </Icone>
  )
}

export function IconeSair(props: Props) {
  return (
    <Icone {...props}>
      <path d="M15 4h4v16h-4" />
      <path d="M10 8l-4 4 4 4" />
      <path d="M6 12h10" />
    </Icone>
  )
}

export function IconeCadeado(props: Props) {
  return (
    <Icone {...props}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icone>
  )
}

export function IconeEmail(props: Props) {
  return (
    <Icone {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 6-10 7L2 6" />
    </Icone>
  )
}

export function IconeAlerta(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5" />
      <path d="M12 16.5h.01" />
    </Icone>
  )
}

export function IconeInfo(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.5h.01" />
    </Icone>
  )
}

export function IconeHistorico(props: Props) {
  return (
    <Icone {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 8v4l2.5 2" />
    </Icone>
  )
}

export function IconeLocalizacao(props: Props) {
  return (
    <Icone {...props}>
      <path d="M3 11 21 3l-8 18-2-8z" />
    </Icone>
  )
}

export function IconeAmpliar(props: Props) {
  return (
    <Icone {...props}>
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="M21 3l-7 7" />
      <path d="M3 21l7-7" />
    </Icone>
  )
}

export function IconeReduzir(props: Props) {
  return (
    <Icone {...props}>
      <path d="M4 14h6v6" />
      <path d="M20 10h-6V4" />
      <path d="M14 10l7-7" />
      <path d="M3 21l7-7" />
    </Icone>
  )
}

export function IconeSemConexao(props: Props) {
  return (
    <Icone {...props}>
      <path d="M2 2l20 20" />
      <path d="M8.5 16.5a5 5 0 0 1 7 0" />
      <path d="M2 8.8a15 15 0 0 1 4.2-2.7" />
      <path d="M10.7 5.1A15 15 0 0 1 22 8.8" />
      <path d="M5 12.9a10 10 0 0 1 5.2-2.7" />
      <path d="M16.8 11.1A10 10 0 0 1 19 12.9" />
      <path d="M12 20h.01" />
    </Icone>
  )
}

export function IconeEscudo(props: Props) {
  return (
    <Icone {...props}>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </Icone>
  )
}

export function IconeNivel(props: Props) {
  return (
    <Icone {...props}>
      <path d="M6 19v-4" />
      <path d="M12 19V10" />
      <path d="M18 19V5" />
    </Icone>
  )
}

export function IconeBusca(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icone>
  )
}

export function IconeAlvo(props: Props) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
    </Icone>
  )
}
