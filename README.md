# Jogo Tático de Cartas no Tabuleiro

Jogo tático em turnos no navegador, com **HTML, JavaScript e JSON**. Dois jogadores movem unidades (Rei e Soldados), atacam e colocam armadilhas em um tabuleiro 17×32. Vitória ao eliminar o Rei inimigo.

## Estrutura do projeto

```
/game
  index.html          # Página principal
  /js
    game.js           # Controlador principal, estado, fluxo
    board.js          # Grade, renderização, cliques, paredes
    movementSystem.js # Movimento das unidades (respeita paredes)
    combatSystem.js   # Ataque e dano (respeita paredes)
    turnSystem.js     # Turnos e limites de ações
  /data
    boardConfig.json  # Dimensões do tabuleiro
    mapConfig.json    # Mapa: paredes (casas intransponíveis e não atacáveis)
    gameRules.json    # Regras do jogo
    cards.json        # Definição das cartas (Rei, Soldado)
    traps.json        # Definição das armadilhas

README.md
GAME_SPEC.md         # Regras de negócio detalhadas
ARCHITECTURE.md      # Visão da arquitetura para a IA
AI_RULEBOOK.md       # Manual de operação da IA (Cursor)
```

## Como rodar

1. Sirva a pasta `game` por HTTP (o jogo usa `fetch` para carregar os JSON).
   - Exemplo com Python: `cd game && python -m http.server 8080`
   - Ou use uma extensão “Live Server” no VS Code/Cursor apontando para a pasta `game`.
2. Abra no navegador: `http://localhost:8080` (ou a URL que o servidor indicar).
3. O tabuleiro fica em uma área rolável; role para ver os dois Reis (base = J1, topo = J2).

## Regras resumidas

- **Tabuleiro**: 17×32; Reis na coluna 9, no início do lado de cada jogador (J1 na base, J2 no topo).
- **Vitória**: eliminar o Rei adversário.
- **Turnos**: alternados; por turno: invocar 1 soldado, colocar 1 armadilha, mover e atacar.
- **Movimento**: até 4 casas em cima/baixo/esquerda/direita.
- **Ataque**: alcance 1 casa (8 direções); dano = vida_alvo - ataque_atacante.

Consulte **GAME_SPEC.md** para as regras completas.

## Arquitetura

- **JSON**: dados e configuração (tabuleiro, **mapa/paredes**, cartas, armadilhas, regras).
- **JavaScript**: lógica modular (tabuleiro, movimento, combate, turnos, controlador).
- Novas funcionalidades devem integrar-se aos sistemas existentes sem reescrever tudo.
- **ARCHITECTURE.md** descreve a estrutura do projeto para a IA e para desenvolvedores.

## Documentação para a IA

O arquivo **AI_RULEBOOK.md** na raiz do projeto é o manual de operação da IA: define o fluxo de trabalho, a estrutura obrigatória e as regras para manter documentação e arquitetura. A IA deve ler AI_RULEBOOK.md e GAME_SPEC.md antes de alterar o código e deve atualizar README.md e GAME_SPEC.md sempre que o projeto for modificado.
