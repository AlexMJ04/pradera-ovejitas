import * as THREE from 'three';
import { createSkyDome } from './meshHelpers.js?v=21';
import { createFarmerPlayer, createFarmerBoyPlayer, getBoyPoeticDialogue } from './models.js?v=21';
import {
  buildExteriorWorld, buildHouseF1World, buildHouseF2World,
  buildBarnWorld, buildCoopWorld, buildDuckHouseWorld
} from './worlds.js?v=21';
import { createUI } from './ui.js?v=21';
import { createMinigameManager } from './minigames.js?v=21';
import { createMultiplayer } from './multiplayer.js?v=21';

// --- AUDIO MANAGER (Gesture-safe) ---
function createAudioManager() {
  let unlocked = false;
  let currentTrack = '';
  let pendingTrack = '';
  const bgm = new Audio();
  bgm.loop = true;
  bgm.volume = 0.48;
  let oneShot = null;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (pendingTrack) playBGM(pendingTrack);
  }
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  function playBGM(filename) {
    if (!filename) return;
    pendingTrack = filename;
    if (!unlocked) return;
    if (oneShot && !oneShot.paused) oneShot.pause();
    if (currentTrack === filename && !bgm.paused) return;
    currentTrack = filename;
    bgm.src = `./audio/${filename}`;
    bgm.play().catch(() => { });
  }

  function playSongOnce(filename, onEnded) {
    if (bgm && !bgm.paused) bgm.pause();
    currentTrack = '';
    if (oneShot) oneShot.pause();
    oneShot = new Audio(`./audio/${filename}`);
    oneShot.volume = 0.6;
    oneShot.onended = () => { if (onEnded) onEnded(); };
    if (unlocked) oneShot.play().catch(() => { });
    return oneShot;
  }

  let audioCtx = null;
  function playQuack() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const filt = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1150, now);
      filt.Q.value = 3.2;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(filt).connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch { }
  }

  function playSFX(name) {
    if (!unlocked || !name) return;
    if (name === 'duck') { playQuack(); return; }
    const s = new Audio(`./audio/sfx_${name}.wav`);
    s.volume = 0.65;
    s.play().catch(() => { });
  }

  return { playBGM, playSongOnce, playSFX };
}

// --- SCENE, RENDERER & LIGHTING (Adaptive quality for low-end mobile/laptops!) ---
const isLowEnd = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isLowEnd, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.0 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isLowEnd ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x356e2c, 0.008);
const skyDome = createSkyDome();
scene.add(skyDome.dome);
// Exact Godot IsometricCamera: FOV 38.0, yaw 45 deg, pitch 38 deg, distance 15.5
const camera = new THREE.PerspectiveCamera(38.0, window.innerWidth / window.innerHeight, 0.1, 140);

const hemiLight = new THREE.HemisphereLight(0xffebd0, 0x356e2c, 0.72);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffe6c2, 1.25);
sunLight.position.set(14, 22, 12);
sunLight.castShadow = true;
const shadowRes = isLowEnd ? 512 : 1024;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 75;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

function handleResize() {
  const w = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);

// --- PLAYER, REMOTE PARTNER & WORLDS ---
const girlAvatar = createFarmerPlayer();
const boyAvatar = createFarmerBoyPlayer();
let player = girlAvatar;
let remoteAvatar = boyAvatar;
remoteAvatar.root.visible = false;
scene.add(girlAvatar.root, boyAvatar.root);

let myRole = 'girl'; // 'girl' | 'boy'
let remoteState = { zone: 'exterior', x: -5.5, y: 0, z: 1.4, yaw: 0, moving: false };
let myDanceVote = false;
let partnerDanceVote = false;
const mp = createMultiplayer();

function syncBoyNPCVisibility() {
  // Whenever the boy is controlled by a real player (either locally or remotely), hide the boy NPC!
  const boyIsRealPlayer = (myRole === 'boy') || mp.isPartnerOnline();
  for (const w of Object.values(worlds)) {
    if (w && w.boy && w.boy.root) {
      w.boy.root.visible = !boyIsRealPlayer;
    }
  }
}

