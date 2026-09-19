import type { NextConfig } from 'next'

/**
 * Os pontos de CEP (`data/ceps/*.json`, gerados do CNEFE por `scripts/locais/gerar-ceps.ts`)
 * são lidos em tempo de execução pela tela de locais, com caminho montado em código. O
 * rastreamento do Next não enxerga leitura assim e deixaria os arquivos fora do pacote do
 * servidor: sem esta linha, a busca por CEP funciona no `next dev` e falha no deploy.
 */
const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/locais/[slug]': ['./data/ceps/*.json'],
  },
}

export default nextConfig
