# Fase 00 · Inventário do produto

**Depende de:** nada. É a base de fatos de todas as outras fases.
**Grava:** `docs/ux/data/00-inventario.json` e cria `docs/ux/data/evidence.json`.

## Objetivo

Descrever o produto **como o código o faz hoje**: que telas existem, quem pode acessar cada uma, o que cada uma mostra, o que se pode fazer nela, para onde leva, e o que acontece quando dá certo e quando dá errado. Nada de opinião ainda: os achados desta fase são lacunas factuais.

## Método

1. **Descubra o stack e o roteamento.** Leia `package.json` e a estrutura de pastas. Identifique onde ficam as rotas (App Router, Pages Router, React Router, rotas de backend que renderizam tela etc.).
2. **Liste todas as rotas** e dê um ID a cada uma (`S01`…), inclusive as que só redirecionam (zona `sistema`).
3. **Descubra as regras de acesso**: middleware, guards, layouts que exigem sessão, redirecionamentos por papel. Agrupe as rotas em zonas (pública, entrada, com sessão, admin, sistema, o que existir).
4. **Para cada tela**, registre:
   - `purpose`: para que serve, em uma frase, deduzido do que ela faz;
   - `content`: os blocos que aparecem, **na ordem em que aparecem**, com o texto real quando for curto;
   - `states`: variantes (logado/visitante), carregando, vazio, erros, avisos e sucesso, com a **mensagem real** que a pessoa vê. Procure em componentes de formulário, actions, handlers de erro e arquivos de mensagens;
   - `actions`: as ações de escrita disparadas dali;
   - `links`: para quais telas ela leva (links, botões, redirects de sucesso).
5. **Liste as molduras de navegação** (layouts, cabeçalhos, menus, rodapés) e em quais telas cada uma aparece.
6. **Liste as ações** (`A01`…): server actions, endpoints chamados pela interface, mutações. Registre o que acontece no sucesso.
7. **Liste os redirecionamentos** automáticos, com a condição.
8. **Liste os dados** que o produto guarda ou exibe (tabelas, tipos de domínio, catálogos no código), com os campos visíveis. Anote colunas sem tela.
9. **Registre as ausências**: telas de erro, 404 e carregamento próprias; listagens de coleções que têm páginas de detalhe; confirmações depois de ações importantes. Ausência também é evidência.

## Achados típicos desta fase

- Conteúdo que existe mas não tem porta de entrada (detalhe sem listagem, rota sem link).
- Barreira antes do primeiro valor (cadastro, permissão, configuração obrigatória).
- Promessa sem entrega (metadados, textos ou botões que anunciam algo que não existe).
- Estado perdido (formulários ou fluxos longos sem persistência).
- Falhas sem tela própria ou sem caminho de volta.
- Fim de fluxo sem confirmação.
- Navegação inconsistente entre zonas.

De 4 a 8 achados. Severidade pelo efeito na experiência, não pela dificuldade de corrigir.

## Decisões em aberto

Só o que o código não resolve e muda o desenho: por exemplo, se uma barreira de entrada deve continuar existindo, ou se um conteúdo escondido deve ganhar navegação própria.

## Checagem

- [ ] Toda rota do roteador está em `screens`, inclusive as de sistema.
- [ ] Cada tela tem `states` com as mensagens reais, não parafraseadas.
- [ ] Toda evidência tem `arquivo:linha` que existe.
- [ ] Os `links` batem com os links e redirects do código.
