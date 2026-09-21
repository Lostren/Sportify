# Fase 02 · Perfis de uso

**Depende de:** 00, 01.
**Grava:** `docs/ux/data/02-perfis.json`.

## Objetivo

Definir quem usa o produto **a partir do que o código distingue**: estados de acesso, histórico, papéis e pontos de entrada. Não são personas de marketing. São perfis de uso, com o que é fato separado do que é hipótese.

## Método

1. **Como o código diferencia as pessoas.** Sessão ou não, papel, histórico vazio ou não, primeira vez, chegada por link de e-mail, chegada por página pública indexável. Cada distinção que muda o que a pessoa vê é candidata a perfil.
2. **Pontos de entrada.** Por onde cada perfil chega: landing, página pública vinda de busca, link compartilhado, e-mail.
3. **Objetivos.** O que o produto permite que cada perfil alcance (a partir das CTAs da fase 01).
4. **Jobs to be done.** Para cada perfil, o trabalho funcional ("descobrir um esporte que combine comigo"), emocional ("sentir que não estou perdendo tempo") e social, **quando houver base**. O funcional sai das funcionalidades; o emocional e o social quase sempre são hipóteses (`A`).
5. **Hipóteses.** Tudo o que não sai do código (idade, motivação, contexto de uso) vai em `hypotheses`, com a forma de validar.
6. Fique entre **3 e 5 perfis**. Mais que isso vira lista de estados.

## Achados típicos desta fase

- Um perfil importante que o produto trata igual a outro (por exemplo, quem volta sem histórico e quem nunca veio).
- Ponto de entrada que leva a um beco (página pública sem caminho claro para o próximo passo).
- Perfil que o código prevê e a interface ignora.

De 3 a 6 achados.

## Formato de `data`

```json
{
  "profiles": [
    {
      "id": "P1", "name": "Visitante curioso",
      "howIdentified": "Sem sessão; chega pela landing",
      "entryPoints": ["S01", "S12"],
      "goals": ["Entender o que o produto oferece antes de se cadastrar"],
      "jobs": [{ "functional": "…", "emotional": "…", "social": "", "confidence": "A" }],
      "hypotheses": [{ "text": "…", "validate": "…" }],
      "evidence": ["E0xx"]
    }
  ]
}
```
