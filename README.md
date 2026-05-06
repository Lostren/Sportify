# Sportify

Webapp de matchmaking esportivo que ajuda usuários a descubrirem o esporte ideal para sua personalidade através de um quiz interativo.

## Antes de começar

Para facilitar sua organização, recomendamos:

- Criar, no diretório raiz do seu usuário, uma pasta dedicada para projetos (ex: `codes/` ou `workspace/`)
- No terminal, acessar essa pasta
- Clonar este repositório dentro dela

Exemplo:

```bash
cd ~/codes
git clone <repo-url>
cd Sportify
```

Essa organização ajuda a manter seus projetos centralizados e facilita o uso no dia a dia, seja para estudo, faculdade ou desenvolvimento pessoal.

## O que é o Sportify

O Sportify é uma aplicação web client-side que combina personality mapping com uma experiência gamificada. O usuário responde 10 perguntas sobre seu estilo de vida, preferências e objetivos, e o sistema calcula afinidade com 20 esportes disponíveis no banco de dados.

A aplicação é construída com HTML, CSS e JavaScript vanilla, sem frameworks ou build steps. A persistência de dados é feita via Supabase (autenticação e banco de dados).

## Contexto

O Sportify está sendo desenvolvido como um MVP (Minimum Viable Product) com o objetivo de validar a proposta de matchmaking esportivo baseado em personalidade.

Neste momento, o foco do projeto está na construção das funcionalidades principais e na experiência do usuário, priorizando velocidade de desenvolvimento e validação da ideia sobre complexidade arquitetural.

A aplicação ainda está em evolução e novas melhorias serão implementadas conforme os próximos ciclos de desenvolvimento.

## Funcionalidades

- **Quiz interativo**: 10 perguntas com múltipla escolha que mapeiam personalidade esportiva
- **Matching por afinidade**: Algoritmo de scoring que calcula compatibilidade com cada esporte
- **Autenticação**: Login, cadastro e recuperação de senha via Supabase Auth
- **Perfil do usuário**: Dados salvos no banco e histórico de esportes matched
- **Detalhes dos esportes**: Descrição, benefícios, onde praticar, grupos disponíveis
- **Comunidade**: Lista de grupos e comunidades esportivas por modalidade

## Estrutura de pastas

```
Sportify/
├── app.js                    # Entry point — detecta página e inicializa controller
├── .env                    # Variáveis de ambiente (não-commitado)
├── .env.example           # Exemplo de variáveis necessárias
├── views/                  # 8 templates HTML
│   ├── index.html        # Landing page
│   ├── login.html       # Auth (login/cadastro/recuperação)
│   ├── quiz.html       # Quiz interativo
│   ├── loading.html   # Animação de processamento
│   ├── result.html  # Resultados do match
│   ├── detail.html # Detalhes do esporte
│   ├── community.html # Grupos e comunidades
│   └── profile.html # Perfil do usuário
├── controllers/            # Lógica de cada página (IIFE pattern)
│   ├── AppController.js      # Estado global + matching
│   ├── AuthController.js   # Login/cadastro/recuperação
│   ├── QuizController.js  # Renderização do quiz
│   ├── ResultController.js # Exibe matches
│   ├── DetailController.js # Detalhes do esporte
│   ├── CommunityController.js # Grupos
│   ├── ProfileController.js # Perfil usuário
│   ├── LoadingController.js # Animação loading
│   └── ToastController.js # Notificações toast
├── config/
│   └── supabase-client.js # Cliente Supabase
├── models/
│   └── sports-data.js    # Banco de 20 esportes + perguntas quiz
└── styles/
    ├── style.css         # Estilos principais
    └── auth.css         # Estilos autenticação
```

## Como rodar o projeto localmente

### 1. Clone o repositório

```bash
git clone <repo-url>
cd Sportify
```

---

### 2. Configure as variáveis de ambiente

Crie um arquivo `.env` a partir do `.env.example`:

```bash
cp .env.example .env
```

> No Windows, copie o arquivo manualmente e renomeie para `.env`

Abra o arquivo `.env` e preencha com os dados que serão fornecidos individualmente:

```
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
```

---

### 3. Inicie o projeto

Como o projeto é frontend puro, você precisa rodar um servidor local.

Opção recomendada:

```bash
python -m http.server 8000
```

Acesse no navegador:

```
http://localhost:8000
```

---

### Alternativa

Você também pode abrir o projeto no VS Code e usar a extensão **Live Server**.

Acesse `http://localhost:8000` (ou a porta configurada).

## Supabase Setup

A aplicação espera as seguintes tabelas no seu projeto Supabase:

```sql
-- Tabela de perfis de usuário
create table profiles (
  id uuid references auth.users not null primary key,
  name text,
  age int,
  matched_sports jsonb,
  quiz_done boolean default false,
  created_at timestamptz default now()
);

-- Tabela de membros de grupos
create table group_members (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id),
  group_name text,
  location text,
  joined_at timestamptz default now()
);
```

## Arquitetura

- **SPA sem router**: O `app.js` detecta a página atual via `window.location.pathname` e inicializa o controller correto
- **Estado via localStorage**: Dados do usuário são mantidos em `AppController.state` com fallback para localStorage
- **Controllers IIFE**: Cada controller é um Immediately Invoked Function Expression que encapsula sua lógica
- **Dados estáticos**: O banco de esportes (`sports-data.js`) é carregado com a página, sem API dinâmica

## Stack

- HTML5, CSS3, JavaScript ES6+
- Supabase (Auth + PostgreSQL)
- Zero build tools (rodado diretamente no browser)

## Licença

MIT