'use strict';

/* ------------------------------------------------------------------ *
 *  Haze — a mesh gradient studio
 *  Canvas radial gradients + draggable anchors + CSS/PNG export.
 * ------------------------------------------------------------------ */

const ART_W = 1200;
const ART_H = 900;
const MAX_POINTS = 6;
const MIN_POINTS = 2;

const PRESETS = [
  {
    name: 'Dusk',
    base: '#140d24',
    spread: 68,
    grain: 24,
    points: [
      { x: 0.18, y: 0.24, color: '#ff7a59' },
      { x: 0.78, y: 0.20, color: '#ffd166' },
      { x: 0.26, y: 0.82, color: '#6c63ff' },
      { x: 0.82, y: 0.78, color: '#2ec4b6' },
    ],
  },
  {
    name: 'Ember',
    base: '#190804',
    spread: 72,
    grain: 30,
    points: [
      { x: 0.20, y: 0.75, color: '#ff4d00' },
      { x: 0.62, y: 0.22, color: '#ff9e00' },
      { x: 0.86, y: 0.55, color: '#ffd60a' },
      { x: 0.42, y: 0.88, color: '#d00000' },
    ],
  },
  {
    name: 'Sorbet',
    base: '#f6efe6',
    spread: 76,
    grain: 18,
    points: [
      { x: 0.18, y: 0.25, color: '#ffafcc' },
      { x: 0.80, y: 0.30, color: '#ffd6a5' },
      { x: 0.72, y: 0.82, color: '#a0c4ff' },
      { x: 0.30, y: 0.72, color: '#bdb2ff' },
    ],
  },
  {
    name: 'Ocean',
    base: '#04121d',
    spread: 72,
    grain: 22,
    points: [
      { x: 0.20, y: 0.30, color: '#00b4d8' },
      { x: 0.62, y: 0.72, color: '#0077b6' },
      { x: 0.86, y: 0.22, color: '#90e0ef' },
      { x: 0.42, y: 0.85, color: '#48cae4' },
    ],
  },
  {
    name: 'Meadow',
    base: '#0a1c13',
    spread: 70,
    grain: 26,
    points: [
      { x: 0.25, y: 0.30, color: '#9ef01a' },
      { x: 0.72, y: 0.20, color: '#70e000' },
      { x: 0.55, y: 0.82, color: '#38b000' },
      { x: 0.86, y: 0.70, color: '#ccff33' },
    ],
  },
  {
    name: 'Ink',
    base: '#0c0e15',
    spread: 70,
    grain: 20,
    points: [
      { x: 0.18, y: 0.25, color: '#4cc9f0' },
      { x: 0.78, y: 0.32, color: '#f72585' },
      { x: 0.48, y: 0.82, color: '#7209b7' },
      { x: 0.86, y: 0.80, color: '#b8c0ff' },
    ],
  },
];

const state = {
  preset: 'Dusk',
  base: '#140d24',
  spread: 68,
  grain: 24,
  points: [],
};

/* ------------------------------------------------------------------ *
 *  DOM
 * ------------------------------------------------------------------ */

const art = document.getElementById('art');
const actx = art.getContext('2d');
const stage = document.getElementById('stage');
const handlesEl = document.getElementById('handles');
const presetName = document.getElementById('presetName');
const paletteEl = document.getElementById('palette');
const presetsEl = document.getElementById('presets');
const addBtn = document.getElementById('addBtn');
const spreadInput = document.getElementById('spread');
const grainInput = document.getElementById('grain');
const spreadVal = document.getElementById('spreadVal');
const grainVal = document.getElementById('grainVal');
const shuffleBtn = document.getElementById('shuffleBtn');
const cssBtn = document.getElementById('cssBtn');
const pngBtn = document.getElementById('pngBtn');
const toastEl = document.getElementById('toast');

let noiseCanvas = null;
let toastTimer = null;

/* ------------------------------------------------------------------ *
 *  Colour helpers
 * ------------------------------------------------------------------ */

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/* ------------------------------------------------------------------ *
 *  Rendering
 * ------------------------------------------------------------------ */

