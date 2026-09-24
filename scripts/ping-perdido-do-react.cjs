/**
 * Loader do webpack que corrige, no React embutido no Next 15.5, um "ping" perdido que deixa
 * uma transição pendente para sempre. É a mesma mudança que o React fez depois, e que chega
 * com o Next 16 — ao atualizar o Next, este loader deixa de achar o trecho, o build falha
 * com o aviso abaixo, e é hora de apagá-lo (e a regra em `next.config.ts`).
 *
 * O defeito, medido no build de produção: uma Server Action que revalida ou redireciona para a
 * própria rota traz a tela nova, e o React a renderiza numa transição. Se o conteúdo que muda
 * está dentro de um `Suspense` que já está na tela (o de `loading.tsx` ou um `<Suspense>`
 * da página), a transição não mostra o fallback: suspende e espera o dado do servidor. Às
 * vezes esse dado já chegou mas ainda não foi lido (o chunk do Flight em `resolved_model`);
 * ao pendurar o aviso nele, o Flight o lê na hora e avisa o React ali mesmo, no meio da
 * renderização. O `pingSuspendedRoot` desta versão ignora um aviso que chega assim, a
 * renderização termina marcando a transição como suspensa, e ninguém mais a acorda: a
 * avaliação fica em "Gravando…", a troca de esporte em "Trocando para…", a busca por CEP
 * parada no CEP digitado. A correção registra o aviso em `workInProgressRootPingedLanes`,
 * que é o que impede o React de marcar a transição como suspensa.
 *
 * É loader, e não `patch-package` no `node_modules`, por causa do cache do webpack: ele trata
 * o `node_modules` como imutável por versão de pacote, e um arquivo corrigido no lugar
 * continuaria saindo do cache com o defeito. O loader muda a identidade do módulo no cache.
 */

/** O trecho de cada build do React (produção e profiling; desenvolvimento) e a correção. */
const CORRECOES = [
  {
    defeito: /0 === \(executionContext & 2\) && prepareFreshStack\(root, 0\)/g,
    correcao:
      '0 === (executionContext & 2) ? prepareFreshStack(root, 0) : (workInProgressRootPingedLanes |= pingedLanes)',
  },
  {
    defeito:
      /\(executionContext & RenderContext\) === NoContext &&\s*prepareFreshStack\(root, 0\)/g,
    correcao:
      '(executionContext & RenderContext) === NoContext ? prepareFreshStack(root, 0) : (workInProgressRootPingedLanes |= pingedLanes)',
  },
]

/**
 * Aplica a correção ao código do `react-dom-client`. Exige exatamente um trecho: nenhum quer
 * dizer que o React mudou (e talvez já venha corrigido); mais de um, que o trecho deixou de
 * identificar só o `pingSuspendedRoot`. Nos dois casos, corrigir às cegas seria pior que parar.
 */
function corrigirPingPerdido(codigo) {
  const achados = CORRECOES.map(({ defeito }) => codigo.match(defeito)?.length ?? 0)
  const total = achados.reduce((soma, n) => soma + n, 0)

  if (total !== 1) {
    throw new Error(
      `[ping-perdido-do-react] esperava 1 trecho a corrigir no react-dom e achei ${total}. ` +
        'Se o Next foi atualizado, confira se o pingSuspendedRoot já registra o ping em ' +
        'workInProgressRootPingedLanes quando está dentro da renderização; se sim, apague ' +
        'scripts/ping-perdido-do-react.cjs e a regra que o usa em next.config.ts.',
    )
  }

  const { defeito, correcao } = CORRECOES[achados.findIndex((n) => n === 1)]
  return codigo.replace(defeito, correcao)
}

module.exports = function loader(codigo) {
  return corrigirPingPerdido(codigo)
}

module.exports.corrigirPingPerdido = corrigirPingPerdido
