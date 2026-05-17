# Tela: Explore

## Estrutura Geral

```txt
┌────────────────────────────────────┐
│ ← Voltar                    Perfil │
│                  | 28px                             │
│ EXPLORE                
            | 6px
│ Encontre esportes e locais perto   │
│ de você                            │
│               | 28px    
               
│ [ Esporte: ▼ ]      [ Raio ▼ ]   
  │
│               | 40px
                   
│ 9 locais encontrados próximos a    │
│ você                               │
│               | 32px                  │
│ ┌────────────────────────────────┐ │
│ │                                │ │
│ │        Imagem / Preview        │ │
│ │                                │ │
│ └────────────────────────────────┘ │
│                                    │
│ Mega Fitness        📍 1.9km   ↗   │
│ Av. Nossa Senhora dos Navegantes   │
│ • Praia do Canto                   │
└────────────────────────────────────┘

- Card Layout

┌────────────────────────────────┐
│                                │
│       Imagem / Preview         │
│                                │
└────────────────────────────────┘
            | 16px
Name         | auto     📍 Distance      
                                                        ↗
Rua | (10 px) | • | (10 px) | Bairro

estrutura:

tem um frame que agrupa a linha de name + distance e de rua + bairro com alinhamento vertical com gap de 14px. 
Esse frame tem um hug/fit content.

O IMAGE/PREVIEW, é um preview do mapa (vamos implementar isso depois)