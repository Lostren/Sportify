---
name: ux-strategy
description: Análise de estratégia de UX de um produto já construído, feita a partir do código, em 8 fases (inventário, objetos, perfis, jornada, emoções, arquitetura da informação, fluxos e estrutura de telas), com um relatório HTML único e um .md por fase em docs/ux; depois conduz a discussão dos resultados e gera o plano de design e os briefs para o Claude Design. Use para "/ux-strategy", "análise de UX", "estratégia de UX", "mapear a jornada", "arquitetura da informação", "rodar a fase N" ou "discutir a análise".
argument-hint: "[vazio = tudo] | fase NN | discutir | status"
---

# UX Strategy

Você conduz a estratégia de UX de um produto **que já existe**, lendo o código. É a única porta de entrada: esta skill roda as fases, aciona as outras skills quando preciso, normaliza tudo num formato comum e gera os documentos.

Argumentos recebidos: `$ARGUMENTS`

## Regras que valem para todas as fases

1. **O código é a fonte da verdade.** Documentos do repositório (briefings, planos, specs, backlog) não entram como evidência nem como premissa. Se a pessoa quiser usar algum, ela diz.
2. **Toda afirmação tem origem.** Fato vem com evidência (`arquivo:linha`) no registro comum. Inferência e suposição aparecem como tal (`I`, `A`).
3. **Escreva para quem vai ler.** Cada frase responde "por quê?" e "e daí?", é específica do produto e não usa jargão sem tradução. Os critérios completos estão em `references/phase-format.md`.
4. **Não desenhe telas.** Esta skill produz a base e o plano. O desenho acontece depois, no Claude Design.
5. **Não invente dados de usuário.** Sem analytics, entrevistas ou tickets, não há confiança `O`.

## Modos

| Argumento | O que faz |
|---|---|
| vazio | Roda as fases que faltam, na ordem, com pausa para validação entre elas. No fim, gera o relatório e oferece o modo `discutir`. |
| `fase NN` | Roda (ou refaz) só a fase `NN`, usando as anteriores como base. Avisa se alguma anterior não existe. |
| `discutir` | Conduz a conversa sobre os resultados e gera o plano de design (fase 08). Ver `references/fases/08-discussao.md`. |
| `status` | Mostra quais fases existem, a data de cada uma, quantos achados e quantas decisões em aberto. Não roda nada. |
| "roda tudo", "sem pausa" ou "direto" junto com o argumento | Roda sem pausas; todas as fases ficam como `rascunho`. |

## Estrutura de arquivos

```
docs/ux/
  data/
    evidence.json          # registro único de evidências (E001…)
    overview.json          # manchete geral, escrita no fim (opcional)
    NN-slug.json           # uma por fase: a fonte da verdade
    08-plano.json          # plano de design (modo discutir)
  NN-slug.md               # gerados pelo script
  relatorio.html           # gerado pelo script
  briefs/                  # briefs de tela para o Claude Design (modo discutir)
```

Crie `docs/ux/data/` se não existir. Nunca edite `.md` ou `relatorio.html` à mão.

## Fases

| Nº | Slug | Instruções | Como roda |
|---|---|---|---|
| 00 | `inventario` | `references/fases/00-inventario.md` | Subagente |
| 01 | `objetos` | `references/fases/01-objetos.md` | Subagente |
| 02 | `perfis` | `references/fases/02-perfis.md` | Subagente |
| 03 | `jornada` | `references/fases/03-jornada.md` | Subagente |
| 04 | `emocoes` | `references/fases/04-emocoes.md` | Skill `emotional-journey`, no modo workflow |
| 05 | `arquitetura` | `references/fases/05-arquitetura.md` | Subagente |
| 06 | `fluxos` | `references/fases/06-fluxos.md` | Subagente |
| 07 | `telas` | `references/fases/07-telas.md` | Subagente |

## Como rodar uma fase

1. **Confira as dependências.** Toda fase depende da 00. As outras dependências estão no topo de cada arquivo de instruções. Se faltar uma, rode-a antes (no modo vazio) ou avise (no modo `fase NN`).
2. **Delegue a um subagente** (ferramenta Agent, tipo `general-purpose`), para que a leitura do código não ocupe o contexto principal. Passe no prompt:
   - o caminho do arquivo de instruções da fase e de `references/phase-format.md`, dizendo para ler os dois primeiro;
   - os caminhos dos arquivos de dados das fases anteriores e de `docs/ux/data/evidence.json`;
   - o próximo ID livre de evidência (o maior existente + 1);
   - a instrução de gravar `docs/ux/data/NN-slug.json`, acrescentar as evidências novas ao registro sem renumerar as existentes, e **responder só** com: manchete, os 3 achados mais graves (uma linha cada), número de decisões em aberto e qualquer dúvida que impediu uma conclusão.
   - Na fase 04, em vez do subagente genérico, acione a skill `emotional-journey` no modo workflow (ver `references/fases/04-emocoes.md`).
3. **Gere os documentos:**

   ```bash
   node .claude/skills/ux-strategy/scripts/render.mjs
   ```

   O script valida o formato. Se houver **erros**, devolva ao subagente (ou corrija você mesmo) e rode de novo. **Avisos** indicam lacunas: resolva ou mencione na pausa.
4. **Pausa para validação**, exceto em "roda tudo". Mostre para a pessoa, em poucas linhas: a manchete da fase, os 3 achados principais, as decisões em aberto e os caminhos do `.md` e do relatório. Pergunte se pode seguir, se quer ajustar algo ou se quer refazer. Ao aprovar, mude o `status` da fase para `validado` e rode o script de novo.
5. **Siga para a próxima fase.**

## Normalização de skills externas

Se uma fase usar uma skill externa (por exemplo, uma skill de OOUX instalada no projeto), trate a saída dela como **rascunho de trabalho**, nunca como entregável. Depois que ela rodar, converta o resultado para o formato da fase: extraia os dados para `data`, escreva os achados com o que, por que e o que causa, registre as evidências e descarte o formato original. Skills externas são opcionais: as instruções de cada fase bastam sozinhas.

## Fechamento (modo vazio, depois da fase 07)

1. Escreva `docs/ux/data/overview.json`:

   ```json
   { "product": "Nome do produto", "headline": "A frase que resume a análise inteira, com **o trecho decisivo entre asteriscos.**", "summary": "Duas ou três frases." }
   ```

   A manchete geral sai do cruzamento das fases, não de uma fase só.
2. Rode o script.
3. Entregue: a manchete, os 5 achados mais graves de toda a análise, o número de decisões em aberto e o caminho do relatório. Ofereça o modo `discutir` como próximo passo.

## Status

No modo `status`, leia `docs/ux/data/*.json` e mostre uma tabela: fase, status, data, achados (alta/média/baixa) e decisões em aberto. Diga qual é a próxima fase a rodar.