function makeNoise() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 92 + Math.random() * 72;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  noiseCanvas = c;
}

function renderArt(ctx, w, h, data) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = data.base;
  ctx.fillRect(0, 0, w, h);

  const diag = Math.hypot(w, h);
  const radius = Math.max(1, (data.spread / 100) * diag * 0.58);
  const [br, bg, bb] = hexToRgb(data.base);
  const baseLum = (0.2126 * br + 0.7152 * bg + 0.0722 * bb) / 255;
  ctx.globalCompositeOperation = baseLum < 0.4 ? 'screen' : 'source-over';

  for (const p of data.points) {
    const x = p.x * w;
    const y = p.y * h;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, rgba(p.color, 0.96));
    grad.addColorStop(0.4, rgba(p.color, 0.52));
    grad.addColorStop(0.7, rgba(p.color, 0.16));
    grad.addColorStop(1, rgba(p.color, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';

  if (data.grain > 0 && noiseCanvas) {
    const pattern = ctx.createPattern(noiseCanvas, 'repeat');
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = (data.grain / 100) * 0.5;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const vignette = ctx.createRadialGradient(
    w / 2, h / 2, Math.min(w, h) * 0.24,
    w / 2, h / 2, Math.max(w, h) * 0.72
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function render() {
  renderArt(actx, ART_W, ART_H, state);
}

/* ------------------------------------------------------------------ *
 *  Palette UI
 * ------------------------------------------------------------------ */

function colorInput(value, label) {
  const input = document.createElement('input');
  input.type = 'color';
  input.value = value;
  input.setAttribute('aria-label', label);
  return input;
}

function buildPalette() {
  paletteEl.innerHTML = '';

  const baseRow = document.createElement('div');
  baseRow.className = 'palette-row is-base';
  const baseLabel = document.createElement('span');
  baseLabel.className = 'palette-label';
  baseLabel.textContent = 'Base';
  const baseInput = colorInput(state.base, 'Base color');
  const baseHex = document.createElement('span');
  baseHex.className = 'hex';
  baseHex.textContent = state.base.toUpperCase();
  baseInput.addEventListener('input', () => {
    state.base = baseInput.value;
    baseHex.textContent = state.base.toUpperCase();
    setCustom();
    render();
  });
  baseRow.append(baseLabel, baseInput, baseHex);
  paletteEl.append(baseRow);

  state.points.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'palette-row';

    const label = document.createElement('span');
    label.className = 'palette-label';
    label.textContent = String(i + 1).padStart(2, '0');

    const input = colorInput(p.color, `Color anchor ${i + 1}`);
    const hex = document.createElement('span');
    hex.className = 'hex';
    hex.textContent = p.color.toUpperCase();

    input.addEventListener('input', () => {
      p.color = input.value;
      hex.textContent = p.color.toUpperCase();
      const handle = handlesEl.children[i];
      if (handle) handle.style.background = p.color;
      setCustom();
      render();
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-btn';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove color ${i + 1}`);
    remove.disabled = state.points.length <= MIN_POINTS;
    remove.addEventListener('click', () => {
      if (state.points.length <= MIN_POINTS) return;
      state.points.splice(i, 1);
      setCustom();
      buildPalette();
      buildHandles();
      render();
    });

    row.append(label, input, hex, remove);
    paletteEl.append(row);
  });

  addBtn.disabled = state.points.length >= MAX_POINTS;
}

/* ------------------------------------------------------------------ *
 *  Draggable anchors
 * ------------------------------------------------------------------ */

function buildHandles() {
  handlesEl.innerHTML = '';
  state.points.forEach((p, i) => {
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'handle';
    handle.style.left = `${p.x * 100}%`;
    handle.style.top = `${p.y * 100}%`;
    handle.style.background = p.color;
    handle.setAttribute('aria-label', `Color anchor ${i + 1}. Drag or use arrow keys.`);

    const place = () => {
      handle.style.left = `${p.x * 100}%`;
      handle.style.top = `${p.y * 100}%`;
    };

    handle.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      try { handle.setPointerCapture(event.pointerId); } catch (_) { /* synthetic pointers */ }
      handle.classList.add('is-active');

      const move = (ev) => {
        const rect = art.getBoundingClientRect();
        p.x = clamp((ev.clientX - rect.left) / rect.width, 0.04, 0.96);
        p.y = clamp((ev.clientY - rect.top) / rect.height, 0.04, 0.96);
        place();
        setCustom();
        render();
      };

      const up = () => {
        handle.classList.remove('is-active');
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });

    handle.addEventListener('keydown', (event) => {
      const step = event.shiftKey ? 0.04 : 0.01;
      let dx = 0;
      let dy = 0;
      if (event.key === 'ArrowLeft') dx = -step;
      else if (event.key === 'ArrowRight') dx = step;
      else if (event.key === 'ArrowUp') dy = -step;
      else if (event.key === 'ArrowDown') dy = step;
      else return;
      event.preventDefault();
      p.x = clamp(p.x + dx, 0.04, 0.96);
      p.y = clamp(p.y + dy, 0.04, 0.96);
      place();
      setCustom();
      render();
    });

    handlesEl.append(handle);
  });
}

/* ------------------------------------------------------------------ *
 *  Presets
 * ------------------------------------------------------------------ */

function updatePresetActive() {
  for (const btn of presetsEl.querySelectorAll('.preset')) {
    btn.classList.toggle('is-active', btn.dataset.name === state.preset);
  }
}

function buildPresets() {
  presetsEl.innerHTML = '';
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset';
    btn.dataset.name = preset.name;

    const thumb = document.createElement('canvas');
    thumb.width = 160;
    thumb.height = 100;
    thumb.setAttribute('aria-hidden', 'true');
    renderArt(thumb.getContext('2d'), 160, 100, preset);

    const name = document.createElement('span');
    name.textContent = preset.name;

    btn.append(thumb, name);
    btn.addEventListener('click', () => applyPreset(preset.name));
    presetsEl.append(btn);
  }
  updatePresetActive();
}

function applyPreset(name, updateHash = true) {
  const preset = PRESETS.find((p) => p.name === name);
  if (!preset) return;
  state.preset = preset.name;
  state.base = preset.base;
  state.spread = preset.spread;
  state.grain = preset.grain;
  state.points = preset.points.map((p) => ({ ...p }));

  spreadInput.value = String(state.spread);
  grainInput.value = String(state.grain);
  spreadVal.textContent = String(state.spread);
  grainVal.textContent = String(state.grain);
  presetName.textContent = preset.name;

  if (updateHash) {
    history.replaceState(null, '', `#${preset.name.toLowerCase()}`);
  }

  buildPalette();
  buildHandles();
  updatePresetActive();
  render();
}

function setCustom() {
  if (state.preset === null) return;
  state.preset = null;
  presetName.textContent = 'Custom';
  updatePresetActive();
  if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

/* ------------------------------------------------------------------ *
 *  Shuffle
 * ------------------------------------------------------------------ */

function shufflePalette() {
  const dark = Math.random() < 0.78;
  const baseHue = Math.random() * 360;
  const base = dark
    ? hslToHex(baseHue, 28 + Math.random() * 24, 7 + Math.random() * 7)
    : hslToHex(baseHue, 18 + Math.random() * 20, 91 + Math.random() * 4);

  const schemes = [
    [0, 32, 64, 330],
    [0, 90, 180, 270],
    [0, 120, 240, 60],
    [0, 24, 168, 204],
  ];
  const offsets = schemes[Math.floor(Math.random() * schemes.length)];
  const count = Math.random() < 0.35 ? 5 : 4;
  const points = [];

  for (let i = 0; i < count; i++) {
    const offset = offsets[i % offsets.length] + (i >= offsets.length ? 18 : 0);
    const hue = baseHue + offset + (Math.random() * 24 - 12);
    const sat = dark ? 62 + Math.random() * 32 : 52 + Math.random() * 28;
    const light = dark ? 54 + Math.random() * 18 : 64 + Math.random() * 16;
    const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.55 - 0.28);
    const radius = 0.18 + Math.random() * 0.23;
    points.push({
      x: clamp(0.5 + Math.cos(angle) * radius, 0.06, 0.94),
      y: clamp(0.5 + Math.sin(angle) * radius, 0.06, 0.94),
      color: hslToHex(hue, sat, light),
    });
  }

  state.preset = null;
  state.base = base;
  state.spread = Math.round(60 + Math.random() * 20);
  state.grain = Math.round(16 + Math.random() * 20);
  state.points = points;

  spreadInput.value = String(state.spread);
  grainInput.value = String(state.grain);
  spreadVal.textContent = String(state.spread);
  grainVal.textContent = String(state.grain);
  presetName.textContent = 'Custom';

  if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }

  buildPalette();
  buildHandles();
  updatePresetActive();
  render();
}

/* ------------------------------------------------------------------ *
 *  Export
 * ------------------------------------------------------------------ */

function buildCSS() {
  const layers = [...state.points].reverse().map((p) => {
    const x = (p.x * 100).toFixed(1);
    const y = (p.y * 100).toFixed(1);
    return `radial-gradient(circle at ${x}% ${y}%, ${rgba(p.color, 0.95)} 0%, ${rgba(p.color, 0.5)} 38%, transparent 72%)`;
  });

  const [br, bg, bb] = hexToRgb(state.base);
  const lum = (0.2126 * br + 0.7152 * bg + 0.0722 * bb) / 255;
  const blend = lum < 0.4 ? 'background-blend-mode: screen;\n' : '';

  return `/* Made with Haze */\nbackground-color: ${state.base};\nbackground-image:\n  ${layers.join(',\n  ')};\nbackground-repeat: no-repeat;\n${blend}`;
}

async function copyCSS() {
  const text = buildCSS();
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) { /* noop */ }
    ta.remove();
  }
  toast('CSS copied to clipboard');
}

