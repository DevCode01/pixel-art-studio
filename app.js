/**
 * Pixel Art Studio — Full-featured pixel art editor
 * No dependencies, vanilla JavaScript
 */

(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────────────────────
  const state = {
    gridSize: 16,
    pixelSize: 28,
    canvasSize: 16 * 28, // gridSize * pixelSize
    tool: 'paint',
    color: '#ff0000',
    pixels: [],       // flat array of hex colors; '' = transparent
    isDrawing: false,
    history: [],
    historyIndex: -1,
    maxHistory: 50,
  };

  // ── DOM refs ───────────────────────────────────────────────────────────
  const canvas = document.getElementById('pixel-canvas');
  const ctx = canvas.getContext('2d');

  const gridSizeSelect = document.getElementById('grid-size');
  const pixelSizeSlider = document.getElementById('pixel-size');
  const pixelSizeLabel = document.getElementById('pixel-size-label');
  const paletteEl = document.getElementById('palette');
  const customColorInput = document.getElementById('custom-color');
  const currentSwatch = document.getElementById('current-color-swatch');
  const currentHex = document.getElementById('current-color-hex');
  const infoSize = document.getElementById('canvas-info-size');
  const infoZoom = document.getElementById('canvas-info-zoom');
  const infoCoords = document.getElementById('canvas-info-coords');
  const undoBtn = document.getElementById('btn-undo');
 const redoBtn = document.getElementById('btn-redo');
 const clearBtn = document.getElementById('btn-clear');
  const exportBtn = document.getElementById('btn-export');

  const toolBtns = document.querySelectorAll('.tool-btn');

  // ── Hover state ───────────────────────────────────────────
  let hoverPos = null;

  // ── Default palette ────────────────────────────────────────────────────
  const DEFAULT_PALETTE = [
    '#000000', '#ffffff', '#ff0000', '#ff8800', '#ffff00', '#00ff00',
    '#0088ff', '#0000ff', '#8800ff', '#ff00ff', '#ff8888', '#88ff88',
    '#8888ff', '#ffcc88', '#88ccff', '#cc88ff', '#44aa88', '#aa6644',
    '#888888', '#444444', '#cc4444', '#44cc44', '#4444cc', '#cccc44',
    '#44cccc', '#cc44cc', '#eecc88', '#88ccee', '#ccee88', '#ee88cc',
  ];

  // ── Init ───────────────────────────────────────────────────────────────
  function init() {
    initPixels();
    buildPalette();
    render();
    bindEvents();
    updateUI();
    saveState();
  }

  function initPixels() {
    const len = state.gridSize * state.gridSize;
    state.pixels = new Array(len).fill('');
  }

  // ── Palette ────────────────────────────────────────────────────────────
  function buildPalette() {
    paletteEl.innerHTML = '';
    DEFAULT_PALETTE.forEach((hex) => {
      const div = document.createElement('div');
      div.className = 'palette-color' + (hex === state.color ? ' active' : '');
      div.style.background = hex;
      div.dataset.color = hex;
      div.addEventListener('click', () => selectColor(hex));
      paletteEl.appendChild(div);
    });
  }

  function selectColor(hex) {
    state.color = hex;
    customColorInput.value = hex;
    updateUI();
    if (state.tool === 'picker') {
      setTool('paint');
    }
  }

  function updateUI() {
    currentSwatch.style.background = state.color;
    currentHex.textContent = state.color;
    infoSize.textContent = `${state.gridSize}×${state.gridSize}`;
    infoZoom.textContent = `Zoom: ${Math.round(state.pixelSize / 28 * 100)}%`;
    undoBtn.disabled = state.historyIndex <= 0;
    redoBtn.disabled = state.historyIndex >= state.history.length - 1;

    // Palette active state
    document.querySelectorAll('.palette-color').forEach((el) => {
      el.classList.toggle('active', el.dataset.color === state.color);
    });

    // Tool active state
    toolBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === state.tool);
    });
  }

  // ── Rendering ──────────────────────────────────────────────────────────
  function render() {
    const size = state.gridSize * state.pixelSize;
    state.canvasSize = size;
    canvas.width = size;
    canvas.height = size;

    ctx.clearRect(0, 0, size, size);

    // Draw checkerboard background for transparency
    const checkSize = Math.max(4, state.pixelSize / 7);
    for (let r = 0; r < state.gridSize; r++) {
      for (let c = 0; c < state.gridSize; c++) {
        const x = c * state.pixelSize;
        const y = r * state.pixelSize;
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = '#1a1a2e';
        } else {
          ctx.fillStyle = '#222244';
        }
        ctx.fillRect(x, y, state.pixelSize, state.pixelSize);
      }
    }

    // Draw pixels
    for (let r = 0; r < state.gridSize; r++) {
      for (let c = 0; c < state.gridSize; c++) {
        const color = state.pixels[r * state.gridSize + c];
        if (color && color !== '') {
          ctx.fillStyle = color;
          ctx.fillRect(c * state.pixelSize, r * state.pixelSize, state.pixelSize, state.pixelSize);
        }
      }
    }

    // Draw grid lines (thin)
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= state.gridSize; i++) {
      const pos = i * state.pixelSize - 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }

    // Draw hover indicator
    if (hoverPos) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(hoverPos.col * state.pixelSize, hoverPos.row * state.pixelSize, state.pixelSize, state.pixelSize);
    }
  }

  // ── Coordinate helpers ─────────────────────────────────────────────────
  function getGridPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;
    const col = Math.floor(cx / state.pixelSize);
    const row = Math.floor(cy / state.pixelSize);
    if (col < 0 || col >= state.gridSize || row < 0 || row >= state.gridSize) {
      return null;
    }
    return { row, col, idx: row * state.gridSize + col };
  }

  // ── Drawing tools ──────────────────────────────────────────────────────
  function setTool(tool) {
    state.tool = tool;
    canvas.style.cursor = tool === 'picker' ? 'crosshair' : 'crosshair';
    updateUI();
  }

  function applyTool(row, col, idx) {
    if (idx === undefined) idx = row * state.gridSize + col;

    switch (state.tool) {
      case 'paint':
        if (state.pixels[idx] !== state.color) {
          state.pixels[idx] = state.color;
          return true;
        }
        return false;

      case 'erase':
        if (state.pixels[idx] !== '') {
          state.pixels[idx] = '';
          return true;
        }
        return false;

      case 'fill':
        return floodFill(idx, state.pixels[idx], state.color);

      case 'picker':
        const picked = state.pixels[idx] || '';
        if (picked) {
          selectColor(picked);
        }
        return false;
    }
    return false;
  }

  // ── Flood Fill (BFS) ───────────────────────────────────────────────────
  function floodFill(startIdx, targetColor, fillColor) {
    if (targetColor === fillColor || startIdx < 0) return false;
    const size = state.gridSize;
    const visited = new Uint8Array(size * size);
    const queue = [startIdx];
    let changed = false;

    while (queue.length > 0) {
      const idx = queue.shift();
      if (visited[idx]) continue;
      visited[idx] = 1;

      const current = state.pixels[idx];
      // Treat '' (transparent) and '#000000' differently — fill matches exactly
      if (current !== targetColor) continue;

      state.pixels[idx] = fillColor;
      changed = true;

      const r = Math.floor(idx / size);
      const c = idx % size;

      if (r > 0) queue.push(idx - size);
      if (r < size - 1) queue.push(idx + size);
      if (c > 0) queue.push(idx - 1);
      if (c < size - 1) queue.push(idx + 1);
    }
    return changed;
  }

  // ── History (Undo) ─────────────────────────────────────────────────────
  function saveState() {
    const snapshot = state.pixels.slice();
    // Truncate forward history if we branched
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1);
    }
    state.history.push(snapshot);
    if (state.history.length > state.maxHistory) {
      state.history.shift();
    }
    state.historyIndex = state.history.length - 1;
    updateUI();
  }

  function undo() {
    if (state.historyIndex <= 0) return;
    state.historyIndex--;
    state.pixels = state.history[state.historyIndex].slice();
    render();
    updateUI();
  }

  function redo() {
    if (state.historyIndex >= state.history.length - 1) return;
    state.historyIndex++;
    state.pixels = state.history[state.historyIndex].slice();
    render();
    updateUI();
  }

  // ── Clear ──────────────────────────────────────────────────────────────
  function clearCanvas() {
    if (state.pixels.every((p) => p === '')) return;
    for (let i = 0; i < state.pixels.length; i++) state.pixels[i] = '';
    render();
    saveState();
  }

  // ── Export ──────────────────────────────────────────────────────────────
  function exportPNG() {
    // Create an offscreen canvas at actual pixel resolution (1px per pixel cell)
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = state.gridSize;
    exportCanvas.height = state.gridSize;
    const ectx = exportCanvas.getContext('2d');

    // Fill background (we want transparent pixels to be checkered or white?
    // For pixel art, it's better to have them transparent so it works on any background)
    // But we'll fill with white for a clean export
    ectx.fillStyle = '#ffffff';
    ectx.fillRect(0, 0, state.gridSize, state.gridSize);

    for (let r = 0; r < state.gridSize; r++) {
      for (let c = 0; c < state.gridSize; c++) {
        const color = state.pixels[r * state.gridSize + c];
        if (color && color !== '') {
          ectx.fillStyle = color;
          ectx.fillRect(c, r, 1, 1);
        }
      }
    }

    const link = document.createElement('a');
    link.download = `pixel-art-${state.gridSize}x${state.gridSize}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }

  // ── Events ─────────────────────────────────────────────────────────────
  function bindEvents() {
    // Mouse events on canvas
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const pos = getGridPos(e.clientX, e.clientY);
      if (!pos) return;
      const picked = state.pixels[pos.idx] || '';
      if (picked) selectColor(picked);
    });

    canvas.addEventListener('mouseleave', () => {
      if (hoverPos) {
        hoverPos = null;
        infoCoords.textContent = '—';
        render();
      }
    });

    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const pos = getGridPos(e.clientX, e.clientY);
      if (!pos) return;
      state.isDrawing = true;
      const changed = applyTool(pos.row, pos.col, pos.idx);
      if (changed) {
        render();
        saveState();
      } else {
        render();
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      const pos = getGridPos(e.clientX, e.clientY);
      if (pos) {
        infoCoords.textContent = `${pos.row},${pos.col}`;
        // Update hover indicator if position changed
        if (!hoverPos || hoverPos.row !== pos.row || hoverPos.col !== pos.col) {
          hoverPos = pos;
          render();
        }
      } else {
        infoCoords.textContent = '—';
        if (hoverPos) {
          hoverPos = null;
          render();
        }
      }
      if (!state.isDrawing) return;
      if (!pos) return;
      // Don't flood-fill on drag
      if (state.tool === 'fill' || state.tool === 'picker') return;
      const changed = applyTool(pos.row, pos.col, pos.idx);
      if (changed) {
        render();
        // Debounce saves — save on mouseup instead
      }
    });

    window.addEventListener('mouseup', () => {
      if (state.isDrawing) {
        state.isDrawing = false;
        // Save after drag
        if (state.history[state.historyIndex].join(',') !== state.pixels.join(',')) {
          saveState();
        }
      }
    });

    // Touch events for mobile
    let touchActive = false;
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const pos = getGridPos(touch.clientX, touch.clientY);
      if (!pos) return;
      touchActive = true;
      const changed = applyTool(pos.row, pos.col, pos.idx);
      if (changed) { render(); saveState(); } else { render(); }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (!touchActive) return;
      const touch = e.touches[0];
      const pos = getGridPos(touch.clientX, touch.clientY);
      if (!pos) return;
      if (state.tool === 'fill' || state.tool === 'picker') return;
      const changed = applyTool(pos.row, pos.col, pos.idx);
      if (changed) render();
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
      if (touchActive) {
        touchActive = false;
        if (state.history[state.historyIndex].join(',') !== state.pixels.join(',')) {
          saveState();
        }
      }
    });

    // Tool buttons
    toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => setTool(btn.dataset.tool));
    });

    // Grid size
    gridSizeSelect.addEventListener('change', () => {
      const newSize = parseInt(gridSizeSelect.value, 10);
      if (newSize === state.gridSize) return;
      state.gridSize = newSize;
      initPixels();
      render();
      saveState();
      updateUI();
    });

    // Pixel size
    pixelSizeSlider.addEventListener('input', () => {
      state.pixelSize = parseInt(pixelSizeSlider.value, 10);
      pixelSizeLabel.textContent = `${state.pixelSize}px`;
      render();
      updateUI();
    });

    // Custom color
    customColorInput.addEventListener('input', () => {
      selectColor(customColorInput.value);
    });

    // Actions
    clearBtn.addEventListener('click', clearCanvas);
    undoBtn.addEventListener('click', undo);
    redoBtn.addEventListener('click', redo);
    exportBtn.addEventListener('click', exportPNG);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (key === 'p') setTool('paint');
      else if (key === 'e') setTool('erase');
      else if (key === 'f') setTool('fill');
      else if (key === 'i') setTool('picker');
      else if (key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undo(); }
      else if (key === 'z' && !e.ctrlKey && !e.metaKey) undo();
      else if ((key === 'y' && (e.ctrlKey || e.metaKey)) || (key === 'z' && e.shiftKey && (e.ctrlKey || e.metaKey))) { e.preventDefault(); redo(); }
    });
  }

  // ── Start ──────────────────────────────────────────────────────────────
  init();
})();
