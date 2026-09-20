'use client'

import { useState } from 'react'

import { DatalistField, TextField } from '@/components/ui/field'
import type { ModoDeEndereco } from '@/features/locations/endereco'

import { useValorDoServidor } from '@/lib/usar-valor-do-servidor'

type Props = {
  /** Os bairros de cada cidade, na chave do `id` da cidade. */
  bairrosPorCidade: Record<string, string[]>
  /** A cidade escolhida agora no formulário — o `<select>` de cidade vive no pai. */
  cityId: string
  /** O que o servidor tem para estes campos: o que está gravado, ou o que voltou da action. */
  doServidor: {
    modo: ModoDeEndereco
    cep: string
    bairro: string
  }
  erroCep?: string[] | undefined
  erroBairro?: string[] | undefined
}

const MODOS = [
  { valor: 'cep', rotulo: 'Sei meu CEP' },
  { valor: 'bairro', rotulo: 'Não sei meu CEP' },
] as const

/**
 * O endereço, pelos dois caminhos.
 *
 * Quase ninguém sabe o próprio CEP de cor, e um campo de CEP obrigatório sozinho faria o
 * cadastro parar exatamente aí. O segundo caminho troca o CEP pelo bairro — que todo mundo
 * sabe —, e o servidor devolve o CEP que representa esse bairro. O que é gravado é sempre um
 * CEP só (`profiles.postal_code`).
 *
 * É cliente porque trocar de caminho e trocar de cidade mudam o que está na tela na hora; o
 * resto dos dois formulários continua funcionando por `<form action>` normal.
 */
export function CampoDeEndereco({
  bairrosPorCidade,
  cityId,
  doServidor,
  erroCep,
  erroBairro,
}: Props) {
  const [modo, setModo] = useValorDoServidor(doServidor.modo)
  const [cep, setCep] = useValorDoServidor(doServidor.cep)
  const [bairro, setBairro] = useValorDoServidor(doServidor.bairro)

  const bairros = bairrosPorCidade[cityId] ?? []

  // Trocar de cidade invalida o bairro escrito antes — "Jardim Camburi" não existe em
  // Cariacica. Limpar no render, e não num efeito, evita o quadro em que a tela mostra um
  // bairro da cidade errada.
  //
  // Limpa só na troca, e não a cada tecla: o campo é de texto, e descartar o que não está na
  // lista apagaria o que a pessoa ainda está digitando. Quem escrever um bairro que não existe
  // ouve isso do servidor, que confere o par cidade/bairro.
  const [cidadeVista, setCidadeVista] = useState(cityId)
  if (cidadeVista !== cityId) {
    setCidadeVista(cityId)
    setBairro('')
  }

  return (
    <fieldset className="border-border space-y-4 rounded-xl border p-4">
      <legend className="text-text-2 px-1 text-sm font-semibold">De onde você sai</legend>

      <p className="text-text-3 text-sm">
        Serve para medir a distância até os locais de esporte. Fica no seu perfil, só para você.
      </p>

      <div className="flex flex-wrap gap-3">
        {MODOS.map((opcao) => (
          // O `<label>` envolve o rádio, como no quiz: a área clicável vira a opção inteira
          // sem precisar de um id único por opção.
          <label
            key={opcao.valor}
            className="border-border bg-surface-raised has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:outline-accent flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
          >
            <input
              type="radio"
              name="enderecoModo"
              value={opcao.valor}
              checked={modo === opcao.valor}
              onChange={() => setModo(opcao.valor)}
              className="accent-accent size-4 shrink-0"
            />
            <span className="text-text-1">{opcao.rotulo}</span>
          </label>
        ))}
      </div>

      {/* Só o controle do caminho escolhido é renderizado: o que não está na tela também não
          é enviado, e assim o servidor não precisa adivinhar qual dos dois vale. */}
      {modo === 'cep' ? (
        <TextField
          label="Seu CEP"
          name="cep"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={9}
          required
          placeholder="29060-900"
          value={cep}
          onChange={(evento) => setCep(evento.target.value)}
          erro={erroCep}
        />
      ) : (
        <DatalistField
          label="Seu bairro"
          name="bairro"
          autoComplete="address-level3"
          placeholder={cityId ? 'Comece a digitar…' : 'Escolha sua cidade primeiro'}
          required
          disabled={!cityId}
          value={bairro}
          onChange={(evento) => setBairro(evento.target.value)}
          dica={
            cityId
              ? `${bairros.length} bairros nesta cidade. Medimos a partir do centro do que você escolher.`
              : undefined
          }
          erro={erroBairro}
          opcoes={bairros}
        />
      )}
    </fieldset>
  )
}
