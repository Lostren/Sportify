# Frameworks usados pela skill

Cada seção traz o conceito em poucas linhas e **como ele entra no mapa**. O objetivo é aplicar, não ensinar a teoria inteira.

## 1. Journey map com camada emocional (Kalbach; NN/g)

- Um ator, um cenário com expectativas, fases, e em cada fase ações, pensamentos e emoções, fechando com oportunidades.
- Para produto existente, mapeie o **estado atual** (*current state*) antes de qualquer estado futuro.
- A curva emocional é uma linha única ao longo das fases: os vales são pontos de dor e os picos são momentos de satisfação.

**Na skill:** é o esqueleto. As fases vêm do `04-journey-map.md`, e cada fase é detalhada em momentos (passo 3). A diferença é que aqui cada ponto da curva tem causa, evidência e confiança.

## 2. Regra do pico-fim e negligência da duração (Kahneman)

- A avaliação retrospectiva de uma experiência é dominada pelo **momento mais intenso** e pelo **final**, não pela média.
- As pessoas julgam mal quanto tempo algo levou, mas julgam bem como se sentiram nos extremos.
- Um pico negativo inevitável (espera longa, falha) é compensado quando a **recuperação** vira o novo pico.

**Na skill:** passo 5. Marque pico e fim de cada fluxo e de cada sessão. Implicações sobre o fim têm prioridade alta, porque o esforço de design ali rende mais que no meio do fluxo.

## 3. Golfos de execução e avaliação; os sete estágios da ação (Norman)

- **Golfo de execução:** distância entre a intenção e a ação que o sistema exige. O usuário não sabe *como* fazer.
- **Golfo de avaliação:** distância entre o que o sistema fez e o que o usuário entende. O usuário não sabe *o que aconteceu*.
- Não existe "erro humano", só design que não previne nem ajuda a recuperar. Se o usuário se culpa, o design falhou.
- *Emotional Design*: há três níveis de resposta. O **visceral** (primeira impressão), o **comportamental** (uso, controle, eficácia) e o **reflexivo** (significado, autoimagem, memória).

**Na skill:** códigos `EXEC` e `EVAL`. Nesta etapa, o foco é o nível comportamental (dá para medir no código) e o reflexivo (fim, autoimagem, exposição social). O nível visceral fica para a etapa de UI.

## 4. Jobs to Be Done: dimensões e forças do progresso (Christensen; Moesta)

- Um trabalho tem três dimensões: **funcional** (a tarefa), **emocional** (como a pessoa quer se sentir ou evitar se sentir) e **social** (como quer ser vista).
- A troca de solução acontece quando **empurrão + atração > ansiedade + hábito**. A maioria dos produtos só investe em atração e ignora as forças contrárias.
- "Grande contratação" (decidir usar ou comprar) é diferente de "pequena contratação" (voltar a usar no dia a dia). A ansiedade da primeira é risco; a da segunda é esforço e curva de aprendizado.

**Na skill:** o *emotional job* define a **emoção-alvo** do escopo (passo 1) e das implicações (passo 6). Em cenários de adoção ou primeiro uso, mapeie as quatro forças. Implicações que reduzem ansiedade e hábito costumam render mais que as que aumentam atração.

## 5. Carga cognitiva (Sweller) e respostas do sistema (Doherty; Nielsen)

- A carga **intrínseca** é inerente à tarefa. A **extrínseca** é tudo o que a interface adiciona sem ajudar: decisões desnecessárias, informação para memorizar, cálculo mental, padrões desconhecidos.
- Limites de tempo de resposta: até 0,1 s parece instantâneo; até 1 s mantém o fluxo de pensamento; até 10 s mantém a atenção. Acima de 10 s, o usuário muda de contexto. Por volta de 400 ms, a espera começa a ser percebida (Doherty).

**Na skill:** códigos `LOAD` e `WAIT`. Use as faixas de tempo para calibrar a intensidade de esperas encontradas no código (chamadas externas, jobs, exports).

## 6. Service blueprint e linha de visibilidade (Shostack; NN/g)

