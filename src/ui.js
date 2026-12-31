/**
 * Responsive HUD, Touch Controls (210x210 Joystick, 140x140 Saltar, 144x120 Accionar),
 * Top-Wide Dialogue Box, Zone/Cycle Pill, Instructions Modal, and Minigame HUD.
 */
export function createUI({ onJump, onAction, onToggleCycle, onFireworksClick }) {
  const style = document.createElement('style');
  style.textContent = `
    .hud-layer {
      position: fixed; inset: 0; pointer-events: none; z-index: 20;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #fff; user-select: none; -webkit-user-select: none;
    }
    .top-bar {
      position: absolute;
      top: calc(12px + env(safe-area-inset-top));
      left: calc(14px + env(safe-area-inset-left));
      right: calc(14px + env(safe-area-inset-right));
      display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;
    }
    .pill {
      pointer-events: auto;
      background: rgba(24, 22, 34, 0.78);
      border: 1.5px solid rgba(255, 226, 148, 0.45);
      border-radius: 14px; padding: 8px 14px;
      backdrop-filter: blur(6px);
      font-size: 14px; font-weight: 600;
      box-shadow: 0 4px 14px rgba(0,0,0,0.3);
    }
    .right-pills { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
    .top-btn-row { display: flex; gap: 6px; align-items: center; }
    .cycle-btn, .fs-btn {
      cursor: pointer; transition: transform 0.1s; color: #fff;
    }
    .cycle-btn:active, .fs-btn:active { transform: scale(0.95); }
    .nye-btn {
      cursor: pointer; color: #ffe787; font-weight: 800;
      border-color: rgba(255, 214, 89, 0.78);
      background: linear-gradient(135deg, rgba(36, 26, 62, 0.92), rgba(56, 38, 86, 0.92));
      transition: transform 0.12s, box-shadow 0.2s;
    }
    .nye-btn.ready {
      background: linear-gradient(135deg, #ffd659, #ff9f43);
      color: #291805; border-color: #fff3b0;
      animation: nyePulse 1.2s infinite alternate;
    }
    @keyframes nyePulse {
      from { transform: scale(1); box-shadow: 0 0 10px rgba(255, 214, 89, 0.6); }
      to { transform: scale(1.05); box-shadow: 0 0 22px rgba(255, 214, 89, 0.95); }
    }
    .mp-badge { font-size: 12px; padding: 6px 10px; opacity: 0.92; }

    /* Romantic Poem Overlay for Dance & Fireworks cinematics */
    .poem-overlay {
      position: fixed; bottom: calc(18px + env(safe-area-inset-bottom)); left: 50%;
      transform: translateX(-50%);
      width: min(680px, 92vw);
      background: linear-gradient(180deg, rgba(22, 17, 38, 0.88), rgba(14, 11, 26, 0.92));
      border: 2px solid rgba(255, 218, 112, 0.72);
      border-radius: 18px; padding: 14px 22px; text-align: center;
      z-index: 46; pointer-events: none; display: none;
      box-shadow: 0 10px 30px rgba(0,0,0,0.55);
      backdrop-filter: blur(6px);
    }
    .poem-overlay.open { display: block; }
    .poem-speaker {
      color: #ffe07d; font-size: 13px; font-weight: 800; letter-spacing: 0.4px; margin-bottom: 6px;
    }
    .poem-text {
      color: #fff8eb; font-size: clamp(14px, 2.4vw, 18px); line-height: 1.48;
      font-style: italic; white-space: pre-line; text-shadow: 0 1px 4px rgba(0,0,0,0.6);
    }
    .top-bar.hidden-by-mg { opacity: 0; pointer-events: none; }

    /* Top-wide dialogue box so it NEVER blocks the animal being viewed */
    .dialogue-box {
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
      width: min(760px, 94vw);
      background: rgba(24, 20, 32, 0.92);
      border: 3px solid #f7cf63;
      border-radius: 18px; padding: 18px 24px;
      display: none; pointer-events: auto; z-index: 40;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .dialogue-box.open { display: flex; justify-content: space-between; align-items: center; gap: 18px; }
    .dialogue-name { color: #ffe07d; font-weight: 800; font-size: 22px; margin-bottom: 6px; }
    .dialogue-text { font-size: 20px; line-height: 1.4; color: #fffdf7; }
    .dialogue-close {
      background: #f2be49; color: #2a1c0b; border: none; border-radius: 12px;
      padding: 12px 18px; font-size: 17px; font-weight: 800; cursor: pointer; flex-shrink: 0;
    }

    /* Prompt Banner */
    .prompt-banner {
      position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%);
      background: rgba(24, 20, 34, 0.85);
      border: 2px solid #f6cf65; border-radius: 14px;
      padding: 9px 18px; font-weight: 700; font-size: 15px;
      display: none; pointer-events: auto; cursor: pointer; z-index: 25;
      box-shadow: 0 6px 18px rgba(0,0,0,0.35);
    }
    .prompt-banner.visible { display: block; }

    /* Large Virtual Joystick (210x210) & Action Buttons (140x140, 144x120) */
    .joystick-zone {
      position: fixed; left: 22px; bottom: 22px;
      width: 210px; height: 210px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.14);
      border: 3px solid rgba(255, 255, 255, 0.42);
      pointer-events: auto; touch-action: none;
      display: flex; align-items: center; justify-content: center;
      z-index: 30;
    }
    .joystick-knob {
      width: 78px; height: 78px; border-radius: 50%;
      background: rgba(255, 198, 214, 0.88);
      border: 3px solid #fff;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      pointer-events: none;
      transform: translate(0px, 0px);
    }
    .action-cluster {
      position: fixed; right: 22px; bottom: 22px;
      display: flex; flex-direction: column; align-items: flex-end; gap: 14px;
      z-index: 30; pointer-events: none;
    }
    .btn-accionar {
      width: 144px; height: 120px; border-radius: 26px;
      background: rgba(114, 194, 232, 0.86);
      border: 3px solid #fff; color: #162a36;
      font-size: 19px; font-weight: 800; cursor: pointer;
      pointer-events: auto; touch-action: manipulation;
      box-shadow: 0 6px 16px rgba(0,0,0,0.35);
    }
    .btn-saltar {
      width: 140px; height: 140px; border-radius: 50%;
      background: rgba(244, 206, 94, 0.88);
      border: 3px solid #fff; color: #362508;
      font-size: 20px; font-weight: 800; cursor: pointer;
      pointer-events: auto; touch-action: manipulation;
      box-shadow: 0 6px 16px rgba(0,0,0,0.35);
    }
    .btn-accionar:active, .btn-saltar:active { transform: scale(0.94); }

    @media (max-width: 960px), (max-height: 540px) {
      .controls-hint { display: none; }
    }
    @media (max-width: 720px) {
      .pill { padding: 6px 10px; font-size: 12px; }
      .mp-badge { font-size: 11px; padding: 5px 8px; }
      .nye-btn { font-size: 12px; padding: 6px 10px; }
      .poem-overlay { padding: 10px 14px; bottom: calc(10px + env(safe-area-inset-bottom)); }
      .poem-speaker { font-size: 12px; }
      .poem-text { font-size: 13.5px; line-height: 1.38; }
      .joystick-zone { width: 150px; height: 150px; left: 12px; bottom: 14px; }
      .joystick-knob { width: 56px; height: 56px; }
      .action-cluster { right: 12px; bottom: 14px; gap: 10px; }
      .btn-accionar { width: 110px; height: 84px; font-size: 15px; border-radius: 20px; }
      .btn-saltar { width: 104px; height: 104px; font-size: 16px; }
      .dialogue-box { padding: 12px 14px; }
      .dialogue-name { font-size: 17px; }
      .dialogue-text { font-size: 15px; }
    }
    /* Mobile Landscape (short viewport height <= 540px): compact, clean & zero overlap! */
    @media (max-height: 540px) {
      .top-bar { top: 6px; left: 8px; right: 8px; }
      .pill { padding: 5px 10px; font-size: 12px; border-radius: 10px; }
      .right-pills { gap: 4px; }
      .mp-badge { font-size: 11px; padding: 4px 8px; }
      .nye-btn { font-size: 11.5px; padding: 5px 9px; }
      .poem-overlay { padding: 8px 14px; bottom: 6px; width: min(560px, 90vw); border-radius: 12px; }
      .poem-speaker { font-size: 11px; margin-bottom: 3px; }
      .poem-text { font-size: 12.5px; line-height: 1.32; }
      .joystick-zone { width: 112px; height: 112px; left: 12px; bottom: 10px; border-width: 2px; }
      .joystick-knob { width: 42px; height: 42px; border-width: 2px; }
      .action-cluster { right: 12px; bottom: 10px; gap: 8px; flex-direction: row; align-items: flex-end; }
      .btn-accionar { width: 88px; height: 64px; font-size: 13px; border-radius: 16px; border-width: 2px; }
      .btn-saltar { width: 74px; height: 74px; font-size: 13px; border-width: 2px; }
      .prompt-banner { bottom: 10px; padding: 6px 12px; font-size: 12px; }
      .dialogue-box { top: 6px; padding: 8px 14px; border-radius: 12px; width: min(560px, 90vw); }
      .dialogue-name { font-size: 15px; margin-bottom: 2px; }
      .dialogue-text { font-size: 14px; line-height: 1.25; }
      .dialogue-close { padding: 7px 12px; font-size: 13px; }
      .mg-hud { top: 6px; padding: 6px 12px; width: min(520px, 88vw); border-radius: 12px; }
      .mg-title { font-size: 14px; }
      .mg-sub { font-size: 12px; }
      .mg-exit { padding: 6px 12px; font-size: 13px; }
      .modal-card { padding: 14px 16px; max-height: 88vh; overflow-y: auto; border-radius: 14px; }
      .modal-card h2 { font-size: 17px; margin-bottom: 6px; }
      .modal-card p { font-size: 13px; margin-bottom: 10px; line-height: 1.35; }
      .btn-primary, .btn-secondary { padding: 8px 14px; font-size: 13px; }
      .pancake-ui { bottom: 6px; padding: 6px 12px; gap: 5px; width: min(360px, 84vw); border-radius: 12px; }
      .pancake-msg { font-size: 13px; min-height: 18px; }
      .pancake-bar-wrap { height: 16px; }
      .pancake-btn { padding: 6px 16px; font-size: 13px; border-radius: 9px; }
      .guitar-overlay { padding-bottom: 6px; }
      .guitar-lanes-box { height: min(170px, 46vh); width: min(400px, 84vw); border-radius: 12px; }
      .guitar-hit-line { bottom: 24px; height: 4px; }
      .guitar-note { width: 34px; height: 16px; }
      .guitar-touch-row { gap: 8px; margin-top: 6px; }
      .guitar-key-btn { width: 76px !important; height: 42px !important; font-size: 12px; border-radius: 10px; }
      .tv-bezel { padding: 8px 10px 10px; border-width: 4px; border-radius: 16px; gap: 4px; }
      .tv-screen { width: min(440px, 56vw); height: min(260px, 66vh); }
      .tv-label { font-size: 10px; }
    }

    /* Minigame Top Banner & Instructions Modal */
    .mg-hud {
      position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
      width: min(680px, 92vw);
      background: rgba(24, 20, 34, 0.90);
      border: 2px solid #f7cf63; border-radius: 16px;
      padding: 12px 18px; display: none; pointer-events: auto; z-index: 45;
      justify-content: space-between; align-items: center; gap: 12px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    }
    .mg-hud.open { display: flex; }
    .mg-title { color: #ffe07d; font-weight: 800; font-size: 17px; }
    .mg-sub { color: #f6f4f0; font-size: 14px; margin-top: 2px; }
    .mg-exit {
      background: #e55b53; color: #fff; border: none; border-radius: 10px;
      padding: 9px 15px; font-weight: 800; cursor: pointer;
    }

    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(12, 10, 20, 0.72);
      display: none; align-items: center; justify-content: center;
      z-index: 60; pointer-events: auto; backdrop-filter: blur(4px);
    }
    .modal-backdrop.open { display: flex; }
    .modal-card {
      width: min(480px, 90vw);
      background: #221d2e; border: 2px solid #f7cf63;
      border-radius: 20px; padding: 24px; text-align: center;
      box-shadow: 0 14px 40px rgba(0,0,0,0.55);
    }
    .modal-card h2 { margin: 0 0 10px; color: #ffe07d; font-size: 22px; }
    .modal-card p { margin: 0 0 18px; line-height: 1.5; font-size: 15px; color: #f4efe6; white-space: pre-line; }
    .modal-actions { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; }
    .btn-primary {
      background: #f4c64b; color: #2b1d07; border: none; border-radius: 12px;
      padding: 11px 22px; font-weight: 800; font-size: 16px; cursor: pointer;
    }
    .btn-secondary {
      background: #423b54; color: #fff; border: 1px solid #72688d; border-radius: 12px;
      padding: 11px 18px; font-weight: 700; font-size: 15px; cursor: pointer;
    }

    /* Guitar Rhythm Lane Overlay */
    .guitar-overlay {
      position: fixed; inset: 0; pointer-events: none; z-index: 48;
      display: none; flex-direction: column; justify-content: flex-end; align-items: center;
      padding-bottom: 18px;
    }
    .guitar-overlay.open { display: flex; }
    .guitar-lanes-box {
      width: min(460px, 92vw); height: 290px; position: relative;
      background: rgba(18, 16, 28, 0.65); border: 2px solid rgba(255, 224, 125, 0.55);
      border-radius: 18px; overflow: hidden; pointer-events: none;
    }
    .guitar-hit-line {
      position: absolute; left: 0; right: 0; bottom: 48px; height: 6px;
      background: rgba(255, 226, 120, 0.85);
    }
    .guitar-note {
      position: absolute; width: 42px; height: 22px; border-radius: 11px;
      transform: translate(-50%, -50%);
      border: 2px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    }
    .guitar-touch-row {
      display: flex; gap: 10px; margin-top: 10px; pointer-events: auto;
    }
    .guitar-key-btn {
      width: 78px; height: 62px; border-radius: 14px; border: 2px solid #fff;
      font-weight: 800; font-size: 15px; color: #fff; cursor: pointer;
      touch-action: manipulation;
    }

    .fade-curtain {
      position: fixed; inset: 0; background: #0c0a14; opacity: 0;
      pointer-events: none; transition: opacity 0.25s ease; z-index: 80;
    }
    .fade-curtain.active { opacity: 1; pointer-events: auto; }

    /* Pancake Cooking Bar & Toast */
    .pancake-ui {
      position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%);
      width: min(480px, 90vw);
      background: rgba(24, 20, 34, 0.90); border: 2px solid #f7cf63;
      border-radius: 18px; padding: 14px 18px;
      display: none; flex-direction: column; align-items: center; gap: 10px;
      z-index: 48; pointer-events: auto;
      box-shadow: 0 8px 26px rgba(0,0,0,0.45);
    }
    .pancake-ui.open { display: flex; }
    .pancake-bar-wrap {
      width: 100%; height: 28px; border-radius: 14px;
      background: #2e293d; border: 2px solid #fff3; position: relative; overflow: hidden;
    }
    .pancake-zone-perfect {
      position: absolute; left: 48%; width: 26%; top: 0; bottom: 0;
      background: linear-gradient(90deg, #52c962, #f5cf52);
    }
    .pancake-zone-burn {
      position: absolute; left: 74%; width: 26%; top: 0; bottom: 0;
      background: rgba(215, 65, 55, 0.72);
    }
    .pancake-needle {
      position: absolute; left: 0%; top: 0; bottom: 0; width: 6px;
      background: #ffffff; box-shadow: 0 0 8px #fff; transform: translateX(-50%);
    }
    .pancake-msg {
      font-size: 20px; font-weight: 800; color: #ffe07d; min-height: 26px; text-align: center;
    }
    .pancake-btn {
      background: #f4c64b; color: #2b1d07; border: none; border-radius: 12px;
      padding: 10px 26px; font-weight: 800; font-size: 17px; cursor: pointer;
    }

    /* Foreground Retro CRT TV for Space Invaders */
    .tv-overlay {
      position: fixed; inset: 0; display: none; align-items: center; justify-content: center;
      z-index: 28; pointer-events: none; background: rgba(12, 10, 18, 0.55);
    }
    .tv-overlay.open { display: flex; }
    .tv-bezel {
      background: linear-gradient(145deg, #3b3742, #232028);
      border: 6px solid #595264; border-radius: 28px;
      padding: 18px 22px 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.75);
      display: flex; flex-direction: column; align-items: center; gap: 8px;
    }
    .tv-screen {
      width: min(640px, 86vw); height: min(440px, 56vh);
      background: #060912; border: 4px solid #121018; border-radius: 14px;
      display: block; image-rendering: pixelated;
    }
    .tv-label { color: #c7bfd4; font-size: 13px; font-weight: 700; letter-spacing: 1px; }
  `;
  document.head.appendChild(style);

  const layer = document.createElement('div');
  layer.className = 'hud-layer';
  layer.innerHTML = `
    <div class="top-bar" id="top-bar">
      <div class="pill controls-hint">Pradera de Ovejitas | WASD/Joystick: Mover | Enter/Accionar: Animalitos | Espacio: Saltar</div>
      <div class="right-pills">
        <button class="pill nye-btn" id="nye-btn">Año Nuevo: --:--:--</button>
        <div class="top-btn-row">
          <button class="pill fs-btn" id="fs-btn" title="Pantalla Completa">Pantalla</button>
        </div>
      </div>
    </div>

    <div class="dialogue-box" id="dialogue-box">
      <div>
        <div class="dialogue-name" id="dialogue-name"></div>
        <div class="dialogue-text" id="dialogue-text"></div>
      </div>
      <button class="dialogue-close" id="dialogue-close">Cerrar</button>
    </div>

    <div class="mg-hud" id="mg-hud">
      <div>
        <div class="mg-title" id="mg-title"></div>
        <div class="mg-sub" id="mg-sub"></div>
      </div>
      <button class="mg-exit" id="mg-exit">Salir</button>
    </div>

    <div class="guitar-overlay" id="guitar-overlay">
      <div class="guitar-lanes-box" id="guitar-lanes-box">
        <div class="guitar-hit-line"></div>
      </div>
      <div class="guitar-touch-row" id="guitar-touch-row"></div>
    </div>

    <div class="pancake-ui" id="pancake-ui">
      <div class="pancake-msg" id="pancake-msg">Arrastra el tarrito de masa a la sartén</div>
      <div class="pancake-bar-wrap">
        <div class="pancake-zone-perfect"></div>
        <div class="pancake-zone-burn"></div>
        <div class="pancake-needle" id="pancake-needle"></div>
      </div>
      <button class="pancake-btn" id="pancake-btn">Echar Masa / Voltear</button>
    </div>

    <div class="tv-overlay" id="tv-overlay">
      <div class="tv-bezel">
        <canvas class="tv-screen" id="tv-canvas" width="560" height="390"></canvas>
        <div class="tv-label">PRADERA TV — SPACE INVADERS (Joystick/A-D: Mover | Accionar: Disparar)</div>
      </div>
    </div>

    <div class="prompt-banner" id="prompt-banner"></div>

    <div class="joystick-zone" id="joystick-zone">
      <div class="joystick-knob" id="joystick-knob"></div>
    </div>

    <div class="action-cluster" id="action-cluster">
      <button class="btn-accionar" id="btn-accionar">Accionar</button>
      <button class="btn-saltar" id="btn-saltar">Saltar</button>
    </div>

    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card">
        <h2 id="modal-title"></h2>
        <p id="modal-body"></p>
        <div class="modal-actions" id="modal-actions"></div>
      </div>
    </div>

    <div class="poem-overlay" id="poem-overlay">
      <div class="poem-speaker" id="poem-speaker"></div>
      <div class="poem-text" id="poem-text"></div>
    </div>

    <div class="fade-curtain" id="fade-curtain"></div>
  `;
  document.body.appendChild(layer);

  const topBar = layer.querySelector('#top-bar');
  const nyeBtn = layer.querySelector('#nye-btn');
  const fsBtn = layer.querySelector('#fs-btn');
  const poemOverlay = layer.querySelector('#poem-overlay');
  const poemSpeaker = layer.querySelector('#poem-speaker');
  const poemText = layer.querySelector('#poem-text');
  const dialogueBox = layer.querySelector('#dialogue-box');
  const dialogueName = layer.querySelector('#dialogue-name');
  const dialogueText = layer.querySelector('#dialogue-text');
  const dialogueClose = layer.querySelector('#dialogue-close');
  const promptBanner = layer.querySelector('#prompt-banner');
  const joyZone = layer.querySelector('#joystick-zone');
  const joyKnob = layer.querySelector('#joystick-knob');
  const actionCluster = layer.querySelector('#action-cluster');
  const btnAccionar = layer.querySelector('#btn-accionar');
  const btnSaltar = layer.querySelector('#btn-saltar');
  const mgHud = layer.querySelector('#mg-hud');
  const mgTitle = layer.querySelector('#mg-title');
  const mgSub = layer.querySelector('#mg-sub');
  const mgExit = layer.querySelector('#mg-exit');
  const modalBackdrop = layer.querySelector('#modal-backdrop');
  const modalTitle = layer.querySelector('#modal-title');
  const modalBody = layer.querySelector('#modal-body');
  const modalActions = layer.querySelector('#modal-actions');
  const guitarOverlay = layer.querySelector('#guitar-overlay');
  const guitarLanesBox = layer.querySelector('#guitar-lanes-box');
  const guitarTouchRow = layer.querySelector('#guitar-touch-row');
  const pancakeUI = layer.querySelector('#pancake-ui');
  const pancakeMsg = layer.querySelector('#pancake-msg');
  const pancakeNeedle = layer.querySelector('#pancake-needle');
  const pancakeBtn = layer.querySelector('#pancake-btn');
  const tvOverlay = layer.querySelector('#tv-overlay');
  const tvCanvas = layer.querySelector('#tv-canvas');
  const fadeCurtain = layer.querySelector('#fade-curtain');

  const joyVec = { x: 0, y: 0 };
  let joyPointerId = null;

  function updateJoy(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyVec.x = dx / maxR;
    joyVec.y = dy / maxR;
  }

  joyZone.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    joyPointerId = e.pointerId;
    joyZone.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyPointerId) {
      e.stopPropagation();
      updateJoy(e.clientX, e.clientY);
    }
  });
  const resetJoy = (e) => {
    if (e.pointerId === joyPointerId) {
      joyPointerId = null;
      joyVec.x = 0;
      joyVec.y = 0;
      joyKnob.style.transform = 'translate(0px, 0px)';
    }
  };
  joyZone.addEventListener('pointerup', resetJoy);
  joyZone.addEventListener('pointercancel', resetJoy);

  btnSaltar.addEventListener('pointerdown', (e) => { e.stopPropagation(); onJump(); });
  btnAccionar.addEventListener('pointerdown', (e) => { e.stopPropagation(); onAction(); });
  promptBanner.addEventListener('click', (e) => { e.stopPropagation(); onAction(); });
  fsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const docEl = document.documentElement;
    const isStandalone = window.matchMedia('(display-mode: fullscreen)').matches || window.navigator.standalone === true;
    if (isStandalone) return;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => showIOSFullscreenTip());
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      } else {
        // iPhone Safari/iOS does not support Web Fullscreen API -> show 2-tap Add to Home Screen guide!
        showIOSFullscreenTip();
      }
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  });
  function showIOSFullscreenTip() {
    modalTitle.textContent = 'Pantalla Completa en iPhone';
    modalBody.textContent = 'En iPhone, iOS bloquea la pantalla completa directa en el navegador.\n\nPara jugar en pantalla completa real:\n1. Toca el botón Compartir abajo en Safari.\n2. Selecciona "Agregar a inicio".\n3. Abre el ícono "Ovejitas" desde tu pantalla de inicio.';
    modalActions.innerHTML = '';
    const ok = document.createElement('button');
    ok.className = 'btn-primary';
    ok.textContent = 'Entendido';
    ok.onclick = (ev) => { ev.stopPropagation(); modalBackdrop.classList.remove('open'); };
    modalActions.appendChild(ok);
    modalBackdrop.classList.add('open');
  }
  // Fullscreen button (with clean iOS instructions)
  const syncFsLabel = () => {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    fsBtn.textContent = isFs ? 'Salir Pantalla' : 'Pantalla';
  };
  document.addEventListener('fullscreenchange', syncFsLabel);
  document.addEventListener('webkitfullscreenchange', syncFsLabel);

  let dialogueOpen = false;
  let onDialogueClosed = null;
  function closeDialogue() {
    dialogueOpen = false;
    dialogueBox.classList.remove('open');
    if (onDialogueClosed) {
      const cb = onDialogueClosed;
      onDialogueClosed = null;
      cb();
    }
  }
  dialogueClose.addEventListener('click', (e) => { e.stopPropagation(); closeDialogue(); });

  // Live New Year's Eve Countdown in Top-Right Corner (clean, no emojis!)
  let nyeReady = new URLSearchParams(window.location.search).get('testNYE') === '1';
  function updateNYECountdown() {
    const now = new Date();
    const isJan1 = now.getMonth() === 0 && now.getDate() === 1;
    if (nyeReady || isJan1) {
      nyeReady = true;
      nyeBtn.textContent = '¡Feliz Año! Presiona aquí';
      nyeBtn.classList.add('ready');
      return;
    }
    const target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((target - now) / 1000));
    if (diffSec <= 0) {
      nyeReady = true;
      nyeBtn.textContent = '¡Feliz Año! Presiona aquí';
      nyeBtn.classList.add('ready');
      return;
    }
    const days = Math.floor(diffSec / 86400);
    const hrs = Math.floor((diffSec % 86400) / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    const timeStr = days > 0 ? `${days}d ${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    nyeBtn.textContent = `Año Nuevo: ${timeStr}`;
    nyeBtn.classList.remove('ready');
  }
  updateNYECountdown();
  setInterval(updateNYECountdown, 1000);

  nyeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (nyeReady) {
      if (onFireworksClick) onFireworksClick();
    } else {
      const now = new Date();
      const target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
      const minsLeft = Math.max(1, Math.ceil((target - now) / 60000));
      modalTitle.textContent = 'Cuenta Regresiva de Año Nuevo';
      modalBody.textContent = `Aún faltan ${minsLeft} minutos para las 12:00.\n\nApenas sean las 12 este botón cambiará a "¡Feliz Año! Presiona aquí" para ver juntos los fuegos artificiales.`;
      modalActions.innerHTML = '';
      const ok = document.createElement('button');
      ok.className = 'btn-primary';
      ok.textContent = 'Esperar a las 12';
      ok.onclick = (ev) => { ev.stopPropagation(); modalBackdrop.classList.remove('open'); };
      const testBtn = document.createElement('button');
      testBtn.className = 'btn-secondary';
      testBtn.textContent = 'Probar Fuegos Artificiales';
      testBtn.onclick = (ev) => {
        ev.stopPropagation();
        modalBackdrop.classList.remove('open');
        if (onFireworksClick) onFireworksClick();
      };
      modalActions.appendChild(ok);
      modalActions.appendChild(testBtn);
      modalBackdrop.classList.add('open');
    }
  });

  return {
    joyVec,
    guitarLanesBox,
    guitarTouchRow,
    pancakeMsg,
    pancakeNeedle,
    pancakeBtn,
    tvCanvas,
    isDialogueOpen() { return dialogueOpen; },
    isModalOpen() { return modalBackdrop.classList.contains('open'); },
    forceNYEReady() { nyeReady = true; updateNYECountdown(); },
    setMPStatus() {},
    showPoemOverlay(speaker, verse) {
      poemSpeaker.textContent = speaker || '';
      poemText.textContent = verse || '';
      poemOverlay.classList.add('open');
    },
    hidePoemOverlay() {
      poemOverlay.classList.remove('open');
    },
    setZoneName() {},
    setCycleLabel() {},
    setPrompt(text) {
      if (text) {
        promptBanner.textContent = `[Enter / Accionar] ${text}`;
        promptBanner.classList.add('visible');
      } else {
        promptBanner.classList.remove('visible');
      }
    },
    showDialogue(name, text, onClose) {
      dialogueOpen = true;
      onDialogueClosed = onClose || null;
      dialogueName.textContent = name;
      dialogueText.textContent = text;
      dialogueBox.classList.add('open');
    },
    closeDialogue,
    setControlsVisible(visible) {
      joyZone.style.display = visible ? 'flex' : 'none';
      actionCluster.style.display = visible ? 'flex' : 'none';
      btnSaltar.style.display = visible ? 'block' : 'none';
      btnAccionar.style.display = visible ? 'block' : 'none';
    },
    setControlsMode(mode) {
      if (mode === 'none') {
        joyZone.style.display = 'none';
        actionCluster.style.display = 'none';
      } else if (mode === 'tv') {
        joyZone.style.display = 'flex';
        actionCluster.style.display = 'flex';
        btnAccionar.style.display = 'block';
        btnSaltar.style.display = 'none';
      } else {
        joyZone.style.display = 'flex';
        actionCluster.style.display = 'flex';
        btnAccionar.style.display = 'block';
        btnSaltar.style.display = 'block';
      }
    },
    setPancakeUIVisible(v) {
      pancakeUI.classList.toggle('open', v);
    },
    setTVOverlayVisible(v) {
      tvOverlay.classList.toggle('open', v);
    },
    showMinigameHUD(title, sub, onExit) {
      mgTitle.textContent = title;
      mgSub.textContent = sub;
      mgHud.classList.add('open');
      topBar.classList.add('hidden-by-mg');
      mgExit.onclick = (e) => { e.stopPropagation(); onExit(); };
    },
    updateMinigameSub(sub) {
      mgSub.textContent = sub;
    },
    hideMinigameHUD() {
      mgHud.classList.remove('open');
      topBar.classList.remove('hidden-by-mg');
    },
    setGuitarOverlayVisible(v) {
      guitarOverlay.classList.toggle('open', v);
    },
    showModal(title, body, buttons) {
      modalTitle.textContent = title;
      modalBody.textContent = body;
      modalActions.innerHTML = '';
      for (const b of buttons) {
        const btn = document.createElement('button');
        btn.className = b.primary ? 'btn-primary' : 'btn-secondary';
        btn.textContent = b.label;
        btn.onclick = (e) => {
          e.stopPropagation();
          modalBackdrop.classList.remove('open');
          if (b.onClick) b.onClick();
        };
        modalActions.appendChild(btn);
      }
      modalBackdrop.classList.add('open');
    },
    hideModal() {
      modalBackdrop.classList.remove('open');
    },
    async fadeTransition(fn) {
      fadeCurtain.classList.add('active');
      await new Promise((r) => setTimeout(r, 240));
      await fn();
      fadeCurtain.classList.remove('active');
    }
  };
}
