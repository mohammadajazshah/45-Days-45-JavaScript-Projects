document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const canvas = document.getElementById('drawingCanvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const wrapper = document.getElementById('canvasWrapper');

  const brushToolBtn = document.getElementById('brushTool');
  const eraserToolBtn = document.getElementById('eraserTool');
  const colorSwatches = document.querySelectorAll('.swatch');
  const colorPicker = document.getElementById('colorPicker');
  const brushSizeInput = document.getElementById('brushSize');
  const sizeValueDisplay = document.getElementById('sizeValue');

  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const clearBtn = document.getElementById('clearBtn');
  const downloadBtn = document.getElementById('downloadBtn');

  // Status Bar Elements
  const statusTool = document.getElementById('statusTool');
  const statusSize = document.getElementById('statusSize');
  const statusColor = document.getElementById('statusColor');

  // Application State (with LocalStorage persistence)
  const STORAGE_KEY = 'canvasStudioPrefs';
  const savedPrefs = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

  const state = {
    isDrawing: false,
    tool: 'brush', // 'brush' | 'eraser'
    color: savedPrefs.color || '#1e293b',
    brushSize: savedPrefs.brushSize || 6,
    history: [],
    redoStack: [],
    maxHistory: 30
  };

  // Initialize Preferences in UI
  function applySavedPreferences() {
    colorPicker.value = state.color;
    brushSizeInput.value = state.brushSize;
    sizeValueDisplay.textContent = `${state.brushSize}px`;
    updateActiveSwatch(state.color);
    updateStatusBar();
  }

  function savePreferences() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        color: state.color,
        brushSize: state.brushSize
      })
    );
  }

  // Fill canvas with crisp white background (so exported PNGs aren't transparent)
  function fillCanvasBackground() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Responsive Canvas Setup with High-DPI support
  function initCanvasSize() {
    const rect = wrapper.getBoundingClientRect();
    const padding = window.innerWidth <= 900 ? 16 : 32;
    const width = Math.floor(rect.width - padding);
    const height = Math.floor(rect.height - padding);

    // Preserve existing artwork on resize
    let tempImage = null;
    if (canvas.width > 0 && canvas.height > 0) {
      tempImage = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }

    canvas.width = width;
    canvas.height = height;

    fillCanvasBackground();
    if (tempImage) {
      ctx.putImageData(tempImage, 0, 0);
    }

    // Save initial blank state if history is empty
    if (state.history.length === 0) {
      saveHistoryState();
    }
  }

  // History Management (Undo / Redo)
  function saveHistoryState() {
    if (state.history.length >= state.maxHistory) {
      state.history.shift();
    }
    state.history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    state.redoStack = [];
    updateHistoryButtons();
  }

  function undo() {
    if (state.history.length <= 1) return;
    const currentState = state.history.pop();
    state.redoStack.push(currentState);
    const previousState = state.history[state.history.length - 1];
    ctx.putImageData(previousState, 0, 0);
    updateHistoryButtons();
  }

  function redo() {
    if (state.redoStack.length === 0) return;
    const nextState = state.redoStack.pop();
    state.history.push(nextState);
    ctx.putImageData(nextState, 0, 0);
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    undoBtn.disabled = state.history.length <= 1;
    redoBtn.disabled = state.redoStack.length === 0;
  }

  // Coordinate Calculation for Pointer Events (Mouse, Touch, Stylus)
  function getPointerCoordinates(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  // Drawing Handlers
  function startDrawing(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return; // Only left-click for mouse
    canvas.setPointerCapture(e.pointerId);
    state.isDrawing = true;

    const { x, y } = getPointerCoordinates(e);

    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = state.brushSize;
    ctx.strokeStyle = state.tool === 'eraser' ? '#ffffff' : state.color;

    ctx.moveTo(x, y);
    // Draw a single dot on tap/click
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function draw(e) {
    if (!state.isDrawing) return;
    const { x, y } = getPointerCoordinates(e);

    // Optional stylus pressure sensitivity
    if (e.pointerType === 'pen' && e.pressure > 0) {
      ctx.lineWidth = Math.max(1, state.brushSize * e.pressure * 1.5);
    } else {
      ctx.lineWidth = state.brushSize;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function stopDrawing(e) {
    if (!state.isDrawing) return;
    state.isDrawing = false;
    ctx.closePath();
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    saveHistoryState();
  }

  // Tool & UI Updates
  function setTool(toolName) {
    state.tool = toolName;
    brushToolBtn.classList.toggle('active', toolName === 'brush');
    eraserToolBtn.classList.toggle('active', toolName === 'eraser');
    canvas.style.cursor = toolName === 'eraser' ? 'cell' : 'crosshair';
    updateStatusBar();
  }

  function setColor(hexColor) {
    state.color = hexColor;
    colorPicker.value = hexColor;
    setTool('brush'); // Automatically switch back to brush when selecting a color
    updateActiveSwatch(hexColor);
    updateStatusBar();
    savePreferences();
  }

  function updateActiveSwatch(hexColor) {
    colorSwatches.forEach((swatch) => {
      const swatchColor = swatch.dataset.color.toLowerCase();
      swatch.classList.toggle('active', swatchColor === hexColor.toLowerCase());
    });
  }

  function updateStatusBar() {
    statusTool.textContent = state.tool === 'brush' ? 'Brush' : 'Eraser';
    statusSize.textContent = `${state.brushSize}px`;
    statusColor.textContent = state.tool === 'eraser' ? 'White (Erase)' : state.color.toUpperCase();
  }

  // Export Artwork as PNG using toBlob()
  function exportCanvasAsPNG() {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      link.download = `artwork-${timestamp}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }

  // Event Listeners — Canvas Pointer Events
  canvas.addEventListener('pointerdown', startDrawing);
  canvas.addEventListener('pointermove', draw);
  canvas.addEventListener('pointerup', stopDrawing);
  canvas.addEventListener('pointercancel', stopDrawing);

  // Event Listeners — Toolbar Controls
  brushToolBtn.addEventListener('click', () => setTool('brush'));
  eraserToolBtn.addEventListener('click', () => setTool('eraser'));

  colorSwatches.forEach((swatch) => {
    swatch.addEventListener('click', () => setColor(swatch.dataset.color));
  });

  colorPicker.addEventListener('input', (e) => setColor(e.target.value));

  brushSizeInput.addEventListener('input', (e) => {
    state.brushSize = Number(e.target.value);
    sizeValueDisplay.textContent = `${state.brushSize}px`;
    updateStatusBar();
    savePreferences();
  });

  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);

  clearBtn.addEventListener('click', () => {
    fillCanvasBackground();
    saveHistoryState();
  });

  downloadBtn.addEventListener('click', exportCanvasAsPNG);

  // Keyboard Shortcuts (B for Brush, E for Eraser, Ctrl+Z Undo, Ctrl+Y Redo)
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    } else if (e.key.toLowerCase() === 'b') {
      setTool('brush');
    } else if (e.key.toLowerCase() === 'e') {
      setTool('eraser');
    }
  });

  // Window Resize Listener
  window.addEventListener('resize', initCanvasSize);

  // Boot App
  applySavedPreferences();
  initCanvasSize();
});