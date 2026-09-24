'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Button, CirculoDoBotao } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/ui/field'
import { IconeCheck } from '@/components/ui/icones'
import type { Cidade } from '@/features/cities/queries'
import { SPORTS } from '@/features/sports/catalog'
import {
  useCaixasDoServidor,
  useSelectDoServidor,
  useValorDoServidor,
} from '@/lib/usar-valor-do-servidor'

import { criarGrupo, editarGrupo } from '../actions'
import { DIAS, NIVEIS, ROTULO_CURTO_DO_DIA, rotuloDoNivel } from '../domain/grupo'
import { ESTADO_INICIAL_DO_GRUPO } from '../estado'
import type { Grupo } from '../queries'
import { ROTA_DA_COMUNIDADE, rotaDoGrupo } from '../rotas'

type Props = {
  cidades: readonly Cidade[]
  /**
   * O local que o grupo vai ancorar, quando a pessoa chegou por `?local=`. Vem resolvido
   * do servidor para o nome aparecer — o `id` sozinho não diz nada a ninguém. Só na
   * criação: mudar de local depois transformaria o grupo em outro.
   */
  local: { id: string; nome: string; sportSlug: string; cityId: string } | null
  /** O grupo que está sendo editado. `null` é criação. */
  grupo: Grupo | null
  /**
   * O esporte que já vem escolhido na criação, quando a pessoa chega de um filtro dele
   * (`?esporte=`, de "Criar o primeiro grupo de Surf"). O local, se houver, tem precedência:
   * é ele que decide o esporte, e os dois só divergiriam num link montado à mão.
   */
  esporte?: string | null
}

/**
 * O formulário de grupo, que serve para criar e para editar.
 *
 * **Não há seletor de local**, e a ausência é decisão: são 961 locais em produção, um
 * `<select>` deles não cabe, e uma busca aqui duplicaria a tela de locais, que já faz
 * isso por CEP e com mapa. O caminho é o inverso — a pessoa escolhe o local onde ela já
 * está olhando locais, e chega aqui com `?local=`, com esporte e cidade decididos por
 * ele. Sem local, o grupo fica na cidade (decisão B, §8), que degrada bem.
 *
 * **Na edição, esporte, cidade e local não aparecem.** Trocá-los depois que gente entrou
 * transformaria o grupo em outro sem avisar quem já está dentro; quem quer outro esporte
 * cria outro grupo, que é barato. A action recusa de qualquer forma.
 */
