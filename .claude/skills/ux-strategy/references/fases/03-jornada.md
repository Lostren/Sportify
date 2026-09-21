# Fase 03 · Jornada atual

**Depende de:** 00, 01, 02.
**Grava:** `docs/ux/data/03-jornada.json`.

## Objetivo

Mostrar como cada perfil atravessa o produto **hoje** (current state), fase a fase: o que faz, em que tela, o que provavelmente pensa e onde trava. É a base do mapa de emoções (fase 04).

## Método

1. **Um cenário por perfil**, com início e fim claros. Priorize: primeiro uso até o primeiro valor, tarefa recorrente, recuperação de falha, retorno depois de ausência.
2. **Fases** (de 3 a 6 por jornada): agrupamentos que a pessoa reconheceria ("chegar", "decidir se vale a pena", "responder", "ver o resultado", "voltar").
3. **Passos reais.** Cada passo aponta para uma tela (`S..`) ou ação (`A..`) do inventário, incluindo redirecionamentos e estados de erro que o caminho atravessa. Nada de passo que o produto não tem.
4. **Pensamento** (hipotético, na voz da pessoa) e **dor**, quando houver. Dor só com base: um estado do inventário, uma lacuna da fase 01, uma ausência.
5. **Oportunidades** por fase, curtas. As implicações de design detalhadas ficam para as fases 04 e 07.

## Achados típicos desta fase

- A jornada exige passos que não entregam valor antes do primeiro valor.
- O fim da jornada não leva a lugar nenhum (sem próximo passo).
- Um perfil precisa sair do produto para completar a jornada.
- A jornada de retorno não reconhece quem voltou.

De 3 a 6 achados.

## Formato de `data`

```json
{
  "journeys": [
    {
      "profile": "P1", "scenario": "…", "start": "…", "end": "…",
      "stages": [
        {
          "name": "Chegar",
          "steps": [{ "screen": "S01", "action": "", "does": "…", "thought": "…", "pain": "", "evidence": ["E0xx"] }],
          "opportunities": ["…"]
        }
      ]
    }
  ]
}
```
