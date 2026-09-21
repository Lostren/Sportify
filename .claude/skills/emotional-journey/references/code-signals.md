# Sinais emocionais no código

Catálogo de padrões de código que costumam gerar emoção no usuário. Para cada sinal: onde procurar, o que o usuário vive, a emoção provável e a pergunta de design que ele levanta.

**Como usar:**
1. Parta do cenário. Liste rotas, handlers, serviços, modelos e jobs que ele toca, e só então procure os sinais **nesses arquivos**.
2. Os padrões de busca abaixo são pontos de partida. Adapte ao stack real (confira `package.json`, `pyproject.toml`, `Gemfile`, `go.mod` e o `CLAUDE.md`).
3. Registre cada achado como `E##` com `arquivo:linha`, uma frase sobre o que o usuário vive e se é **visível** ou **bastidor**. Não cole blocos de código no artefato.
4. **A ausência também é evidência.** Um job sem endpoint de status, um delete sem soft delete ou um erro sem mensagem amigável contam.

---

## 1. Erros e exceções que chegam ao usuário

- **Onde:** `throw new`, `raise`, `HTTPException`, `abort(`, `res.status(4|5..)`, `ctx.throw`, classes de erro customizadas, filtros e handlers globais de exceção, arquivos de i18n com chaves `error.*`.
- **O usuário vive:** a ação falha. Pode ou não entender o motivo.
- **Emoção provável:** frustrado, confuso; se a mensagem sugere culpa, envergonhado. Causa `EVAL`, às vezes `EXEC`.
- **Pergunta:** a mensagem diz o que aconteceu e o que fazer? Os dados que ele digitou são preservados? Erros do sistema são assumidos pelo sistema?

## 2. Validações e restrições

- **Onde:** schemas (`zod`, `yup`, `joi`, `class-validator`, `pydantic`, validações de model), constraints do banco (`unique`, `not null`, `check`, FKs), regex de senha e formato.
- **O usuário vive:** preenche, envia e é barrado. Regras de unicidade só aparecem no envio.
- **Emoção provável:** frustrado, impaciente. Causa `EXEC` ou `LOAD`.
- **Pergunta:** a regra pode ser mostrada antes (inline, no rótulo)? Quantos campos são obrigatórios e quantos poderiam ser adiados?

## 3. Processamento assíncrono e jobs

- **Onde:** filas e workers (`bull`, `bullmq`, `celery`, `sidekiq`, `rq`, `sqs`, `pub/sub`), `cron`, `setTimeout` e `schedule`, webhooks recebidos, colunas `status` com `pending`, `processing`, `queued`, `failed`.
- **O usuário vive:** dispara algo e o resultado vem depois. Frequentemente sem ver o progresso.
- **Emoção provável:** ansioso, impaciente, desconfiado ("será que funcionou?"). Causa `WAIT` + `EVAL`. É o sinal mais forte da **linha de visibilidade**.
- **Pergunta:** há endpoint ou evento de status? Ele pode sair e ser avisado ao concluir? O que ele vê se o job falhar? Existe retry?

## 4. Latência previsível

- **Onde:** chamadas a APIs externas (`fetch`, `axios`, `requests`, `httpx`, SDKs de terceiros), chamadas a LLM, uploads, geração de relatório ou export, consultas pesadas, timeouts configurados.
- **O usuário vive:** espera. Calibre pela faixa de tempo: menos de 1 s, 1 a 10 s, mais de 10 s.
- **Emoção provável:** impaciente e, acima de 10 s, desmotivado ou com vontade de desistir. Causa `WAIT`.
- **Pergunta:** a interface reconhece a ação na hora? Há progresso real? Dá para cancelar ou continuar em segundo plano?

## 5. Estados vazios e primeiro uso

- **Onde:** endpoints de listagem e dashboards que dependem de dados do próprio usuário, flags como `onboarded`, `setup_completed_at`, `first_*`, seeds e dados de exemplo, contagens que começam em zero.
- **O usuário vive:** chega e não há nada, ou precisa configurar antes de ver valor.
- **Emoção provável:** perdido, inseguro, desmotivado. Causa `EXEC` + `ANX`. Momento de verdade: **primeiro valor**.
- **Pergunta:** quantos passos separam o cadastro do primeiro valor? O vazio explica o que vai aparecer ali e qual é a primeira ação?

