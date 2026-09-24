import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * Os ids saem do `name`, não de `useId`: dentro de um `<form>` o nome já é único, e
 * assim os campos funcionam também em Server Component, sem virar cliente só para
 * gerar um id.
 */
type Base = {
  label: string
  name: string
  /** Formato do `flatten().fieldErrors` do Zod — a action devolve exatamente isso. */
  erro?: string[] | undefined
  dica?: string
}

/**
 * O campo do design (#71): 52 px, cantos de 16 px e borda de 1,5 px que escurece no foco. O foco
 * é a borda mais um anel da mesma cor, e não o contorno afastado dos botões: num campo, o anel
 * colado é o que diz onde o texto vai entrar.
 */
const CONTROLE = [
  'h-13 w-full rounded-2xl border-[1.5px] px-4 text-[17px]',
  'bg-surface-card text-text-1 placeholder:text-text-3',
  'focus:border-text-1 focus:shadow-[0_0_0_2px_var(--color-text-1)] focus:outline-none',
  'read-only:bg-surface-raised read-only:text-text-soft read-only:border-dashed',
  // Variante arbitrária de propósito: `aria-invalid` não está no conjunto padrão do
  // Tailwind, e `aria-[invalid=true]` funciona sem depender de configuração extra.
  'border-border aria-[invalid=true]:border-danger',
].join(' ')

function Envelope({ label, name, erro, dica, children }: Base & { children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      {children}
      {dica ? (
        <p id={`${name}-dica`} className="text-text-soft text-[13px] leading-[1.45]">
          {dica}
        </p>
      ) : null}
      {erro ? (
        <p id={`${name}-erro`} className="text-danger text-[13px] font-medium">
          {erro.join(' ')}
        </p>
      ) : null}
    </div>
  )
}

/** `aria-describedby` só existe quando há o que descrever — apontar para um id ausente é pior que omitir. */
function descritoPor(name: string, erro: string[] | undefined, dica: string | undefined) {
  const ids = [erro ? `${name}-erro` : null, dica ? `${name}-dica` : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

export function TextField({
  label,
  name,
  erro,
  dica,
  className,
  ...props
}: Base & Omit<ComponentProps<'input'>, 'name' | 'id'>) {
  return (
    <Envelope label={label} name={name} erro={erro} dica={dica}>
      <input
        id={name}
        name={name}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritoPor(name, erro, dica)}
        className={cn(CONTROLE, className)}
        {...props}
      />
    </Envelope>
  )
}

export type Opcao = { value: string; label: string }

export function SelectField({
  label,
  name,
  erro,
  dica,
  className,
  opcoes,
  placeholder,
  ...props
}: Base &
  Omit<ComponentProps<'select'>, 'name' | 'id' | 'children'> & {
    opcoes: readonly Opcao[]
    placeholder?: string
  }) {
  return (
    <Envelope label={label} name={name} erro={erro} dica={dica}>
      <select
        id={name}
        name={name}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritoPor(name, erro, dica)}
        className={cn(CONTROLE, className)}
        {...props}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {opcoes.map((opcao) => (
          <option key={opcao.value} value={opcao.value}>
            {opcao.label}
          </option>
        ))}
      </select>
    </Envelope>
  )
}

/**
 * Um campo de texto com lista de sugestões: `<input list>` mais `<datalist>`.
 *
 * Existe para o bairro, que em Serra tem 178 opções. Um `<select>` desse tamanho obriga a
 * rolar procurando, e o CNEFE ainda deixa grafias parecidas na lista (`ceps.ts` junta o que dá
 * sem adivinhar). Digitando, quem mora em Jardim Camburi escreve "cambu" e acha — e as duas
 * grafias que sobraram param de importar, porque as duas aparecem e as duas levam ao mesmo
 * lugar.
 *
 * Nativo, e não uma combobox própria: filtra sem JavaScript nosso, o teclado funciona como o
 * usuário já espera e não há foco para gerenciar à mão. O preço é que o navegador não valida
 * o que foi digitado — quem valida é o servidor, que confere o par cidade/bairro de qualquer
 * jeito.
 */
export function DatalistField({
  label,
  name,
  erro,
  dica,
  className,
  opcoes,
  ...props
}: Base &
  Omit<ComponentProps<'input'>, 'name' | 'id' | 'list'> & {
    opcoes: readonly string[]
  }) {
  const lista = `${name}-lista`

  return (
    <Envelope label={label} name={name} erro={erro} dica={dica}>
      <input
        id={name}
        name={name}
        list={lista}
        autoComplete="off"
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritoPor(name, erro, dica)}
        className={cn(CONTROLE, className)}
        {...props}
      />
      <datalist id={lista}>
        {opcoes.map((opcao) => (
          <option key={opcao} value={opcao} />
        ))}
      </datalist>
    </Envelope>
  )
}
