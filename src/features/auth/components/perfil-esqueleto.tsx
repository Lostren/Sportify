import { Topo } from '@/components/ui/topo'
import { cn } from '@/lib/cn'

/**
 * O perfil enquanto carrega (#71): a moldura já aparece, e cada bloco ocupa o lugar do que vai
 * chegar — o nome, a data, a caixa dos dados, "Editar perfil" e "Seus resultados". Quando o
 * conteúdo entra, nada pula.
 *
 * Quem anuncia a espera é o contêiner (`aria-busy` e a frase só para leitor de tela); os
 * blocos são decorativos.
 */
export function EsqueletoDoPerfil() {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo noPerfil />

      <div aria-busy="true" className="flex flex-col gap-3 pt-3.5">
        <p className="sr-only">Carregando seu perfil…</p>
        <Bloco className="bg-skeleton rounded-bar h-3.5 w-15" />
        <Bloco className="bg-skeleton-2 rounded-field h-8 w-50" />
        <Bloco className="bg-skeleton rounded-bar h-3.5 w-55" />
        <Bloco pulsa className="bg-surface-raised rounded-card mt-3.5 h-37.5" />
        <Bloco pulsa className="bg-skeleton rounded-pill h-16" />
        <Bloco pulsa className="bg-surface-raised rounded-row mt-3 h-19" />
      </div>
    </div>
  )
}

/** A edição enquanto carrega: o título, os três campos e "Salvar", nos mesmos lugares. */
export function EsqueletoDaEdicaoDoPerfil() {
  return (
    <div className="px-5 pt-2 pb-14">
      <Topo noPerfil />

      <div aria-busy="true" className="flex flex-col gap-4.5 pt-3.5">
        <p className="sr-only">Carregando seu perfil…</p>
        <Bloco className="bg-skeleton-2 rounded-field h-8 w-50" />
        {['nome', 'cep', 'email'].map((campo) => (
          <div key={campo} className="flex flex-col gap-1.5">
            <Bloco className="bg-skeleton rounded-bar h-3.5 w-20" />
            <Bloco pulsa className="bg-surface-raised h-13 rounded-2xl" />
          </div>
        ))}
        <Bloco pulsa className="bg-skeleton rounded-pill mt-1.5 h-16" />
      </div>
    </div>
  )
}

/**
 * Um bloco cinza. Não usa o `Esqueleto` compartilhado porque cada um aqui tem cor e raio
 * próprios, e o `cn` não resolve conflito de utilitário: a cor e o raio padrão dele
 * disputariam com os daqui.
 */
function Bloco({ className, pulsa = false }: { className: string; pulsa?: boolean }) {
  return <div aria-hidden="true" className={cn(className, pulsa && 'animate-pulsar')} />
}
