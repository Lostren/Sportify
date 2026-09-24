# Cadastro / Criar conta (W1-S02): notas

> **Visual diferente do resto do app:** fundo escuro `auth-surface`, títulos em caixa alta em **Space Grotesk**, corpo em **Inter** e botão retangular (sem raio) branco com um bloco accent à direita. Pela regra, implemente como está desenhado. Os tokens `--color-auth-*` e `--font-display` estão em `_base/theme.css`. Vale confirmar com o time se esse contraste com o resto do app é intencional.

## Componentes e props
| Componente | O que é | Variações |
|---|---|---|
| `TopoAuth` | "SPORTIFY" (link para a home) | — |
| `CabecalhoCadastro` | "CRIAR CONTA" + "Três campos e você começa o quiz. No fim, os esportes que mais combinam com você, com a porcentagem de cada um." | `vindoDePaginaPublica`: mostra "JÁ TEM CONTA? ENTRAR" logo abaixo |
| `AlertaCadastro` | Caixa `auth-danger-surface` com ícone | "Confira os campos destacados.", "Esse e-mail já tem conta. Entre em vez de criar outra. ENTRAR", "Sem conexão. Confira a internet e tente de novo." |
| `CampoAuth` | Rótulo em caixa alta (12 px, Space Grotesk), campo de 48 px com raio 12, erro abaixo em `auth-danger` | Nome ("Como quer ser chamado"), E-mail ("voce@exemplo.com"), Senha ("Pelo menos 8 caracteres.") |
| `BotaoCriarConta` | Retângulo branco "Criar Conta" + quadrado accent com seta ↗ | `enviando`: "Criando conta…" com spinner |
| `LinkEntrar` | "JÁ TEM CONTA? ENTRAR" | — |
| `ConfirmeEmail` | Card: ícone de e-mail no círculo accent, "CONFIRA SEU E-MAIL", texto com o e-mail em destaque e "Não chegou? Verifique o spam ou tente outro endereço." | estado 7: desligado hoje, mas desenhado |

## Comportamentos
- Validação por campo: "Use pelo menos 2 caracteres.", "E-mail inválido.", "Use pelo menos 8 caracteres."
- Enviando: os campos ficam `readOnly` e o botão fica `aria-busy`.
- "Entrar" aponta para a tela Entrar (W3-S03), que **ainda não foi desenhada**.
- O estado 6 do brief não tem prancheta no canvas (a numeração pula do 5 para o 7).
