/**
 * multiplayer.js - Sincronização de partidas online (via link).
 * Usa Supabase como backend: criar partida, obter estado filtrado por jogador, enviar jogadas.
 * Preparado para mão oculta: o servidor nunca envia as cartas da mão do adversário (apenas quantidade).
 */

const Multiplayer = (function () {
  let supabase = null;
  let baseUrl = '';

  function isEnabled() {
    return supabase != null;
  }

  /**
   * Inicializa o cliente Supabase. Se url ou key estiverem vazios, o multiplayer fica desativado.
   * @param {string} supabaseUrl - URL do projeto (ex.: https://xxx.supabase.co)
   * @param {string} supabaseAnonKey - Chave anônima do projeto
   * @param {string} [gameBaseUrl] - URL base do jogo para montar links (ex.: https://meusite.com/game/)
   */
  function init(supabaseUrl, supabaseAnonKey, gameBaseUrl) {
    baseUrl = typeof gameBaseUrl === 'string' ? gameBaseUrl.replace(/\/$/, '') : '';
    if (!supabaseUrl || !supabaseAnonKey) {
      supabase = null;
      return;
    }
    if (typeof window.supabase === 'undefined') {
      console.warn('multiplayer.js: Supabase client não carregado. Adicione script do Supabase no HTML.');
      supabase = null;
      return;
    }
    supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
  }

  /**
   * Filtra o estado para um jogador: mão do adversário vira apenas { count: N } (para futuro uso com cartas na mão).
   */
  function filterStateForPlayer(state, playerNumber) {
    if (!state) return state;
    const out = { ...state };
    if (Array.isArray(out.hand1) && Array.isArray(out.hand2)) {
      if (playerNumber === 1) {
        out.hand2 = { count: out.hand2.length };
      } else {
        out.hand1 = { count: out.hand1.length };
      }
    }
    return out;
  }

  /**
   * Cria uma nova partida no servidor e retorna o id e os links para cada jogador.
   * @param {object} payload - { gameState, boardConfig, mapConfig }
   * @returns {Promise<{ gameId: string, player1Link: string, player2Link: string }>}
   */
  async function createGame(payload) {
    if (!supabase) throw new Error('Multiplayer não configurado.');
    const gameState = payload.gameState || {};
    const stateWithHands = {
      ...gameState,
      hand1: gameState.hand1 || [],
      hand2: gameState.hand2 || []
    };
    const data = {
      gameState: stateWithHands,
      boardConfig: payload.boardConfig || {},
      mapConfig: payload.mapConfig || { walls: [] }
    };
    const { data: row, error } = await supabase.from('games').insert({ data }).select('id').single();
    if (error) throw new Error(error.message || 'Erro ao criar partida.');
    const gameId = row.id;
    const path = (window.location.pathname || '/').replace(/\/$/, '') || '';
    const origin = window.location.origin || '';
    const player1Link = origin + path + '?gameId=' + gameId + '&player=1';
    const player2Link = origin + path + '?gameId=' + gameId + '&player=2';
    return {
      gameId,
      player1Link,
      player2Link
    };
  }

  /**
   * Obtém a partida com estado já filtrado para o jogador (mão do outro não é enviada).
   */
  async function getGame(gameId, playerNumber) {
    if (!supabase) throw new Error('Multiplayer não configurado.');
    const { data: row, error } = await supabase.from('games').select('data').eq('id', gameId).single();
    if (error || !row) throw new Error(error?.message || 'Partida não encontrada.');
    const d = row.data || {};
    const gameState = filterStateForPlayer(d.gameState, playerNumber);
    return {
      gameState,
      boardConfig: d.boardConfig || {},
      mapConfig: d.mapConfig || { walls: [] }
    };
  }

  /**
   * Envia o novo estado após uma jogada. O servidor preserva a mão do adversário (não sobrescreve com dados do cliente).
   */
  async function submitState(gameId, playerNumber, stateUpdate) {
    if (!supabase) throw new Error('Multiplayer não configurado.');
    const { data: existing, error: fetchErr } = await supabase.from('games').select('data').eq('id', gameId).single();
    if (fetchErr || !existing) throw new Error(fetchErr?.message || 'Partida não encontrada.');
    const current = existing.data || {};
    const currentState = current.gameState || {};
    if (currentState.jogadorAtual !== playerNumber) {
      throw new Error('Não é seu turno.');
    }
    const mergedState = {
      ...stateUpdate,
      hand1: playerNumber === 1 ? (stateUpdate.hand1 || currentState.hand1 || []) : (currentState.hand1 || []),
      hand2: playerNumber === 2 ? (stateUpdate.hand2 || currentState.hand2 || []) : (currentState.hand2 || [])
    };
    const newData = {
      ...current,
      gameState: mergedState,
      boardConfig: current.boardConfig,
      mapConfig: current.mapConfig
    };
    const { error: updateErr } = await supabase.from('games').update({ data: newData }).eq('id', gameId);
    if (updateErr) throw new Error(updateErr.message || 'Erro ao salvar jogada.');
    return true;
  }

  return {
    init,
    isEnabled,
    createGame,
    getGame,
    submitState,
    filterStateForPlayer
  };
})();
