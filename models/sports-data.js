// ============================================================
//  SPORTFY — Sports Database
// ============================================================

const SPORTS = {
  corrida: {
    id: "corrida",
    name: "Corrida",
    emoji: "🏃",
    icon: "run",
    color: "#FF6B35",
    tag: "Liberdade em movimento",
    description:
      "Corrida é uma das atividades mais democráticas do mundo — você só precisa de um par de tênis e vontade. É ao mesmo tempo meditação e explosão, solidão e comunidade. Cada km te molda não só fisicamente, mas mentalmente.",
    benefits: [
      "Saúde cardiovascular elevada",
      "Liberação de endorfina (o famoso runner's high)",
      "Melhora do sono e redução de estresse",
      "Queima calórica eficiente",
      "Pode ser praticada em qualquer lugar",
    ],
    fact: "Correr 30 minutos por dia reduz em até 45% o risco de doenças cardíacas.",
    howToStart:
      "Comece com o método Corrida e Caminhada: alterne 1 min correndo / 2 min caminhando por 20 minutos, 3x por semana. Em 8 semanas você estará correndo 5km sem parar.",
    where: ["Parques públicos", "Pistas de atletismo", "Calçadões da praia", "Trilhas urbanas"],
    groups: ["Grupo de Corrida do Parque — toda terça e quinta", "Run Club Local — fins de semana"],
    difficulty: 2,
    social: 2,
    intensity: 3,
  },

  natacao: {
    id: "natacao",
    name: "Natação",
    emoji: "🏊",
    icon: "swim",
    color: "#00A8CC",
    tag: "O esporte mais completo do corpo",
    description:
      "A água tem um efeito quase mágico: ela resiste sem machucar, acolhe sem afundar. A natação trabalha todos os grupos musculares simultâneamente enquanto o impacto nas articulações é quase zero. É o esporte dos atletas de todas as idades.",
    benefits: [
      "Trabalha 95% dos músculos do corpo",
      "Zero impacto nas articulações",
      "Excelente para reabilitação e longevidade",
      "Melhora capacidade pulmonar",
      "Reduz ansiedade e promove foco mental",
    ],
    fact: "Nadar 1 hora queima entre 500 e 700 calorias, equivalente a correr mas sem estressar os joelhos.",
    howToStart:
      "Procure uma piscina com aulas para iniciantes. Aprenda os 4 estilos progressivamente: crawl, costas, peito e borboleta. Em 3 meses você já nada 1km confortavelmente.",
    where: ["Clube esportivo local", "SESI/SESC da sua cidade", "Piscinas públicas municipais", "Academias com piscina"],
    groups: ["Masters de Natação — treinos 3x semana", "Grupo de Nado Aberto — fins de semana"],
    difficulty: 3,
    social: 2,
    intensity: 4,
  },

  futebol: {
    id: "futebol",
    name: "Futebol",
    emoji: "⚽",
    icon: "soccer",
    color: "#4CAF50",
    tag: "A paixão nacional que move corpos",
    description:
      "No Brasil, futebol não é só esporte — é cultura, identidade e comunidade. É a atividade que mais une pessoas, mistura gerações e cria amizades que duram décadas. Além disso, é um treino intervalado natural: você corre, freia, acelera, pula, tudo sem perceber.",
    benefits: [
      "Condicionamento cardiorrespiratório completo",
      "Desenvolve agilidade, reflexo e coordenação",
      "Trabalho em equipe e inteligência coletiva",
      "Sociabilidade e rede de amizades",
      "Treino funcional sem parecer treino",
    ],
    fact: "Um jogador de futebol corre em média 10-12 km por jogo, com sprints de alta intensidade a cada 90 segundos.",
    howToStart:
      "Encontre um pelada perto de você (todo bairro tem!). Comece com jogos recreativos aos fins de semana. As pessoas são receptivas com iniciantes — a bola une.",
    where: ["Campos de várzea do bairro", "Society/Futsalão", "Campos públicos municipais", "Clubes de bairro"],
    groups: ["Pelada das terças — campo do bairro", "Futebol Society Misto — todos os níveis"],
    difficulty: 2,
    social: 5,
    intensity: 4,
  },

  crossfit: {
    id: "crossfit",
    name: "CrossFit",
    emoji: "🏋️",
    icon: "crossfit",
    color: "#FF3333",
    tag: "Força, resistência e comunidade intensa",
    description:
      "CrossFit é o esporte que transforma rotinas em rituais. Cada treino (WOD) é diferente, cronometrado e sempre te desafia no limite. A comunidade é um dos maiores ativos: você entra em uma box e sai com amigos que te empurram além do que você acreditava ser possível.",
    benefits: [
      "Ganho de força e condicionamento simultâneos",
      "Variedade total — nunca dois treinos iguais",
      "Comunidade extremamente engajada",
      "Resultado visível em 4-6 semanas",
      "Melhora da postura e mobilidade",
    ],
    fact: "O CrossFit é um dos esportes que mais crescem no Brasil — somos o 2° maior mercado mundial de boxes.",
    howToStart:
      "Procure uma box CrossFit na sua cidade e peça o 'On-Ramp' — um programa de fundamentos de 2 a 4 semanas que ensina os movimentos base antes de entrar nas aulas regulares.",
    where: ["Box CrossFit da sua cidade", "Academias afiliadas", "Parques com equipamentos"],
    groups: ["Box Open Community — treinos em grupo diários", "Challenge Groups — metas mensais"],
    difficulty: 4,
    social: 4,
    intensity: 5,
  },

  yoga: {
    id: "yoga",
    name: "Yoga",
    emoji: "🧘",
    icon: "yoga",
    color: "#9B59B6",
    tag: "O equilíbrio que transforma de dentro pra fora",
    description:
      "Yoga é muito mais do que alongamento. É uma prática milenar que integra corpo, mente e respiração para criar equilíbrio profundo. É o contraponto perfeito para um mundo acelerado — e um dos melhores preventivos para lesões em outros esportes.",
    benefits: [
      "Flexibilidade e mobilidade articular",
      "Redução de estresse e ansiedade comprovada",
      "Melhora do foco e clareza mental",
      "Fortalecimento do core e postura",
      "Qualidade do sono melhorada",
    ],
    fact: "Praticar yoga 3x por semana reduz o nível de cortisol (hormônio do estresse) em até 30%.",
    howToStart:
      "Comece com Yoga para Iniciantes ou Hatha Yoga. Há ótimas aulas gratuitas no YouTube em português. Com 20 minutos por dia já se sente diferença em 2 semanas.",
    where: ["Estúdios de yoga locais", "Parques (ao ar livre)", "Em casa com aplicativo/YouTube", "SESC"],
    groups: ["Prática em grupo ao nascer do sol — parque local", "Comunidade de Yoga Online Brasileira"],
    difficulty: 2,
    social: 2,
    intensity: 2,
  },

  ciclismo: {
    id: "ciclismo",
    name: "Ciclismo",
    emoji: "🚴",
    icon: "cycling",
    color: "#F39C12",
    tag: "Velocidade, paisagem e liberdade total",
    description:
      "Pedalar é um dos prazeres mais puros que existem. A bicicleta amplifica a experiência do mundo ao redor enquanto trabalha seu corpo de forma eficiente. Do ciclismo urbano ao mountain bike nas trilhas, há um estilo para cada perfil e um percurso para cada aventura.",
    benefits: [
      "Excelente para saúde cardiovascular",
      "Baixo impacto nas articulações",
      "Exploração geográfica e contato com natureza",
      "Pode substituir transporte urbano",
      "Comunidade apaixonada e receptiva",
    ],
    fact: "45 minutos de ciclismo moderado queima o equivalente a 1 hora de academia e ainda te leva de um lugar ao outro.",
    howToStart:
      "Comece com passeios leves de 20-30 minutos nos fins de semana. Ajuste a bike corretamente (altura do selim é essencial). Grupos de pedalada para iniciantes são ótimos para aprender rotas seguras.",
    where: ["Ciclovias e ciclofaixas da cidade", "Parques com pistas", "Trilhas e estradas vicinais", "Velódromos"],
    groups: ["Pedal do Bairro — domingo de manhã", "MTB Iniciantes — trilhas fáceis no fim de semana"],
    difficulty: 2,
    social: 3,
    intensity: 3,
  },

  surf: {
    id: "surf",
    name: "Surf",
    emoji: "🏄",
    icon: "surf",
    color: "#1ABC9C",
    tag: "Dançar com o oceano",
    description:
      "Surf não é só esporte — é estilo de vida, filosofia e conexão com a natureza em seu estado mais bruto. A sensação de pegar uma onda não tem equivalente em nenhuma outra atividade. O oceano te ensina paciência, humildade e presença.",
    benefits: [
      "Força total de core, braços e pernas",
      "Equilíbrio e propriocepção avançados",
      "Conexão profunda com a natureza",
      "Bem-estar mental e redução de ansiedade",
      "Comunidade com valores únicos",
    ],
    fact: "Surfar 1 hora trabalha mais de 20 grupos musculares diferentes e queima entre 400-600 calorias.",
    howToStart:
      "Procure uma escola de surf perto da praia mais próxima. Aulas com instrutor são essenciais no início para segurança e técnica. Em 5-10 aulas você já consegue se levantar na prancha.",
    where: ["Escolas de surf na praia mais próxima", "Praias de ondas iniciantes", "Centros de surf indoor (wave pools)"],
    groups: ["Surf Club Local — aulas em grupo", "Surfers Unidos — comunidade e encontros"],
    difficulty: 4,
    social: 3,
    intensity: 4,
  },

  jiu_jitsu: {
    id: "jiu_jitsu",
    name: "Jiu-Jitsu",
    emoji: "🥋",
    icon: "martial",
    color: "#E74C3C",
    tag: "A arte suave que fortalece corpo e mente",
    description:
      "O Jiu-Jitsu Brasileiro é uma das maiores contribuições do Brasil para o esporte mundial. É um xadrez com o corpo — estratégia, técnica e inteligência valem mais que força bruta. Você aprende a se defender, a respirar sob pressão e a respeitar limites — os seus e os do outro.",
    benefits: [
      "Defesa pessoal real e eficiente",
      "Força funcional e resistência muscular",
      "Disciplina mental e controle emocional",
      "Comunidade de alto espírito de equipe",
      "Progressão clara com sistema de faixas",
    ],
    fact: "Pesquisas mostram que praticantes de Jiu-Jitsu têm níveis menores de ansiedade e maior resiliência emocional.",
    howToStart:
      "Encontre uma academia de BJJ na sua cidade. A primeira aula costuma ser gratuita. Não precisa de condicionamento prévio — o Jiu-Jitsu te condiciona enquanto aprende.",
    where: ["Academias de BJJ e Artes Marciais", "Clubes esportivos com tatame", "Projetos sociais de luta"],
    groups: ["Open Mat Semanal — todos os níveis", "Grupo de Faixas Brancas — iniciantes"],
    difficulty: 3,
    social: 4,
    intensity: 4,
  },

  basquete: {
    id: "basquete",
    name: "Basquete",
    emoji: "🏀",
    icon: "basketball",
    color: "#E67E22",
    tag: "Altura, agilidade e jogo coletivo",
    description:
      "O basquete é explosão, criatividade e trabalho em equipe em cada lance. É um dos esportes mais completos em termos de habilidades motoras — você corre, pula, arremessa, defende, se comunica. E quando a jogada conecta, a sensação é incomparável.",
    benefits: [
      "Condicionamento físico completo",
      "Coordenação motora e reflexos apurados",
      "Raciocínio rápido e tomada de decisão",
      "Trabalho em equipe e comunicação",
      "Queima calórica alta (600-900 kcal/hora)",
    ],
    fact: "Uma hora de basquete equivale a um treino HIIT completo de academia — com muito mais diversão.",
    howToStart:
      "Vá a uma quadra pública e observe. Peça para entrar em um pick-up game — a cultura do basquete é receptiva. Treinar arremessos solo antes ajuda a ganhar confiança.",
    where: ["Quadras públicas do bairro", "Ginásios esportivos municipais", "Clubes com quadra coberta", "Escolas"],
    groups: ["Pick-up Game Semanal — quadra do parque", "Time Recreativo Misto — campeonato interno"],
    difficulty: 3,
    social: 5,
    intensity: 4,
  },

  volei: {
    id: "volei",
    name: "Vôlei",
    emoji: "🏐",
    icon: "volleyball",
    color: "#3498DB",
    tag: "Leveza, timing e força de grupo",
    description:
      "O vôlei é o esporte do timing perfeito. Cada toque, levantamento e cortada é uma conversa silenciosa entre o time. No Brasil, temos um das tradições mais ricas do mundo nesse esporte — das praias aos ginásios, o vôlei conecta pessoas de todos os perfis.",
    benefits: [
      "Trabalho de salto e explosão muscular",
      "Coordenação e timing refinados",
      "Trabalho em equipe obrigatório",
      "Opção de beach volley (contato com natureza)",
      "Baixo índice de lesões em relação à intensidade",
    ],
    fact: "O Brasil tem mais medalhas olímpicas em vôlei do que qualquer outro esporte coletivo.",
    howToStart:
      "Procure projetos de vôlei social ou grupos que jogam em praças e praias. O beach volley para iniciantes é ótimo ponto de entrada — o ambiente é descontraído e acolhedor.",
    where: ["Praias (beach volley)", "Quadras cobertas de clubes", "Ginásios municipais", "Espaços públicos"],
    groups: ["Beach Volley das Tardes — praia local", "Vôlei Recreativo Misto — gin. municipal"],
    difficulty: 2,
    social: 5,
    intensity: 3,
  },

  escalada: {
    id: "escalada",
    name: "Escalada",
    emoji: "🧗",
    icon: "climb",
    color: "#795548",
    tag: "A conquista vertical da mente e do corpo",
    description:
      "Escalar é resolver problemas com o corpo. Cada via é um enigma físico que exige força, estratégia, equilíbrio e coragem. A escalada indoor em boulder é perfeita para iniciantes e já entrega toda a experiência cognitiva e física do esporte.",
    benefits: [
      "Força de preensão, braços e core",
      "Resolução de problemas e foco intenso",
      "Superação de medos e construção de confiança",
      "Comunidade extremamente colaborativa",
      "Baixa barreira de entrada (indoor)",
    ],
    fact: "A escalada foi incluída nos Jogos Olímpicos de Tóquio 2020 e vem crescendo 20% ao ano no Brasil.",
    howToStart:
      "Visite um ginásio de escalada indoor (boulder). A primeira visita costuma incluir uma introdução gratuita. Você não precisa de equipamento próprio para começar — tudo pode ser alugado.",
    where: ["Ginásios de escalada indoor (boulder)", "Falésias e paredes naturais", "Parques com estruturas", "Centros esportivos"],
    groups: ["Boulder Beginners Night — toda quarta", "Escalada ao Ar Livre — mensais"],
    difficulty: 3,
    social: 3,
    intensity: 4,
  },

  danca: {
    id: "danca",
    name: "Dança / Zumba",
    emoji: "💃",
    icon: "dance",
    color: "#E91E63",
    tag: "Mover o corpo como expressão de alegria",
    description:
      "Dançar é um dos atos mais humanos que existem — e também um dos exercícios mais completos e divertidos. A Zumba, o forró, o samba, o street dance: cada estilo é uma celebração. Você queima calorias sem perceber, porque está demais se divertindo.",
    benefits: [
      "Coordenação motora e ritmo desenvolvidos",
      "Alta queima calórica com leveza",
      "Sociabilidade e expressão emocional",
      "Melhora do humor comprovada",
      "Memória e cognição estimuladas",
    ],
    fact: "Uma aula de Zumba queima entre 400-600 calorias em 60 minutos — e a maioria dos alunos pede para continuar.",
    howToStart:
      "Procure aulas de Zumba ou dança de salão no SESC, academias ou centros culturais. A primeira aula pode parecer caótica — isso é normal e faz parte da graça.",
    where: ["Academias com aulas coletivas", "SESC / Centros Culturais", "Escolas de dança", "Aulas no parque"],
    groups: ["Zumba Comunidade — aulas abertas no parque", "Grupo de Forró Iniciantes — fins de semana"],
    difficulty: 2,
    social: 5,
    intensity: 3,
  },

  tenis: {
    id: "tenis",
    name: "Tênis",
    emoji: "🎾",
    icon: "tennis",
    color: "#CDDC39",
    tag: "Precisão, agilidade e elegância em quadra",
    description:
      "O tênis é um esporte de uma vida inteira. Exige técnica, tática e resistência física ao mesmo tempo. Jogar bem no tênis leva tempo — mas cada fase do aprendizado já é gratificante. E o troca-troca de bolas entre dois jogadores é quase uma conversa.",
    benefits: [
      "Reflexo e agilidade lateral refinados",
      "Queima calórica alta por jogo",
      "Foco mental e estratégia constante",
      "Pode ser praticado até a terceira idade",
      "Aspecto social e competitivo equilibrado",
    ],
    fact: "Jogar tênis regularmente está associado a uma expectativa de vida 9,7 anos maior do que não praticar esportes.",
    howToStart:
      "Procure quadras públicas ou de clube com programas de iniciação. 10 aulas com professor já te dão base para jogar recreativamente. Não precisa de raquete própria no início.",
    where: ["Clubes de tênis locais", "Quadras municipais", "Academias com quadra", "Parques equipados"],
    groups: ["Tênis para Adultos Iniciantes — clube local", "Ranking Recreativo Municipal"],
    difficulty: 4,
    social: 2,
    intensity: 3,
  },

  musculacao: {
    id: "musculacao",
    name: "Musculação",
    emoji: "💪",
    icon: "gym",
    color: "#607D8B",
    tag: "Esculpir o corpo com método e consistência",
    description:
      "A musculação é ciência aplicada ao corpo. Com método correto e consistência, ela transforma não só a aparência mas a saúde metabólica, hormonal e óssea. É o esporte da autodisciplina — o único rival você mesmo.",
    benefits: [
      "Aumento de massa muscular e metabolismo basal",
      "Saúde óssea e prevenção de osteoporose",
      "Melhora da postura e força funcional",
      "Progressão mensurável e satisfatória",
      "Impacto positivo na saúde hormonal",
    ],
    fact: "Após os 30 anos, perdemos 1% de massa muscular por ano se não treinarmos. A musculação reverte completamente esse processo.",
    howToStart:
      "Inicie com um personal trainer por pelo menos 1 mês para aprender a técnica correta. Foque nos movimentos compostos: agachamento, terra, supino e remada. A técnica vale mais que a carga.",
    where: ["Academias locais", "Academias low-cost", "Home gym básico", "Espaços de treinamento funcional"],
    groups: ["Treino em Dupla — accountability semanal", "Comunidade de Treino Natural"],
    difficulty: 3,
    social: 1,
    intensity: 4,
  },

  judo: {
    id: "judo",
    name: "Judô",
    emoji: "🥋",
    icon: "judo",
    color: "#F7D117",
    tag: "Caminho suave para o corpo e a mente",
    description: "O judô é uma arte marcial e esporte Olímpico de origem japonesa (1882) que integra mente, corpo e espírito. Nos tatames, o judoca usa a energia do adversário contra ele, aprendendo disciplina, foco e equilíbrio físico.",
    benefits: [
      "Condicionamento físico integral e flexibilidade",
      "Coordenação motora e equilíbrio corporal aprimorados",
      "Disciplina, foco e autocontrole mental",
      "Autoestima e autoconfiança",
      "Respeito mútuo e senso de comunidade"
    ],
    fact: "UNESCO considera o judô a melhor atividade esportiva para jovens (4–21 anos).",
    howToStart: "Procure uma academia ou projeto social local. Inscreva-se e adquira um judogui (kimono oficial). Inicie pelas aulas básicas de quedas e projeções.",
    where: ["Academias e clubes de judô", "Projetos sociais e escolas", "Centros esportivos e Sesc", "Ginásios cobertos"],
    groups: ["Federação de Judô", "Judocas Locais", "Projeto Tatame Seguro", "Clube amador de judô"],
    difficulty: 3,
    social: 3,
    intensity: 5,
  },

  beach_tennis: {
    id: "beach_tennis",
    name: "Beach Tennis",
    emoji: "🏖️",
    icon: "beach-tennis",
    color: "#EB6A19",
    tag: "Tênis na areia: diversão e condicionamento social",
    description: "O beach tennis combina tênis, vôlei de praia e badminton, praticado em quadras de areia. origem-se na Itália nos anos 80 e hoje é febre no litoral.",
    benefits: [
      "Condicionamento cardiovascular intenso",
      "Força e resistência muscular",
      "Queima de calorias acelerada",
      "Menor impacto nas articulações",
      "Socialização e bem-estar mental"
    ],
    fact: "No Brasil existen~80 quadras de beach tennis em clubes e arenas.",
    howToStart: "Encontre uma quadra de areia em clube, praia ou academia. Pegue raquete e bolas. Use roupa leve e protetor solar.",
    where: ["Clubes esportivos", "Praias amplas", "Academias", "Eventos em campos de areia"],
    groups: ["Beach Tennis Liga", "ComunidadeLocal", "Esporte&Tênis Clube", "Federação de Tênis"],
    difficulty: 2,
    social: 5,
    intensity: 4,
  },

  skimboard: {
    id: "skimboard",
    name: "Skimboard",
    emoji: "🌊",
    icon: "skimboard",
    color: "#C19A6B",
    tag: "Surfe na beira da areia: adrenalina e equilíbrio",
    description: "O skimboard é um esporte radical de praia. O atleta corre em direção a uma lâmina d'água fina, lança a prancha e desliza sobre as ondas já quebradas.",
    benefits: [
      "Melhora o equilíbrio e coordenação motora",
      "Força e resistência nas pernas e core",
      "Explosão muscular e agilidade",
      "Bem-estar mental e conexão com a natureza",
      "Criatividade e autoestima"
    ],
    fact: "Atletas locais já conquistam títulos nacionais de skimboard.",
    howToStart: "Escolha uma praia de maré baixa e areia lisa. Use prancha e vá descalço. Corra em direção ao mar raso.",
    where: ["Praias com faixa de maré ampla", "Praia da Areia Preta", "Áreas de praia com mar calmo", "Eventos em praias"],
    groups: ["Federação de Skimboard", "SkimboardsLocal", "SkimSurf", "Projeto Skim"],
    difficulty: 4,
    social: 3,
    intensity: 4,
  },

  stand_up_paddle: {
    id: "stand_up_paddle",
    name: "Stand Up Paddle",
    emoji: "🛶",
    icon: "stand-up-paddle",
    color: "#00A5CF",
    tag: "Remando equilíbrio entre mente e mar",
    description: "O Stand Up Paddle (SUP) é um esporte náutico. O praticante fica em pé em uma prancha grande e se movimenta com um remo.",
    benefits: [
      "Equilíbrio e coordenação motora aprimorados",
      "Fortalecimento muscular geral",
      "Melhora do condicionamento cardiorrespiratório",
      "Alívio do estresse e conectividade mental",
      "Inclusão de todas as idades"
    ],
    fact: "Crianças a partir de 5 anos e idosos podem praticar SUP em águas calmas.",
    howToStart: "Alugue uma prancha SUP e um remo. Escolha um dia com mar calmo. Posicione-se no centro da prancha, depois levante-se devagar.",
    where: ["Baías calmas", "Praia da Costa", "Lagoas", "Áreas abrigadas"],
    groups: ["SUP Vitória", "Escola SUP", "SUP Club", "SUP Barra"],
    difficulty: 2,
    social: 3,
    intensity: 3,
  },

  skate: {
    id: "skate",
    name: "Skate",
    emoji: "🛹",
    icon: "skate",
    color: "#575757",
    tag: "Estilo e manobras na cena urbana",
    description: "O skate é muito mais que um esporte: é um estilo de vida e expressão cultural urbana. Surgiu nos EUA em 1960 como surf do asfalto.",
    benefits: [
      "Maior coordenação e equilíbrio corporal",
      "Força e resistência muscular",
      "Resistência aeróbica moderada",
      "Bem-estar mental",
      "Criatividade e autoconfiança"
    ],
    fact: "Skate faz parte do programa Olímpico desde Paris 2024.",
    howToStart: "Adquira um skate básico e equipamentos de segurança. Procure uma pista. Aprenda equilíbrio e impulsionar.",
    where: ["Skateparks públicos", "Praças com rampas", "Áreas urbanas", "Eventos locais"],
    groups: ["Skate ES", "I Love Skate", "Gap Skate Club", "Patinadores"],
    difficulty: 3,
    social: 4,
    intensity: 3,
  },

  kitesurf: {
    id: "kitesurf",
    name: "Kitesurf",
    emoji: "🏄‍♂️",
    icon: "kitesurf",
    color: "#40D0D0",
    tag: "Velejar sobre ondas com o poder do vento",
    description: "O kitesurf é uma modalidade aquática onde o atleta usa um kite (pipa) para deslizar sobre a água com uma prancha. Mistura surf, windsurf e parapente.",
    benefits: [
      "Condicionamento cardiovascular e muscular",
      "Melhora do equilíbrio e reflexos",
      "Emagrecimento e força física",
      "Alívio do estresse e conexão com a natureza",
      "Socialização intensa"
    ],
    fact: "Pessoas de 6 a 70 anos praticam kitesurf com instrutores locais.",
    howToStart: "Faça aulas em escola credenciada. Treine em praia ventosa com instrutor. Aprenda a usar kite em terra firme primeiro.",
    where: ["Praia de Itaparica", "Praia de Itaúnas", "Enseada de Camburi", "Praias de Guarapari"],
    groups: ["Espírito Santo KiteSurf", "Sea Point Kiteschool", "Wingando Trupe", "Projeto Vela Sul"],
    difficulty: 5,
    social: 4,
    intensity: 5,
  },
};

