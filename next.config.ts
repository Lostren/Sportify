import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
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
