/**
 * board.js - Sistema de tabuleiro
 * Responsável por criar a grade, renderizar casas e detectar cliques nas células.
 * Usa boardConfig.json para dimensões.
 */

const Board = (function () {
  let config = null;
  let container = null;
  let cellElements = [];
  let onCellClickCallback = null;

  /**
   * Inicializa o tabuleiro com a configuração carregada.
   * @param {Object} boardConfig - Dados de boardConfig.json
   * @param {HTMLElement} targetContainer - Elemento DOM onde o grid será renderizado
   * @param {Object} [mapConfig] - Opcional. mapConfig.json com walls: [[x,y], ...] para casas intransponíveis (paredes).
   */
  function init(boardConfig, targetContainer, mapConfig) {
    config = boardConfig;
    container = targetContainer || document.getElementById('board-container');
    if (!container) return;
    cellElements = [];
    render(mapConfig);
  }

  /**
   * Cria a grade do tabuleiro e insere no DOM.
   * Primeira linha = números das colunas (1 a width). Primeira coluna = números das linhas (1 a height).
   * Casas em mapConfig.walls recebem a classe board-cell-wall (parede: não pode ser pisada nem atacada).
   */
  function render(mapConfig) {
    if (!config || !container) return;
    container.innerHTML = '';
    container.className = 'board-grid';
    const width = config.boardWidth || 16;
    const height = config.boardHeight || 32;
    const cellW = config.cellWidthPx != null ? config.cellWidthPx : (config.cellSizePx || 24);
    const cellH = config.cellHeightPx != null ? config.cellHeightPx : (config.cellSizePx || 24);

    container.style.display = 'grid';
    container.style.gridTemplateColumns = `${cellW}px repeat(${width}, ${cellW}px)`;
    container.style.gridTemplateRows = `${cellH}px repeat(${height}, ${cellH}px)`;
    container.style.width = 'fit-content';

    /* Canto superior esquerdo (vazio). */
    const corner = document.createElement('div');
    corner.className = 'board-axis-cell board-axis-corner';
    corner.style.width = `${cellW}px`;
    corner.style.height = `${cellH}px`;
    corner.style.boxSizing = 'border-box';
    container.appendChild(corner);

    /* Primeira linha: números das colunas (1 a width). */
    for (let x = 1; x <= width; x++) {
      const cell = document.createElement('div');
      cell.className = 'board-axis-cell board-axis-col';
      cell.textContent = x;
      cell.style.width = `${cellW}px`;
      cell.style.height = `${cellH}px`;
      cell.style.boxSizing = 'border-box';
      container.appendChild(cell);
    }

    /* Linhas do jogo: número da linha + células jogáveis. */
    for (let y = 1; y <= height; y++) {
      const rowLabel = document.createElement('div');
      rowLabel.className = 'board-axis-cell board-axis-row';
      rowLabel.textContent = y;
      rowLabel.style.width = `${cellW}px`;
      rowLabel.style.height = `${cellH}px`;
      rowLabel.style.boxSizing = 'border-box';
      container.appendChild(rowLabel);

      for (let x = 1; x <= width; x++) {
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.dataset.x = x;
        cell.dataset.y = y;
        const isWall = mapConfig && mapConfig.walls && (mapConfig.walls.some(w => w[0] === x && w[1] === y));
        if (isWall) cell.classList.add('board-cell-wall');
        cell.style.width = `${cellW}px`;
        cell.style.height = `${cellH}px`;
        cell.style.boxSizing = 'border-box';
        cell.addEventListener('click', () => handleCellClick(x, y));
        container.appendChild(cell);
        if (!cellElements[y]) cellElements[y] = [];
        cellElements[y][x] = cell;
      }
    }
  }

  /**
   * Trata clique em uma célula e notifica o controlador.
   */
  function handleCellClick(x, y) {
    if (typeof onCellClickCallback === 'function') {
      onCellClickCallback(x, y);
    }
  }

  /**
   * Registra callback para cliques nas células.
   * @param {function(number, number)} callback - callback(x, y)
   */
  function onCellClick(callback) {
    onCellClickCallback = callback;
  }

  /**
   * Retorna o elemento DOM da célula em (x, y), se existir.
   */
  function getCellElement(x, y) {
    if (cellElements[y] && cellElements[y][x]) return cellElements[y][x];
    return null;
  }

  /**
   * Atualiza a aparência de uma célula (ex.: destaque de movimento/ataque).
   */
  function setCellState(x, y, state) {
    const el = getCellElement(x, y);
    if (!el) return;
    el.classList.remove('cell-move', 'cell-attack', 'cell-selected');
    if (state) el.classList.add(state);
  }

  /**
   * Limpa estados visuais de todas as células.
   */
  function clearCellStates() {
    if (!config) return;
    const width = config.boardWidth || 16;
    const height = config.boardHeight || 32;
    for (let y = 1; y <= height; y++) {
      for (let x = 1; x <= width; x++) {
        setCellState(x, y, null);
      }
    }
  }

  /**
   * Marca ou desmarca a célula (x, y) como parede. Usado no modo criação de mapa.
   */
  function setCellWall(x, y, isWall) {
    const el = getCellElement(x, y);
    if (!el) return;
    if (isWall) el.classList.add('board-cell-wall');
    else el.classList.remove('board-cell-wall');
  }

  /**
   * Retorna a configuração atual do tabuleiro.
   */
  function getConfig() {
    return config;
  }

  return {
    init,
    render,
    onCellClick,
    getCellElement,
    setCellState,
    setCellWall,
    clearCellStates,
    getConfig
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Board;
}