// ============================================================
//  QUIZ — Questions and scoring logic
// ============================================================

const QUIZ_QUESTIONS = [
  {
    id: 1,
    microcopy: "Responda rápido — é só pra eu te conhecer melhor 👇",
    question: "Quando você pensa em se exercitar, o que mais combina com você?",
    emoji: "⚡",
    options: [
      {
        text: "Ficar mais na minha, no meu ritmo",
        scores: { corrida: 2, crossfit: 3, futebol: 2, basquete: 2, jiu_jitsu: 1, judo: 2, skate: 3, kitesurf: 2 },
      },
      {
        text: "Com poucas pessoas, algo mais próximo",
        scores: { ciclismo: 2, tenis: 2, natacao: 2, volei: 2, escalada: 1, skate: 2, stand_up_paddle: 2, beach_tennis: 2 },
      },
      {
        text: "Com bastante gente — gosto da energia do grupo",
        scores: { yoga: 3, natacao: 2, danca: 1, surf: 2, musculacao: 1, stand_up_paddle: 3, beach_tennis: 1, skimboard: 2 },
      },
    ],
  },
  {
    id: 2,
    microcopy: "Boa, já entendi seu estilo 👀",
    question: "No seu dia a dia, você se sente mais...",
    emoji: "⚡",
    options: [
      {
        text: "Cheio de energia, gosto de estar em movimento",
        scores: { corrida: 2, crossfit: 3, futebol: 2, basquete: 2, jiu_jitsu: 1, judo: 2, skate: 3, kitesurf: 2 },
      },
      {
        text: "Equilibrado — ativo, mas sem exagerar",
        scores: { ciclismo: 2, tenis: 2, natacao: 2, volei: 2, escalada: 1, skate: 2, stand_up_paddle: 2, beach_tennis: 2 },
      },
      {
        text: "Mais tranquilo, prefiro ir com calma",
        scores: { yoga: 3, natacao: 2, danca: 1, surf: 2, musculacao: 1, stand_up_paddle: 3, beach_tennis: 1, skimboard: 2 },
      },
    ],
  },
  {
    id: 3,
    microcopy: "Agora me diz uma coisa...",
    question: "Onde você sente mais vontade de se movimentar?",
    emoji: "👥",
    options: [
      {
        text: "Ao ar livre — natureza, rua, praia",
        scores: { surf: 3, ciclismo: 3, corrida: 3, futebol: 2, volei: 2, escalada: 2, beach_tennis: 3, skimboard: 3, stand_up_paddle: 3, kitesurf: 3 },
      },
      {
        text: "Em lugares estruturados — academia, quadra, estúdio",
        scores: { musculacao: 3, crossfit: 3, natacao: 2, yoga: 2, jiu_jitsu: 2, danca: 2, judo: 3, skate: 2 },
      },
      {
        text: "Tanto faz — me adapto fácil",
        scores: { corrida: 1, basquete: 2, volei: 2, tenis: 2, escalada: 1, beach_tennis: 2, skate: 2 },
      },
    ],
  },
  {
    id: 4,
    microcopy: "Beleza — agora sobre o treino em si...",
    question: "Depois de um treino, qual dessas sensações você mais curte?",
    emoji: "🧠",
    options: [
      {
        text: "Cansado, mas com aquela sensação de 'valeu a pena'",
        scores: { crossfit: 3, jiu_jitsu: 3, escalada: 3, surf: 2, musculacao: 2, judo: 3, kitesurf: 3, skate: 2 },
      },
      {
        text: "Bem, ativo, mas ainda com energia no corpo",
        scores: { musculacao: 3, natacao: 2, corrida: 2, yoga: 2, tenis: 2, beach_tennis: 2, stand_up_paddle: 2, skimboard: 2 },
      },
      {
        text: "Leve, relaxado e com a mente tranquila",
        scores: { yoga: 3, danca: 3, volei: 2, ciclismo: 2, surf: 2, stand_up_paddle: 3, beach_tennis: 3, skate: 1 },
      },
    ],
  },
  {
    id: 5,
    microcopy: "Mas no fim das contas...",
    question: "O que mais te faz querer voltar no próximo treino?",
    emoji: "🔥",
    options: [
      {
        text: "Perceber que estou evoluindo ou me superando",
        scores: { crossfit: 3, surf: 3, jiu_jitsu: 3, escalada: 3, basquete: 2, kitesurf: 3, skate: 3, skimboard: 3 },
      },
      {
        text: "Me sentir bem, mais leve e equilibrado",
        scores: { yoga: 3, natacao: 3, corrida: 2, danca: 2, musculacao: 2, stand_up_paddle: 3, beach_tennis: 2 },
      },
      {
        text: "A diversão e as pessoas envolvidas",
        scores: { futebol: 3, volei: 3, basquete: 3, danca: 3, crossfit: 2, beach_tennis: 3, judo: 2, skate: 2 },
      },
    ],
  },
  {
    id: 6,
    microcopy: "Agora quero entender como você funciona na prática",
    question: "Quando você começa algo novo, como você costuma agir?",
    emoji: "📚",
    options: [
      {
        text: "Gosto de ter um plano e acompanhar minha evolução",
        scores: { musculacao: 3, natacao: 3, jiu_jitsu: 3, tenis: 2, crossfit: 2, judo: 3, skate: 2, kitesurf: 2 },
      },
      {
        text: "Vou no meu ritmo, sem pressa",
        scores: { surf: 3, escalada: 3, corrida: 2, futebol: 2, basquete: 2, skimboard: 3, skate: 3, stand_up_paddle: 2 },
      },
      {
        text: "Prefiro experimenting e ir descobrindo no caminho",
        scores: { danca: 3, yoga: 2, volei: 2, crossfit: 2, futebol: 2, beach_tennis: 3, judo: 2 },
      },
    ],
  },
  {
    id: 7,
    microcopy: "Agora trazendo isso pro seu dia a dia...",
    question: "Na sua rotina, o ideal é um treino...",
    emoji: "⏰",
    options: [
      {
        text: "Rápido e direto (30-40 min)",
        scores: { crossfit: 3, musculacao: 2, corrida: 2, yoga: 2, jiu_jitsu: 1, judo: 2, skate: 3, stand_up_paddle: 2 },
      },
      {
        text: "Equilibrado (até 1 hora)",
        scores: { futebol: 2, natacao: 2, basquete: 2, danca: 2, volei: 2, tenis: 2, beach_tennis: 2, kitesurf: 2 },
      },
      {
        text: "Mais longo, sem pressa",
        scores: { surf: 3, ciclismo: 3, escalada: 3, futebol: 2, jiu_jitsu: 2, skimboard: 2, kitesurf: 3, stand_up_paddle: 2 },
      },
    ],
  },
  {
    id: 8,
    microcopy: "E olhando pra sua rotina hoje...",
    question: "Hoje, o que é mais fácil pra você encaixar na sua rutina?",
    emoji: "🌍",
    options: [
      {
        text: "Estar perto da natureza ou da praia",
        scores: { surf: 3, ciclismo: 3, corrida: 3, futebol: 2, volei: 2, escalada: 2, beach_tennis: 3, skimboard: 3, stand_up_paddle: 3, kitesurf: 3 },
      },
      {
        text: "Fazer algo perto de casa ou no bairro",
        scores: { musculacao: 3, crossfit: 3, natacao: 2, yoga: 2, jiu_jitsu: 2, danca: 2, judo: 3, skate: 2 },
      },
      {
        text: "Me organizar dependiendo da atividade",
        scores: { corrida: 1, basquete: 2, volei: 2, tenis: 2, escalada: 1, beach_tennis: 2, skate: 2 },
      },
    ],
  },
  {
    id: 9,
    microcopy: "Só mais uma coisa importante...",
    question: "Pensando na sua relação com atividade física...",
    emoji: "💭",
    options: [
      {
        text: "Já tive boas experiências — gosto de me movimentar",
        scores: { crossfit: 3, jiu_jitsu: 3, natacao: 2, corrida: 2, musculacao: 2, judo: 3, kitesurf: 2, skate: 2 },
      },
      {
        text: "Já tentei algumas coisas, mas nada me prendeu de verdade",
        scores: { yoga: 3, surf: 3, danca: 2, natacao: 2, ciclismo: 2, stand_up_paddle: 3, beach_tennis: 2, skimboard: 2 },
      },
      {
        text: "Faz tempo que não faço nada — estou querendo voltar",
        scores: { futebol: 3, basquete: 3, volei: 3, danca: 2, crossfit: 2, beach_tennis: 3, skate: 2 },
      },
    ],
  },
  {
    id: 10,
    microcopy: "Pra fechar...",
    question: "Daqui a 1 ano, você gostaria de estar...",
    emoji: "🌟",
    options: [
      {
        text: "Com evolução física visível e melhor desempenho",
        scores: { musculacao: 3, crossfit: 3, natacao: 3, corrida: 2, jiu_jitsu: 2, judo: 2, skate: 2, kitesurf: 2 },
      },
      {
        text: "Fazendo parte de um grupo ou comunidade",
        scores: { futebol: 3, basquete: 3, volei: 3, crossfit: 3, danca: 2, beach_tennis: 3, judo: 2 },
      },
      {
        text: "Com um estilo de vida mais leve e conectado comigo",
        scores: { surf: 3, yoga: 3, escalada: 3, ciclismo: 2, corrida: 2, stand_up_paddle: 3, skimboard: 2 },
      },
    ],
  },
];

// ============================================================
//  SCORING ALGORITHM
// ============================================================

function calculateMatch(answers) {
  const totals = {};
  Object.keys(SPORTS).forEach((key) => (totals[key] = 0));

  answers.forEach((answerIndex, questionIndex) => {
    const question = QUIZ_QUESTIONS[questionIndex];
    if (!question) return;
    const option = question.options[answerIndex];
    if (!option) return;
    Object.entries(option.scores).forEach(([sport, pts]) => {
      if (totals[sport] !== undefined) totals[sport] += pts;
    });
  });

  const ranked = Object.entries(totals)
    .map(([id, score]) => ({ id, score, sport: SPORTS[id] }))
    .sort((a, b) => b.score - a.score);

  return ranked;
}