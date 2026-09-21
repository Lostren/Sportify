# Fase 01 · Modelo de objetos (OOUX / ORCA)

**Depende de:** 00.
**Grava:** `docs/ux/data/01-objetos.json`.

## Objetivo

Descobrir as "coisas" com que a pessoa lida no produto, como elas se relacionam e o que cada perfil pode fazer com cada uma. É o método ORCA de Sophia Prater: **O**bjetos, **R**elações, **C**hamadas para ação e **A**tributos. Desenhar a partir dos substantivos, antes dos verbos, evita telas organizadas pelo banco de dados em vez de pelo modelo mental de quem usa.

Se houver uma skill de OOUX instalada no projeto, pode usá-la como guia de trabalho; normalize o resultado para este formato (ver `SKILL.md`, "Normalização de skills externas").

## Método

1. **Candidatos a objeto.** Parta de `00-inventario.json` (`data.objects`, `data.screens`) e confirme no código: tabelas, tipos de domínio, catálogos e os substantivos que a interface usa. Para decidir se algo é objeto, responda: (a) a pessoa daria um nome a isso? (b) existem várias instâncias? (c) tem atributos que ela veria ou editaria? (d) ela faria algo com isso, além de olhar? Três "sim" bastam. Com dois, registre como objeto secundário e diga por quê no `description`. Descarte o que é só técnico (sessão, token, cache).
2. **Nome do objeto.** Use o nome que **a interface** usa. Se o código e a interface usam nomes diferentes (`submission` no banco, "tentativa" numa tela e "resultado" em outra), registre a divergência: é achado.
3. **Atributos.** Para cada objeto, liste os atributos, **em quais telas cada um aparece** (`shownIn`) e em quais é pedido à pessoa (`collectedIn`). Atributo sem tela e atributo pedido na entrada mas nunca exibido são sinais.
4. **Relações.** A partir de chaves estrangeiras, composição no domínio e aninhamento na interface: `tem`, `pertence a`, `gera`, `referencia`. Anote se a relação é **navegável** na interface (dá para ir de um objeto ao outro).
5. **Chamadas para ação (CTAs).** Para cada objeto e cada perfil de acesso (use as zonas do inventário: por exemplo, "Visitante" e "Pessoa com conta"; a fase 02 refina os perfis depois), liste o que se pode fazer: criar, ver, listar, editar, apagar, compartilhar, avaliar… Parta das ações do inventário e das permissões (RLS, guards, grants). Registre também **o que o código permite e a interface não oferece**, e o contrário.
6. **Telas.** Em quais telas cada objeto aparece como protagonista e em quais aparece aninhado.
7. **Lacunas** (`gaps`): objetos, atributos, relações ou ações que o código sugere e a interface não expõe.

## Achados típicos desta fase

- Objeto sem página própria, ou com página mas sem listagem.
- Relação que existe nos dados e não é navegável.
- Mesmo objeto com nomes diferentes em telas diferentes.
- Dados pedidos à pessoa sem uso visível (atributo coletado e nunca mostrado).
- CTA esperado ausente (por exemplo, apagar ou exportar o que é da pessoa).
- Objeto central tratado como detalhe na interface.

De 3 a 7 achados.

## Decisões em aberto

O que exige escolha de produto: por exemplo, se um objeto deve ganhar página e listagem próprias, ou qual nome adotar quando há divergência.

## Formato de `data`

```json
{
  "objects": [
    {
      "id": "O1", "name": "Esporte", "description": "…",
      "attributes": [{ "name": "nome", "shownIn": ["S08", "S12"], "collectedIn": [] }],
      "relations": [{ "to": "O3", "kind": "aparece em", "navigable": true, "note": "" }],
      "ctas": [{ "profile": "Visitante", "action": "Ver", "where": ["S12"], "exists": true }],
      "screens": { "main": ["S12"], "nested": ["S08", "S10"] },
      "codeNames": ["sports", "Sport"]
    }
  ],
  "gaps": [{ "kind": "atributo sem tela", "object": "O2", "detail": "…", "evidence": ["E0xx"] }]
}
```

`ctas[].exists: false` marca uma ação esperada que o produto não oferece.

## Checagem

- [ ] Todo objeto tem pelo menos uma tela ou está em `gaps`.
- [ ] Todo CTA existente aponta para a tela onde acontece.
- [ ] Divergências de nome estão registradas.
