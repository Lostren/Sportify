import path from 'node:path'

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  /**
   * Corrige, no React que o Next 15.5 embute, o ping perdido que deixava pendente para sempre
   * a transição de uma Server Action cuja tela nova passa por um `Suspense` já visível — a
   * avaliação do resultado, a troca de esporte da home e a busca por CEP, todas com estado de
   * carregando. O porquê e quando apagar estão no próprio loader.
   */
  webpack(config) {
    config.module.rules.push({
      test: /[\\/]next[\\/]dist[\\/]compiled[\\/]react-dom[\\/]cjs[\\/]react-dom-(client\.(production|development)|profiling\.profiling)\.js$/,
      loader: path.resolve('scripts/ping-perdido-do-react.cjs'),
    })
    return config
  },

  /**
   * Os pontos de CEP (`data/ceps/*.json`, gerados do CNEFE por `scripts/locais/gerar-ceps.ts`)
   * são lidos em tempo de execução pela tela de locais, com caminho montado em código. O
   * rastreamento do Next não enxerga leitura assim e deixaria os arquivos fora do pacote do
   * servidor: sem esta linha, a busca por CEP funciona no `next dev` e falha no deploy.
   */
  outputFileTracingIncludes: {
    '/locais/[slug]': ['./data/ceps/*.json'],
  },

  /**
   * A página de cada esporte saiu do produto (D26): o conteúdo dela mora agora na lista de
   * esportes, aberto no lugar. O redirecionamento é permanente para que links antigos — de
   * WhatsApp, de favorito, de busca — cheguem ao mesmo esporte, e para que o buscador troque o
   * endereço guardado em vez de continuar tentando o antigo.
   *
   * Um slug que não existe chega à lista como `?aberto=` desconhecido, e a lista abre fechada:
   * quem guardou um link quebrado ainda cai nos esportes, e não num 404.
   */
  async redirects() {
    return [
      {
        source: '/esporte/:slug',
        destination: '/esportes?aberto=:slug',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
