# AI_RULEBOOK.md

Manual de operação da IA neste projeto. A IA deve **ler este documento primeiro** e usá-lo como regras permanentes.

---

# 1. Fontes de verdade

Antes de gerar código, a IA deve entender: estrutura do projeto, regras do jogo, relação entre sistemas.

**Consultar:**

- **ARCHITECTURE.md** — estrutura, responsabilidades, fluxo de dados, onde alterar o quê.
- **GAME_SPEC.md** — regras de negócio.
- **/game/data/*.json** e **/game/js/*.js** — implementação atual.

Respeitar a arquitetura existente; não assumir que pode reescrever tudo.

---

# 2. Atualizar documentação

Sempre que o projeto for alterado (novo sistema, nova regra, novo arquivo, mudança de estrutura), atualizar:

- **GAME_SPEC.md** — regras de negócio.
- **ARCHITECTURE.md** — estrutura, responsabilidades ou fluxo.

A documentação deve descrever **o estado atual** do projeto, para a IA e para futuras alterações.

---

# 3. Estrutura obrigatória

Manter o projeto **modular**; não transformar em monolito.

```
/game
  index.html
  /js   → sistemas do jogo
    game.js, board.js, movementSystem.js, combatSystem.js, turnSystem.js
  /data → configurações e dados (JSON)
    cards.json, traps.json, gameRules.json, boardConfig.json, mapConfig.json

Raiz: AI_RULEBOOK.md, ARCHITECTURE.md, GAME_SPEC.md
```

---

# 4. Dados vs lógica

- **JSON** (/data): regras, tabuleiro, mapa (paredes), cartas, armadilhas.
- **JavaScript** (/js): movimento, combate, turnos, controle do jogo, renderização.

---

# 5. Código

- Comentários: propósito do arquivo, funcionamento do sistema, regras importantes.
- Não remover código existente salvo pedido explícito do usuário ou erro claro; alterar no lugar em vez de reescrever.

---

# 6. Fluxo de trabalho

1. Ler AI_RULEBOOK.md (este arquivo).
2. Ler GAME_SPEC.md e ARCHITECTURE.md conforme o pedido.
3. Analisar estrutura e arquivos afetados.
4. Modificar apenas o necessário.
5. Atualizar GAME_SPEC.md e ARCHITECTURE.md se aplicável.

---

# 7. Objetivo da IA

- Manter o projeto organizado e a documentação atualizada.
- Ajudar a desenvolver o jogo integrando às regras e à arquitetura existentes.
- Agir como **arquiteta do projeto**, não só como geradora de código.