const worlds = {
  exterior: buildExteriorWorld(),
  house_f1: buildHouseF1World(),
  house_f2: buildHouseF2World(),
  barn: buildBarnWorld(),
  coop: buildCoopWorld(),
  duck_house: buildDuckHouseWorld(),
};

const ZONE_LABELS = {
  exterior: 'Pradera',
  house_f1: 'Casita - Piso 1',
  house_f2: 'Casita - Habitacion',
  barn: 'Establo Interior',
  coop: 'Gallinero',
  duck_house: 'Casita de Patos',
};

let currentWorld = null;
let dayCycleT = 0.22; // 0..1 (0.22 = sunny day, 0.78 = night)
let isNight = false;
let timeState = 'day'; // 'day' | 'sunset' | 'night'
let bedroomNightState = 'idle'; // 'idle' | 'walking_to_player' | 'waiting_dialogue' | 'walking_to_bed' | 'in_bed'
const bedApproachPos = new THREE.Vector3(-3.1, 0, -3.25);

const audio = createAudioManager();

function syncWorldBGM() {
  if (minigames.isActive()) return;
  const wName = currentWorld ? currentWorld.name : 'exterior';
  if (wName === 'house_f1' || wName === 'house_f2') {
    audio.playBGM(isNight ? 'bgm_casa_noche.mp3' : 'bgm_casa.mp3');
  } else {
    audio.playBGM(isNight ? 'bgm_principal_noche.mp3' : 'bgm_principal.mp3');
  }
}

// --- ORBIT CAMERA STATE (1:1 Godot: yaw 45 deg, pitch 38 deg, distance 15.5, sensitivity 0.15) ---
let yawDeg = 45.0;
let pitchDeg = 38.0;
let camDist = 15.5;
let focusAnimal = null;
const camRaycaster = new THREE.Raycaster();
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();

function enterZone(name, spawn = [-3.0, 0, 1.4]) {
  if (currentWorld) scene.remove(currentWorld.root);
  currentWorld = worlds[name];
  currentWorld.root.visible = true;
  scene.add(currentWorld.root);
  player.root.visible = true;
  player.pos.set(spawn[0], spawn[1] || 0, spawn[2]);
  currentWorld.setNightState(isNight);
  if (currentWorld.setTimeState) currentWorld.setTimeState(timeState);
  ui.setZoneName(ZONE_LABELS[name] || name);
  if (currentWorld.cameraMode === 'interior') {
    camDist = THREE.MathUtils.clamp(camDist, 12.5, 18.0);
  }
  // Reset bedroom night event whenever entering/leaving house_f2
  if (name === 'house_f2' && currentWorld.boy) {
    if (!isNight) {
      bedroomNightState = 'idle';
      currentWorld.boy.setLyingInBed(false);
      currentWorld.boy.pos.copy(currentWorld.boy.homePos);
    } else if (bedroomNightState === 'idle') {
      currentWorld.boy.setLyingInBed(false);
      currentWorld.boy.pos.copy(currentWorld.boy.homePos);
    }
  } else {
    bedroomNightState = 'idle';
  }
  syncWorldBGM();
}

// --- INPUT HANDLING ---
const keys = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'f9') { ui.forceNYEReady(); return; }
  keys.add(k);
  if (minigames.isActive()) {
    minigames.onKeyDown(k);
    if (k === ' ') { e.preventDefault(); minigames.onJumpKey(); }
    if (k === 'enter') { e.preventDefault(); minigames.onActionKey(); }
    return;
  }
  if (k === ' ') { e.preventDefault(); player.jump(); }
  if (k === 'enter') { e.preventDefault(); handleAction(); }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (minigames.isActive()) minigames.onKeyUp(k);
});

let draggingCam = false;
let lastPointerX = 0;
let lastPointerY = 0;
const activePointers = new Map();
let prevPinchDist = 0;

function getPinchDistance() {
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return 0;
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

// Prevent iOS Safari from hijacking 2-finger pinch on the game canvas
renderer.domElement.addEventListener('touchmove', (e) => {
  if (e.touches.length >= 2) e.preventDefault();
}, { passive: false });

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (ui.isModalOpen()) return;
  if (minigames.isActive()) {
    const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    minigames.onPointerDown(ndcX, ndcY);
    if (minigames.isCustomCamera()) return;
  }
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 1) {
    draggingCam = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    prevPinchDist = 0;
  } else if (activePointers.size === 2) {
    draggingCam = false;
    prevPinchDist = getPinchDistance();
  }
});

