# Jogo Tático de Cartas — Especificação (GAME_SPEC)

Documento de **regras de negócio** do jogo. Para o manual de operação da IA (fluxo de trabalho, arquitetura, atualização de documentação), ver **AI_RULEBOOK.md**.

## Tipo de jogo

Jogo tático em turnos baseado em **cartas posicionadas em um tabuleiro**.

---

## Jogadores

- **2 jogadores**: Jogador 1 e Jogador 2.
- **Posições iniciais**:
  - Jogador 1: **parte inferior do tabuleiro**.
  - Jogador 2: **parte superior do tabuleiro**.

---

## Tabuleiro

- **Dimensão**: largura 17, altura 17.
- **Coordenadas**: `(x, y)` com `x = 1..17`, `y = 1..17`.
- **Formato das casas**: retangular (proporção de carta de jogo), configurável em **boardConfig.json** com `cellWidthPx` e `cellHeightPx`.
- **Orientação**: topo = Jogador 2, base = Jogador 1.

---

## Mapa e paredes

- O **mapa** é definido em **mapConfig.json** (em `data/`).
- **Paredes**: casas listadas em `walls` (ex.: `[[1, 1]]`). A casa **(1, 1)** é parede por padrão.
- Regras para parede:
  - **Não pode ser pisada**: nenhuma unidade pode mover para essa casa.
  - **Não pode ser atacada**: a casa não entra nas casas atacáveis.
- Para criar mapas com mais obstáculos, adicione coordenadas em **mapConfig.json** → `walls`.
- **Modo criação de mapa** (na UI): ative com o botão "Modo criação de mapa"; clique em uma casa para adicionar ou remover parede; use "Exportar mapa" para gerar o JSON e cole em `data/mapConfig.json`, depois recarregue a página.

---

## Condição de vitória

Um jogador vence quando o **Rei inimigo morre** (`rei.hp <= 0`). O jogo termina imediatamente e o outro jogador vence.

---

## Tipos de cartas

### Rei

- Cada jogador tem **1 Rei** no tabuleiro no início.
- Atributos: tipo, vida, ataque, **passos**, habilidade, posição, dono.
- Na carta: **ataque** no topo; **passos** (quantidade de casas que pode andar) no topo; vida e barra de vida abaixo.
- Pode mover e atacar. Se o Rei morrer, o jogador perde.

### Soldado

- Unidade de combate **invocável**.
- Atributos: tipo, vida, ataque, **passos**, habilidade, posição, dono.
- Na carta: ataque no topo; passos no topo; vida e barra de vida abaixo.
- Pode mover, atacar e ser invocado durante o turno.

### Armadilha

- Carta especial colocada no tabuleiro.
- Atributos: tipo, efeito, condiçãoDeAtivação, posição, dono.
- Posicionada no tabuleiro; ativa quando a condição ocorre.

---

## Estatísticas das cartas

- **Vida**: 1 a 10.
- **Ataque**: 1 a 10.
- **Passos**: quantidade de casas que a carta pode andar por turno (ex.: 1, 2 ou 4). Definido por tipo em **cards.json**; regra futura pode limitar certas cartas a 1 ou 2 passos.

---

## Sistema de turnos

- Ordem: Jogador 1 → Jogador 2 → Jogador 1 → …
- Por turno o jogador pode:
  - Invocar **1 soldado**
  - Colocar **1 armadilha**
  - Mover unidades
  - Atacar inimigos
- Limites: `maxSoldadosPorTurno = 1`, `maxArmadilhasPorTurno = 1`.

---

## Movimento

- Cada unidade pode mover um número máximo de casas igual ao atributo **passos** da carta (ex.: 4 por padrão).
- **Regra futura**: certas cartas podem ter apenas 1 ou 2 passos (definir em **cards.json**).
- Direções: **cima, baixo, esquerda, direita** (sem diagonais para movimento).

---

## Ataque

- **Alcance**: 1 casa (inclui **diagonais**).
- Área de ataque (8 direções):
  ```
  X X X
  X A X
  X X X
  ```
  (A = atacante, X = casas válidas.)

---

## Combate

- **Dano**: `vida_alvo = vida_alvo - ataque_atacante`.
- Se `vida_alvo <= 0`, a unidade é **removida do tabuleiro**.

---

## Posicionamento inicial

- Apenas os **dois Reis** no tabuleiro.
- Reis na **coluna 9**, no **início do lado** de cada jogador:
  - Rei Jogador 1: **(9, 17)** (base do tabuleiro).
  - Rei Jogador 2: **(9, 1)** (topo do tabuleiro).

---

## Estado do jogo em runtime

Exemplo de estrutura em JavaScript:

```js
gameState = {
  turno: 1,
  jogadorAtual: 1,
  unidades: [],
  armadilhas: [],
  hand1: [],
  hand2: []
}
```

---

## Multiplayer (via link)

- **Modo**: partidas online assíncronas: um jogador cria a partida e recebe dois links (Jogador 1 e Jogador 2). Quem abre cada link joga como esse jogador.
- **Backend**: Supabase (tabela `games`). Configuração em **data/supabaseConfig.json** (`supabaseUrl`, `supabaseAnonKey`). Executar **data/supabase_schema.sql** no projeto Supabase.
- **Sincronização**: após cada jogada (movimento, ataque, passar turno), o estado é enviado ao servidor. O adversário vê a jogada ao clicar em **Atualizar** (ou ao recarregar a página).
- **Mão oculta**: o estado inclui `hand1` e `hand2` (futuro: cartas na mão). O servidor **nunca** envia a mão do adversário ao cliente — apenas a quantidade de cartas, para exibição (ex.: "5 cartas"). Assim, quando houver cartas na mão, um jogador não poderá ver as cartas do outro.
