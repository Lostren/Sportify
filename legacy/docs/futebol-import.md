# Dados para Importação - Campos de Futebol

## Tabela de Locais a Importar

| # | Nome | Cidade | Latitude | Longitude | Endereço |
|---|------|--------|-----------|------------|-----------|
| 1 | Campo de Futebol Sintético - Praça dos Desejos | Vitória | -20.3082426 | -40.2907206 | Praça dos Desejos, Vitória - ES |
| 2 | Campo de Futebol de Areia - Tancredão | Vitória | -20.3201476 | -40.3546379 | Tancredo, Vitória - ES |
| 3 | Campo Bom de Bola | Vila Velha | -20.3369208 | -40.3508731 | Cobilândia, Vila Velha - ES |
| 4 | Society Itapoã | Vila Velha | -20.3467245 | -40.2918238 | Itapoã, Vila Velha - ES |
| 5 | Campo Bom de Bola "José Ferreira dos Santos" | Serra | -20.1726101 | -40.2450222 | Serra - ES |
| 6 | Campo do Grêmio de Jacaraípe | Serra | -20.1531987 | -40.1914822 | Jacaraípe, Serra - ES |
| 7 | Campo do Apolo | Cariacica | -20.2823886 | -40.3851293 | R. Campo do Apolo - Flexal II, Cariacica - ES |

---

## Próximos Passos

1. Obter UUIDs necessários:
   - `sport_id` do esporte "futebol" na tabela `sports_taxonomy`
   - `city_id` das 4 cidades na tabela `cities`

2. Gerar SQL de INSERT

3. Executar no Supabase SQL Editor