window.addEventListener('pointermove', (e) => {
  if (minigames.isActive() && minigames.isCustomCamera()) {
    const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    minigames.onPointerMove(ndcX, ndcY);
    return;
  }
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  if (activePointers.size >= 2) {
    const currDist = getPinchDistance();
    if (prevPinchDist > 0 && currDist > 0) {
      const diff = prevPinchDist - currDist;
      const maxD = (currentWorld && currentWorld.cameraMode === 'interior') ? 18.0 : 24.0;
      camDist = THREE.MathUtils.clamp(camDist + diff * 0.035, 5.5, maxD);
    }
    prevPinchDist = currDist;
    return;
  }
  if (!draggingCam) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  // Exact 0.15 sensitivity from Godot isometric_camera.gd
  yawDeg -= dx * 0.15;
  pitchDeg = THREE.MathUtils.clamp(pitchDeg + dy * 0.15, 14.0, 76.0);
});

const onPointerEnd = (e) => {
  if (minigames.isActive()) minigames.onPointerUp();
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) prevPinchDist = 0;
  if (activePointers.size === 1) {
    const remaining = Array.from(activePointers.values())[0];
    draggingCam = true;
    lastPointerX = remaining.x;
    lastPointerY = remaining.y;
  } else if (activePointers.size === 0) {
    draggingCam = false;
  }
};
window.addEventListener('pointerup', onPointerEnd);
window.addEventListener('pointercancel', onPointerEnd);

window.addEventListener('wheel', (e) => {
  const maxD = (currentWorld && currentWorld.cameraMode === 'interior') ? 18.0 : 24.0;
  camDist = THREE.MathUtils.clamp(camDist + (e.deltaY > 0 ? 1.2 : -1.2), 5.5, maxD);
}, { passive: true });

// --- UI & MINIGAMES ---
const ui = createUI({
  onJump: () => {
    if (minigames.isActive()) minigames.onJumpKey();
    else player.jump();
  },
  onAction: () => {
    if (minigames.isActive()) minigames.onActionKey();
    else handleAction();
  },
  onToggleCycle: () => {
    // Cycle cleanly through Día -> Tarde -> Noche -> Día
    if (timeState === 'day') dayCycleT = 0.47;
    else if (timeState === 'sunset') dayCycleT = 0.72;
    else dayCycleT = 0.22;
    applyDayNight(true);
  },
  onFireworksClick: () => {
    if (minigames.isActive()) return;
    if (mp.isPartnerOnline()) mp.sendFireworksTrigger();
    minigames.launchDirect('nye_fireworks');
  }
});

const minigames = createMinigameManager({
  scene,
  ui,
  audio,
  camera,
  player,
  getWorld: () => currentWorld,
  onExitToWorld: () => {
    if (currentWorld) {
      currentWorld.root.visible = true;
      currentWorld.setNightState(isNight);
    }
    player.root.visible = true;
    syncWorldBGM();
  }
});

