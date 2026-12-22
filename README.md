# Doomsday Battleworld

Jogo de ação e RPG em 3D para navegador, ambientado no Battleworld de *Secret Wars* (2015). Projeto de fã, sem vínculo com a Marvel.

**Jogar:** abra `battleworld_simulator_v4.html`. É um arquivo só, sem servidor, instalação ou internet.

## O que há dentro

| Sistema | Arquivo |
|---|---|
| Renderizador, pós-processamento, entrada, áudio sintetizado, partículas | `src/01-core.js` |
| Atmosfera, névoa, texturas procedurais, materiais PBR, vegetação | `src/01-visual.js` |
| Personagens articulados, animação, capas, retratos | `src/02-actors.js` |
| Facções, domínios, poderes, itens, inimigos, origens | `src/03-data.js` |
| Eventos, escolhas, personagens e finais | `src/04-story.js` |
| Estado, simulação diária do mundo, salvamento e validação | `src/05-sim.js` |
| Geração procedural dos domínios | `src/06-world.js` |
| Combate, poderes, IA e chefes | `src/07-combat.js` |
| Níveis, câmera, mapa 3D, tela de título | `src/08-game.js` |
| Progresso da história, digitação, transições e resposta visual | `src/09-cena.js`, `src/style-cena.css` |
| Interface | `src/09-ui.js`, `src/style.css`, `src/style-hud.css`, `src/index.html` |
| Estúdio (inspetor e editor) e inicialização | `src/10-dev.js` |

## Compilar

```bash
npm install
```

```bash
npm run build
```

## Criar conteúdo

- **Evento:** acrescente uma entrada em `EV` (`04-story.js`). `poi: 1` o coloca no mundo, `msg: 1` faz com que chegue sozinho, e `sched: [[dias, 'id']]` agenda a consequência.
- **Item, poder ou inimigo:** acrescente em `ITEMS`, `POW` ou `ENEMY` (`03-data.js`). Poderes novos também precisam de um caso em `Player.cast`.
- **Golpe de chefe:** acrescente em `MOVES` (`07-combat.js`) e cite o nome em `BOSS[...].moves`.
- **Ao vivo:** `F2` abre o Estúdio. No console, `BW` expõe a engine.

Os comentários dentro de uma linha longa devem usar `/* */`, nunca `//`.
