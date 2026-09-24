/**
 * "Seus resultados" e, com mais de um resultado, a linha que diz que nenhum some — a garantia
 * que a pessoa veio buscar. Com um só, a linha não faz sentido e fica de fora.
 *
 * O mesmo no esqueleto e na tela pronta, para o título não pular quando a lista chega.
 */
export function TituloDeSeusResultados({ varios = false }: { varios?: boolean }) {
  return (
    <div className="flex flex-col gap-2 pt-3.5">
      <h1 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em]">
        Seus resultados
      </h1>
      {varios ? (
        <p className="text-text-2 text-[15px] leading-[1.45]">
          Cada vez que você refaz o quiz, um resultado novo entra aqui. Nenhum some.
        </p>
      ) : null}
    </div>
  )
}
