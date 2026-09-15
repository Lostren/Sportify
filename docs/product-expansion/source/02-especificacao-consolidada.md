# Sportify — Especificação Consolidada de Propostas de Produto e Negócio

> **Transcrição** de `Sportify - Especificacao Consolidada das Propostas de Produto.pdf`
> (5 páginas). O PDF é a fonte; este arquivo existe para ser lido e citado sem a
> extração quebrar acentos e tabelas. Texto mantido como está. Nada foi acrescentado.
>
> Posição na linhagem: **2ª versão** (inferida pelo conteúdo — ver `../inventory.md` §1).

---

## 1. Sumário Executivo e Tese de Valor do Produto

O Sportify é uma plataforma desenhada para combater o abandono da prática esportiva na
Grande Vitória (Vitória, Vila Velha, Serra e Cariacica), atacando diretamente os três
atritos sequenciais que antecedem o treino:

1. **Identificação:** "Qual esporte combina comigo?" (supera o viés da musculação e
   corrida solitária).
2. **Acesso Hiperlocal:** "Onde praticar perto de casa?" (mapeia infraestrutura pública,
   praias, praças e arenas com clareza de custos).
3. **Acolhimento Social:** "Com quem praticar?" (conecta iniciantes a comunidades abertas
   e acolhedoras).

### Decisão de Produto: O Loop Pós-Quiz (Ação Imediata + Jornada de Hábitos)

Para mitigar o risco de o Sportify ser percebido como um quiz descartável de internet, a
tela de resultado pós-quiz atua como um ponto de partida integrado:

- **Painel de Ação Imediata:** Exibe a Ficha de Desmistificação do esporte e recomenda
  imediatamente os 2 picos públicos e grupos anfitriões mais próximos com horários reais
  para a semana na Grande Vitória.
- **Ativação da Jornada de Hábitos:** Apresenta a opção de firmar um microcompromisso leve
  ("Topa experimentar 1 treino nos próximos 7 dias?"), inicializando visualmente o ciclo
  de consistência pessoal.

## 2. Arquitetura de Acesso e Experiência do Usuário (Web-First & Dupla Entrada)

- **Acesso Web-First (Zero Fricção):** Acesso direto via navegador por escaneamento de QR
  Code em totens, banners de eventos e redes sociais, sem necessidade de download em lojas
  de aplicativos ou barreiras obrigatórias de cadastro inicial.
- **As Duas Portas de Entrada:**
  - **Porta 1 (O Indeciso):** Quiz dos 6 Eixos Comportamentais (Social, Intensidade,
    Curva de Aprendizado, Ar Livre, Estrutura, Duração) calibrado com filtros contextuais
    rígidos da Grande Vitória (acesso ao mar/praia e orçamento para equipamentos).
  - **Porta 2 (O Praticante Isolado):** Atalho direto de busca rápida por Modalidade e
    Cidade/Bairro (Vitória, Vila Velha, Serra, Cariacica), focado em resolver a solidão
    esportiva na vida adulta de quem já tem esporte definido.

Ambas as portas convergem para o **Radar Hiperlocal**.

## 3. Radar de Cauda Longa e Comunidades Invisíveis (O Moat Defensável)

- **Foco Central da Proposta:** Dar visibilidade institucional e presença digital
  estruturada a quem não tem — coletivos autônomos e grupos informais que ocupam a orla e
  praças públicas (Camburi, Curva da Jurema, Praia da Costa, Parque da Prainha, Parque
  Moscoso, Sambão do Povo) sem site próprio e sem verba de marketing.
