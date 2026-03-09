/**
 * movementSystem.js - Sistema de movimento
 * Controla a movimentação das unidades e valida as regras de movimento.
 * Regras: até 4 casas, direções cima/baixo/esquerda/direita.
 */

const MovementSystem = (function () {
  let rules = null;

  /**
   * Inicializa com as regras do jogo (gameRules.json).
   * @param {Object} gameRules
   */
  function init(gameRules) {
    rules = gameRules || {};
  }

  /**
   * Retorna o deslocamento em (dx, dy) para uma direção.
   * Convenção: y aumenta para baixo no grid (jogador 1 na base = y maior).
   * cima = y diminui, baixo = y aumenta, esquerda = x diminui, direita = x aumenta.
   */
  const DIRECTIONS = {
    cima:    { dx:  0, dy: -1 },
    baixo:   { dx:  0, dy:  1 },
    esquerda: { dx: -1, dy:  0 },
    direita:  { dx:  1, dy:  0 }
  };

  const maxMove = function () {
    return (rules && rules.maxMovementPerUnit != null) ? rules.maxMovementPerUnit : 4;
  };

  /**
   * Verifica se (x, y) está dentro dos limites do tabuleiro.
   */
  function isInBounds(x, y, boardConfig) {
    if (!boardConfig) return false;
    const xMin = boardConfig.xMin != null ? boardConfig.xMin : 1;
    const xMax = boardConfig.xMax != null ? boardConfig.xMax : 16;
    const yMin = boardConfig.yMin != null ? boardConfig.yMin : 1;
    const yMax = boardConfig.yMax != null ? boardConfig.yMax : 32;
    return x >= xMin && x <= xMax && y >= yMin && y <= yMax;
  }

  /**
   * Calcula todas as casas alcançáveis por movimento (até maxMovementPerUnit casas).
   * Apenas cima, baixo, esquerda, direita. Sem diagonais para movimento.
   * @param {number} fromX
   * @param {number} fromY
   * @param {Object} boardConfig
   * @param {Array} unidades - lista de unidades no tabuleiro (para bloquear casas ocupadas)
   * @returns {Array<{x: number, y: number}>}
   */
  /**
   * Calcula todas as casas alcançáveis por movimento.
   * Se a unidade tiver passos definido, usa esse valor; senão usa maxMovementPerUnit das regras.
   * Casas em blockedCells (paredes) não podem ser pisadas.
   */
  function getReachableCells(fromX, fromY, boardConfig, unidades, unit, blockedCells) {
    const max = (unit && unit.passos != null) ? unit.passos : maxMove();
    const occupied = new Set();
    (unidades || []).forEach(u => {
      if (u.x != null && u.y != null) occupied.add(`${u.x},${u.y}`);
    });
    (blockedCells || []).forEach(blocked => {
      const bx = Array.isArray(blocked) ? blocked[0] : blocked.x;
      const by = Array.isArray(blocked) ? blocked[1] : blocked.y;
      if (bx != null && by != null) occupied.add(`${bx},${by}`);
    });

    const reached = new Set();
    reached.add(`${fromX},${fromY}`);
    let frontier = [{ x: fromX, y: fromY, steps: 0 }];

    while (frontier.length > 0) {
      const curr = frontier.shift();
      if (curr.steps >= max) continue;

      Object.values(DIRECTIONS).forEach(({ dx, dy }) => {
        const nx = curr.x + dx;
        const ny = curr.y + dy;
        const key = `${nx},${ny}`;
        if (!isInBounds(nx, ny, boardConfig) || occupied.has(key) || reached.has(key)) return;
        reached.add(key);
        frontier.push({ x: nx, y: ny, steps: curr.steps + 1 });
      });
    }

    reached.delete(`${fromX},${fromY}`);
    return Array.from(reached).map(key => {
      const [x, y] = key.split(',').map(Number);
      return { x, y };
    });
  }

  /**
   * Valida se a unidade pode mover de (fromX, fromY) para (toX, toY).
   * Se unit for passado, usa unit.passos para o limite de passos. Respeita paredes (blockedCells).
   */
  function canMove(fromX, fromY, toX, toY, boardConfig, unidades, unit, blockedCells) {
    if (!isInBounds(toX, toY, boardConfig)) return false;
    const reachable = getReachableCells(fromX, fromY, boardConfig, unidades, unit, blockedCells);
    const found = reachable.some(c => c.x === toX && c.y === toY);
    return found;
  }

  /**
   * Executa o movimento: atualiza posição da unidade no array.
   * Não remove nem adiciona unidades; apenas altera x/y.
   */
  function moveUnit(unit, toX, toY) {
    if (!unit) return false;
    unit.x = toX;
    unit.y = toY;
    return true;
  }

  return {
    init,
    getReachableCells,
    canMove,
    moveUnit,
    isInBounds,
    DIRECTIONS,
    getMaxMovement: maxMove
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MovementSystem;
}
