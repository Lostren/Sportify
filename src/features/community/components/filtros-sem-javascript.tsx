import { Button } from '@/components/ui/button'

import { ROTA_DA_COMUNIDADE } from '../rotas'
import type { FiltroDaBarra } from './filtros-de-grupos'

/**
 * O filtro para quem está sem JavaScript: o `<form method="get">` de sempre, com os três
 * campos nativos e o botão "Filtrar". O estado continua sendo a URL, a mesma que a barra
 * de vidro escreve — as duas levam ao mesmo endereço.
 *
 * Vive dentro de `<noscript>`, e o `<style>` junto esconde a barra de vidro, que sem
 * JavaScript não abriria lista nenhuma. Com JavaScript, nada disto é renderizado.
 */
export function FiltrosSemJavascript({ filtros }: { filtros: readonly FiltroDaBarra[] }) {
  return (
    <noscript>
      <style>{'[data-filtro-js]{display:none}'}</style>
      <form
        method="get"
        action={ROTA_DA_COMUNIDADE}
        aria-label="Filtrar grupos"
        className="rounded-tile border-on-media/18 bg-on-media/10 relative mx-5 mt-auto flex flex-col gap-3 border p-4 backdrop-blur-xs"
      >
        <div className="grid grid-cols-3 gap-2">
          {filtros.map((filtro) => (
            <label key={filtro.nome} className="flex min-w-0 flex-col gap-1 text-[13px]">
              {filtro.titulo}
              <select
                name={filtro.nome}
                defaultValue={filtro.atual}
                className="bg-surface-card text-text-1 h-11 w-full min-w-0 rounded-xl px-2 text-sm"
              >
                {filtro.opcoes.map((opcao) => (
                  <option key={opcao.valor || 'todos'} value={opcao.valor}>
                    {opcao.rotulo}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <Button type="submit" variante="clara">
          Filtrar
        </Button>
      </form>
    </noscript>
  )
}
