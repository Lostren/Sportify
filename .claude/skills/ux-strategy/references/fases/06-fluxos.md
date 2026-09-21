# Fase 06 · Fluxos de tarefa

**Depende de:** 00, 03, 05 (04 ajuda).
**Grava:** `docs/ux/data/06-fluxos.json`.

## Objetivo

Detalhar o caminho de cada tarefa-chave, passo a passo, com as decisões, os ramos de erro e de recuperação. A jornada (fase 03) é a visão de cima; o fluxo é o chão.

## Método

1. **Tarefas.** Uma por ação importante do inventário, mais as que as jornadas mostraram como críticas. Tipicamente de 4 a 8 fluxos.
2. **Fluxo atual primeiro.** Para cada tarefa: gatilho, passos (`screen`, `action`, `decision`, `system`, `end`) e para onde cada passo leva, **com a condição** (`next[].condition`). Use os estados e redirecionamentos do inventário para os ramos: erro de validação, sessão expirada, falha do servidor, link expirado.
3. **Problemas** (`issues`): beco sem saída, perda de contexto (voltar ao início depois de um erro, perder o que foi digitado), ramo sem mensagem, loop, passo que não entrega nada.
4. **Fluxo proposto** (`proposed`), só quando a mudança for clara, alinhado com a arquitetura recomendada (fase 05) e com as implicações de fluxo da fase 04. Justifique cada mudança.

## Achados típicos desta fase

- Erro que faz a pessoa perder o que já fez.
- Fim de fluxo sem confirmação ou sem próximo passo.
- Desvio de autenticação que não devolve a pessoa ao que ela queria fazer.
- Decisão que o sistema poderia tomar e empurra para a pessoa.

## Formato de `data`

```json
{
  "flows": [
    {
      "id": "F01", "name": "Fazer o quiz pela primeira vez", "profile": "P1", "trigger": "Clica em Fazer o quiz",
      "steps": [
        { "id": "1", "type": "screen", "label": "Landing", "screen": "S01", "next": [{ "to": "2", "condition": "" }] },
        { "id": "2", "type": "decision", "label": "Tem sessão?", "next": [{ "to": "3", "condition": "não" }, { "to": "5", "condition": "sim" }] }
      ],
      "issues": [{ "step": "2", "text": "…", "evidence": ["E0xx"] }],
      "proposed": null
    }
  ]
}
```
