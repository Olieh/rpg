/**
 * game.js - Controlador principal do jogo
 * Inicializa o jogo, carrega JSON, cria estado e controla o fluxo geral.
 */

const Game = (function () {
  let gameState = null;
  let config = { board: null, rules: null, cards: null, traps: null, map: null };
  let selectedUnit = null;
  let reachableCells = [];
  let attackableCells = [];
  let mapEditMode = false;
  let editableWalls = [];
  /** Modo online: { gameId, playerNumber } ou null se jogo local. */
  let onlineSession = null;
  /** Callback chamado quando o estado é aplicado a partir do servidor (para UI). */
  let onOnlineStateLoaded = null;

  /**
   * Retorna true se a casa (x, y) é bloqueada (parede). Não pode ser pisada nem atacada.
   */
  function isBlocked(x, y) {
    const walls = (config.map && config.map.walls) || [];
    return walls.some(w => (Array.isArray(w) ? w[0] === x && w[1] === y : w.x === x && w.y === y));
  }

  /**
   * Retorna lista de casas bloqueadas para passar aos sistemas (formato [[x,y], ...]).
   */
  function getBlockedCells() {
    return (config.map && config.map.walls) || [];
  }

  /**
   * Ativa ou desativa o modo criação de mapa. No modo mapa, clicar em uma casa alterna parede (adicionar/remover).
   */
  function toggleMapEditMode() {
    mapEditMode = !mapEditMode;
    if (mapEditMode) {
      editableWalls = (config.map && config.map.walls) ? config.map.walls.map(w => Array.isArray(w) ? [w[0], w[1]] : [w.x, w.y]) : [];
      selectedUnit = null;
      reachableCells = [];
      attackableCells = [];
      Board.clearCellStates();
      renderUnits();
      updateMapEditUI();
      return;
    }
    config.map.walls = editableWalls.map(w => [w[0], w[1]]);
    updateMapEditUI();
    renderUnits();
    updateUI();
  }

  /**
   * No modo mapa: alterna parede na casa (x, y).
   */
  function toggleWallAt(x, y) {
    const idx = editableWalls.findIndex(w => (Array.isArray(w) ? w[0] === x && w[1] === y : w.x === x && w.y === y));
    if (idx >= 0) {
      editableWalls.splice(idx, 1);
      Board.setCellWall(x, y, false);
      renderUnits();
    } else {
      editableWalls.push([x, y]);
      Board.setCellWall(x, y, true);
      const el = Board.getCellElement(x, y);
      if (el) { el.innerHTML = ''; el.classList.remove('unit-p1', 'unit-p2', 'trap'); }
    }
    updateMapEditUI();
  }

  /**
   * Atualiza a UI do modo criação de mapa (status e visibilidade dos botões).
   */
  function updateMapEditUI() {
    const statusEl = document.getElementById('game-status');
    const mapPanel = document.getElementById('map-edit-panel');
    const btnMap = document.getElementById('btn-map-edit');
    const btnExport = document.getElementById('btn-export-map');
    const exportArea = document.getElementById('map-export-area');
    if (statusEl) statusEl.textContent = mapEditMode ? `Modo mapa: clique em uma casa para adicionar ou remover parede. Paredes: ${editableWalls.length}` : '';
    if (!mapEditMode) updateUI();
    if (mapPanel) mapPanel.style.display = mapEditMode ? 'block' : 'none';
    if (btnMap) btnMap.textContent = mapEditMode ? 'Sair do modo mapa' : 'Modo criação de mapa';
    const btnPass = document.getElementById('btn-pass-turn');
    if (btnPass) btnPass.style.display = mapEditMode ? 'none' : 'inline-block';
    if (exportArea) exportArea.style.display = 'none';
    if (btnExport) btnExport.style.display = mapEditMode ? 'inline-block' : 'none';
    if (!mapEditMode && exportArea) exportArea.value = '';
  }

  /**
   * Gera JSON do mapa atual (paredes) para colar em data/mapConfig.json.
   */
  function exportMapConfig() {
    const walls = mapEditMode ? editableWalls : (config.map && config.map.walls) || [];
    const json = JSON.stringify({ walls: walls.map(w => Array.isArray(w) ? w : [w.x, w.y]) }, null, 2);
    const exportArea = document.getElementById('map-export-area');
    if (exportArea) {
      exportArea.value = json;
      exportArea.style.display = 'block';
    }
    const btnCopy = document.getElementById('btn-copy-map');
    if (btnCopy) btnCopy.style.display = 'inline-block';
  }

  /**
   * Copia o JSON do mapa para a área de transferência.
   */
  function copyMapToClipboard() {
    const exportArea = document.getElementById('map-export-area');
    if (exportArea && exportArea.value) {
      navigator.clipboard.writeText(exportArea.value).then(() => {
        const btnCopy = document.getElementById('btn-copy-map');
        if (btnCopy) btnCopy.textContent = 'Copiado!';
        setTimeout(() => { if (btnCopy) btnCopy.textContent = 'Copiar JSON'; }, 1500);
      });
    }
  }

  /**
   * Carrega um arquivo JSON via fetch (caminho relativo ao index.html).
   */
  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Falha ao carregar ${path}`);
    return res.json();
  }

  /**
   * Cria o estado inicial do jogo com os dois Reis no tabuleiro.
   * Rei Jogador 1: (9, 17), Rei Jogador 2: (9, 1). Coluna 9, no início do lado de cada jogador.
   */
  function createInitialState(cardsData) {
    const reiDef = (cardsData.tipos || []).find(t => t.id === 'rei');
    const vida = reiDef ? reiDef.vida : 10;
    const ataque = reiDef ? reiDef.ataque : 2;
    const passos = reiDef && reiDef.passos != null ? reiDef.passos : 4;

    const unidades = [
      { id: 'rei1', tipo: 'Rei', vida, ataque, passos, maxVida: vida, habilidade: 'Líder', x: 9, y: 17, dono: 1 },
      { id: 'rei2', tipo: 'Rei', vida, ataque, passos, maxVida: vida, habilidade: 'Líder', x: 9, y: 1, dono: 2 }
    ];

    return {
      turno: 1,
      jogadorAtual: 1,
      unidades,
      armadilhas: [],
      hand1: [],
      hand2: []
    };
  }

  /**
   * Inicializa o jogo: carrega JSON, sistemas e estado.
   */
  async function init() {
    const statusEl = document.getElementById('game-status');
    try {
      const base = 'data/';
      config.board = await loadJSON(base + 'boardConfig.json');
      config.rules = await loadJSON(base + 'gameRules.json');
      config.cards = await loadJSON(base + 'cards.json');
      config.traps = await loadJSON(base + 'traps.json');
      try {
        config.map = await loadJSON(base + 'mapConfig.json');
      } catch (_) {
        config.map = { walls: [] };
      }

      let supabaseConfig = {};
      try {
        supabaseConfig = await loadJSON(base + 'supabaseConfig.json');
      } catch (_) {}
      if (supabaseConfig.supabaseUrl && supabaseConfig.supabaseAnonKey && typeof window.supabase !== 'undefined') {
        Multiplayer.init(supabaseConfig.supabaseUrl, supabaseConfig.supabaseAnonKey);
      }

      const params = new URLSearchParams(window.location.search);
      const gameId = params.get('gameId');
      const playerParam = params.get('player');
      const playerNumber = playerParam === '2' ? 2 : playerParam === '1' ? 1 : null;

      const container = document.getElementById('board-container');
      if (!container) {
        if (statusEl) statusEl.textContent = 'Erro: elemento #board-container não encontrado.';
        return;
      }

      Board.init(config.board, container, config.map);
      MovementSystem.init(config.rules);
      CombatSystem.init(config.rules);
      TurnSystem.init(config.rules);

      if (gameId && playerNumber !== null && Multiplayer.isEnabled()) {
        try {
          const remote = await Multiplayer.getGame(gameId, playerNumber);
          gameState = remote.gameState;
          config.board = remote.boardConfig;
          config.map = remote.mapConfig;
          Board.init(config.board, container, config.map);
          TurnSystem.setState({
            jogadorAtual: gameState.jogadorAtual,
            turno: gameState.turno,
            soldadosInvocadosEsteTurno: 0,
            armadilhasColocadasEsteTurno: 0
          });
          onlineSession = { gameId, playerNumber };
          if (onOnlineStateLoaded) onOnlineStateLoaded(onlineSession);
        } catch (err) {
          console.error(err);
          if (statusEl) statusEl.textContent = 'Erro ao carregar partida: ' + (err.message || err);
          gameState = createInitialState(config.cards);
          TurnSystem.setState({ jogadorAtual: 1, turno: 1, soldadosInvocadosEsteTurno: 0, armadilhasColocadasEsteTurno: 0 });
        }
      } else {
        gameState = createInitialState(config.cards);
        TurnSystem.setState({ jogadorAtual: 1, turno: 1, soldadosInvocadosEsteTurno: 0, armadilhasColocadasEsteTurno: 0 });
      }

      renderUnits();
      updateUI();
      Board.onCellClick(handleCellClick);
      updateMapEditUI();
      updateMultiplayerUI();
    } catch (err) {
      console.error(err);
      if (statusEl) {
        statusEl.textContent = 'Erro ao carregar o jogo. Abra via servidor HTTP (não abra o arquivo direto). Exemplo: na pasta game execute "python -m http.server 8080" e acesse http://localhost:8080';
      }
    }
  }

  /**
   * Retorna SVG em linha para o ícone da unidade (Rei = coroa, Soldado = espada).
   */
  function getUnitIconSvg(tipo) {
    const size = 24;
    if (tipo === 'Rei') {
      return `<svg class="unit-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3a1 1 0 01-1 1H6a1 1 0 01-1-1v-1h14v1z"/></svg>`;
    }
    return `<svg class="unit-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M6.92 5H5l9 9 1-1-5.08-5.09L14 5h-2l-3 3-1-1-2 2 2 2 1-1 3-3v2l-5 5L3 11V9l3.92-4z"/></svg>`;
  }

  /**
   * Desenha todas as unidades no tabuleiro (indicador visual por célula).
   * Cada carta exibe: ícone, valores de vida e ataque, barra de vida.
   */
  function renderUnits() {
    Board.clearCellStates();
    const boardConfig = Board.getConfig();
    if (!boardConfig) return;

    const w = boardConfig.boardWidth || 16;
    const h = boardConfig.boardHeight || 32;
    for (let y = 1; y <= h; y++) {
      for (let x = 1; x <= w; x++) {
        const el = Board.getCellElement(x, y);
        if (el) {
          el.textContent = '';
          el.classList.remove('unit-p1', 'unit-p2', 'trap');
        }
      }
    }

    (gameState.unidades || []).forEach(u => {
      const el = Board.getCellElement(u.x, u.y);
      if (el) {
        const maxVida = u.maxVida != null ? u.maxVida : 10;
        const pct = maxVida > 0 ? Math.max(0, Math.min(100, (u.vida / maxVida) * 100)) : 0;
        const icon = getUnitIconSvg(u.tipo);
        const vidaVal = u.vida != null ? u.vida : 0;
        const atqVal = u.ataque != null ? u.ataque : 0;
        const passosVal = u.passos != null ? u.passos : 4;
        el.innerHTML = `<span class="unit-card-top">A:${atqVal} P:${passosVal}</span><span class="unit-icon-wrap">${icon}</span><span class="unit-stats">V:${vidaVal}</span><div class="unit-life-bar"><div class="unit-life-fill" style="width:${pct}%"></div></div>`;
        el.classList.add(u.dono === 1 ? 'unit-p1' : 'unit-p2');
        el.title = `${u.tipo} P${u.dono} — Vida: ${u.vida}/${maxVida}, Ataque: ${atqVal}, Passos: ${passosVal}`;
      }
    });

    (gameState.armadilhas || []).forEach(a => {
      const el = Board.getCellElement(a.x, a.y);
      if (el) {
        el.classList.add('trap');
        const unitHere = CombatSystem.getUnitAt(a.x, a.y, gameState.unidades);
        if (!unitHere) el.textContent = 'T';
      }
    });
  }

  /**
   * Atualiza texto da UI (turno, jogador, mensagens).
   */
  function updateUI() {
    const jogador = TurnSystem.getCurrentPlayer();
    const turno = TurnSystem.getTurnNumber();
    const el = document.getElementById('game-status');
    if (el) el.textContent = `Turno ${turno} — Jogador ${jogador}`;
  }

  /**
   * Atualiza visibilidade dos controles de multiplayer (links, Atualizar, Criar partida).
   */
  function updateMultiplayerUI() {
    const panel = document.getElementById('multiplayer-panel');
    const btnCreate = document.getElementById('btn-create-online');
    const btnRefresh = document.getElementById('btn-refresh-online');
    const linksPanel = document.getElementById('multiplayer-links');
    const linkInfo = document.getElementById('multiplayer-link-info');
    if (!panel) return;
    if (Multiplayer.isEnabled()) {
      panel.style.display = 'block';
      if (btnCreate) btnCreate.style.display = onlineSession ? 'none' : 'inline-block';
      if (btnRefresh) btnRefresh.style.display = onlineSession ? 'inline-block' : 'none';
      if (linksPanel) linksPanel.style.display = 'none';
      const btnMap = document.getElementById('btn-map-edit');
      if (btnMap) btnMap.style.display = onlineSession ? 'none' : 'inline-block';
      if (linkInfo && onlineSession) {
        linkInfo.style.display = 'block';
        linkInfo.textContent = `Jogador ${onlineSession.playerNumber} — Use "Atualizar" para ver a jogada do adversário.`;
      } else if (linkInfo) {
        linkInfo.style.display = 'none';
      }
    } else {
      panel.style.display = 'none';
    }
  }

  /**
   * Envia o estado atual ao servidor (após movimento, ataque ou passar turno). Em modo online.
   */
  async function syncStateToServer() {
    if (!onlineSession || !gameState) return;
    try {
      const payload = {
        turno: gameState.turno,
        jogadorAtual: gameState.jogadorAtual,
        unidades: gameState.unidades,
        armadilhas: gameState.armadilhas,
        hand1: gameState.hand1,
        hand2: gameState.hand2
      };
      await Multiplayer.submitState(onlineSession.gameId, onlineSession.playerNumber, payload);
    } catch (err) {
      console.error(err);
      const el = document.getElementById('game-status');
      if (el) el.textContent = 'Erro ao salvar: ' + (err.message || err);
    }
  }

  /**
   * Recarrega o estado da partida a partir do servidor (botão Atualizar).
   */
  async function refreshOnlineGame() {
    if (!onlineSession || !Multiplayer.isEnabled()) return;
    const statusEl = document.getElementById('game-status');
    try {
      statusEl.textContent = 'Atualizando…';
      const remote = await Multiplayer.getGame(onlineSession.gameId, onlineSession.playerNumber);
      gameState = remote.gameState;
      config.board = remote.boardConfig;
      config.map = remote.mapConfig;
      const container = document.getElementById('board-container');
      if (container) Board.init(config.board, container, config.map);
      TurnSystem.setState({
        jogadorAtual: gameState.jogadorAtual,
        turno: gameState.turno,
        soldadosInvocadosEsteTurno: 0,
        armadilhasColocadasEsteTurno: 0
      });
      selectedUnit = null;
      reachableCells = [];
      attackableCells = [];
      Board.clearCellStates();
      renderUnits();
      updateUI();
    } catch (err) {
      console.error(err);
      if (statusEl) statusEl.textContent = 'Erro ao atualizar: ' + (err.message || err);
    }
  }

  /**
   * Trata clique na célula: seleção de unidade, movimento ou ataque.
   */
  function handleCellClick(x, y) {
    if (mapEditMode) {
      toggleWallAt(x, y);
      return;
    }

    if (isBlocked(x, y)) return;

    const unit = CombatSystem.getUnitAt(x, y, gameState.unidades);
    const boardConfig = Board.getConfig();
    const blockedCells = getBlockedCells();

    const moveCell = reachableCells.find(c => c.x === x && c.y === y);
    if (moveCell && selectedUnit) {
      MovementSystem.moveUnit(selectedUnit, x, y);
      selectedUnit = null;
      reachableCells = [];
      attackableCells = [];
      Board.clearCellStates();
      renderUnits();
      updateUI();
      syncStateToServer();
      return;
    }

    const attackCell = attackableCells.find(c => c.x === x && c.y === y);
    if (attackCell && selectedUnit) {
      const target = CombatSystem.getUnitAt(x, y, gameState.unidades);
      if (target && target.dono !== selectedUnit.dono) {
        const result = CombatSystem.attack(selectedUnit, target, gameState.unidades);
        if (result.targetDead && target.tipo === 'Rei') {
          const winnerPlayer = selectedUnit.dono;
          selectedUnit = null;
          reachableCells = [];
          attackableCells = [];
          Board.clearCellStates();
          renderUnits();
          syncStateToServer();
          endGame(winnerPlayer);
          return;
        }
        selectedUnit = null;
        reachableCells = [];
        attackableCells = [];
        Board.clearCellStates();
        renderUnits();
        updateUI();
        syncStateToServer();
        return;
      }
    }

    if (unit && unit.dono === TurnSystem.getCurrentPlayer()) {
      selectedUnit = unit;
      reachableCells = MovementSystem.getReachableCells(unit.x, unit.y, boardConfig, gameState.unidades, unit, blockedCells);
      attackableCells = CombatSystem.getAttackableCells(unit.x, unit.y, boardConfig, blockedCells);
      Board.clearCellStates();
      reachableCells.forEach(c => Board.setCellState(c.x, c.y, 'cell-move'));
      attackableCells.forEach(c => Board.setCellState(c.x, c.y, 'cell-attack'));
      Board.setCellState(unit.x, unit.y, 'cell-selected');
      renderUnits();
      /* Reaplica destaques após renderUnits (que chama clearCellStates). */
      reachableCells.forEach(c => Board.setCellState(c.x, c.y, 'cell-move'));
      attackableCells.forEach(c => Board.setCellState(c.x, c.y, 'cell-attack'));
      Board.setCellState(selectedUnit.x, selectedUnit.y, 'cell-selected');
      return;
    }

    selectedUnit = null;
    reachableCells = [];
    attackableCells = [];
    Board.clearCellStates();
    renderUnits();
  }

  /**
   * Condição de vitória: rei inimigo morto.
   */
  function endGame(winnerPlayer) {
    selectedUnit = null;
    reachableCells = [];
    attackableCells = [];
    Board.clearCellStates();
    const el = document.getElementById('game-status');
    if (el) el.textContent = `Jogador ${winnerPlayer} venceu!`;
    Board.onCellClick(() => {});
  }

  /**
   * Passa o turno para o outro jogador.
   */
  function passTurn() {
    TurnSystem.nextTurn();
    if (gameState) {
      gameState.jogadorAtual = TurnSystem.getCurrentPlayer();
      gameState.turno = TurnSystem.getTurnNumber();
    }
    selectedUnit = null;
    reachableCells = [];
    attackableCells = [];
    Board.clearCellStates();
    renderUnits();
    updateUI();
    syncStateToServer();
  }

  /**
   * Cria uma partida online e retorna os links. Mostra o painel de links e opcionalmente redireciona o criador para o link do Jogador 1.
   */
  async function createOnlineGame() {
    if (!Multiplayer.isEnabled()) {
      const el = document.getElementById('game-status');
      if (el) el.textContent = 'Configure Supabase em data/supabaseConfig.json para jogar online.';
      return null;
    }
    const statusEl = document.getElementById('game-status');
    try {
      statusEl.textContent = 'Criando partida…';
      const payload = {
        gameState: createInitialState(config.cards),
        boardConfig: config.board,
        mapConfig: config.map
      };
      const result = await Multiplayer.createGame(payload);
      const linksPanel = document.getElementById('multiplayer-links');
      const linkP1 = document.getElementById('multiplayer-link-p1');
      const linkP2 = document.getElementById('multiplayer-link-p2');
      if (linksPanel) linksPanel.style.display = 'block';
      if (linkP1) { linkP1.value = result.player1Link; linkP1.title = result.player1Link; }
      if (linkP2) { linkP2.value = result.player2Link; linkP2.title = result.player2Link; }
      statusEl.textContent = 'Partida criada. Envie o link do Jogador 2 ao seu amigo e abra o link do Jogador 1 para jogar.';
      return result;
    } catch (err) {
      console.error(err);
      if (statusEl) statusEl.textContent = 'Erro ao criar partida: ' + (err.message || err);
      return null;
    }
  }

  function getState() { return gameState; }
  function getConfig() { return config; }
  function getOnlineSession() { return onlineSession; }
  function setOnOnlineStateLoaded(fn) { onOnlineStateLoaded = fn; }

  return {
    init,
    getState,
    getConfig,
    passTurn,
    renderUnits,
    updateUI,
    toggleMapEditMode,
    exportMapConfig,
    copyMapToClipboard,
    createOnlineGame,
    refreshOnlineGame,
    updateMultiplayerUI,
    getOnlineSession,
    setOnOnlineStateLoaded
  };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Game.init());
} else {
  Game.init();
}