- Separa o que o usuário vê (*frontstage*) do que acontece nos bastidores (*backstage*) e dos processos de suporte. A **linha de visibilidade** divide os dois.
- Trechos longos sem ponto de contato com o usuário significam que ele está esperando. A pergunta é se isso está sendo comunicado.
- Lacunas entre as raias mostram onde a interface promete algo que o bastidor não entrega.

**Na skill:** é a ponte com o código. O backend **é** o bastidor. Toda etapa de bastidor que demora, pode falhar ou muda o estado de algo que o usuário possui precisa de representação na frente, senão vira `EVAL` ou `WAIT`. Implicações da camada `BACKEND` nascem aqui.

## 7. Efeito Zeigarnik

- Tarefas interrompidas ficam ativas na memória. Progresso visível, com fim definido, motiva a conclusão.
- Incompletude **sem caminho de conclusão** gera ansiedade, não motivação. Mais de dois ou três ciclos abertos ao mesmo tempo sobrecarregam.

**Na skill:** use em cenários com fluxos longos, setup ou retorno após ausência. O requisito típico: salvar o estado automaticamente, mostrar onde o usuário parou e oferecer um caminho claro para terminar. Nunca use para culpa ou pressão.

## 8. Emoções como valência e ativação (modelo circumplexo, Russell)

- Emoções variam em **valência** (positiva ou negativa) e **ativação** (alta ou baixa). Ansioso e frustrado são negativos de alta ativação; confuso e desmotivado, negativos de baixa ativação.
- A distinção importa para o design: alta ativação negativa pede **resolver já** (feedback, recuperação); baixa ativação negativa pede **orientar e reengajar** (pistas, próximo passo, valor visível).

**Na skill:** o vocabulário controlado em `emotion-vocabulary.md` está organizado nesses quadrantes.

## 9. Empathy map (Dave Gray)

- Quatro quadrantes: Diz, Pensa, Faz e Sente. As contradições entre eles são o achado mais valioso (diz que está tudo bem, mas sente frustração; faz, mas duvida).
- Sem pesquisa, um mapa esparso é útil porque os quadrantes vazios viram o backlog de pesquisa.

**Na skill:** se houver empathy map, use o quadrante **Sente** e as contradições como evidência `I`. Os quadrantes vazios reforçam o backlog de validação (passo 7).

---

## Créditos e origem

A estrutura desta skill foi desenhada depois de ler as seguintes skills públicas. Nenhum trecho foi copiado literalmente; os conceitos pertencem aos autores citados acima.

| Skill | Repositório | Licença | O que inspirou |
|---|---|---|---|
| `journey-map`, `empathy-map`, `jobs-to-be-done` | Owl-Listener/designer-skills | MIT | Estrutura por estágio, momentos de verdade, priorização por impacto × viabilidade |
| `peak-end-rule`, `zeigarnik-effect`, `doherty-threshold`, `interfaces-that-feel` | Owl-Listener/designer-skills | MIT | Picos, fins, recuperação, emoção por estado da interface |
| `service-blueprint`, `error-handling-ux`, `loading-states`, `onboarding-design` | Owl-Listener/designer-skills | MIT | Linha de visibilidade, catálogo de estados |
| `design-everyday-things`, `jobs-to-be-done` | wondelai/skills | MIT | Golfos, erro como falha de design, forças do progresso |
| `journey-mapping`, `empathy-mapping`, `cognitive-load-conversion` | tommyjepsen/awesome-ux-skills | sem licença declarada | Componentes NN/g, contradições do empathy map, carga extrínseca |
| `customer-journey-map`, `proto-persona` | deanpeters/Product-Manager-Skills | CC BY-NC-SA 4.0 | Ideia geral de emoções específicas e suposições marcadas (só o conceito) |

**O que esta skill acrescenta e nenhuma das anteriores faz:** ancorar emoções em evidências do código, atribuir nível de confiança a cada ponto, classificar causas, ligar tudo à linha de visibilidade do backend e entregar implicações roteadas para as etapas de fluxo e estrutura de telas.