## 6. Ações irreversíveis e de alto risco

- **Onde:** rotas `DELETE`, hard delete (sem `deleted_at` ou `is_deleted`), cancelamentos, cobranças (`stripe`, `charge`, `payment_intent`), envio de e-mails ou mensagens a terceiros, publicar, sobrescrever dados, importações em massa.
- **O usuário vive:** executa algo que não tem volta, às vezes sem perceber.
- **Emoção provável:** receoso de perder; se der errado, frustração intensa e desconfiança (−3). Causa `RISK`.
- **Pergunta:** existe undo, prévia ou confirmação proporcional ao risco? Um soft delete no backend permitiria desfazer, que é melhor que perguntar "tem certeza?".

## 7. Bloqueios: permissão, plano, limite, verificação

- **Onde:** checagens de autorização (`403`, `can?`, `authorize`, policies, `roles`, guards e middlewares), cotas e limites de plano, feature flags, paywall, `429` e rate limit, "e-mail não verificado".
- **O usuário vive:** quer fazer algo e é barrado.
- **Emoção provável:** frustrado, irritado; em contexto de equipe, envergonhado ou exposto. Causa `BLOCK`.
- **Pergunta:** ele sabe *por que* foi barrado e *como* destravar? Ações que ele não pode executar deveriam nem aparecer, ou aparecer com explicação? (A matriz de CTAs do OOUX ajuda a decidir.)

## 8. Autenticação e sessão

- **Onde:** cadastro (campos exigidos), verificação de e-mail, regras de senha, 2FA, recuperação de senha, **expiração de sessão e token** (TTL), logout forçado.
- **O usuário vive:** atrito na entrada, ou perda de trabalho quando a sessão expira no meio de uma tarefa.
- **Emoção provável:** impaciente na entrada; frustração intensa ao perder trabalho. Causa `LOAD`, `RISK`.
- **Pergunta:** o que acontece com um formulário em andamento quando a sessão expira? O cadastro pede só o necessário?

## 9. Dinheiro e compromisso

- **Onde:** billing, trial com data de fim, upgrade e downgrade, faturas, cobrança recorrente, reembolso.
- **O usuário vive:** decide gastar ou perde acesso.
- **Emoção provável:** ansioso, desconfiado. Causa `RISK` + `ANX`. Momento de verdade: **primeiro compromisso**.
- **Pergunta:** ele sabe quanto, quando e como cancelar? Recebe aviso antes do fim do trial?

## 10. Máquinas de estado das entidades

- **Onde:** colunas `status` ou `state` com enum, transições em serviços, bibliotecas de state machine, timestamps de estado (`approved_at`, `sent_at`).
- **O usuário vive:** os objetos dele mudam de estado, às vezes por ação de outra pessoa ou do sistema.
- **Emoção provável:** confuso, ansioso, sem controle quando o estado não é explicado. Causa `EVAL`.
- **Pergunta:** cada estado tem representação e próximo passo claros? Há estados em que ele não pode agir? Ele é avisado quando muda?

## 11. Comunicação do bastidor para a frente

- **Onde:** templates de e-mail, notificações, websockets e SSE, push, webhooks enviados, logs de atividade.
- **O usuário vive:** é informado, ou não, sobre o que aconteceu enquanto estava fora.
- **Emoção provável:** tranquilo e confiante quando existe (positivo, `CTRL`); ansioso quando falta.
- **Pergunta:** os eventos que importam para ele têm aviso? Os e-mails levam de volta ao ponto certo do produto?

## 12. Colaboração e exposição social

- **Onde:** convites, compartilhamento, links públicos, comentários, menções, perfis públicos, papéis na equipe.
- **O usuário vive:** a ação dele fica visível para outras pessoas.
- **Emoção provável:** inseguro ou receoso antes de expor; orgulhoso quando dá certo. Causa `EXPO`.
- **Pergunta:** ele vê o que os outros verão antes de publicar? Pode editar ou retirar depois?

## 13. Proteção do trabalho

- **Onde:** autosave, rascunhos, versionamento, histórico, soft delete, lixeira, undo.
- **O usuário vive:** a tranquilidade de que nada se perde.
- **Emoção provável:** confiante, no controle (positivo, `CTRL`). A **ausência** em fluxos longos é `RISK`.
- **Pergunta:** fluxos longos salvam o progresso? Ele pode retomar de onde parou?

