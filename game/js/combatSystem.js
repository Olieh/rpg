/**
 * combatSystem.js - Sistema de combate
 * Calcula ataques, aplica dano e remove unidades mortas.
 * Regras: alcance 1 casa (inclui diagonais). Dano: vida_alvo = vida_alvo - ataque_atacante.
 */

const CombatSystem = (function () {
  let rules = null;

  function init(gameRules) {
    rules = gameRules || {};
  }

  /**
   * Alcance de ataque: 1 casa. Inclui as 8 direções (cardeais + diagonais).
   */
  function isInAttackRange(fromX, fromY, toX, toY) {
    const dx = Math.abs(toX - fromX);
    const dy = Math.abs(toY - fromY);
    return dx <= 1 && dy <= 1 && (dx !== 0 || dy !== 0);
  }

  /**
   * Retorna todas as casas que podem ser atacadas a partir de (fromX, fromY).
   * Remove casas bloqueadas (paredes) — não podem ser atacadas.
   */
  function getAttackableCells(fromX, fromY, boardConfig, blockedCells) {
    if (!boardConfig) return [];
    const cells = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const x = fromX + dx;
        const y = fromY + dy;
        if (typeof MovementSystem !== 'undefined' && MovementSystem.isInBounds(x, y, boardConfig)) {
          const isBlocked = (blockedCells || []).some(b => {
            const bx = Array.isArray(b) ? b[0] : b.x;
            const by = Array.isArray(b) ? b[1] : b.y;
            return bx === x && by === y;
          });
          if (!isBlocked) cells.push({ x, y });
        }
      }
    }
    return cells;
  }

  /**
   * Encontra a unidade em (x, y) no array de unidades.
   */
  function getUnitAt(x, y, unidades) {
    return (unidades || []).find(u => u.x === x && u.y === y) || null;
  }

  /**
   * Verifica se o atacante pode atacar o alvo (alcance e inimigo).
   */
  function canAttack(attacker, target, boardConfig) {
    if (!attacker || !target) return false;
    if (attacker.dono === target.dono) return false;
    return isInAttackRange(attacker.x, attacker.y, target.x, target.y);
  }

  /**
   * Aplica o dano: vida_alvo = vida_alvo - ataque_atacante.
   */
  function applyDamage(attacker, target) {
    if (!attacker || !target) return 0;
    const atk = Math.max(0, attacker.ataque != null ? attacker.ataque : 0);
    const damage = atk;
    const vidaAtual = target.vida != null ? target.vida : 0;
    target.vida = Math.max(0, vidaAtual - damage);
    return damage;
  }

  /**
   * Executa um ataque: aplica dano e remove o alvo do array se vida <= 0.
   * Retorna { success, targetDead, damage }.
   */
  function attack(attacker, target, unidades) {
    const boardConfig = typeof Board !== 'undefined' && Board.getConfig ? Board.getConfig() : null;
    if (!canAttack(attacker, target, boardConfig)) {
      return { success: false, targetDead: false, damage: 0 };
    }
    const damage = applyDamage(attacker, target);
    let targetDead = target.vida <= 0;
    if (targetDead && unidades && Array.isArray(unidades)) {
      const idx = unidades.indexOf(target);
      if (idx !== -1) unidades.splice(idx, 1);
    }
    return { success: true, targetDead, damage };
  }

  return {
    init,
    isInAttackRange,
    getAttackableCells,
    getUnitAt,
    canAttack,
    applyDamage,
    attack
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CombatSystem;
}
