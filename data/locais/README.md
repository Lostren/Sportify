# Locais de esporte — formato dos arquivos

Aqui ficam os locais de esporte pesquisados para popular `sport_locations` e
`city_sport_coverage` (migration `007`, [data-model.md](../../docs/data-model.md) §4). Cada
arquivo é revisado em pull request antes de ser carregado no banco, como o catálogo.

Origem da ideia: [issue #37](https://github.com/Lostren/Sportify/issues/37).

## Um arquivo por cidade e esporte

```
data/locais/<cidade>/<esporte>.json
```

- `<cidade>`: o nome da cidade em minúsculas, sem acento, com hífen no lugar de espaço —
  `vitoria`, `vila-velha`, `cariacica`, `serra`.
- `<esporte>`: o slug do catálogo (`src/features/sports/catalog/`) — `surf`, `beach-tennis`,
  `jiu-jitsu`...

Exemplo: `data/locais/vitoria/surf.json`.

## O arquivo

```json
{
  "cidade": "Vitória",
  "esporte": "surf",
  "cobertura": "parcial",
  "pesquisado_em": "2026-09-18",
  "notas": "Escolas de surf achadas; picos públicos ficaram de fora.",
  "locais": [
    {
      "id": "vitoria-surf-escola-exemplo",
      "nome": "Escola de Surf Exemplo",
      "ramo": "estabelecimento",
      "latitude": -20.2896,
      "longitude": -40.2923,
      "endereco": "Av. Exemplo, 100 — Camburi",
      "telefone": "+55 27 99999-0000",
      "site": "https://exemplo.com.br",
      "horario": "Seg–Sáb 6h–18h",
      "fontes": [{ "url": "https://exemplo.com.br/contato", "consultado_em": "2026-09-18" }]
    }
  ]
}
```

O exemplo é inventado. Não copie os dados dele.

### Campos do arquivo

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `cidade` | sim | Nome exato de `cities`: `Vitória`, `Vila Velha`, `Cariacica` ou `Serra` |
| `esporte` | sim | Slug do catálogo, igual ao nome do arquivo |
| `cobertura` | sim | `importado`, `parcial` ou `ausente` — ver abaixo |
| `pesquisado_em` | sim | Data da pesquisa, `AAAA-MM-DD` |
| `notas` | não | O que ficou de fora e por quê |
| `locais` | sim | Lista de locais. Vazia quando `cobertura` é `ausente` |

### Campos de cada local

| Campo | Obrigatório | Vai para |
| --- | --- | --- |
| `id` | sim | `source_external_id` |
| `nome` | sim | `name` |
| `ramo` | sim | `kind` — `estabelecimento` ou `publico`, ver abaixo |
| `latitude`, `longitude` | sim | `location` |
| `endereco` | não | `address` |
| `telefone` | não | `phone` |
| `site` | não | `website` |
| `horario` | não | `opening_hours` |
| `fontes` | sim, pelo menos uma | Fica só no arquivo, para revisão |

Na carga, todo local entra com `source = 'manual'`.

## Regras

**O `id` nunca muda.** Ele é obrigatório, único entre todos os arquivos, e segue
`<cidade>-<esporte>-<nome>` em kebab-case, sem acento. Depois de criado não se altera, nem
se o local mudar de nome. É ele que faz a carga atualizar o local em vez de duplicá-lo: a
tabela é única por `(source, source_external_id)`, e sem id os nulos não contam como
repetidos.

**Nada se deduz.** Campo opcional que a fonte não traz fica de fora. Coordenada vem de
fonte, não de palpite pelo endereço.

**Todo local tem fonte.** Pelo menos uma URL que mostre que o local existe, com a data em
que foi consultada. Local sem fonte não entra: o produto nunca promete local que não existe.

**Um local em vários esportes aparece em vários arquivos.** Um ginásio de vôlei e basquete
está em `volei.json` e em `basquete.json`, com um `id` diferente em cada um. O schema tem
uma linha por esporte.

**O local fica no arquivo da cidade onde ele está**, não da cidade mais perto de quem
pesquisou.

### Ramo

A base tem dois ramos, pesquisados com fontes diferentes, e o app mostra a diferença:
para quem vai começar um esporte, importa se é de graça.

| Valor | O que é |
| --- | --- |
| `estabelecimento` | Empresa: academia, estúdio, dojo, escola, arena, clube |
| `publico` | Equipamento ou programa público: quadra de praça, pista de skate, orla, academia popular, núcleo de programa municipal |

### Cobertura

Vai para `city_sport_coverage.status`, e é o que a tela usa para não mostrar lista vazia
como se fosse bug.

| Valor | Quando usar |
| --- | --- |
| `importado` | A busca foi completa: o que existe está no arquivo |
| `parcial` | Achou locais, mas sabe que falta. Diga o que falta em `notas` |
| `ausente` | Procurou e não existe. `locais` fica vazio |