export function FormularioDeGrupo({ cidades, local, grupo, esporte = null }: Props) {
  const editando = grupo !== null
  const [estado, acao, pendente] = useActionState(
    editando ? editarGrupo : criarGrupo,
    ESTADO_INICIAL_DO_GRUPO,
  )

  // O React 19 limpa o formulário depois da action, então o que o estado devolve tem
  // precedência: sem isso, errar um campo apagaria os outros.
  const valor = {
    name: estado.valores?.name ?? grupo?.nome ?? '',
    sportSlug: estado.valores?.sportSlug ?? local?.sportSlug ?? esporte ?? '',
    cityId: estado.valores?.cityId ?? local?.cityId ?? '',
    level: estado.valores?.level ?? grupo?.nivel ?? 'todos',
    description: estado.valores?.description ?? grupo?.descricao ?? '',
    contactUrl: estado.valores?.contactUrl ?? grupo?.contato ?? '',
    // `valores` é um mapa de texto, então os dias voltam da action como "2,4".
    meetsDays:
      estado.valores?.meetsDays?.split(',').filter(Boolean).map(Number) ?? grupo?.dias ?? [],
    // O banco devolve "06:00:00" e o `<input type="time">` quer "06:00".
    meetsTime: estado.valores?.meetsTime ?? grupo?.horario?.slice(0, 5) ?? '',
  }

  // Os `<select>` são controlados, e o `<input>` não. A diferença não é estilo: campo de
  // texto se repovoa sozinho depois do erro, `<select>` não — `useSelectDoServidor`
  // explica por quê e reaplica o valor no DOM.
  const [sportSlug, setSportSlug, refEsporte] = useSelectDoServidor(valor.sportSlug)
  const [cityId, setCityId, refCidade] = useSelectDoServidor(valor.cityId)
  const [level, setLevel, refNivel] = useSelectDoServidor(valor.level)

  // Os dias são caixas de seleção, e elas têm a mesma armadilha do `<select>`: o estado
  // de reset mora em `defaultChecked`, que o React não reescreve quando a prop `checked`
  // não mudou. `useCaixasDoServidor` explica e reaplica; sem ele, marcar "Sáb" e
  // esquecer a hora desmarcava o sábado junto com a mensagem de erro.
  const [dias, setDias] = useValorDoServidor(valor.meetsDays.join(','))
  const marcados = new Set(dias.split(',').filter(Boolean).map(Number))
  const refDias = useCaixasDoServidor(dias.split(',').filter(Boolean))

  function alternarDia(dia: number, marcado: boolean) {
    const proximos = new Set(marcados)
    if (marcado) proximos.add(dia)
    else proximos.delete(dia)
    setDias([...proximos].sort((a, b) => a - b).join(','))
  }

  return (
    <form action={acao} className="space-y-5">
      {editando ? <input type="hidden" name="grupo" value={grupo.id} /> : null}

      {estado.status === 'erro' && estado.mensagem ? (
        <p
          role="alert"
          className="border-danger-border bg-danger-surface text-danger-ink rounded-tile border px-4 py-3 text-sm"
        >
          {estado.mensagem}
        </p>
      ) : null}

      <TextField
        label="Nome do grupo"
        name="name"
        required
        minLength={3}
        maxLength={60}
        placeholder="Corrida da orla"
        defaultValue={valor.name}
        dica="Como as pessoas chamam o grupo. Quando e onde vocês treinam vai nos campos abaixo."
        erro={estado.erros?.name}
      />

      {/* Esporte, cidade e local só existem na criação. Na edição eles nem viajam no
          formulário — o que não é enviado não precisa ser recusado no servidor. */}
      {editando ? null : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="Esporte"
              name="sportSlug"
              required
              placeholder="Escolha…"
              ref={refEsporte}
              value={sportSlug}
              onChange={(evento) => setSportSlug(evento.target.value)}
              erro={estado.erros?.sportSlug}
              opcoes={SPORTS.map((esporte) => ({ value: esporte.slug, label: esporte.name }))}
            />

            <SelectField
              label="Cidade"
              name="cityId"
              required
              placeholder="Escolha…"
              ref={refCidade}
              value={cityId}
              onChange={(evento) => setCityId(evento.target.value)}
              erro={estado.erros?.cityId}
              opcoes={cidades.map((cidade) => ({
                value: cidade.id,
                label: `${cidade.name} — ${cidade.state}`,
              }))}
            />
          </div>

          {local ? (
            <>
              {/* O local viaja em campo oculto e é conferido de novo no servidor: a
                  action confere que ele existe, que é do esporte escolhido e que fica na
                  cidade escolhida. Campo oculto é entrada do usuário como qualquer outra. */}
              <input type="hidden" name="locationId" value={local.id} />
              <p className="border-border-strong text-text-soft rounded-tile border border-dashed px-4 py-3 text-sm">
                Este grupo vai ficar ancorado em{' '}
                <strong className="font-semibold">{local.nome}</strong>. Quem abrir o local vai
                encontrar vocês.
              </p>
            </>
          ) : null}

          {estado.erros?.locationId ? (
            <p role="alert" className="text-danger text-sm">
              {estado.erros.locationId.join(' ')}
            </p>
          ) : null}
        </>
      )}

      <SelectField
        label="Nível"
        name="level"
        required
        ref={refNivel}
        value={level}
        onChange={(evento) => setLevel(evento.target.value)}
        erro={estado.erros?.level}
        opcoes={NIVEIS.map((nivel) => ({ value: nivel, label: rotuloDoNivel(nivel) }))}
      />

      {/* ── Quando vocês se encontram ─────────────────────────────────────────────
          Dias estruturados, e não texto livre, porque é o que permite a pergunta que o
          produto existe para responder: "quem treina sábado de manhã perto de mim". Em
          texto livre, cada grupo escreveria de um jeito e nada disso seria pesquisável. */}
      <fieldset className="border-border rounded-tile space-y-4 border p-4">
        <legend className="text-text-1 px-1 text-sm font-semibold">Quando vocês treinam</legend>

        <p className="text-text-2 text-sm">
          Opcional, e é o que mais ajuda alguém a decidir se cabe na rotina dela.
        </p>

        <div className="space-y-1.5">
          <span className="block text-sm font-semibold" id="meetsDays-rotulo">
            Dias
          </span>
          <div
            ref={refDias as React.RefObject<HTMLDivElement | null>}
            role="group"
            aria-labelledby="meetsDays-rotulo"
            aria-describedby={estado.erros?.meetsDays ? 'meetsDays-erro' : undefined}
            className="flex flex-wrap gap-2"
          >
            {DIAS.map((dia) => (
              // O `<label>` envolve a caixa, como no quiz: a área clicável vira a opção
              // inteira sem precisar de um id único por dia.
              <label
                key={dia}
                className="border-border bg-surface-card text-text-1 has-checked:border-text-1 has-checked:bg-surface-inverse has-checked:text-text-inverse has-focus-visible:outline-text-1 rounded-pill flex h-11 cursor-pointer items-center gap-2 border px-3.5 text-sm transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-3"
              >
                <input
                  type="checkbox"
                  name="meetsDays"
                  value={dia}
                  checked={marcados.has(dia)}
                  onChange={(evento) => alternarDia(dia, evento.target.checked)}
                  className="accent-text-1 size-4 shrink-0"
                />
                <span>{ROTULO_CURTO_DO_DIA[dia]}</span>
              </label>
            ))}
          </div>
          {estado.erros?.meetsDays ? (
            <p id="meetsDays-erro" className="text-danger text-sm">
              {estado.erros.meetsDays.join(' ')}
            </p>
          ) : null}
        </div>

        <TextField
          label="Horário"
          name="meetsTime"
          type="time"
          defaultValue={valor.meetsTime}
          dica="Um horário para todos os dias marcados."
          erro={estado.erros?.meetsTime}
          className="max-w-40"
        />
      </fieldset>

      <TextField
        label="Como é o treino"
        name="description"
        maxLength={600}
        placeholder="Corremos 5 km em ritmo leve. Ponto de encontro em frente ao quiosque 5."
        defaultValue={valor.description}
        dica="Opcional. Diga o ponto de encontro exato, o ritmo, e o que levar."
        erro={estado.erros?.description}
      />

      <TextField
        label="Link do grupo"
        name="contactUrl"
        type="url"
        inputMode="url"
        placeholder="https://chat.whatsapp.com/…"
        defaultValue={valor.contactUrl}
        dica="Opcional. Convite do WhatsApp ou perfil no Instagram — é por onde vocês já conversam."
        erro={estado.erros?.contactUrl}
      />

      <div className="flex flex-col gap-2 pt-2">
        <Button type="submit" variante="principal" disabled={pendente} aria-busy={pendente}>
          <span>{pendente ? 'Salvando…' : editando ? 'Salvar' : 'Criar grupo'}</span>
          <CirculoDoBotao>
            <IconeCheck tamanho={20} traco={2.2} />
          </CirculoDoBotao>
        </Button>

        <Link
          href={editando ? rotaDoGrupo(grupo.id) : ROTA_DA_COMUNIDADE}
          className="text-text-2 flex h-11 items-center justify-center text-[15px] font-medium underline underline-offset-4"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}
