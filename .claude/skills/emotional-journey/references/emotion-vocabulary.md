# Vocabulário emocional e escala de intensidade

Use **apenas** estes termos no campo "Emoção", sempre com o motivo: `Termo: motivo`. Um vocabulário fechado torna os mapas comparáveis entre personas e versões, e impede emoções genéricas. Se nenhum termo servir, use o mais próximo e explique no motivo. Não crie termos novos.

## Escala de intensidade

| Nota | Significado | Exemplo |
|---|---|---|
| +3 | Conquista memorável, *aha*. Candidato a pico positivo | Vê pela primeira vez o resultado que motivou o cadastro |
| +2 | Claramente positivo, reforça a confiança | Ação concluída com confirmação clara e próximo passo |
| +1 | Leve satisfação ou fluidez | Passo rápido, sem dúvida |
| 0 | Neutro, rotina. É o esperado na maior parte do fluxo | Navegar até uma seção conhecida |
| −1 | Incômodo leve, tolerável | Um campo a mais do que parecia necessário |
| −2 | Frustração ou ansiedade que pode causar desistência momentânea | Espera sem progresso; erro sem explicação |
| −3 | Quebra de confiança, perda ou abandono provável | Perde trabalho ou dinheiro; fica sem saída |

Na dúvida entre duas notas, escolha a **menos extrema** e marque a confiança como `I` ou `A`. Curvas exageradas geram prioridades erradas.

## Termos por quadrante (valência × ativação)

### Positivo, alta ativação

Pede para ser **reconhecido e celebrado**, sem exagero.

| Termo | Gatilhos típicos | Causas comuns |
|---|---|---|
| Encantado | Supera a expectativa; algo foi feito por ele | `VALUE` |
| Realizado | Concluiu algo que importava; progresso visível | `VALUE` |
| Orgulhoso | Resultado exposto a outros; reconhecimento | `VALUE` + `EXPO` |
| Curioso | Descobre uma possibilidade relevante | `VALUE` |
| Motivado | Vê um caminho claro e finito até o objetivo | `VALUE` + `CTRL` |

### Positivo, baixa ativação

Pede para ser **mantido**: é o estado ideal da maior parte do uso.

| Termo | Gatilhos típicos | Causas comuns |
|---|---|---|
| Confiante | Sabe o que fazer e o que vai acontecer | `CTRL` |
| No controle | Pode prever, desfazer, pausar e retomar | `CTRL` |
| Tranquilo | Sabe que nada se perde; recebe aviso do que importa | `CTRL` |
| Aliviado | Um risco ou espera terminou bem | `VALUE` após `RISK` ou `WAIT` |
| Satisfeito | Tarefa concluída como esperado | `VALUE` |

### Negativo, alta ativação

Pede **resolução imediata**: feedback, recuperação, saída.

| Termo | Gatilhos típicos | Causas comuns |
|---|---|---|
| Ansioso | Não sabe se funcionou; resultado incerto | `EVAL`, `WAIT`, `ANX` |
| Receoso de perder | Ação irreversível; dinheiro; dados sem backup | `RISK` |
| Frustrado | Barrado ou falha repetida; esforço desperdiçado | `EXEC`, `BLOCK` |
| Irritado | Bloqueio que parece arbitrário; retrabalho | `BLOCK`, `LOAD` |
| Impaciente | Espera sem previsão | `WAIT` |
| Sobrecarregado | Muitas decisões ou informação de uma vez | `LOAD` |
| Envergonhado | Erro exposto a terceiros; mensagem que culpa | `EXPO`, `EVAL` |

### Negativo, baixa ativação

Pede **orientação e reengajamento**: pistas, próximo passo, valor visível.

| Termo | Gatilhos típicos | Causas comuns |
|---|---|---|
| Confuso | Não entende o estado ou o significado | `EVAL`, `LOAD` |
| Perdido | Não sabe onde está nem para onde ir | `EXEC` |
| Inseguro | Não sabe se está fazendo certo | `EXEC`, `ANX` |
| Desconfiado | Promessa não cumprida; comportamento inconsistente | `EVAL`, `RISK` |
| Desmotivado | Não vê valor ou progresso; caminho longo | `VALUE` ausente, `WAIT` |
| Resignado | Aceita um contorno ruim por falta de opção | `EXEC`, `BLOCK` |

### Neutro

| Termo | Uso |
|---|---|
| Neutro | Rotina sem atrito. Intensidade 0. Não é um problema, e a maior parte do fluxo deveria estar aqui |

## Da emoção à resposta de design

| Quadrante atual | Resposta típica | Camadas |
|---|---|---|
| Negativo, alta ativação | Reconhecer na hora, explicar, oferecer saída ou recuperação, preservar o trabalho | `STATE`, `COPY`, `BACKEND` |
| Negativo, baixa ativação | Orientar: onde estou, próximo passo, exemplo, valor visível | `STRUCT`, `FLOW`, `COPY` |
| Positivo, baixa ativação | Manter: consistência, previsibilidade, não interromper | `STRUCT`, `STATE` |
| Positivo, alta ativação | Reconhecer a conquista, dar o próximo passo natural. Bom lugar para um **fim** | `STATE`, `FLOW` |
