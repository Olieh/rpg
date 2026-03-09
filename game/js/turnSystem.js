/**
 * turnSystem.js - Sistema de turnos
 * Alterna entre jogador 1 e jogador 2. Controla limite de ações por turno.
 */

const TurnSystem = (function () {
  let rules = null;
  let state = {
    jogadorAtual: 1,
    turno: 1,
    soldadosInvocadosEsteTurno: 0,
    armadilhasColocadasEsteTurno: 0
  };

  function init(gameRules) {
    rules = gameRules || {};
  }

  /**
   * Retorna o jogador atual (1 ou 2).
   */
  function getCurrentPlayer() {
    return state.jogadorAtual;
  }

  /**
   * Retorna o número do turno (contador global).
   */
  function getTurnNumber() {
    return state.turno;
  }

  /**
   * Avança para o próximo jogador e incrementa o turno quando volta ao jogador 1.
   */
  function nextTurn() {
    state.jogadorAtual = state.jogadorAtual === 1 ? 2 : 1;
    if (state.jogadorAtual === 1) {
      state.turno++;
    }
    state.soldadosInvocadosEsteTurno = 0;
    state.armadilhasColocadasEsteTurno = 0;
    return state.jogadorAtual;
  }

  /**
   * Pode invocar mais um soldado neste turno?
   */
  function canInvokeSoldier() {
    const max = (rules && rules.maxSoldadosPorTurno != null) ? rules.maxSoldadosPorTurno : 1;
    return state.soldadosInvocadosEsteTurno < max;
  }

  /**
   * Registra uma invocação de soldado no turno atual.
   */
  function registerSoldierInvoked() {
    state.soldadosInvocadosEsteTurno++;
  }

  /**
   * Pode colocar mais uma armadilha neste turno?
   */
  function canPlaceTrap() {
    const max = (rules && rules.maxArmadilhasPorTurno != null) ? rules.maxArmadilhasPorTurno : 1;
    return state.armadilhasColocadasEsteTurno < max;
  }

  /**
   * Registra uma armadilha colocada no turno atual.
   */
  function registerTrapPlaced() {
    state.armadilhasColocadasEsteTurno++;
  }

  /**
   * Retorna o estado completo do turno (para persistência ou UI).
   */
  function getState() {
    return { ...state };
  }

  /**
   * Restaura estado do turno (ex.: ao carregar jogo).
   */
  function setState(newState) {
    if (newState) Object.assign(state, newState);
  }

  return {
    init,
    getCurrentPlayer,
    getTurnNumber,
    nextTurn,
    canInvokeSoldier,
    registerSoldierInvoked,
    canPlaceTrap,
    registerTrapPlaced,
    getState,
    setState
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TurnSystem;
}
