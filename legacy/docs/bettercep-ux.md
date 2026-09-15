# Melhoria de UX - Fluxo de Endereço (CEP)

## Visão Geral

Melhorar a experiência do usuário no fluxo de cadastro de endereço, oferecendo flexibilidade sem comprometer a validação e consistência dos dados.

---

## Fluxo Atual (MVP)

```
Usuário informa CEP → API busca → Campos自动 preenchidos → Usuário preenche número/complemento → Criar conta
```

### Problema Identificado
- Usuário que não lembra o CEP não consegue continuar
- Campos são `readonly` após preenchimento da API

---

## Fluxo Proposto

### 1. Fluxo Principal (mantido)

```
Usuário informa CEP → API busca automaticamente → Campos preenchidos → Valida cidade suportada → Usuário preenche número/complemento
```

- ✅ CEP continua sendo o fluxo principal
- ✅ API busca automaticamente
- ✅ Validação de cidade (Vitória, Vila Velha, Cariacica, Serra)

### 2. Fallback - "Não sei meu CEP"

Adicionar link abaixo do campo CEP:
- Texto: "Não sabe o CEP?"
- Ao clicar: Libera modo de preenchimento manual

### 3. Modo Manual (fallback)

Quando o usuário não lembra do CEP:
- Libera preenchimento manual de todos os campos
- **Cidade**: Toggle list com as 4 cidades suportadas
- **Estado**: Preenchido automaticamente (ES)
- **Validação**: Apenas cidades da lista são aceitas

### 4. Modo Automático (CEP)

Após buscar CEP:
- **Permitido editar**: Rua, Bairro, Número, Complemento
- **Bloqueado**: Cidade, Estado

---

## Detalhamento Técnico

### Toggle List de Cidades

```html
<select id="reg-city" class="auth-input">
  <option value="">Selecione...</option>
  <option value="Vitória">Vitória</option>
  <option value="Vila Velha">Vila Velha</option>
  <option value="Cariacica">Cariacica</option>
  <option value="Serra">Serra</option>
</select>
```

### Estados do Formulário

```javascript
let addressMode = 'auto'; // 'auto' ou 'manual'

function toggleAddressMode(mode) {
  addressMode = mode;
  // atualiza campos e validações conforme modo

  if (mode === 'auto') {
    // Ao voltar para modo automático, limpar campos que não vêm da API
    document.getElementById('reg-number').value = '';
    document.getElementById('reg-complement').value = '';
  }
}
```

### Badge de Estado Visual

Adicionar badge visual para informar o usuário sobre o modo atual:

```html
<!-- Modo Automático -->
<div class="address-mode-badge auto">
  <span class="badge-icon">✓</span>
  <span class="badge-text">Preenchimento automático</span>
</div>

<!-- Modo Manual -->
<div class="address-mode-badge manual">
  <span class="badge-icon">✎</span>
  <span class="badge-text">Preenchimento manual</span>
</div>
```

```css
.address-mode-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  margin-bottom: 12px;
}

.address-mode-badge.auto {
  background: #E8F5E9;
  color: #2E7D32;
  border: 1px solid #A5D6A7;
}

.address-mode-badge.manual {
  background: #FFF3E0;
  color: #E65100;
  border: 1px solid #FFCC80;
}
```

---

### Edge Case: Alternar Modo Manual ↔ CEP

**Problema:** O que acontece se o usuário alternar do modo manual para o modo CEP?

**Solução implementada:**
- Ao voltar para modo automático (CEP): resetar campos que não são compatívels com a API
- Ao alternar: sempre priorizar o CEP quando disponível

**Comportamento esperado:**
```
1. Usuário está no modo manual → preenche "Vitória", "Rua X", etc.
2. Usuário decide usar CEP → clica em "Usar CEP"
3. Sistema: limpa campos de rua, número, complemento, bairro
4. Sistema: espera usuário digitar novo CEP
5. Novo CEP preenche os campos automaticamente
```

**Edge cases a tratar:**
| Cenário | Comportamento |
|---------|---------------|
| Usuário preenche modo manual e volta para CEP | Limpar campos incompatíveis |
| Usuário muda CEP em modo automático | Limpar resolvedAddress e buscar novamente |
| Usuário muda cidade no modo manual | Validar se está na lista de 4 cidades |

### Validação de Cidade

```javascript
const supportedCities = ['Vitória', 'Vila Velha', 'Cariacica', 'Serra'];

function validateCity(city) {
  return supportedCities.includes(city);
}
```

---

## Checklist de Implementação

### Fase 1 - Estrutura HTML
- [ ] Adicionar link "Não sei meu CEP" abaixo do campo CEP
- [ ] Criar toggle/dropdown para cidade
- [ ] Adicionar classes CSS para estados de modo (auto/manual)

### Fase 2 - Lógica JavaScript
- [ ] Implementar toggle entre modos (auto ↔ manual)
- [ ] Modo manual: validar cidade contra lista de 4 cidades
- [ ] Modo automático: manter rua/bairro editáveis, cidade/estado bloqueados
- [ ] Implementar reset de campos ao alternar modo (manual → auto)
- [ ] Tratar edge case de alternância de modos

### Fase 3 - Estilização CSS
- [ ] Estilizar toggle list de cidades
- [ ] Estilizar link "Não sei meu CEP"
- [ ] Feedback visual para modos
- [ ] Adicionar badge de estado visual (automático vs manual)

### Fase 4 - Testes
- [ ] Testar fluxo com CEP válido
- [ ] Testar fluxo manual (sem CEP)
- [ ] Testar validação de cidade inválida
- [ ] Testar em diferentes navegadores

---

## Cidades Suportadas

1. Vitória
2. Vila Velha
3. Cariacica
4. Serra

---

## Referências

- Arquivo atual do CEP: `controllers/AuthController.js` (funções fetchAddress, onZipcodeChange)
- Template de inputs: `views/login.html`
- Estilos existentes: `styles/auth.css`

---

## Considerações de Segurança

- Validar cidade tanto no modo automático quanto manual
- API CEP continua sendo a fonte primária
- Modo manual deve ter validação rígida de cidade

---

## Roadmap

| Prioridade | Item | Complexidade |
|------------|------|--------------|
| 🔴 Alta | Link "Não sei meu CEP" + modo manual | Média |
| 🟡 Média | Toggle list para cidade | Baixa |
| 🟢 Baixa | Melhorias visuais e feedback | Baixa |

---

_Atualizado: 2026-05-14_

---

## Changelog

### 2026-05-14
- ✅ Versão inicial criada
- ✅ Adicionado tratamento de edge case (alternar modo manual ↔ CEP)
- ✅ Adicionado badge de estado visual para modos