- **Esportes de Cauda Longa Mapeados:** Canoa Havaiana (Va'a), Beach Tennis, Futevôlei,
  Calistenia, Skate, Patinação, Slackline, Remo, Vela e Escalada/Boulder.
- **Aliança Simbiótica com o WhatsApp (O Sportify como QG Oficial):** O app não concorre
  com o WhatsApp para conversas diárias, mas assume o papel de Quartel-General:
  - **Vitrine Pública Indexada:** Página oficial compartilhável com regras, fotos,
    horários e localização exata.
  - **Solicitação Segura de Entrada:** O link do WhatsApp não fica exposto publicamente; o
    novato solicita entrada pelo Sportify e o administrador aprova, bloqueando spammers.
  - **Sala de Troféus Histórica:** Registro de marcos de reputação (ex.: "2 anos de treinos
    ininterruptos", "50 novatos acolhidos").
  - **Chave de Vantagens Comerciais:** Desbloqueio de benefícios locais que o grupo só
    acessa mantendo atividade no Sportify.

## 4. Mecanismos de Retenção, Engajamento e Viralidade

### 4.1. O "Buddy System Aberto" (Dupla de Início)

- **Papel no Produto:** Recurso demonstrativo no protótipo para evidenciar à banca a
  quebra do atrito social de ir ao primeiro treino desacompanhado.
- **Mecânica:** O usuário clica em "Chamar Dupla" e gera um link inteligente formatado
  para o WhatsApp. O amigo convidado não precisa ter conta no Sportify e acessa uma página
  limpa com detalhes do treino e o benefício conjunto.

### 4.2. Gamificação Leve de Hábitos (Combo Aprovado)

- **Diário de Sensações em 10 Segundos:** Check-in emocional pós-prática com 3 opções de
  toque único (Revigorado, Relaxado / Cabeça limpa, Cansativo mas valeu a pena) mais nota
  privada opcional. Elimina métricas punitivas de calorias, ritmo e carga.
- **Streak Sem Culpa:** O registro da sensação preenche a meta da semana, focada em
  consistência realista (2x ou 3x na semana), celebrando semanas ativas sem penalidades
  severas por pausas.
- **Dicas de Primeiros Passos Contextuais:** Microdepoimentos de acolhimento exibidos
  diretamente na página de cada pico/comunidade, alimentados de forma opcional no final do
  check-in do Diário.

### 4.3. Gamificação Coletiva Equilibrada (Pisos Inclusivos & Selo Anfitrião)

- **Benefício do Piso: "O Pós-Treino da Orla":** Elimina rankings excludentes. Qualquer
  grupo que atinja o piso mínimo de 5 membros ativos no mês desbloqueia descontos coletivos
  em quiosques, lanchonetes e pontos de açaí/água de coco parceiros em Camburi, Curva da
  Jurema e Praia da Costa.
- **Reconhecimento Simbólico: Selo "Comunidade Anfitriã":** Baseado na proporção de novos
  praticantes recebidos e acolhidos com avaliação positiva. Grupos com o selo ganham
  destaque prioritário no topo do Radar.

## 5. Modelo de Monetização Multicamadas e Parcerias Comerciais

O Sportify estrutura a sustentabilidade financeira sem cobrar mensalidade do praticante
comum (B2C gratuito):

1. **Micro-SaaS B2B para Arenas e Boxes:** Mensalidade previsível (R$ 59 a R$ 149/mês)
   para estabelecimentos privados terem selo de verificação, galeria de fotos, horários e
   botão de contato direto.
2. **CPA em Aulas Experimentais:** Envio de leads pré-qualificados pelo Quiz para aulas
   experimentais com cupom de conversão, cobrando taxa por aluno encaminhado.
3. **Varejo e Aluguel de Equipamentos:** Afiliados no "Kit do Iniciante" e tags de
   "Equipamento Incluso / Aluguel por Hora no Local".
4. **Parcerias de Saúde Preventiva:** Destaque contextual de profissionais
   (Nutricionistas & Fisioterapeutas) por modalidade e presença via totens/QR Codes em
   consultórios.
5. **Alavanca de Tração Universitária:** Indexação gratuita dos treinos das Atléticas
   Universitárias da Grande Vitória (UFES, UVV, IFES, Faesa, Multivix), gerando massa
   crítica a custo zero.

## 6. Lentes Estratégicas Complementares

### 6.1. Radar de Microclima Urbano da Grande Vitória (Gatilho Diário)

- **Pílulas de Condição em Tempo Real:** Carrossel visual indicando vento em Camburi, mar
  flat na Curva da Jurema e ondulação na Barra do Jucu.
- **Filtro Dinâmico de Chuva:** Botão de 1 toque para visualizar picos cobertos (ginásios,
  Tancredão e quadras comunitárias com cobertura).

### 6.2. Tags de Estilo de Vida e Conexão Social (Anti-Solidão)

Marcadores de perfil humano nos grupos anfitriões (ex.: Profissionais em Home Office,
Treino das 6h, Resenha, Faixa 30+), posicionando o esporte como gerador de laços sociais
duradouros.

### 6.3. Financiamento Público e Editais Cívicos

Enquadramento como infraestrutura cívica de lazer e ferramenta preventiva de saúde
coletiva, qualificando o Sportify para editais capixabas de inovação (FAPES, Centelha ES,
SESPORT).

### 6.4. Postergamento da API B2B de Dados (Decisão YAGNI)

Desenvolvimento postergado conscientemente para a fase de expansão regional (v4), quando
houver volume suficiente de dados para planos de saúde e prefeituras.

## 7. Matriz de Riscos Estratégicos e Mitigações de Produto

| Risco Identificado | Estratégia de Mitigação |
|---|---|
| **Quiz Descartável** | Mitigado pelo Painel de Ação Imediata pós-quiz e pelo Radar Diário de Microclima. |
| **Fuga para o WhatsApp** | Mitigado assumindo o papel de QG oficial (vitrine pública, filtro seguro anti-spam e benefícios). |
| **Rankings Tóxicos** | Mitigado por Pisos Inclusivos de 5 membros para descontos e Selos de Acolhimento justo. |
| **Barreira Financeira** | Mitigado pelo mapeamento de aluguel por hora no pico e kits de entrada econômicos. |
| **Desatualização** | Mitigado pelo envolvimento ativo dos líderes de comunidades e gestores de arenas verificadas. |
