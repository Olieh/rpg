# Arquitetura do Projeto — Visão para a IA

Este documento descreve a estrutura do projeto para que a IA (e qualquer desenvolvedor) entenda rapidamente onde estão os dados, a lógica e o fluxo do jogo.

---

## 1. Visão geral

- **Dados** (o quê): em **JSON** em `/game/data/`.
- **Lógica** (como): em **JavaScript** em `/game/js/`, um módulo por sistema.
- **Orquestração**: **game.js** carrega os JSON, inicializa os sistemas e reage a cliques.

Nada é monolítico: cada sistema tem uma responsabilidade clara e os dados ficam separados do código.

---

## 2. Estrutura de pastas

```
/game
  index.html              # Entrada: carrega o tabuleiro e os scripts na ordem correta.

  /data                   # Fonte de verdade para configuração e mapa
    boardConfig.json      # Dimensões do tabuleiro (largura, altura, tamanho das casas).
    mapConfig.json        # Mapa: paredes (casas intransponíveis e não atacáveis).
    gameRules.json        # Regras gerais (movimento, ataque, limites por turno).
    cards.json            # Definição das cartas (Rei, Soldado: vida, ataque, passos).
    traps.json            # Definição das armadilhas.
    supabaseConfig.json   # (Opcional) URL e chave anônima do Supabase para partidas online.
    supabase_schema.sql   # SQL para criar a tabela "games" no Supabase.

  /js
    board.js              # Grade, renderização das casas (incl. paredes), cliques.
    movementSystem.js     # Casas alcançáveis, validação de movimento (respeita paredes e unit.passos).
    combatSystem.js       # Casas atacáveis, dano, remoção de mortos (respeita paredes).
    turnSystem.js         # Jogador atual, turno, limites (soldados/armadilhas por turno).
    multiplayer.js        # Partidas online via link (Supabase): criar partida, estado filtrado, enviar jogadas.
    game.js               # Init, estado (unidades, armadilhas), cliques, vitória, modo mapa, modo online.
```

Raiz do repositório: **README.md**, **GAME_SPEC.md**, **AI_RULEBOOK.md**, **ARCHITECTURE.md**.

---

## 3. Fluxo de dados

1. **game.js** faz `fetch` dos JSON em `data/` e guarda em `config` (board, rules, cards, traps, **map**).
2. **Board.init(boardConfig, container, mapConfig)** monta a grade; casas em `mapConfig.walls` viram parede (classe `board-cell-wall`).
3. **MovementSystem** e **CombatSystem** recebem `blockedCells` (ex.: `config.map.walls`) para não permitir movimento nem ataque em paredes.
4. **gameState** em game.js: `{ turno, jogadorAtual, unidades, armadilhas, hand1, hand2 }`. Unidades têm `x`, `y`, `vida`, `ataque`, `passos`, `maxVida`, etc. `hand1`/`hand2` são listas (futuro: cartas na mão); no modo online o servidor nunca envia a mão do adversário, apenas a quantidade.
5. Clique na célula → **game.js** `handleCellClick(x, y)`: se for parede, ignora; senão trata seleção, movimento ou ataque e chama os sistemas e **Board** para atualizar a tela. Em partida online, após cada jogada o estado é enviado ao servidor (**multiplayer.js**).
6. **Modo online (via link)**: config em `data/supabaseConfig.json` (url e chave anônima do Supabase). Criar partida → aparecem dois links (Jogador 1 e Jogador 2). Quem abre o link recebe estado filtrado (mão do outro não é enviada). Após mover/atacar/passar turno, o estado é enviado ao servidor; o adversário usa "Atualizar" para ver a jogada.

---

## 4. Responsabilidade por arquivo

| Arquivo | Responsabilidade |
|--------|-------------------|
| **boardConfig.json** | Largura/altura do grid, tamanho da casa (cellWidthPx, cellHeightPx). |
| **mapConfig.json** | Lista de paredes: `walls: [[x,y], ...]`. Casa (1,1) = parede. |
| **gameRules.json** | Regras gerais (max movimento padrão, alcance de ataque, limites por turno). |
| **cards.json** | Tipos de carta (Rei, Soldado) com vida, ataque, passos. |
| **traps.json** | Tipos de armadilha (para uso futuro). |
| **board.js** | Criar grid, desenhar casas e paredes, delegar cliques ao game.js. |
| **movementSystem.js** | Calcular casas alcançáveis (respeitando paredes e unit.passos), validar movimento. |
| **combatSystem.js** | Calcular casas atacáveis (excluindo paredes), aplicar dano, remover mortos. |
| **turnSystem.js** | Alternar jogador, contar turno, limites de invocação/armadilha. |
| **game.js** | Carregar JSON, estado, cliques, vitória, **modo criação de mapa** (toggle paredes, exportar JSON).

---

## 5. Paredes (mapa)

- **Definição**: `data/mapConfig.json` → `walls: [[1, 1], ...]`.
- **Regra**: casa em `walls` não pode ser **pisada** (movimento) nem **atacada**.
- **Quem usa**: game.js (`isBlocked`, `getBlockedCells`), MovementSystem (`getReachableCells(..., blockedCells)`), CombatSystem (`getAttackableCells(..., blockedCells)`), Board (classe `board-cell-wall`, `setCellWall` para edição).
- **Modo criação de mapa** (game.js + index.html): botão "Modo criação de mapa" ativa/desativa o modo; no modo, clicar em uma casa **alterna** parede (adicionar/remover). "Exportar mapa" gera o JSON das paredes; o usuário cola em `data/mapConfig.json` e recarrega. Board.setCellWall(x, y, isWall) atualiza o visual da célula.

---

## 6. Ordem de carregamento dos scripts (index.html)

1. board.js  
2. movementSystem.js  
3. combatSystem.js  
4. turnSystem.js  
5. multiplayer.js  
6. game.js  

game.js depende de Board, MovementSystem, CombatSystem, TurnSystem e Multiplayer estarem globais.

---

## 7. Onde alterar o quê

- **Mudar tamanho do tabuleiro ou das casas** → `boardConfig.json`.
- **Mudar mapa (paredes)** → `mapConfig.json` (ou use o **modo criação de mapa** no jogo: botão "Modo criação de mapa", clique para adicionar/remover paredes, "Exportar mapa" e colar em `data/mapConfig.json`).
- **Mudar regras gerais** → `gameRules.json`.
- **Mudar cartas (vida, ataque, passos)** → `cards.json`.
- **Mudar lógica de movimento** → `movementSystem.js`.
- **Mudar lógica de combate** → `combatSystem.js`.
- **Mudar fluxo do jogo ou UI** → `game.js` e/ou `index.html`.
- **Partidas online** → configurar `data/supabaseConfig.json` (Supabase); executar `data/supabase_schema.sql` no projeto Supabase. Lógica em `multiplayer.js`; integração em `game.js`.
