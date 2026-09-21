# Fase 07 · Estrutura de telas

**Depende de:** 00 a 06.
**Grava:** `docs/ux/data/07-telas.json`.

## Objetivo

Para cada tela (as da arquitetura recomendada), definir **o que ela precisa comunicar e em que ordem**: objetivo, ação principal, hierarquia de conteúdo, estados que precisa cobrir e a emoção-alvo. É o insumo direto do plano de design. Não é wireframe: é a espinha do conteúdo.

## Método

1. **Quais telas.** As da árvore recomendada (fase 05). Telas novas entram marcadas como `new`.
2. **Objetivo e ação principal.** Uma frase e uma ação. Se a tela tiver duas ações principais, isso é achado.
3. **Hierarquia atual** (`current`): os blocos do inventário, na ordem em que aparecem hoje.
4. **Hierarquia recomendada** (`recommended`): os blocos na ordem que a pessoa precisa, com o **porquê** de cada posição, citando achados das fases anteriores (a implicação da fase 04, a jornada da 03, o rótulo da 05). Diga o que sobe, o que desce, o que sai e o que entra.
5. **Estados obrigatórios**: carregando, vazio, erro do usuário, erro do sistema, sucesso, parcial, sem permissão, com a mensagem ou comportamento esperado. Parta da matriz de estados da fase 04 e dos estados do inventário.
6. **Emoção-alvo**: o que a pessoa deve sentir ao sair da tela (vocabulário da fase 04).

## Achados típicos desta fase

- Tela com mais de uma ação principal competindo.
- O que a pessoa veio buscar aparece depois de blocos secundários.
- Informação que explica o produto no lugar errado (antes de a pessoa precisar dela, ou depois).
- Estado obrigatório sem tratamento.

## Formato de `data`

```json
{
  "screens": [
    {
      "id": "S08", "route": "/resultado", "new": false,
      "goal": "…", "primaryAction": "…", "emotionalTarget": "Confiante",
      "current": ["…"],
      "recommended": [{ "order": 1, "block": "…", "content": "…", "why": "EMO-02" }],
      "states": [{ "kind": "vazio", "expected": "…" }],
      "findings": ["INV-02", "EMO-03"]
    }
  ]
}
```
