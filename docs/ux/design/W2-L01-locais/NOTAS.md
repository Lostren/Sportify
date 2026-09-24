# Onde praticar / Locais (W2-L01): notas

## Componentes e props
| Componente | O que é | Variações |
|---|---|---|
| `TopoLocais` | "Onde praticar [esporte]" + "Locais reais na Grande Vitória" | `esporte` |
| `AbasPontoDePartida` | Controle segmentado com trilho escuro (`surface-inverse`): **"Perto de mim"** e **"Seu CEP"**. A aba ativa fica accent com texto `accent-ink` | `aba: "loc" \| "cep"`; "Perto de mim" mostra "Procurando…" com spinner enquanto busca |
| `FormCep` | Rótulo "Seu CEP", campo + botão "Buscar", nota de privacidade, erro em `danger` | `cepInvalido`, `cepFora`, `buscando` |
| `AvisoLocal` | Caixas cinza de aviso (localização negada, fora da área, cobertura incompleta) | por estado |
| `ResumoLocais` | "N locais até 5 km" + "A partir de [bairro], Vitória." ou "A partir da sua localização atual." | — |
| `MapaLocais` | Mapa de 320 px de altura com os pinos (verde = Público, azul = Estabelecimento, preto = Você), legenda e botão maximizar | abre o `MapaTelaCheia` |
| `CardLocal` | Mesmo layout dos cards da Comunidade: em cima, o tipo (ponto colorido + "Público"/"Estabelecimento") e a distância; no meio, o nome em 22 px; embaixo, o endereço e o horário ("a confirmar" quando falta) | — |
| `AmpliarRaio` | Botão contornado "Procurar até 15 km" | — |
| `SemLocais` | Foto do esporte + "Ainda não temos locais de [esporte] cadastrados na Grande Vitória." | `semLocais` |
| `ProximosPassos` | Linhas "Grupos de [esporte]" e "Conhecer [esporte]" | — |
| `MapaTelaCheia` | Diálogo: mapa em tela cheia, topo com voltar + "N locais até 5 km" + reduzir, e **carrossel** de cards embaixo | `mapa: "cheio"` |
| `LocaisCarregando` / `LocaisErro` | Skeleton; caixa escura "Não conseguimos buscar os locais agora…" + "Tentar de novo" | — |

## Comportamentos
- "Perto de mim" pede a localização. Se o CEP já estiver guardado, a aba "Seu CEP" abre selecionada.
- **Mapa em tela cheia:**
  - O carrossel tem scroll-snap. Os cards laterais ficam girados ±7° e reduzidos a 88%; o do centro mostra uma pílula branca com nome e distância.
  - Tocar num pino rola o carrossel até o card dele. Esc ou "reduzir" fecham o mapa.
  - O card ativo do carrossel é calculado pela posição da rolagem.
- O marcador "Você" é um elemento HTML sobre o mapa, não SVG esticado, para não virar elipse.
- O mapa do design é ilustrativo (SVG). Na implementação, use o mapa real do projeto.
- Os ângulos e escalas do carrossel vêm de cálculo: use a exceção de variável CSS.

## Em 360 px
- As abas e o campo de CEP cabem. O texto de aviso fica mais longo: é esperado.
