# Comunidade (W2-C01): notas

## Componentes e props
| Componente | O que é | Variações |
|---|---|---|
| `TopoComunidade` | Foto (`_base/assets/fotos/comunidade-hero-corrida.jpg`) com gradiente, "Sportify" + "Perfil", título "Comunidade" e subtítulo; altura mínima de 288 px, com a barra de filtros presa embaixo | — |
| `BarraFiltros` | Cápsula de vidro com 3 filtros do mesmo tamanho (Esporte, Cidade, Nível), cada um com seta | sem seleção: mostra o título do filtro; **com seleção: só o valor**, sem título e sem ícone |
| `ListaFiltro` | Listbox que abre abaixo do filtro, com o item marcado com check (ex.: "Surf · seu esporte") | `aberto: "esporte" \| "cidade" \| "nivel"` |
| `ListaGrupos` | "Grupos de [esporte]" (vem **antes** de "Seus grupos") | — |
| `CardGrupo` | Card `surface-raised-2`, 120 px de altura, raio 26. Em cima: nível … esporte (12 px, `text-text-2`); no meio: nome do grupo em 22 px/500; embaixo: local · cidade … dias · hora (11 px) | — |
| `CriarGrupo` | Botão contornado "+ Criar um grupo" | — |
| `SeusGrupos` | "Seus grupos", com os mesmos cards | — |
| `VazioFiltro` | Card branco com ícone do esporte: "Nenhum grupo de [esporte] ainda." + "Criar o primeiro grupo de [esporte]" (primário) + "Ver grupos de outros esportes" | `vazio` |
| `Lancamento` | Card com foto: "Ainda não há nenhum grupo. O primeiro pode ser o seu." + primário | `lancamento` |
| `SoSeus` | "Além dos seus, ainda não há outros grupos de [esporte]." + "Ver grupos de outros esportes" | `soSeus` |
| `VazioComFiltros` | "Nenhum grupo com esses filtros. Tente afrouxar um deles, ou crie o primeiro." | `filtros` |
| Carregando / Erro | Skeleton; "Não conseguimos carregar os grupos agora…" + "Tentar de novo" | — |

## Comportamentos
- Cada filtro abre o seu próprio listbox. Tocar fora (numa camada transparente) ou Esc fecha, e o foco volta para o filtro.
- A mudança de filtro é anunciada em `aria-live`.
- Não há botão "Buscar": o filtro aplica na hora.

## Em 360 px
- Abaixo de 380 px os ícones dos filtros somem, para os três caberem.