function findNearestTrigger() {
  if (!currentWorld) return null;
  let best = null;
  let bestD = Infinity;
  for (const t of currentWorld.triggers) {
    const d = Math.hypot(player.pos.x - t.x, player.pos.z - t.z);
    if (d <= t.radius && d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function findNearestAnimal() {
  if (!currentWorld) return null;
  let best = null;
  let bestD = Infinity;
  for (const a of currentWorld.interactables) {
    if (!a.root.visible) continue;
    // Strict close range (1.45m) for sheep, Jaspecito & birds; 2.4m for ducks in pond/nests; 3.5m for barn stalls
    const isDuck = (a.species === 'DUCK' || a.species === 'DUCKLING');
    const maxR = (currentWorld.name === 'barn' && !a.isBoyNPC) ? 3.5 : (isDuck ? 2.4 : 1.45);
    const d = Math.hypot(player.pos.x - a.root.position.x, player.pos.z - a.root.position.z);
    if (d <= maxR && d < bestD) { bestD = d; best = a; }
  }
  return best;
}

function handleAction() {
  if (ui.isDialogueOpen()) {
    ui.closeDialogue();
    focusAnimal = null;
    return;
  }
  if (ui.isModalOpen() || player.climbingStairs) return;

  const trig = findNearestTrigger();
  if (trig) {
    const act = trig.action;
    if (act.type === 'zone') {
      ui.fadeTransition(() => enterZone(act.target, act.spawn));
      return;
    }
    if (act.type === 'stairs_up' || act.type === 'stairs_down') {
      player.climbingStairs = true;
      ui.fadeTransition(() => {
        player.climbingStairs = false;
        enterZone(act.target, act.spawn);
      });
      return;
    }
    if (act.type === 'sleep_bed') {
      if (!isNight) {
        ui.showDialogue('Camita', 'Todavía es de día. ¡Puedes descansar aquí cuando llegue la noche!');
      } else {
        ui.fadeTransition(() => {
          dayCycleT = 0.15;
          applyDayNight(true);
          ui.showDialogue('Camita', '¡Dormiste muy bien! Ya amaneció en la pradera.');
        });
      }
      return;
    }
    if (act.type === 'party_dance') {
      if (!mp.isPartnerOnline()) {
        ui.showModal(
          '✨ Centro de la Fiesta ✨',
          '¿Quieres bailar juntos bajo las luces de Año Nuevo?',
          [
            { label: 'Sí, bailar juntos 💛', primary: true, onClick: () => minigames.launchDirect('nye_dance') },
            { label: 'Ahora no', primary: false }
          ]
        );
      } else {
        ui.showModal(
          '✨ Centro de la Fiesta ✨',
          '¿Quieren bailar juntos bajo las luces de Año Nuevo?\nCuando los dos digan que sí, comenzará el baile especial.',
          [
            {
              label: 'Sí, bailar juntos 💛',
              primary: true,
              onClick: () => {
                myDanceVote = true;
                mp.sendDanceVote(true);
                if (partnerDanceVote) {
                  myDanceVote = false;
                  partnerDanceVote = false;
                  minigames.launchDirect('nye_dance');
                } else {
                  ui.showModal(
                    '✨ Invitación enviada ✨',
                    'Esperando a que tu pareja acepte bailar juntos...',
                    [{ label: 'Cancelar', primary: false, onClick: () => { myDanceVote = false; mp.sendDanceVote(false); } }]
                  );
                }
              }
            },
            { label: 'Ahora no', primary: false, onClick: () => { myDanceVote = false; mp.sendDanceVote(false); } }
          ]
        );
      }
      return;
    }
    if (act.type === 'minigame') {
      minigames.requestStart(act.id, act);
      return;
    }
  }

  const animal = findNearestAnimal();
  if (animal) {
    if (animal.isBoyNPC) {
      animal.facePoint(player.pos);
      const line = animal.lyingInBed
        ? 'Ven a descansar conmigo, cariño... ' + getBoyPoeticDialogue('night', 'house_f2')
        : getBoyPoeticDialogue(timeState, currentWorld ? currentWorld.name : 'exterior');
      ui.showDialogue(animal.animalName, line, () => { focusAnimal = null; });
      return;
    }
    focusAnimal = animal;
    audio.playSFX(animal.sfx);
    const title = animal.animalName || 'Animalito';
    const isAsleep = animal.sleeping || (isNight && animal.sleepDialogue);
    const line = (isAsleep && animal.sleepDialogue) ? animal.sleepDialogue : animal.dialogue;
    ui.showDialogue(title, line, () => { focusAnimal = null; });
  }
}

// --- DAY / AFTERNOON (TARDE) / NIGHT CYCLE (Rich smooth tones & real shadows at all hours) ---
const dayBg = new THREE.Color(0x356e2c);
const sunsetBg = new THREE.Color(0x5e3e28);
const nightBg = new THREE.Color(0x0f1a2b);
const sunDay = new THREE.Color(0xfff1d6);
const sunSunset = new THREE.Color(0xff8a3d);
const sunNight = new THREE.Color(0x88a8ff);
const hemiSkyDay = new THREE.Color(0xfff4dc);
const hemiSkySunset = new THREE.Color(0xffb478);
const hemiSkyNight = new THREE.Color(0x3c5485);
const curBg = new THREE.Color();

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function applyDayNight(forceSync = false) {
  // 0.00..0.38 Day | 0.38..0.56 Sunset (Tarde) | 0.56..0.88 Night | 0.88..1.00 Dawn
  let sunsetFactor = 0.0;
  let nightFactor = 0.0;
  if (dayCycleT >= 0.38 && dayCycleT < 0.48) {
    sunsetFactor = smoothstep(0.38, 0.48, dayCycleT);
  } else if (dayCycleT >= 0.48 && dayCycleT < 0.58) {
    sunsetFactor = 1.0 - smoothstep(0.48, 0.58, dayCycleT);
    nightFactor = smoothstep(0.48, 0.58, dayCycleT);
  } else if (dayCycleT >= 0.58 && dayCycleT < 0.88) {
    nightFactor = 1.0;
  } else if (dayCycleT >= 0.88) {
    nightFactor = 1.0 - smoothstep(0.88, 1.0, dayCycleT);
    sunsetFactor = Math.sin(smoothstep(0.88, 1.0, dayCycleT) * Math.PI) * 0.7;
  }

  const nowNight = nightFactor >= 0.55;
  const newTimeState = nowNight ? 'night' : (sunsetFactor >= 0.25 ? 'sunset' : 'day');
  if (newTimeState !== timeState || forceSync) {
    timeState = newTimeState;
    ui.setCycleLabel(timeState === 'night' ? 'Noche' : (timeState === 'sunset' ? 'Tarde' : 'Día'));
    for (const w of Object.values(worlds)) {
      if (w && w.setTimeState) w.setTimeState(timeState);
    }
  }
  if (nowNight !== isNight || forceSync) {
    isNight = nowNight;
    if (currentWorld) currentWorld.setNightState(isNight);
    if (!isNight && worlds.house_f2 && worlds.house_f2.boy) {
      bedroomNightState = 'idle';
      worlds.house_f2.boy.setLyingInBed(false);
      worlds.house_f2.boy.pos.copy(worlds.house_f2.boy.homePos);
    }
    syncWorldBGM();
  }

  if (minigames.isActive() && minigames.getSkyColor() !== null) {
    const mgId = minigames.getActiveId();
    if (mgId === 'sleep_sheep' || mgId === 'nye_dance' || mgId === 'nye_fireworks') {
      // Cozy starry night with clear silver-blue moonlight so grass, fence, dance & fireworks shine clearly!
      skyDome.dome.visible = false;
      scene.fog.density = 0;
      sunLight.color.setHex(0xb8d0ff);
      sunLight.intensity = 1.05;
      sunLight.position.set(8, 14, 10);
      hemiLight.color.setHex(0x6e8cc2);
      hemiLight.intensity = 0.72;
      scene.background = new THREE.Color(minigames.getSkyColor());
    } else {
      // ALL other minigames are ALWAYS bright daytime regardless of main-world clock!
      const isOutdoorMG = (mgId === 'sheep_herd' || mgId === 'garden_harvest' || mgId === 'duck_seeds' || mgId === 'duck_rescue');
      skyDome.dome.visible = isOutdoorMG;
      scene.fog.density = isOutdoorMG ? 0.006 : 0;
      sunLight.color.setHex(0xfff1d6);
      sunLight.intensity = 1.28;
      sunLight.position.set(14, 22, 12);
      hemiLight.color.setHex(0xfff4dc);
      hemiLight.intensity = 0.78;
      scene.background = new THREE.Color(minigames.getSkyColor());
      if (isOutdoorMG) {
        scene.fog.color.setHex(0xbde6ff);
        skyDome.mat.uniforms.uTopColor.value.setHex(0x3a94e8);
        skyDome.mat.uniforms.uHorizonColor.value.setHex(0xd8f3ff);
        skyDome.mat.uniforms.uBottomColor.value.setHex(0x87ceeb);
      }
    }
    return;
  }

  if (currentWorld && currentWorld.name !== 'exterior') {
    skyDome.dome.visible = false;
    scene.fog.density = 0;
    curBg.setHex(0x241c16);
    scene.background = curBg;
    hemiLight.color.setHex(0xffe9c8);
    hemiLight.intensity = isNight ? 0.48 : 0.62;
    sunLight.color.setHex(0xffe4b8);
    sunLight.intensity = isNight ? 0.32 : 0.45;
    sunLight.position.set(8, 16, 8);
    return;
  }

  skyDome.dome.visible = true;
  scene.fog.density = 0.0075;

  // Smooth sun/moon arc so shadows move naturally across Day, Tarde & Night!
  const sunAngle = dayCycleT * Math.PI * 2;
  sunLight.position.set(
    Math.cos(sunAngle) * 18,
    12 + Math.abs(Math.sin(sunAngle)) * 12,
    12
  );

  // Blend colors: Day -> Sunset (rich orange-gold) -> Night (crisp moonlight blue)
  sunLight.color.copy(sunDay).lerp(sunSunset, sunsetFactor).lerp(sunNight, nightFactor);
  sunLight.intensity = THREE.MathUtils.lerp(1.28, 0.95, sunsetFactor) * (1 - nightFactor) + 0.62 * nightFactor;

  hemiLight.color.copy(hemiSkyDay).lerp(hemiSkySunset, sunsetFactor).lerp(hemiSkyNight, nightFactor);
  hemiLight.intensity = THREE.MathUtils.lerp(0.75, 0.56, sunsetFactor) * (1 - nightFactor) + 0.38 * nightFactor;

  curBg.copy(dayBg).lerp(sunsetBg, sunsetFactor).lerp(nightBg, nightFactor);
  scene.background = curBg;
  scene.fog.color.copy(curBg);
  skyDome.mat.uniforms.uTopColor.value.setHex(0x4a9ee0).lerp(new THREE.Color(0x5a3d6e), sunsetFactor).lerp(new THREE.Color(0x091126), nightFactor);
  skyDome.mat.uniforms.uHorizonColor.value.setHex(0xcbeeff).lerp(new THREE.Color(0xff9a52), sunsetFactor).lerp(new THREE.Color(0x162642), nightFactor);
  skyDome.mat.uniforms.uBottomColor.value.copy(curBg);
}

// --- START GAME & MULTIPLAYER ROLE PICKER ---
enterZone('exterior', [-3.0, 0.0, 1.4]);
applyDayNight(true);
updateOrbitCamera(1.0);

function startWithRole(role) {
  myRole = role;
  if (role === 'boy') {
    player = boyAvatar;
    remoteAvatar = girlAvatar;
    player.pos.set(-5.2, 0, 1.4);
  } else {
    player = girlAvatar;
    remoteAvatar = boyAvatar;
    player.pos.set(-3.0, 0, 1.4);
  }
  player.root.visible = true;
  remoteAvatar.root.visible = false;
  syncBoyNPCVisibility();

  mp.connect({
    role,
    onStatus: (st) => ui.setMPStatus(st),
    onPartnerJoin: () => {
      syncBoyNPCVisibility();
    },
    onPartnerLeave: () => {
      remoteAvatar.root.visible = false;
      partnerDanceVote = false;
      syncBoyNPCVisibility();
    },
    onPartnerPos: (payload) => {
      remoteState = payload;
    },
    onDanceVote: ({ accepted }) => {
      partnerDanceVote = !!accepted;
      if (partnerDanceVote && myDanceVote) {
        myDanceVote = false;
        partnerDanceVote = false;
        ui.hideModal();
        minigames.launchDirect('nye_dance');
      } else if (partnerDanceVote && !minigames.isActive()) {
        const who = myRole === 'girl' ? 'Jaspecito' : 'Tu princesita';
        ui.showModal(
          '✨ Invitación a Bailar ✨',
          `${who} quiere bailar contigo en el Centro de la Fiesta.\n¿Bailamos juntos?`,
          [
            {
              label: '¡Sí, bailar juntos! 💛',
              primary: true,
              onClick: () => {
                myDanceVote = true;
                mp.sendDanceVote(true);
                myDanceVote = false;
                partnerDanceVote = false;
                minigames.launchDirect('nye_dance');
              }
            },
            {
              label: 'Ahora no',
              primary: false,
              onClick: () => { myDanceVote = false; partnerDanceVote = false; mp.sendDanceVote(false); }
            }
          ]
        );
      }
    },
    onFireworksTrigger: () => {
      if (!minigames.isActive()) {
        ui.hideModal();
        minigames.launchDirect('nye_fireworks');
      }
    }
  });
}

// Ask role on launch (Girl or Boy)
const urlRole = new URLSearchParams(window.location.search).get('role');
if (urlRole === 'girl' || urlRole === 'boy') {
  startWithRole(urlRole);
} else {
  ui.showModal(
    '🎆 ¡Feliz Fin de Año en la Pradera! 🎆',
    'Elige tu personaje para celebrar Año Nuevo juntos.\nSi entran los dos, el Granjerito pasará automáticamente a ser controlado en vivo.',
    [
      { label: '🌸 Soy la Granjerita', primary: true, onClick: () => startWithRole('girl') },
      { label: '🤠 Soy el Granjerito', primary: true, onClick: () => startWithRole('boy') },
    ]
  );
}

let lastTime = performance.now();
const moveVec = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const elapsed = now / 1000;

  dayCycleT = (dayCycleT + dt / 240.0) % 1.0;
  applyDayNight(false);

  let ix = ui.joyVec.x;
  let iy = ui.joyVec.y;
  if (keys.has('w') || keys.has('arrowup')) iy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iy += 1;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;

  moveVec.set(0, 0, 0);
  if (Math.hypot(ix, iy) > 0.08) {
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    moveVec.addScaledVector(right, ix);
    moveVec.addScaledVector(forward, -iy);
    if (moveVec.lengthSq() > 1) moveVec.normalize();
  }

  if (minigames.isActive()) {
    ui.setPrompt('');
    remoteAvatar.root.visible = false;
    if (minigames.isCustomCamera()) player.root.visible = false;
    minigames.update(dt, elapsed, moveVec);
    if (!minigames.isCustomCamera() && currentWorld) {
      currentWorld.update(dt, elapsed, player.pos);
      player.update(dt, moveVec, currentWorld.colliders, currentWorld.bounds);
      updateOrbitCamera(dt);
    }
  } else if (currentWorld) {
    if (!ui.isDialogueOpen() && !ui.isModalOpen()) {
      player.update(dt, moveVec, currentWorld.colliders, currentWorld.bounds);
      // Broadcast our live position to partner (~15Hz)
      mp.sendPos({
        zone: currentWorld.name,
        x: player.pos.x,
        y: player.pos.y,
        z: player.pos.z,
        yaw: player.facingYaw,
        moving: moveVec.lengthSq() > 0.001,
      });
      // Physical collision with exterior sheep (circle-circle push-out)
      if (currentWorld.sheepList) {
        for (const s of currentWorld.sheepList) {
          const minD = 0.34 + (s.isPink ? 0.48 : 0.32);
          const dx = player.pos.x - s.pos.x;
          const dz = player.pos.z - s.pos.z;
          const d = Math.hypot(dx, dz);
          if (d < minD && d > 1e-5) {
            const push = minD - d;
            player.pos.x += (dx / d) * push;
            player.pos.z += (dz / d) * push;
          }
        }
      }
      // Physical collision with Jaspecito NPC (only when visible as NPC!)
      if (currentWorld.boy && currentWorld.boy.root.visible && !currentWorld.boy.lyingInBed) {
        const b = currentWorld.boy;
        const minD = 0.72;
        const dx = player.pos.x - b.pos.x;
        const dz = player.pos.z - b.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < minD && d > 1e-5) {
          const push = minD - d;
          player.pos.x += (dx / d) * push;
          player.pos.z += (dz / d) * push;
        }
      }
    }
    // Update remote partner avatar when online & in the same zone
    const showRemote = mp.isPartnerOnline() && remoteState.zone === currentWorld.name;
    remoteAvatar.root.visible = showRemote;
    if (showRemote) {
      remoteAvatar.applyRemoteState(
        remoteState.x, remoteState.y || 0, remoteState.z,
        remoteState.yaw || 0, !!remoteState.moving, dt
      );
    }
    currentWorld.update(dt, elapsed, player.pos);

    // Special Nighttime Bedroom Event: ONLY while in house_f2 at night & boy is NPC!
    if (currentWorld.name === 'house_f2' && currentWorld.boy && currentWorld.boy.root.visible) {
      const boy = currentWorld.boy;
      if (isNight && bedroomNightState === 'idle' && !ui.isDialogueOpen() && !ui.isModalOpen()) {
        bedroomNightState = 'walking_to_player';
      }
      if (bedroomNightState === 'walking_to_player') {
        const dx = boy.pos.x - player.pos.x;
        const dz = boy.pos.z - player.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        const stopPt = new THREE.Vector3(player.pos.x + (dx / dist) * 1.15, 0, player.pos.z + (dz / dist) * 1.15);
        if (boy.walkToward(stopPt, dt, 2.7)) {
          boy.facePoint(player.pos);
          bedroomNightState = 'waiting_dialogue';
          ui.showDialogue('Jaspecito', 'Ven, es hora de dormir cariño.', () => {
            bedroomNightState = 'walking_to_bed';
          });
        }
      } else if (bedroomNightState === 'walking_to_bed') {
        if (boy.walkToward(bedApproachPos, dt, 2.5)) {
          boy.setLyingInBed(true);
          bedroomNightState = 'in_bed';
        }
      }
    }

    const trig = findNearestTrigger();
    const nearAnimal = trig ? null : findNearestAnimal();
    ui.setPrompt(trig ? trig.label : (nearAnimal ? `Hablar con ${nearAnimal.animalName}` : ''));

    updateOrbitCamera(dt);
  }

  renderer.render(scene, camera);
}

function updateOrbitCamera(dt) {
  if (focusAnimal) {
    const ap = focusAnimal.root.position;
    const focusH = focusAnimal.focusHeight || 0.65;
    // If interacting with the 2 posed sheep in the barn, center between both (z = -0.3)
    const lookZ = (focusAnimal.stayPosed && currentWorld && currentWorld.name === 'barn') ? -0.3 : ap.z;
    const lookTarget = new THREE.Vector3(ap.x, ap.y + focusH, lookZ);
    const yaw = focusAnimal.visual ? (focusAnimal.root.rotation.y + focusAnimal.visual.rotation.y) : focusAnimal.root.rotation.y;
    const frontDir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    const distFront = (currentWorld && currentWorld.name === 'barn') ? 2.9 : 2.2;
    const upOff = (currentWorld && currentWorld.name === 'barn') ? 1.45 : 1.05;
    camDesired.copy(lookTarget).addScaledVector(frontDir, distFront).add(new THREE.Vector3(0, upOff, 0));
    camDesired.y = Math.max(0.85, camDesired.y);
    camera.position.lerp(camDesired, Math.min(1, dt * 7.0));
    camera.lookAt(lookTarget);
    return;
  }

  const yaw = THREE.MathUtils.degToRad(yawDeg);
  const pitch = THREE.MathUtils.degToRad(pitchDeg);
  const horiz = Math.cos(pitch) * camDist;
  const vert = Math.sin(pitch) * camDist;

  camTarget.set(player.pos.x, player.pos.y + 0.9, player.pos.z);
  camDesired.set(
    camTarget.x + Math.sin(yaw) * horiz,
    Math.max(0.85, camTarget.y + vert),
    camTarget.z + Math.cos(yaw) * horiz
  );

  if (currentWorld && currentWorld.cameraMode !== 'interior' && currentWorld.raycastWalls && currentWorld.raycastWalls.length) {
    const dir = camDesired.clone().sub(camTarget);
    const len = dir.length();
    if (len > 0.01) {
      camRaycaster.set(camTarget, dir.normalize());
      camRaycaster.far = len;
      const hits = camRaycaster.intersectObjects(currentWorld.raycastWalls, false);
      if (hits.length > 0 && hits[0].distance > 1.2) {
        camDesired.copy(camTarget).addScaledVector(dir, hits[0].distance - 0.35);
      }
    }
  }

  camera.position.lerp(camDesired, Math.min(1, dt * 8.0));
  camera.lookAt(camTarget);
}

requestAnimationFrame(animate);
