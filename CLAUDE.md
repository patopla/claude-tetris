# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Tetris en JavaScript vanilla + HTML5 Canvas. Sin dependencias, sin `package.json`, sin build, sin linter ni tests. Código, comentarios, UI y README están en español: mantén el texto nuevo en español.

## Ejecutar

Abrir `index.html` directamente en el navegador, o servir la carpeta:

```bash
npx serve .   # o: python3 -m http.server 8000
```

## Arquitectura (`game.js`, un solo script global con `'use strict'`)

- **Tablero**: matriz `ROWS × COLS` (`board`); cada celda es `0` o un índice 1–7 que indexa a la vez `COLORS` y `PIECES` (el índice de la pieza es también su color; ambos arrays tienen `null` en la posición 0). `COLORS` es un `let` que apunta a `skin.colors` de la skin activa. Añadir o cambiar una pieza implica tocar `PIECES` y el array `colors` de las 4 skins.
- **Skins**: objeto `SKINS` (`retro`, `neon`, `pastel`, `pixel`), cada una con `colors`, `background`, `grid` y `drawBlock(context, x, y, color, size, alpha)`. El `drawBlock` global delega en la skin activa; `applySkin(name)` cambia `skin`/`COLORS`, pone `body[data-skin]` y redibuja. La preferencia se guarda en `localStorage` (`tetris-skin`). `draw()`/`drawNext()` pintan el fondo de la skin (no `clearRect`).
- **Piezas**: `{ type, shape, x, y }`, con `shape` como matriz copiada de `PIECES`. `rotateCW` = transpuesta + inversión; `tryRotate` prueba kicks horizontales `[0, -1, 1, -2, 2]` (no es SRS).
- **Ciclo de pieza**: `spawn()` (current = next, genera nueva next, detecta game over si colisiona al aparecer) → movimiento → `lockPiece()` = `merge()` + `clearLines()` + `spawn()`.
- **Bucle**: `loop(ts)` con `requestAnimationFrame` acumula `dropAccum` y baja una fila al superar `dropInterval`. `animId` se cancela en pausa, game over y `init()`; reanudar llama a `loop` a mano con `lastTime` reiniciado.
- **Puntuación/nivel**: `LINE_SCORES[n] * level`; soft drop +1 por fila, hard drop +2 por celda; nivel = `floor(lines/10)+1`; `dropInterval = max(100, 1000 - (level-1)*90)`. El `dropInterval` se recalcula solo en `clearLines`.
- **Entrada**: un único `keydown` global (flechas, `X` rotar, Space hard drop, `P` pausa); ignora teclas si `paused || gameOver` o si el `<select id="skin-select">` tiene foco (se hace `blur()` tras cambiar de skin).
- **Estado**: variables globales declaradas en una línea (`board, current, next, score, ...`) e inicializadas en `init()`, que también sirve de reinicio (botón `#restart-btn`).

## Acoplamientos a tener en cuenta

- Tamaño del canvas: `width`/`height` de `<canvas id="board">` en `index.html` deben ser `COLS*BLOCK` × `ROWS*BLOCK` (hoy 300×600); no se derivan automáticamente.
- `game.js` obtiene elementos del DOM por id (`board`, `next-canvas`, `score`, `lines`, `level`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`, `skin-select`); renombrar ids en `index.html` rompe el script. El overlay se muestra/oculta con la clase `hidden` (definida en `style.css`) y sirve para PAUSA y GAME OVER.
- La vista previa (`drawNext`) usa su propio canvas 120×120 con bloques de 30 px.