function exportPNG() {
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 1800;
  renderArt(canvas.getContext('2d'), 2400, 1800, state);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'haze-gradient.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    toast('PNG exported — 2400 × 1800');
  }, 'image/png');
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

/* ------------------------------------------------------------------ *
 *  Controls
 * ------------------------------------------------------------------ */

addBtn.addEventListener('click', () => {
  if (state.points.length >= MAX_POINTS) return;
  const hue = Math.random() * 360;
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.2 + Math.random() * 0.24;
  state.points.push({
    x: clamp(0.5 + Math.cos(angle) * radius, 0.08, 0.92),
    y: clamp(0.5 + Math.sin(angle) * radius, 0.08, 0.92),
    color: hslToHex(hue, 68 + Math.random() * 24, 58 + Math.random() * 12),
  });
  setCustom();
  buildPalette();
  buildHandles();
  render();
});

spreadInput.addEventListener('input', () => {
  state.spread = Number(spreadInput.value);
  spreadVal.textContent = String(state.spread);
  setCustom();
  render();
});

grainInput.addEventListener('input', () => {
  state.grain = Number(grainInput.value);
  grainVal.textContent = String(state.grain);
  setCustom();
  render();
});

shuffleBtn.addEventListener('click', shufflePalette);
cssBtn.addEventListener('click', copyCSS);
pngBtn.addEventListener('click', exportPNG);

window.addEventListener('hashchange', () => {
  const preset = PRESETS.find(
    (p) => p.name.toLowerCase() === location.hash.slice(1).toLowerCase()
  );
  if (preset && preset.name !== state.preset) applyPreset(preset.name, false);
});

/* ------------------------------------------------------------------ *
 *  Boot
 * ------------------------------------------------------------------ */

makeNoise();
buildPresets();
const initialPreset = PRESETS.find(
  (p) => p.name.toLowerCase() === location.hash.slice(1).toLowerCase()
);
applyPreset((initialPreset || PRESETS[0]).name, false);