## 14. Densidade e complexidade de dados

- **Onde:** modelos com muitos campos obrigatórios, formulários de criação grandes, relatórios, cálculos, configurações avançadas, enums longos exibidos ao usuário.
- **O usuário vive:** muitas decisões ou muita informação de uma vez.
- **Emoção provável:** sobrecarregado, confuso. Causa `LOAD`.
- **Pergunta:** o que pode ter valor padrão, ser adiado ou revelado aos poucos? O sistema pode calcular ou resumir por ele?

## 15. Filtros de visibilidade e escopo de consulta

- **Onde:** cláusulas `where` e scopes por flag, tenant, `published`, `visible`, `demo`, `archived`, `owner_id`; políticas de row-level security; filtros padrão em listagens e feeds.
- **O usuário vive:** acredita que algo está visível (para ele ou para os outros) quando não está, ou procura algo que foi filtrado sem aviso.
- **Emoção provável:** confuso, desconfiado; envergonhado se achou que publicou. Causa `EVAL`, `EXPO`. Costuma ser invisível numa leitura superficial e virar um pico negativo.
- **Pergunta:** o que o usuário vê bate com o que ele acha que os outros veem? Filtros padrão são explicados na interface?

## 16. Identificadores derivados e mutáveis

- **Onde:** slugs gerados a partir do título ou nome, URLs montadas com campos editáveis, códigos derivados de dados que o usuário pode alterar, renomeações sem redirecionamento.
- **O usuário vive:** edita algo e, sem saber, quebra links que já compartilhou ou salvou.
- **Emoção provável:** nenhuma na hora; frustração ou vergonha depois. É o caso típico de **risco latente**. Causa `RISK`, `EXPO`.
- **Pergunta:** o identificador público é estável? Existe redirecionamento do antigo para o novo? O usuário é avisado ao editar?

## 17. Formato das respostas de erro

- **Onde:** middleware e handler global de erros, serializers de erro, respostas `404`/`500` padrão do framework, stack traces ou mensagens internas devolvidas ao cliente, corpo vazio (`{}`).
- **O usuário vive:** recebe uma mensagem técnica, crua ou nenhuma. O frontend não tem o que mostrar.
- **Emoção provável:** confuso, desconfiado. Causa `EVAL`.
- **Pergunta:** o backend devolve um formato de erro consistente, com código legível por máquina e mensagem segura? Sem isso, nenhuma implicação `COPY` é possível: vira implicação `BACKEND`.

---

## Lendo com a lente da linha de visibilidade

Para cada passo de bastidor do cenário, responda:

1. O usuário **sabe** que isso está acontecendo?
2. Leva **mais de 1 s** ou pode **falhar**?
3. Muda o estado de algo que **pertence a ele**?

Se (2) ou (3) for sim e (1) for não, há um candidato a `EVAL` ou `WAIT` e, provavelmente, a uma implicação da camada `BACKEND` (expor status, emitir evento, notificar).

## Buscas iniciais sugeridas (ripgrep)

Ajuste os caminhos ao escopo do cenário:

```bash
rg -n "status.*(pending|processing|queued|failed)" <paths>      # máquinas de estado e jobs
rg -n "(Queue|Worker|@job|celery|sidekiq|bullmq|enqueue)" <paths>  # assíncrono
rg -n "(throw new|raise |HTTPException|abort\()" <paths>           # erros
rg -n "(\.delete\(|DELETE|destroy|hard_delete|deleted_at)" <paths> # irreversível e soft delete
rg -n "(403|Forbidden|authorize|can\?|policy|role|quota|limit)" <paths> # bloqueios
rg -n "(timeout|expires|ttl|refresh_token)" <paths>                # sessão e latência
rg -n "(sendMail|send_email|notify|webhook|websocket|sse)" <paths> # comunicação
rg -n "(draft|autosave|version|undo|trash)" <paths>                # proteção do trabalho
rg -n "where.*(published|visible|demo|tenant|archived|owner)" <paths> # filtros de visibilidade
rg -n "(slug|slugify|permalink)" <paths>                           # identificadores mutáveis
```

Rode só as buscas das categorias que se aplicam ao produto.
