import * as THREE from 'three';
import {
  makeMat, makeEmissiveMat, makeWoodPlankMat, makeHayMat, makeWaterShaderMat,
  addSphere, addBox, addCylinder, addCapsule, addTorus, addPrism, addHayBale, addCollider, addBreezeGrass
} from './meshHelpers.js';
import {
  SHEEP_STYLES, ANIMAL_TYPES,
  createSheep, createFarmAnimal, createHen, createChick, createFarmerPlayer, createFarmerBoy, createDuck, createDuckling
} from './models.js';

const INSTRUCTIONS = {
  sleep_sheep: {
    title: 'Hora de Dormir',
    body: 'Relájate viendo a las ovejitas saltar la cerca bajo las estrellas.\nEl contador sube automáticamente con cada ovejita que salta.\n\nPulsa Salir cuando quieras volver.',
  },
  sheep_herd: {
    title: 'Pastoreo de Ovejitas',
    body: 'Acércate frente a las 6 ovejitas para guiarlas suavemente dentro del corral.\nCuando todas estén adentro, la cerca se cerrará.\n\nPC: WASD / Flechas   |   Teléfono/Web: Joystick táctil',
  },
  garden_harvest: {
    title: 'Huertito y Cestita (45s)',
    body: 'Haz clic (PC) o toca (Teléfono) sobre cada zanahoria o lechuguita para recogerla, y llévala a la cestita con Enter / Accionar.\nAl terminar el lote brotarán nuevas verduritas al azar en el sembradío. ¡Cosecha la mayor cantidad posible!',
  },
  barn_feed: {
    title: 'Alimentar en el Establo (30s)',
    body: 'Mira qué pide el animal (Agua, Heno o Manzana), ve a la mesa correspondiente y presiona Enter / Accionar para tomarlo en tu cubetita.\nLuego llévalo al animal y presiona Enter / Accionar.',
  },
  coop_eggs: {
    title: 'Recolección de Huevitos (10s)',
    body: 'Camina sobre los huevitos que van apareciendo en el gallinero.\n¡Cada huevito se enviará automáticamente a la cestita!',
  },
  guitar_rhythm: {
    title: 'Serenata de Guitarrita',
    body: 'Elige una canción y toca las notas cuando lleguen a la línea inferior.\nSi no tocas la nota a tiempo, la música esperará por ti.\n\nPC: Flechas / WASD   |   Teléfono/Web: Botones de colores',
  },
  kitchen_pancakes: {
    title: 'Cocinar Panqueques (20s)',
    body: '¡Tienes 20 segundos para preparar los mejores panqueques!\nArrastra el tarrito de masa hacia la sartén (o pulsa el botón) para verter la mezcla.\nVoltea en la zona verde-dorada para lograr +3 pts (¡Perfecto!).\nUn lado bien = +1 pt | Quemado por ambos lados = 0 pts.',
  },
  tv_space_invaders: {
    title: 'Space Invaders (TV)',
    body: '¡Defiende la pradera desde el televisor de la sala!\nMueve la nave con A/D, Flechas o el Joystick.\nDispara con el botón Accionar (o Enter / Espacio). ¡Derrota a todas las navecitas!',
  },
  duck_seeds: {
    title: 'Semillitas para los Patitos (25s)',
    body: '¡Lanza semillitas al agua del laguito para alimentar a los patitos!\nHaz clic (PC) o toca (Teléfono) sobre el agua limpia cerca de los patos para que naden a comerlas.\nEvita los nenúfares porque las semillitas rebotan sobre ellos.',
  },
  duck_rescue: {
    title: 'Rescate de Patitos Bebé (45s)',
    body: '¡Rescata la mayor cantidad de patitos bebé en 45 segundos!\nControla a Mamá Pata, reúne los 5 patitos en filita india y llévalos al muelle dorado.\nCada vez que entregues un grupo, aparecerán 5 nuevos patitos al azar en el lago.\n\nPC: WASD / Flechas   |   Teléfono/Web: Joystick táctil',
  },
  nye_dance: {
    title: 'Baile de Año Nuevo',
    body: 'Un baile especial bajo las luces festivas de la pradera.',
  },
  nye_fireworks: {
    title: '¡Feliz Año Nuevo!',
    body: 'Los dos granjeritos contemplan juntos los fuegos artificiales de medianoche.',
  },
};

export function createMinigameManager({ scene, ui, audio, camera, player, getPlayer, getWorld, onExitToWorld }) {
  const curPlayer = () => (getPlayer ? getPlayer() : player);
  let active = null;
  let stageGroup = null;
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function cleanupStage() {
    if (stageGroup) {
      scene.remove(stageGroup);
      stageGroup = null;
    }
    ui.hideMinigameHUD();
    ui.setGuitarOverlayVisible(false);
    ui.setPancakeUIVisible(false);
    ui.setTVOverlayVisible(false);
    if (ui.hidePoemOverlay) ui.hidePoemOverlay();
    ui.setControlsMode('full');
    const p = curPlayer();
    if (p && p.setCarriedItem) p.setCarriedItem('');
    active = null;
  }

  function exitMinigame(summaryMsg) {
    cleanupStage();
    onExitToWorld();
    if (summaryMsg) {
      ui.showModal('¡Minijuego Terminado!', summaryMsg, [{ label: 'Continuar', primary: true }]);
    }
  }

  function requestStart(id, opts = {}) {
    if (active) return;
    const info = INSTRUCTIONS[id];
    if (!info) return;

    if (id === 'guitar_rhythm') {
      ui.showModal(info.title, info.body, [
        { label: '1. Zelda\'s Lullaby', primary: true, onClick: () => launch(id, { ...opts, song: 'song_zelda_lullaby.mp3', songName: 'Zelda\'s Lullaby' }) },
        { label: '2. The Craving', primary: true, onClick: () => launch(id, { ...opts, song: 'song_craving.mp3', songName: 'The Craving' }) },
        { label: '3. Trees', primary: true, onClick: () => launch(id, { ...opts, song: 'song_trees.mp3', songName: 'Trees' }) },
        { label: 'Cancelar', primary: false }
      ]);
      return;
    }

    ui.showModal(info.title, info.body, [
      { label: 'Empezar', primary: true, onClick: () => launch(id, opts) },
      { label: 'Cancelar', primary: false }
    ]);
  }

  function launch(id, opts) {
    cleanupStage();
    ui.setPrompt('');

    const world = getWorld();
    if (world) world.root.visible = false;
    const p = curPlayer();
    if (p && p.root) p.root.visible = false;

    stageGroup = new THREE.Group();
    scene.add(stageGroup);

    if (id === 'sleep_sheep') startSleepSheep();
    else if (id === 'sheep_herd') startSheepHerd();
    else if (id === 'garden_harvest') startGardenHarvest();
    else if (id === 'barn_feed') startBarnFeed();
    else if (id === 'coop_eggs') startCoopEggs();
    else if (id === 'guitar_rhythm') startGuitarRhythm(opts);
    else if (id === 'kitchen_pancakes') startKitchenPancakes();
    else if (id === 'tv_space_invaders') startSpaceInvaders();
    else if (id === 'duck_seeds') startDuckSeeds();
    else if (id === 'duck_rescue') startDuckRescue();
    else if (id === 'nye_dance') startNYEDance();
    else if (id === 'nye_fireworks') startNYEFireworks();
  }

  // =========================================================================
  // 1. HORA DE DORMIR (Exact Godot Stage 1: moon, 65 stars, hills, lantern fence, fireflies)
  // =========================================================================
  function startSleepSheep() {
    audio.playBGM('bgm_ovejas_dormir.mp3');
    ui.setControlsVisible(false);

    const matGrass = makeMat(0x234727, 0.94);
    const matHill = makeMat(0x1a3820, 0.96);
    const matWood = makeWoodPlankMat(0x784b2a, 2, 2);
    const matCap = makeMat(0x54321b, 0.9);
    const matBush = makeMat(0x295e30, 0.88);
    const matTrunk = makeMat(0x4d301c, 0.9);
    const matLantern = makeEmissiveMat(0xffd56b, 0xffd56b, 1.2);

    const fenceLight = new THREE.PointLight(0xffd488, 6.5, 16, 1.0);
    fenceLight.position.set(-2.8, 2.4, 1.0);
    stageGroup.add(fenceLight);
    const fillLight = new THREE.PointLight(0x9ec0ff, 3.5, 14, 1.0);
    fillLight.position.set(2.4, 2.2, 2.2);
    stageGroup.add(fillLight);
    addCylinder(stageGroup, 0.07, 0.1, 2.0, [-3.4, 1.0, 0], matCap);
    addBox(stageGroup, [0.24, 0.28, 0.24], [-3.4, 2.15, 0], matLantern);

    // Moon & 65 stars
    addSphere(stageGroup, 1.4, [-10.0, 8.5, -15.0], makeEmissiveMat(0xfff9db, 0xfff2b8, 1.8));
    const matStar = makeEmissiveMat(0xfffbe0, 0xfff4b8, 2.0);
    for (let i = 0; i < 65; i++) {
      addSphere(stageGroup, 0.04 + (i % 5) * 0.01, [
        -22 + ((i * 37) % 34),
        3.5 + ((i * 19) % 10),
        -20 + ((i * 13) % 9)
      ], matStar, [1, 1, 1], 6, 8);
    }

    // Wide meadow + rolling hills + cozy trees
    addBox(stageGroup, [70, 0.4, 70], [0, -0.2, 0], matGrass);
    for (const [hx, hy, hz] of [[-12, -1.5, -14], [-3, -1.8, -16], [6, -1.6, -14], [-16, -1.5, -4]]) {
      addSphere(stageGroup, 7.5, [hx, hy, hz], matHill, [1.4, 0.45, 1.2]);
    }
    for (const [tx, tz] of [[-8.5, -6.5], [-6.0, -8.5], [4.5, -8.0], [-9.5, 1.5]]) {
      addCylinder(stageGroup, 0.2, 0.3, 1.4, [tx, 0.7, tz], matTrunk);
      addSphere(stageGroup, 1.1, [tx, 1.9, tz], matBush);
      addSphere(stageGroup, 0.75, [tx + 0.5, 1.65, tz + 0.3], matBush);
    }

    const matFF = makeEmissiveMat(0xd8ff6b, 0xc8ff4a, 2.0);
    const fireflies = [];
    for (let i = 0; i < 18; i++) {
      const f = addSphere(stageGroup, 0.045, [(Math.random() - 0.5) * 12, 0.5 + Math.random() * 1.7, (Math.random() - 0.5) * 10], matFF, [1, 1, 1], 6, 8);
      f.userData = { bx: f.position.x, by: f.position.y, bz: f.position.z, p: Math.random() * 6.28 };
      fireflies.push(f);
    }

    // Center wooden fence
    for (const px of [-2.6, -0.9, 0.9, 2.6]) {
      addBox(stageGroup, [0.22, 1.05, 0.22], [px, 0.52, 0], matWood);
      addBox(stageGroup, [0.26, 0.08, 0.26], [px, 1.08, 0], matCap);
    }
    addBox(stageGroup, [6.2, 0.14, 0.1], [0, 0.84, 0], matWood);
    addBox(stageGroup, [6.2, 0.14, 0.1], [0, 0.44, 0], matWood);

    let counted = 0;
    const jumpers = [];
    let spawnTimer = 0.4;

    function spawnJumper() {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const isPink = Math.random() < 0.5;
      const xOff = (Math.random() - 0.5) * 3.6;
      const s = createSheep(isPink ? SHEEP_STYLES.PINK_WINGED : SHEEP_STYLES.CREAM_CROWN, {
        pos: [xOff, 0, -5.5 * dir],
        stayPosed: true,
        initialYawDeg: dir > 0 ? 0 : 180
      });
      // Ensure visual faces the exact direction of travel immediately!
      s.visual.rotation.y = dir > 0 ? 0 : Math.PI;
      stageGroup.add(s.root);
      jumpers.push({
        sheep: s,
        dir,
        xOff,
        t: 0,
        dur: 2.0 + Math.random() * 0.8,
        arc: 1.25 + Math.random() * 0.4,
        counted: false
      });
    }

    ui.showMinigameHUD('Hora de Dormir - Contando Ovejitas', 'Ovejitas contadas: 0', () => {
      exitMinigame(`Se contaron ${counted} ovejitas. ¡Dulces sueños!`);
    });

    active = {
      id: 'sleep_sheep',
      customCamera: true,
      skyColor: 0x080e22,
      update(dt, time) {
        camera.position.set(5.2, 1.9, 4.6);
        camera.lookAt(0, 0.95, 0);

        for (const f of fireflies) {
          const u = f.userData;
          f.position.x = u.bx + Math.sin(time * 1.4 + u.p) * 0.5;
          f.position.y = u.by + Math.cos(time * 1.8 + u.p) * 0.25;
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 1.0 + Math.random() * 0.8;
          spawnJumper();
        }

        for (let i = jumpers.length - 1; i >= 0; i--) {
          const j = jumpers[i];
          j.t += dt / j.dur;
          if (j.t >= 1.0) {
            stageGroup.remove(j.sheep.root);
            jumpers.splice(i, 1);
            continue;
          }
          const t = j.t;
          const z = THREE.MathUtils.lerp(-5.5 * j.dir, 5.5 * j.dir, t);
          let y = 0;
          if (t > 0.28 && t < 0.72) {
            const jt = (t - 0.28) / 0.44;
            y = Math.sin(jt * Math.PI) * j.arc;
            j.sheep.visual.rotation.x = -Math.cos(jt * Math.PI) * 0.22 * j.dir;
          } else {
            y = Math.abs(Math.sin(t * Math.PI * 12)) * 0.06;
            j.sheep.visual.rotation.x = 0;
          }
          j.sheep.root.position.set(j.xOff, y, z);
          j.sheep.animateWings(time * 10);
          if (!j.counted && t >= 0.5) {
            j.counted = true;
            counted++;
            audio.playSFX('sheep');
            ui.updateMinigameSub(`Ovejitas contadas: ${counted}`);
          }
        }
      }
    };
  }

  // =========================================================================
  // 2. PASTOREO DE OVEJITAS (Dedicated StageHerd, always sunny day + rich details!)
  // =========================================================================
  function startSheepHerd() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsVisible(true);

    const matGrass = makeMat(0x3f8034, 0.94);
    const matWood = makeWoodPlankMat(0x855734, 2, 2);
    const matTrunk = makeMat(0x693f24, 0.9);
    const matLeaf = makeMat(0x468f3b, 0.88);
    const matStone = makeMat(0x7c8287, 0.88);
    const matCloud = makeEmissiveMat(0xffffff, 0xf2f9ff, 0.35);

    addBox(stageGroup, [34, 0.4, 34], [0, -0.2, 0], matGrass);
    addBreezeGrass(stageGroup, 300, 10.2);

    // Sunny sky clouds in the background
    for (const [cx, cy, cz] of [[-12, 9.5, -22], [4, 10.5, -24], [18, 9.0, -20], [-20, 8.5, -14]]) {
      addSphere(stageGroup, 2.2, [cx, cy, cz], matCloud, [1.5, 0.7, 1.0], 10, 8);
      addSphere(stageGroup, 1.6, [cx + 2.0, cy - 0.2, cz + 0.4], matCloud, [1.3, 0.65, 1.0], 10, 8);
      addSphere(stageGroup, 1.5, [cx - 1.9, cy - 0.3, cz - 0.2], matCloud, [1.3, 0.65, 1.0], 10, 8);
    }

    for (const [tx, tz] of [[-9.5, -9.0], [9.5, -9.0], [-9.5, 9.0], [9.5, 9.0], [-13, 0], [13, 0], [0, -13]]) {
      addCylinder(stageGroup, 0.24, 0.34, 1.5, [tx, 0.75, tz], matTrunk);
      addSphere(stageGroup, 1.15, [tx, 2.0, tz], matLeaf);
      addSphere(stageGroup, 0.85, [tx + 0.55, 1.75, tz + 0.3], matLeaf);
      addSphere(stageGroup, 0.42, [tx + 1.1, 0.3, tz + 0.8], matStone);
    }
    // Wildflowers & hay bales inside corral
    const fCols = [makeMat(0xe6c64c, 0.78), makeMat(0xe0779e, 0.78), makeMat(0xedeae4, 0.78)];
    for (let i = 0; i < 20; i++) {
      const fx = ((i * 53) % 18) - 9;
      const fz = ((i * 37) % 18) - 9;
      addSphere(stageGroup, 0.08, [fx, 0.1, fz], fCols[i % 3], [1, 0.5, 1], 6, 6);
    }
    addHayBale(stageGroup, [-2.5, 0.42, -7.2], [90, 15, 0], 0.42, 0.85);
    addHayBale(stageGroup, [2.5, 0.42, -7.2], [90, -15, 0], 0.42, 0.85);

    const colliders = [];
    const segs = [
      [[0, 0.5, -8.5], [8.2, 1.0, 0.25]],
      [[-4.0, 0.5, -5.5], [0.25, 1.0, 6.2]],
      [[4.0, 0.5, -5.5], [0.25, 1.0, 6.2]],
      [[-2.7, 0.5, -2.5], [2.8, 1.0, 0.25]],
      [[2.7, 0.5, -2.5], [2.8, 1.0, 0.25]],
    ];
    for (const [p, s] of segs) {
      addBox(stageGroup, s, p, matWood);
      addCollider(colliders, p[0], p[2], s[0] + 0.1, s[2] + 0.1);
    }
    const gate = addBox(stageGroup, [2.8, 1.0, 0.22], [0, 0.5, -2.5], matWood);
    gate.visible = false;

    const stageBounds = { minX: -10.0, maxX: 10.0, minZ: -10.0, maxZ: 10.0 };
    const corralBounds = { minX: -3.6, maxX: 3.6, minZ: -8.0, maxZ: -2.8 };
    const herdSheep = [];
    for (let i = 0; i < 6; i++) {
      const s = createSheep(i % 2 === 0 ? SHEEP_STYLES.PINK_WINGED : SHEEP_STYLES.CREAM_CROWN, {
        pos: [(Math.random() - 0.5) * 14, 0, 0.5 + Math.random() * 6.5],
        walkSpeed: 0.85,
        corralBounds
      });
      s.herdingActive = true;
      stageGroup.add(s.root);
      herdSheep.push(s);
    }

    const stagePlayer = createFarmerPlayer();
    stagePlayer.pos.set(0, 0, 6.5);
    stageGroup.add(stagePlayer.root);

    let done = false;
    ui.showMinigameHUD('Pastoreo de Ovejitas', 'Guía las 6 ovejitas dentro del corral (0 / 6)', () => {
      exitMinigame(null);
    });

    active = {
      id: 'sheep_herd',
      customCamera: true,
      skyColor: 0x87ceeb,
      onJumpKey() { stagePlayer.jump(); },
      update(dt, _t, moveDir) {
        stagePlayer.update(dt, moveDir, colliders, stageBounds);
        let inside = 0;
        for (const s of herdSheep) {
          s.update(dt, stagePlayer.pos, colliders, stageBounds, null);
          if (!s.lockedInCorral) {
            if (s.pos.x >= corralBounds.minX && s.pos.x <= corralBounds.maxX && s.pos.z >= corralBounds.minZ && s.pos.z <= corralBounds.maxZ) {
              s.lockedInCorral = true;
              audio.playSFX('sheep');
            }
          }
          if (s.lockedInCorral) inside++;
        }
        if (!done) {
          ui.updateMinigameSub(`Guía las ovejitas al corral (${inside} / 6)`);
          if (inside >= 6) {
            done = true;
            gate.visible = true;
            ui.updateMinigameSub('¡Cerca cerrada! ¡Todas las ovejitas a salvo!');
            setTimeout(() => { if (active && active.id === 'sheep_herd') exitMinigame('¡Todas las 6 ovejitas están seguras en el corral!'); }, 1400);
          }
        }
        camera.position.set(stagePlayer.pos.x + 7.2, 6.2, stagePlayer.pos.z + 9.2);
        camera.lookAt(stagePlayer.pos.x, 1.3, stagePlayer.pos.z - 2.5);
      }
    };
  }

  // =========================================================================
  // 3. HUERTITO Y CESTITA (Exact Godot Stage 3: sunny sky, plank bed, basket)
  // =========================================================================
  function startGardenHarvest() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsVisible(true);

    const matGrass = makeMat(0x3f8034, 0.94);
    const matSoil = makeMat(0x5e3e28, 0.96);
    const matWood = makeWoodPlankMat(0x784b2a, 2, 2);
    const matLeaf = makeMat(0x468f3b, 0.88);
    const matCloud = makeEmissiveMat(0xffffff, 0xf2f9ff, 0.35);

    addBox(stageGroup, [28, 0.4, 28], [0, -0.2, 0], matGrass);
    addBreezeGrass(stageGroup, 260, 7.5);
    // Fluffy white clouds in the sunny blue sky behind the garden
    for (const [cx, cy, cz] of [[-10, 7.5, -18], [2, 8.2, -20], [12, 7.0, -17], [-16, 6.8, -10]]) {
      addSphere(stageGroup, 1.9, [cx, cy, cz], matCloud, [1.5, 0.65, 1.0], 10, 8);
      addSphere(stageGroup, 1.4, [cx + 1.8, cy - 0.2, cz + 0.3], matCloud, [1.3, 0.6, 1.0], 10, 8);
    }

    addBox(stageGroup, [7.0, 0.14, 6.0], [-1.2, 0.07, -0.5], matSoil);
    addBox(stageGroup, [7.4, 0.28, 0.22], [-1.2, 0.14, -3.55], matWood);
    addBox(stageGroup, [7.4, 0.28, 0.22], [-1.2, 0.14, 2.55], matWood);
    addBox(stageGroup, [0.22, 0.28, 6.2], [-4.8, 0.14, -0.5], matWood);
    addBox(stageGroup, [0.22, 0.28, 6.2], [2.4, 0.14, -0.5], matWood);
    for (const rowZ of [-2.0, -0.5, 1.0]) addBox(stageGroup, [6.6, 0.06, 0.12], [-1.2, 0.16, rowZ], matWood);
    addSphere(stageGroup, 0.7, [-5.8, 0.45, -4.2], matLeaf);
    addSphere(stageGroup, 0.6, [4.5, 0.4, -4.5], matLeaf);

    const basketPos = new THREE.Vector3(4.2, 0, 0);
    addCylinder(stageGroup, 0.65, 0.46, 0.65, [basketPos.x, 0.32, basketPos.z], matWood);
    addTorus(stageGroup, 0.58, 0.66, [basketPos.x, 0.65, basketPos.z], matWood, [90, 0, 0]);
    addTorus(stageGroup, 0.56, 0.62, [basketPos.x, 0.92, basketPos.z], matWood, [0, 0, 90]);

    const veggies = [];
    const lettuceMat = makeMat(0x59a649, 0.82);
    const lettuceHi = makeMat(0x74c462, 0.82);
    const carrotMat = makeMat(0xde6b24, 0.8);

    function spawnVeggieBatch(count = 8) {
      for (const old of veggies) stageGroup.remove(old.group);
      veggies.length = 0;
      const placed = [];
      for (let i = 0; i < count; i++) {
        let vx = -1.2, vz = -0.5;
        for (let attempt = 0; attempt < 25; attempt++) {
          const tx = -4.1 + Math.random() * 5.8; // inside soil bed [-4.7..2.3]
          const tz = -2.9 + Math.random() * 4.8; // inside soil bed [-3.5..2.5]
          if (placed.every(([px, pz]) => Math.hypot(px - tx, pz - tz) >= 0.88)) {
            vx = tx;
            vz = tz;
            break;
          }
        }
        placed.push([vx, vz]);
        const isLettuce = Math.random() < 0.5;
        const g = new THREE.Group();
        g.position.set(vx, 0.2, vz);
        if (isLettuce) {
          addSphere(g, 0.24, [0, 0.12, 0], lettuceMat, [1.1, 0.85, 1.1]);
          addSphere(g, 0.17, [-0.12, 0.1, 0.08], lettuceHi);
          addSphere(g, 0.17, [0.12, 0.1, -0.06], lettuceHi);
        } else {
          addCylinder(g, 0.10, 0.02, 0.24, [0, 0.1, 0], carrotMat);
          addPrism(g, [0.20, 0.24, 0.16], [0, 0.28, 0], lettuceMat);
        }
        stageGroup.add(g);
        veggies.push({ group: g, picked: false });
      }
    }
    spawnVeggieBatch(8);

    const stagePlayer = createFarmerPlayer();
    stagePlayer.pos.set(1.5, 0, 3.2);
    stageGroup.add(stagePlayer.root);

    let carrying = false;
    let deposited = 0;
    let timeLeft = 45;

    ui.showMinigameHUD('Huertito y Cestita (45s)', 'Tiempo: 45s | En cestita: 0', () => {
      exitMinigame(`Cosechaste ${deposited} verduritas frescas.`);
    });

    active = {
      id: 'garden_harvest',
      customCamera: true,
      skyColor: 0x87ceeb,
      onPointerDown(ndcX, ndcY) {
        if (carrying) return;
        pointerNDC.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNDC, camera);
        for (const v of veggies) {
          if (!v.picked && raycaster.intersectObject(v.group, true).length > 0) {
            v.picked = true;
            v.group.visible = false;
            carrying = true;
            stagePlayer.setCarriedItem('heno');
            break;
          }
        }
      },
      onActionKey() {
        if (carrying && stagePlayer.pos.distanceTo(basketPos) < 2.3) {
          carrying = false;
          stagePlayer.setCarriedItem('');
          deposited++;
          if (veggies.every((v) => v.picked)) {
            spawnVeggieBatch(8);
          }
        } else if (!carrying) {
          for (const v of veggies) {
            if (!v.picked && stagePlayer.pos.distanceTo(v.group.position) < 2.2) {
              v.picked = true;
              v.group.visible = false;
              carrying = true;
              stagePlayer.setCarriedItem('heno');
              break;
            }
          }
        }
      },
      onJumpKey() { stagePlayer.jump(); },
      update(dt, _t, moveDir) {
        timeLeft -= dt;
        if (timeLeft <= 0) { exitMinigame(`¡Tiempo! Depositaste ${deposited} verduritas.`); return; }
        stagePlayer.update(dt, moveDir, [], { minX: -6.5, maxX: 6.5, minZ: -5.5, maxZ: 5.5 });
        camera.position.set(4.8, 4.6, 8.2);
        camera.lookAt(-0.4, 1.0, -1.2);
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | En cestita: ${deposited} | Mano: ${carrying ? 'Verdura' : 'Vacía'}`);
      }
    };
  }

  // =========================================================================
  // 4. ALIMENTAR EN EL ESTABLO (Exact Godot Stage 4: ALL 4 ANIMALS: Vaca, Cerdito, Cabrita, Caballo!)
  // =========================================================================
  function startBarnFeed() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsVisible(true);

    const matFloor = makeWoodPlankMat(0x7a5234, 5, 5);
    const matWall = makeWoodPlankMat(0x8f322d, 5, 2.5);
    const matWood = makeWoodPlankMat(0x694127, 2, 2);
    const matWater = makeMat(0x3b99c9, 0.2);
    const matHay = makeHayMat(0xcca341, 2);
    const matApple = makeMat(0xd63c3c, 0.4);
    const matLeaf = makeMat(0x47913e, 0.8);
    const matLantern = makeEmissiveMat(0xf0c248, 0xffdc9e, 0.5);

    for (const lx of [-3.5, 3.5]) {
      const l = new THREE.PointLight(0xffdc9e, 1.45, 14);
      l.position.set(lx, 3.3, 0);
      stageGroup.add(l);
      addBox(stageGroup, [0.28, 0.34, 0.28], [lx, 3.4, 0], matLantern);
    }

    addBox(stageGroup, [14, 0.4, 12], [0, -0.2, 0], matFloor);
    addBox(stageGroup, [14.4, 4.2, 0.35], [0, 2.1, -5.8], matWall);
    addBox(stageGroup, [0.35, 4.2, 12.2], [-6.8, 2.1, 0], matWall);
    addBox(stageGroup, [0.35, 4.2, 12.2], [6.8, 2.1, 0], matWall);
    addBox(stageGroup, [13.6, 0.25, 0.25], [0, 3.9, -2.5], matWood);
    addBox(stageGroup, [13.6, 0.25, 0.25], [0, 3.9, 1.5], matWood);
    addHayBale(stageGroup, [-5.8, 0.42, 4.5], [90, 15, 0], 0.42, 0.85);
    addHayBale(stageGroup, [5.8, 0.42, 4.5], [90, -15, 0], 0.42, 0.85);

    const colliders = [];
    const stallXs = [-4.5, -1.5, 1.5, 4.5];
    const aTypes = [ANIMAL_TYPES.COW, ANIMAL_TYPES.PIG, ANIMAL_TYPES.GOAT, ANIMAL_TYPES.HORSE];
    const aLabels = ['La Vaca', 'El Cerdito', 'La Cabrita', 'El Caballo'];
    const stallTargets = [];
    const animals = [];

    for (let i = 0; i < 4; i++) {
      const sx = stallXs[i];
      addBox(stageGroup, [2.8, 0.04, 3.2], [sx, 0.02, -3.8], matHay);
      addBox(stageGroup, [0.16, 1.3, 3.2], [sx - 1.45, 0.65, -3.8], matWood);
      addBox(stageGroup, [0.16, 1.3, 3.2], [sx + 1.45, 0.65, -3.8], matWood);
      addBox(stageGroup, [2.9, 0.9, 0.2], [sx, 0.45, -2.1], matWood);
      addCollider(colliders, sx, -2.1, 2.9, 0.3);
      const a = createFarmAnimal(aTypes[i], 0);
      a.root.position.set(sx, 0, -3.6);
      stageGroup.add(a.root);
      animals.push(a);
      stallTargets.push(new THREE.Vector3(sx, 0, -1.5));
    }

    // 1. Bebedero de Agua (-3.5), 2. Comedero de Heno (0.0), 3. Cajon de Manzanas (3.5)
    addBox(stageGroup, [2.1, 0.6, 1.05], [-3.5, 0.3, 3.2], matWood);
    addBox(stageGroup, [1.85, 0.14, 0.8], [-3.5, 0.58, 3.2], matWater);
    addCollider(colliders, -3.5, 3.2, 2.1, 1.1);

    addBox(stageGroup, [2.0, 0.55, 1.0], [0, 0.28, 3.2], matWood);
    addBox(stageGroup, [1.75, 0.32, 0.76], [0, 0.56, 3.2], matHay);
    addCollider(colliders, 0, 3.2, 2.0, 1.1);

    addBox(stageGroup, [1.8, 0.52, 1.05], [3.5, 0.26, 3.2], matWood);
    for (const ax of [-0.45, 0, 0.45]) {
      for (const az of [-0.2, 0.2]) {
        const ap = [3.5 + ax, 0.64, 3.2 + az];
        addSphere(stageGroup, 0.16, ap, matApple);
        addCylinder(stageGroup, 0.02, 0.02, 0.08, [ap[0], ap[1] + 0.16, ap[2]], matWood);
        addSphere(stageGroup, 0.055, [ap[0] + 0.05, ap[1] + 0.18, ap[2]], matLeaf, [1.3, 0.4, 0.8]);
      }
    }
    addCollider(colliders, 3.5, 3.2, 1.8, 1.1);

    const supplyTargets = [
      { pos: new THREE.Vector3(-3.5, 0, 2.2), item: 'agua' },
      { pos: new THREE.Vector3(0, 0, 2.2), item: 'heno' },
      { pos: new THREE.Vector3(3.5, 0, 2.2), item: 'manzana' },
    ];
    const itemNames = ['agua', 'heno', 'manzana'];
    let reqAnimalIdx = Math.floor(Math.random() * 4);
    let reqItemIdx = Math.floor(Math.random() * 3);
    let fed = 0;
    let timeLeft = 30;

    const stagePlayer = createFarmerPlayer();
    stagePlayer.pos.set(0, 0, 0.5);
    stageGroup.add(stagePlayer.root);

    ui.showMinigameHUD('Alimentar en el Establo (30s)', '', () => {
      exitMinigame(`Alimentaste a ${fed} animalitos.`);
    });

    active = {
      id: 'barn_feed',
      customCamera: true,
      skyColor: 0x241c16,
      onJumpKey() { stagePlayer.jump(); },
      onActionKey() {
        for (const s of supplyTargets) {
          if (stagePlayer.pos.distanceTo(s.pos) < 2.0) {
            stagePlayer.setCarriedItem(s.item);
            return;
          }
        }
        if (stagePlayer.carriedItem === itemNames[reqItemIdx] && stagePlayer.pos.distanceTo(stallTargets[reqAnimalIdx]) < 2.4) {
          stagePlayer.setCarriedItem('');
          fed++;
          audio.playSFX(animals[reqAnimalIdx].sfx);
          reqAnimalIdx = Math.floor(Math.random() * 4);
          reqItemIdx = Math.floor(Math.random() * 3);
        }
      },
      update(dt, _t, moveDir) {
        timeLeft -= dt;
        if (timeLeft <= 0) { exitMinigame(`¡Tiempo! Alimentaste a ${fed} animalitos felices.`); return; }
        for (const a of animals) a.update(dt);
        stagePlayer.update(dt, moveDir, colliders, { minX: -6.0, maxX: 6.0, minZ: -5.0, maxZ: 5.0 });
        camera.position.set(0, 7.6, 10.6);
        camera.lookAt(0, 0.6, -0.5);
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | ${aLabels[reqAnimalIdx]} pide: ${itemNames[reqItemIdx].toUpperCase()} | Llevas: ${stagePlayer.carriedItem || 'Nada'} | Puntos: ${fed}`);
      }
    };
  }

  // =========================================================================
  // 5. RECOLECCIÓN DE HUEVITOS (Exact Godot Stage 5: 10s, straw floor, basket)
  // =========================================================================
  function startCoopEggs() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsVisible(true);

    const matFloor = makeWoodPlankMat(0x7d5432, 5, 5);
    const matWall = makeWoodPlankMat(0xb88958, 4.5, 2.0);
    const matStraw = makeHayMat(0xcca341, 2);
    const matStrawHi = makeHayMat(0xdfbb5e, 2);
    const matWood = makeWoodPlankMat(0x694127, 2, 2);
    const l = new THREE.PointLight(0xffdc9e, 1.8, 18);
    l.position.set(0, 3.0, 0);
    stageGroup.add(l);

    // Full coop walls, straw floor & cozy nests matching the real coop!
    addBox(stageGroup, [12, 0.4, 10], [0, -0.2, 0], matFloor);
    addBox(stageGroup, [10, 0.03, 8], [0, 0.015, 0], matStraw);
    addBox(stageGroup, [12.4, 3.2, 0.35], [0, 1.6, -5.0], matWall);
    addBox(stageGroup, [0.35, 3.2, 10.2], [-6.0, 1.6, 0], matWall);
    addBox(stageGroup, [0.35, 3.2, 10.2], [6.0, 1.6, 0], matWall);
    for (const nx of [-3.6, -1.2, 1.2, 3.6]) {
      addBox(stageGroup, [1.2, 0.32, 1.0], [nx, 0.16, -4.1], matWood);
      addTorus(stageGroup, 0.28, 0.44, [nx, 0.36, -4.1], matStrawHi, [0, 0, 0]);
    }
    const basketPos = new THREE.Vector3(0, 0, 3.4);
    addCylinder(stageGroup, 0.72, 0.52, 0.58, [0, 0.29, 3.4], matWood);
    addTorus(stageGroup, 0.64, 0.73, [0, 0.58, 3.4], matWood, [0, 0, 0]);

    const eggMat = makeMat(0xfff5d6, 0.5);
    const activeEggs = [];
    let collected = 0;
    let timeLeft = 10;
    let spawnT = 0;

    function spawnEgg() {
      const egg = addSphere(stageGroup, 0.18, [(Math.random() - 0.5) * 8.4, 0.22, -3.0 + Math.random() * 5.0], eggMat, [0.85, 1.2, 0.85]);
      activeEggs.push(egg);
    }
    spawnEgg();

    function stackEggInBasket() {
      const row = Math.floor(collected / 5);
      const col = collected % 5;
      addSphere(stageGroup, 0.12, [-0.28 + col * 0.14, 0.46 + row * 0.13, 3.3 + (col % 2) * 0.18], eggMat, [0.85, 1.2, 0.85]);
    }

    const stagePlayer = createFarmerPlayer();
    stagePlayer.pos.set(0, 0, 1.5);
    stageGroup.add(stagePlayer.root);

    ui.showMinigameHUD('Recolección de Huevitos (10s)', 'Tiempo: 10s | Huevitos: 0', () => {
      exitMinigame(`Recogiste ${collected} huevitos.`);
    });

    active = {
      id: 'coop_eggs',
      customCamera: true,
      skyColor: 0x241c16,
      onJumpKey() { stagePlayer.jump(); },
      onActionKey() { },
      update(dt, _t, moveDir) {
        timeLeft -= dt;
        if (timeLeft <= 0) { exitMinigame(`¡Tiempo! Apilaste ${collected} huevitos en la cestita.`); return; }
        spawnT += dt;
        if (spawnT >= 0.75 && activeEggs.length < 6) {
          spawnT = 0;
          spawnEgg();
        }
        stagePlayer.update(dt, moveDir, [], { minX: -5.2, maxX: 5.2, minZ: -4.2, maxZ: 4.2 });
        for (let i = activeEggs.length - 1; i >= 0; i--) {
          if (stagePlayer.pos.distanceTo(activeEggs[i].position) < 1.0) {
            stageGroup.remove(activeEggs[i]);
            activeEggs.splice(i, 1);
            collected++;
            stackEggInBasket();
          }
        }
        camera.position.set(0, 6.8, 9.2);
        camera.lookAt(0, 0.3, 0);
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | Huevitos en cestita: ${collected}`);
      }
    };
  }

  // =========================================================================
  // 6. SERENATA DE GUITARRITA (Exact Godot Stage 6: 3 detailed backdrops, strumming arm in front)
  // =========================================================================
  function startGuitarRhythm(opts) {
    const backdrop = opts.backdrop || 'house';
    const songFile = opts.song || 'song_zelda_lullaby.mp3';
    const songName = opts.songName || 'Zelda\'s Lullaby';

    ui.setControlsVisible(false);
    ui.setGuitarOverlayVisible(true);

    const matFloor = makeWoodPlankMat(0xa87b51, 4, 4);
    const matWall = makeMat(0xe8dcc8, 0.88);
    const matWood = makeWoodPlankMat(0x6e4427, 2, 2);
    const matSofa = makeMat(0x5c8c9c, 0.86);
    const matCushion = makeMat(0xe3b85d, 0.86);
    const matRug = makeMat(0xc95f73, 0.92);
    const matLamp = makeEmissiveMat(0xf0c248, 0xffd275, 0.5);
    const matLeaf = makeMat(0x47913e, 0.85);
    const matStraw = makeHayMat(0xcca341, 2);
    const matBarnWall = makeWoodPlankMat(0x8f322d, 4, 2);

    const l = new THREE.PointLight(0xffe4b8, 1.65, 14);
    l.position.set(0, 2.5, 2.5);
    stageGroup.add(l);
    addBox(stageGroup, [12, 0.3, 9], [0, -0.15, 0], matFloor);

    let sitY = 0;
    const dancers = [];
    if (backdrop === 'house') {
      addBox(stageGroup, [12, 3.6, 0.3], [0, 1.8, -2.0], matWall);
      addBox(stageGroup, [4.5, 0.04, 3.0], [0, 0.02, 0.2], matRug);
      addBox(stageGroup, [2.2, 0.45, 1.15], [0, 0.22, -0.15], matSofa);
      addBox(stageGroup, [2.2, 0.9, 0.28], [0, 0.68, -0.62], matSofa);
      addBox(stageGroup, [0.26, 0.6, 1.15], [-1.02, 0.5, -0.15], matSofa);
      addBox(stageGroup, [0.26, 0.6, 1.15], [1.02, 0.5, -0.15], matSofa);
      addSphere(stageGroup, 0.18, [-0.6, 0.55, -0.25], matCushion);
      addSphere(stageGroup, 0.18, [0.6, 0.55, -0.25], matCushion);
      addCylinder(stageGroup, 0.04, 0.15, 1.4, [-1.8, 0.7, -1.1], matWood);
      addCylinder(stageGroup, 0.2, 0.3, 0.32, [-1.8, 1.5, -1.1], matLamp);
      addCylinder(stageGroup, 0.22, 0.16, 0.35, [1.8, 0.18, -1.0], matWood);
      addSphere(stageGroup, 0.32, [1.8, 0.52, -1.0], matLeaf);
      addBox(stageGroup, [1.2, 0.85, 0.08], [0, 1.9, -1.82], matWood);
      addBox(stageGroup, [0.95, 0.65, 0.1], [0, 1.9, -1.8], matCushion);
      sitY = 0.28;
    } else if (backdrop === 'barn') {
      addBox(stageGroup, [12, 3.8, 0.3], [0, 1.9, -2.4], matBarnWall);
      addBox(stageGroup, [11.6, 0.22, 0.22], [0, 3.2, -1.2], matWood);
      addBox(stageGroup, [0.25, 0.28, 0.25], [-1.8, 2.5, -1.2], matLamp);
      addHayBale(stageGroup, [0, 0.45, -0.15], [0, 0, 90], 0.5, 1.1);
      addHayBale(stageGroup, [-1.9, 0.42, -1.2], [90, 20, 0], 0.42, 0.85);
      const cow = createFarmAnimal(ANIMAL_TYPES.COW, 0);
      cow.root.position.set(2.0, 0, -1.4);
      cow.root.rotation.y = THREE.MathUtils.degToRad(-35);
      stageGroup.add(cow.root);
      dancers.push(cow);
      sitY = 0.55;
    } else {
      addBox(stageGroup, [12, 3.5, 0.3], [0, 1.75, -2.2], makeWoodPlankMat(0xb88958, 4, 2));
      addBox(stageGroup, [10, 0.04, 7], [0, 0.02, 0], matStraw);
      for (const nx of [-1.8, 1.8]) {
        addBox(stageGroup, [1.1, 0.28, 0.9], [nx, 0.14, -1.4], matWood);
        addTorus(stageGroup, 0.26, 0.42, [nx, 0.32, -1.4], matStraw, [90, 0, 0]);
      }
      for (let i = 0; i < 4; i++) {
        const ch = createChick(i >= 3);
        ch.root.position.set(-1.8 + i * 1.2, 0, i % 2 === 0 ? 0.75 : -0.5);
        stageGroup.add(ch.root);
        dancers.push(ch);
      }
      for (const hx of [-1.4, 1.4]) {
        const hen = createHen(0, false);
        hen.root.position.set(hx, 0, -0.35);
        stageGroup.add(hen.root);
        dancers.push(hen);
      }
    }

    // Performer girl with guitar across lap & strumming arm IN FRONT of guitar (Z = 0.27..0.30)
    const performer = createFarmerPlayer();
    performer.pos.set(0, sitY, 0.15);
    stageGroup.add(performer.root);

    const gBody = makeMat(0xc68952, 0.58);
    const gDark = makeMat(0x472918, 0.72);
    const gEdge = makeMat(0xe8d6b5, 0.7);
    const gStr = makeMat(0xdce2e8, 0.2, 0.6);
    const guitar = new THREE.Group();
    guitar.position.set(0.02, 0.54, 0.20);
    guitar.rotation.z = THREE.MathUtils.degToRad(22);
    performer.visual.add(guitar);
    addCylinder(guitar, 0.13, 0.13, 0.06, [-0.05, 0, 0], gBody, [90, 0, 0]);
    addCylinder(guitar, 0.10, 0.10, 0.06, [0.07, 0, 0], gBody, [90, 0, 0]);
    addTorus(guitar, 0.036, 0.048, [0.01, 0, 0.032], gEdge, [90, 0, 0]);
    addCylinder(guitar, 0.036, 0.036, 0.065, [0.01, 0, 0.002], gDark, [90, 0, 0]);
    addBox(guitar, [0.025, 0.09, 0.02], [-0.09, 0, 0.034], gDark);
    addCapsule(guitar, 0.024, 0.28, [0.22, 0, 0], gDark, [0, 0, 90]);
    for (const sy of [-0.015, -0.005, 0.005, 0.015]) addBox(guitar, [0.42, 0.003, 0.003], [0.11, sy, 0.036], gStr);

    // Position strumming arm in front of guitar (negative X rotation reaches forward!)
    performer.rightArmPivot.position.set(-0.17, 0.66, 0.14);
    performer.rightArmPivot.rotation.set(-1.05, 0, -0.42);
    performer.leftArmPivot.rotation.set(-0.9, 0, 0.42);

    const lanes = [
      { key: 'a', alt: 'arrowleft', label: '◀ (A)', color: '#E86F7D', xPct: 16 },
      { key: 's', alt: 'arrowdown', label: '▼ (S)', color: '#6CA3B5', xPct: 38 },
      { key: 'd', alt: 'arrowup', label: '▲ (D)', color: '#66BA50', xPct: 62 },
      { key: 'f', alt: 'arrowright', label: '▶ (F)', color: '#F2CA52', xPct: 84 },
    ];
    ui.guitarLanesBox.innerHTML = '<div class="guitar-hit-line"></div>';
    ui.guitarTouchRow.innerHTML = '';

    // Visual lane dividers & target circles anchored to bottom hit-line (works in BOTH portrait & landscape!)
    const getHitY = () => {
      const boxH = ui.guitarLanesBox.clientHeight || 290;
      const lineBottom = window.innerHeight <= 540 ? 24 : 48;
      return Math.max(48, boxH - lineBottom);
    };

    lanes.forEach((l) => {
      const guide = document.createElement('div');
      guide.style.cssText = `position:absolute; left:${l.xPct}%; top:0; bottom:0; width:2px; background:rgba(255,255,255,0.12); transform:translateX(-50%);`;
      ui.guitarLanesBox.appendChild(guide);
      const target = document.createElement('div');
      const lineBottom = window.innerHeight <= 540 ? 24 : 48;
      target.style.cssText = `position:absolute; left:${l.xPct}%; bottom:${lineBottom - 10}px; width:44px; height:22px; border-radius:11px; border:2px solid ${l.color}; transform:translateX(-50%); opacity:0.85;`;
      ui.guitarLanesBox.appendChild(target);
    });

    let strumTimer = 0;
    let score = 0;
    const notes = [];

    function hitLane(laneIdx) {
      strumTimer = 0.25;
      const hitY = getHitY();
      const tol = Math.max(52, hitY * 0.38);
      let best = null;
      let bestDist = tol;
      for (const n of notes) {
        if (n.lane === laneIdx && !n.hit) {
          const dist = Math.abs(n.y - hitY);
          if (dist < bestDist) { bestDist = dist; best = n; }
        }
      }
      if (best) {
        best.hit = true;
        best.el.remove();
        score += 10;
        ui.updateMinigameSub(`${songName} | Puntos: ${score}`);
      }
    }

    lanes.forEach((l, idx) => {
      const btn = document.createElement('button');
      btn.className = 'guitar-key-btn';
      btn.style.background = l.color;
      btn.style.width = '96px';
      btn.style.height = '66px';
      btn.textContent = l.label;
      btn.onpointerdown = (e) => { e.stopPropagation(); hitLane(idx); };
      ui.guitarTouchRow.appendChild(btn);
    });

    const songEl = audio.playSongOnce(songFile, () => {
      exitMinigame(`¡Terminaste "${songName}" con ${score} puntos!`);
    });

    let spawnTimer = 0.0;
    ui.showMinigameHUD(songName, `Puntos: 0`, () => {
      if (songEl) songEl.pause();
      exitMinigame(`Tocaste "${songName}" con ${score} puntos.`);
    });

    active = {
      id: 'guitar_rhythm',
      customCamera: true,
      skyColor: 0x241c16,
      onKeyDown(k) {
        const idx = lanes.findIndex((l) => l.key === k || l.alt === k);
        if (idx >= 0) hitLane(idx);
      },
      update(dt, time) {
        camera.position.set(0, 1.45, 3.2);
        camera.lookAt(0, sitY + 0.72, 0.15);

        for (const d of dancers) {
          d.update(dt);
          d.visual.position.y = Math.abs(Math.sin(time * 3.5)) * 0.05;
        }

        if (strumTimer > 0) {
          strumTimer -= dt;
          performer.rightArmPivot.rotation.x = -1.05 + Math.sin(time * 28) * 0.25;
        } else {
          performer.rightArmPivot.rotation.x = -1.05;
        }

        const hitY = getHitY();
        // Clamp any existing note that might exceed hitY after a screen rotation!
        for (const n of notes) {
          if (!n.hit && n.y > hitY) {
            n.y = hitY;
            n.el.style.top = `${n.y}px`;
          }
        }
        const waitingNote = notes.some((n) => !n.hit && n.y >= hitY - 1);
        if (songEl) {
          if (waitingNote && !songEl.paused) songEl.pause();
          else if (!waitingNote && songEl.paused && !songEl.ended) songEl.play().catch(() => { });
        }

        if (!waitingNote) {
          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            spawnTimer = 0.85;
            const lane = Math.floor(Math.random() * 4);
            const el = document.createElement('div');
            el.className = 'guitar-note';
            el.style.background = lanes[lane].color;
            el.style.left = `${lanes[lane].xPct}%`;
            el.style.top = '0px';
            ui.guitarLanesBox.appendChild(el);
            notes.push({ lane, y: 0, el, hit: false });
          }
          const fallSpeed = Math.max(78, hitY * 0.56);
          for (const n of notes) {
            if (n.hit) continue;
            n.y = Math.min(hitY, n.y + dt * fallSpeed);
            n.el.style.top = `${n.y}px`;
          }
        }
      }
    };
  }

  // =========================================================================
  // 7. COCINAR PANQUEQUES (10s Dynamic: Real Pouring Stream, Fluffy Textured Pancakes & Pan Flick!)
  // =========================================================================
  function startKitchenPancakes() {
    ui.setControlsMode('none');
    ui.setPancakeUIVisible(true);

    const matWall = makeMat(0xf0e4d0, 0.88);
    const matTile = makeMat(0xe5d6be, 0.72);
    const matCounter = makeMat(0xdcd3c4, 0.65);
    const matWood = makeWoodPlankMat(0x7c4e2d, 2, 2);
    const matCab = makeWoodPlankMat(0x9e6e46, 2, 2);
    const matStove = makeMat(0x3a3f46, 0.45, 0.3);
    const matPan = makeMat(0x23262b, 0.35, 0.5);
    const matBurner = makeEmissiveMat(0xff6b2b, 0xff5214, 1.5);
    const matPlate = makeMat(0xfaf8f4, 0.25);
    const matJarGlass = makeMat(0xf7ebd0, 0.32);
    const matLid = makeMat(0xd95f6b, 0.5);
    const matBatter = makeMat(0xfbf0c8, 0.55);
    const matSteam = makeEmissiveMat(0xffffff, 0xffffff, 0.4);
    const matButter = makeMat(0xffdf6b, 0.35);

    // High-res procedural pancake surface textures (raw, golden perfect, burned)
    function makePancakeTexture(stage) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      const cx = 128, cy = 128;
      const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 126);
      if (stage === 'raw') {
        grad.addColorStop(0, '#f7e6b2');
        grad.addColorStop(0.82, '#f9ecc4');
        grad.addColorStop(1, '#f3dfa5');
      } else if (stage === 'perfect') {
        grad.addColorStop(0, '#b56322');
        grad.addColorStop(0.68, '#ce7f32');
        grad.addColorStop(0.88, '#e8b96b');
        grad.addColorStop(1, '#f5dfa6');
      } else {
        grad.addColorStop(0, '#24140d');
        grad.addColorStop(0.75, '#3b2114');
        grad.addColorStop(0.92, '#693c20');
        grad.addColorStop(1, '#8c5a34');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      // Subtle cooked air-bubble pores
      for (let i = 0; i < 65; i++) {
        const a = i * 2.39996;
        const r = Math.sqrt(i / 65) * 105;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        ctx.fillStyle = stage === 'perfect' ? 'rgba(92,42,10,0.22)' : (stage === 'raw' ? 'rgba(210,180,120,0.28)' : 'rgba(10,5,2,0.45)');
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
    const texRaw = makePancakeTexture('raw');
    const texPerfect = makePancakeTexture('perfect');
    const texBurned = makePancakeTexture('burned');
    const matRim = makeMat(0xf5e0ad, 0.78);

    const light = new THREE.PointLight(0xffe9c2, 2.0, 14);
    light.position.set(0, 3.2, 2.2);
    stageGroup.add(light);

    // Kitchen counter, backsplash, upper cabinets & spice jars
    addBox(stageGroup, [10, 4.0, 0.3], [0, 2.0, -1.6], matWall);
    addBox(stageGroup, [10, 1.3, 0.32], [0, 1.65, -1.58], matTile);
    addBox(stageGroup, [10, 1.0, 3.2], [0, 0.5, 0], matCounter);
    addBox(stageGroup, [10.1, 0.08, 3.3], [0, 1.02, 0], matWood);
    for (const ux of [-2.4, 0, 2.4]) {
      addBox(stageGroup, [2.0, 1.0, 0.7], [ux, 2.9, -1.2], matCab);
      addBox(stageGroup, [1.85, 0.88, 0.05], [ux, 2.9, -0.84], matWood);
    }
    addCylinder(stageGroup, 0.12, 0.12, 0.32, [-2.1, 1.22, -0.9], makeMat(0xdf7e98, 0.4));
    addCylinder(stageGroup, 0.12, 0.12, 0.28, [-1.7, 1.20, -0.9], makeMat(0x70acc2, 0.4));

    // Stove & glowing burner
    const panPos = new THREE.Vector3(0.55, 1.22, 0.15);
    addBox(stageGroup, [2.2, 0.12, 1.9], [panPos.x, 1.08, panPos.z], matStove);
    addCylinder(stageGroup, 0.46, 0.46, 0.03, [panPos.x, 1.15, panPos.z], matBurner, [0, 0, 0], 20);

    // Articulated Frying Pan group (so the pan dynamically flicks when flipping!)
    const panGroup = new THREE.Group();
    panGroup.position.copy(panPos);
    stageGroup.add(panGroup);
    addCylinder(panGroup, 0.64, 0.54, 0.12, [0, 0, 0], matPan, [0, 0, 0], 24);
    addCylinder(panGroup, 0.56, 0.52, 0.04, [0, 0.02, 0], makeMat(0x1a1c20, 0.4), [0, 0, 0], 24);
    addBox(panGroup, [0.12, 0.08, 0.75], [0, 0.04, 0.85], matWood);

    // Batter Jar (draggable!) at (-1.35, 1.32, -0.15)
    const jarHome = new THREE.Vector3(-1.35, 1.32, -0.15);
    const batterJar = new THREE.Group();
    batterJar.position.copy(jarHome);
    stageGroup.add(batterJar);
    addCylinder(batterJar, 0.24, 0.28, 0.56, [0, 0, 0], matJarGlass, [0, 0, 0], 18);
    addCylinder(batterJar, 0.26, 0.26, 0.09, [0, 0.30, 0], matLid, [0, 0, 0], 18);
    addBox(batterJar, [0.22, 0.18, 0.03], [0, 0.02, 0.26], makeMat(0xf5cf52, 0.5));

    // Animated Batter Pour Stream (shown while pouring into the pan!)
    const pourStream = new THREE.Group();
    pourStream.visible = false;
    stageGroup.add(pourStream);
    const streamMesh = addCylinder(pourStream, 0.035, 0.055, 0.72, [panPos.x, 1.66, panPos.z], matBatter, [0, 0, 0], 10);
    const drop1 = addSphere(pourStream, 0.045, [panPos.x + 0.04, 1.48, panPos.z], matBatter);
    const drop2 = addSphere(pourStream, 0.038, [panPos.x - 0.03, 1.35, panPos.z + 0.02], matBatter);

    // Steam puffs for sizzle & flip dynamism
    const steamPuffs = [];
    for (let i = 0; i < 6; i++) {
      const sp = addSphere(stageGroup, 0.06, [panPos.x, 1.35, panPos.z], matSteam, [1, 1, 1], 8, 6);
      sp.visible = false;
      sp.userData = { t: 0, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4 };
      steamPuffs.push(sp);
    }
    function spawnSteamBurst() {
      for (const sp of steamPuffs) {
        sp.visible = true;
        sp.position.set(panPos.x + (Math.random() - 0.5) * 0.4, 1.32, panPos.z + (Math.random() - 0.5) * 0.4);
        sp.userData.t = 0.01;
      }
    }

    // Ceramic Plate right below/beside the batter jar at (-1.35, 1.09, 0.78)
    const platePos = new THREE.Vector3(-1.35, 1.09, 0.78);
    addCylinder(stageGroup, 0.58, 0.42, 0.07, [platePos.x, platePos.y, platePos.z], matPlate, [0, 0, 0], 24);
    addTorus(stageGroup, 0.48, 0.56, [platePos.x, platePos.y + 0.03, platePos.z], makeMat(0x70acc2, 0.4), [0, 0, 0]);

    // Realistic fluffy 3D pancake factory (toasted top/bottom + rounded creamy rim so stacked pancakes are clearly distinct!)
    function createPancakeObj() {
      const g = new THREE.Group();
      const topM = new THREE.MeshStandardMaterial({ map: texRaw, roughness: 0.76 });
      const botM = new THREE.MeshStandardMaterial({ map: texRaw, roughness: 0.76 });
      const discGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.024, 24);
      const topDisc = new THREE.Mesh(discGeo, topM);
      topDisc.position.y = 0.018;
      const botDisc = new THREE.Mesh(discGeo, botM);
      botDisc.position.y = -0.018;
      // Fluffy rounded pale-cream edge rim so each pancake pops visually in the stack
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.034, 10, 24), matRim);
      rim.rotation.x = Math.PI / 2;
      g.add(topDisc, botDisc, rim);
      return { group: g, topM, botM };
    }

    function texForCook(p) {
      if (p < 0.48) return texRaw;
      if (p <= 0.74) return texPerfect;
      return texBurned;
    }
    function qualityForCook(p) {
      if (p >= 0.48 && p <= 0.74) return 2;
      if (p < 0.48) return 1;
      return 0;
    }

    let phase = 'idle'; // 'idle' | 'pouring' | 'cook1' | 'flip1' | 'cook2' | 'to_plate'
    let cookProgress = 0;
    let side1Quality = 0;
    let side2Quality = 0;
    let animT = 0;
    let score = 0;
    let stackedCount = 0;
    let timeLeft = 20.0;
    let draggingJar = false;
    let activePancake = null;
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.45);
    const dragHit = new THREE.Vector3();

    function startPouring() {
      if (phase !== 'idle') return;
      phase = 'pouring';
      animT = 0;
      activePancake = createPancakeObj();
      activePancake.group.position.set(panPos.x, 1.30, panPos.z);
      activePancake.group.scale.set(0.12, 0.25, 0.12);
      stageGroup.add(activePancake.group);
      pourStream.visible = true;
      ui.pancakeMsg.textContent = '¡Vertiendo masa en la sartén...!';
      ui.pancakeBtn.textContent = 'Vertiendo...';
    }

    function triggerAction() {
      if (phase === 'idle') {
        startPouring();
      } else if (phase === 'cook1') {
        side1Quality = qualityForCook(cookProgress);
        activePancake.botM.map = texForCook(cookProgress);
        activePancake.botM.needsUpdate = true;
        phase = 'flip1';
        animT = 0;
        spawnSteamBurst();
        ui.pancakeMsg.textContent = side1Quality === 2 ? '¡Lado 1 Perfecto!' : (side1Quality === 0 ? '¡Lado 1 quemado!' : 'Un poco crudo...');
      } else if (phase === 'cook2') {
        side2Quality = qualityForCook(cookProgress);
        activePancake.topM.map = texForCook(cookProgress);
        activePancake.topM.needsUpdate = true;
        phase = 'to_plate';
        animT = 0;
        spawnSteamBurst();
        let pts = 0;
        let msg = '¡Se quemó! (0 pts)';
        if (side1Quality === 2 && side2Quality === 2) {
          pts = 3;
          msg = '¡Perfecto! (+3 pts)';
        } else if (side1Quality === 2 || side2Quality === 2 || (side1Quality === 1 && side2Quality === 1)) {
          pts = 1;
          msg = '¡Bien hecho! (+1 pt)';
        }
        score += pts;
        ui.pancakeMsg.textContent = msg;
      }
    }

    ui.pancakeMsg.textContent = 'Arrastra el tarrito de masa a la sartén';
    ui.pancakeBtn.textContent = 'Echar Masa';
    ui.pancakeNeedle.style.left = '0%';
    ui.pancakeBtn.onclick = (e) => { e.stopPropagation(); triggerAction(); };

    ui.showMinigameHUD('Cocinar Panqueques (20s)', 'Tiempo: 20s | Puntos: 0 | Plato: 0', () => {
      exitMinigame(`¡Terminaste de cocinar! Lograste ${score} puntos con ${stackedCount} panqueques.`);
    });

    active = {
      id: 'kitchen_pancakes',
      customCamera: true,
      skyColor: 0x241c16,
      onActionKey() { triggerAction(); },
      onJumpKey() { triggerAction(); },
      onPointerDown(ndcX, ndcY) {
        pointerNDC.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNDC, camera);
        if (phase === 'idle') {
          if (raycaster.intersectObject(batterJar, true).length > 0) {
            draggingJar = true;
            return;
          }
        } else if (phase === 'cook1' || phase === 'cook2') {
          triggerAction();
        }
      },
      onPointerMove(ndcX, ndcY) {
        if (!draggingJar || phase !== 'idle') return;
        pointerNDC.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          batterJar.position.set(THREE.MathUtils.clamp(dragHit.x, -2.0, 1.5), 1.65, THREE.MathUtils.clamp(dragHit.z, -0.8, 1.0));
          batterJar.rotation.z = -0.45;
          if (Math.hypot(batterJar.position.x - panPos.x, batterJar.position.z - panPos.z) < 0.78) {
            draggingJar = false;
            startPouring();
          }
        }
      },
      onPointerUp() {
        if (draggingJar) {
          draggingJar = false;
          batterJar.position.copy(jarHome);
          batterJar.rotation.z = 0;
        }
      },
      update(dt, time) {
        camera.position.set(-0.35, 3.1, 2.85);
        camera.lookAt(-0.35, 1.15, 0.15);

        // 10-second countdown timer
        timeLeft -= dt;
        if (timeLeft <= 0) {
          exitMinigame(`¡Tiempo agotado! Preparaste ${stackedCount} panqueques con ${score} puntos.`);
          return;
        }
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | Puntos: ${score} | Plato: ${stackedCount}`);

        // Animate steam puffs
        for (const sp of steamPuffs) {
          if (!sp.visible) continue;
          sp.userData.t += dt * 1.9;
          sp.position.y += dt * 0.9;
          sp.position.x += sp.userData.vx * dt;
          sp.position.z += sp.userData.vz * dt;
          const sc = 1 + sp.userData.t * 1.4;
          sp.scale.setScalar(sc);
          if (sp.userData.t >= 1.0) sp.visible = false;
        }

        // Smooth pan return to rest
        panGroup.position.lerp(panPos, Math.min(1, dt * 10));
        panGroup.rotation.x *= 0.85;
        panGroup.rotation.z *= 0.85;

        if (phase === 'pouring' && activePancake) {
          animT += dt * 2.2; // ~0.45s crisp pouring animation
          const t = Math.min(1, animT);
          batterJar.position.set(panPos.x - 0.25, 2.08, panPos.z);
          batterJar.rotation.z = -1.2;
          streamMesh.scale.set(1 + Math.sin(time * 30) * 0.15, 1, 1);
          drop1.position.y = 1.95 - ((time * 4.5) % 0.65);
          drop2.position.y = 1.95 - (((time * 4.5) + 0.32) % 0.65);
          const s = THREE.MathUtils.lerp(0.15, 1.0, t);
          activePancake.group.scale.set(s, THREE.MathUtils.lerp(0.3, 1.0, t), s);
          if (t >= 1) {
            pourStream.visible = false;
            batterJar.position.copy(jarHome);
            batterJar.rotation.z = 0;
            spawnSteamBurst();
            cookProgress = 0;
            phase = 'cook1';
            ui.pancakeMsg.textContent = 'Cocinando lado 1... ¡Voltea en la zona dorada!';
            ui.pancakeBtn.textContent = '¡Voltear Panqueque!';
          }
        } else if (phase === 'cook1' || phase === 'cook2') {
          // Snappy cook speed for 10s dynamic round
          cookProgress = Math.min(1.0, cookProgress + dt * 0.58);
          ui.pancakeNeedle.style.left = `${cookProgress * 100}%`;
          if (phase === 'cook1') {
            activePancake.botM.map = texForCook(cookProgress);
          } else {
            activePancake.topM.map = texForCook(cookProgress);
          }
          if (cookProgress >= 1.0) triggerAction();
        } else if (phase === 'flip1' && activePancake) {
          animT += dt * 3.1;
          const t = Math.min(1, animT);
          // Dynamic pan flick upward!
          if (t < 0.35) {
            panGroup.position.y = panPos.y + Math.sin((t / 0.35) * Math.PI) * 0.16;
            panGroup.rotation.x = -Math.sin((t / 0.35) * Math.PI) * 0.28;
          }
          activePancake.group.position.y = 1.30 + Math.sin(t * Math.PI) * 1.15;
          activePancake.group.rotation.x = t * Math.PI;
          const stretch = 1 + Math.sin(t * Math.PI) * 0.14;
          activePancake.group.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
          if (t >= 1) {
            activePancake.group.position.y = 1.30;
            activePancake.group.rotation.x = Math.PI;
            activePancake.group.scale.set(1, 1, 1);
            cookProgress = 0;
            phase = 'cook2';
            ui.pancakeMsg.textContent = 'Cocinando lado 2... ¡Pásalo al plato!';
            ui.pancakeBtn.textContent = '¡Pasar al Plato!';
          }
        } else if (phase === 'to_plate' && activePancake) {
          animT += dt * 3.0;
          const t = Math.min(1, animT);
          // Pan tilts toward plate
          if (t < 0.4) panGroup.rotation.z = Math.sin((t / 0.4) * Math.PI) * 0.32;
          // Clearly separated stack height (0.088 per pancake + slight natural offset)
          const targetY = platePos.y + 0.068 + stackedCount * 0.088;
          const offX = ((stackedCount % 3) - 1) * 0.025;
          const offZ = (((stackedCount + 1) % 3) - 1) * 0.025;
          activePancake.group.position.x = THREE.MathUtils.lerp(panPos.x, platePos.x + offX, t);
          activePancake.group.position.z = THREE.MathUtils.lerp(panPos.z, platePos.z + offZ, t);
          activePancake.group.position.y = THREE.MathUtils.lerp(1.30, targetY, t) + Math.sin(t * Math.PI) * 0.85;
          activePancake.group.rotation.z = Math.sin(t * Math.PI) * 0.35;
          if (t >= 1) {
            activePancake.group.position.set(platePos.x + offX, targetY, platePos.z + offZ);
            activePancake.group.rotation.z = 0;
            // Cute pat of golden butter on every perfect pancake!
            if (side1Quality === 2 && side2Quality === 2) {
              addBox(activePancake.group, [0.11, 0.04, 0.11], [0, -0.042, 0], matButter, [0, 22, 0]);
            }
            stackedCount++;
            activePancake = null;
            phase = 'idle';
            cookProgress = 0;
            ui.pancakeNeedle.style.left = '0%';
            ui.pancakeBtn.textContent = 'Echar Masa';
          }
        }
      }
    };
  }

  // =========================================================================
  // 8. SPACE INVADERS EN LA TV (1 full retro level, Joystick + Accionar only!)
  // =========================================================================
  function startSpaceInvaders() {
    ui.setControlsMode('tv'); // ONLY Joystick + Accionar (no Saltar!)
    ui.setTVOverlayVisible(true);

    const canvas = ui.tvCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    let shipX = W / 2;
    const shipY = H - 36;
    let lives = 3;
    let score = 0;
    let shootCooldown = 0;
    const playerBullets = [];
    const enemyBullets = [];

    // 3 rows x 8 columns of retro invaders
    const aliens = [];
    const rowColors = ['#ff6b8b', '#ffd166', '#5de282'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        aliens.push({ x: 85 + c * 54, y: 54 + r * 40, w: 32, h: 22, alive: true, color: rowColors[r] });
      }
    }
    let alienDir = 1;
    let alienShootTimer = 1.1;

    // 3 destructible shields
    const shields = [
      { x: 110, y: H - 92, w: 66, h: 18, hp: 5 },
      { x: W / 2 - 33, y: H - 92, w: 66, h: 18, hp: 5 },
      { x: W - 176, y: H - 92, w: 66, h: 18, hp: 5 },
    ];

    let keyLeft = false;
    let keyRight = false;

    function fireLaser() {
      if (shootCooldown > 0) return;
      shootCooldown = 0.26;
      playerBullets.push({ x: shipX, y: shipY - 14 });
    }

    ui.showMinigameHUD('Space Invaders (TV)', 'Puntos: 0 | Vidas: ❤❤❤', () => {
      exitMinigame(`Saliste del televisor con ${score} puntos.`);
    });

    active = {
      id: 'tv_space_invaders',
      customCamera: true,
      skyColor: 0x16121c,
      onActionKey() { fireLaser(); },
      onJumpKey() { fireLaser(); },
      onKeyDown(k) {
        if (k === 'a' || k === 'arrowleft') keyLeft = true;
        if (k === 'd' || k === 'arrowright') keyRight = true;
      },
      onKeyUp(k) {
        if (k === 'a' || k === 'arrowleft') keyLeft = false;
        if (k === 'd' || k === 'arrowright') keyRight = false;
      },
      update(dt) {
        if (shootCooldown > 0) shootCooldown -= dt;

        // Move ship via keyboard OR virtual joystick
        let moveX = ui.joyVec.x;
        if (keyLeft) moveX -= 1;
        if (keyRight) moveX += 1;
        shipX = THREE.MathUtils.clamp(shipX + moveX * 260 * dt, 30, W - 30);

        // Update player bullets
        for (let i = playerBullets.length - 1; i >= 0; i--) {
          const b = playerBullets[i];
          b.y -= 420 * dt;
          if (b.y < 0) { playerBullets.splice(i, 1); continue; }
          let hit = false;
          for (const a of aliens) {
            if (a.alive && b.x >= a.x - 16 && b.x <= a.x + 16 && b.y >= a.y - 12 && b.y <= a.y + 12) {
              a.alive = false;
              hit = true;
              score += 100;
              break;
            }
          }
          if (hit) playerBullets.splice(i, 1);
        }

        // Move aliens
        const aliveAliens = aliens.filter((a) => a.alive);
        if (aliveAliens.length === 0) {
          exitMinigame(`¡VICTORIA! Derrotaste a todas las navecitas (${score} puntos).`);
          return;
        }
        const speed = 42 + (24 - aliveAliens.length) * 3.5;
        let hitEdge = false;
        for (const a of aliveAliens) {
          a.x += alienDir * speed * dt;
          if (a.x < 28 || a.x > W - 28) hitEdge = true;
        }
        if (hitEdge) {
          alienDir *= -1;
          for (const a of aliveAliens) {
            a.y += 14;
            if (a.y >= shipY - 26) {
              exitMinigame(`¡Las navecitas llegaron abajo! Puntuación final: ${score}.`);
              return;
            }
          }
        }

        // Alien shooting
        alienShootTimer -= dt;
        if (alienShootTimer <= 0) {
          alienShootTimer = 0.85 + Math.random() * 0.7;
          const shooter = aliveAliens[Math.floor(Math.random() * aliveAliens.length)];
          enemyBullets.push({ x: shooter.x, y: shooter.y + 12 });
        }
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const eb = enemyBullets[i];
          eb.y += 220 * dt;
          if (eb.y > H) { enemyBullets.splice(i, 1); continue; }
          // Shield hit
          let blocked = false;
          for (const s of shields) {
            if (s.hp > 0 && eb.x >= s.x && eb.x <= s.x + s.w && eb.y >= s.y && eb.y <= s.y + s.h) {
              s.hp--;
              blocked = true;
              break;
            }
          }
          if (blocked) { enemyBullets.splice(i, 1); continue; }
          // Player hit
          if (Math.abs(eb.x - shipX) < 18 && Math.abs(eb.y - shipY) < 14) {
            enemyBullets.splice(i, 1);
            lives--;
            if (lives <= 0) {
              exitMinigame(`¡Game Over! Puntuación final: ${score}.`);
              return;
            }
          }
        }

        ui.updateMinigameSub(`Puntos: ${score} | Vidas: ${'❤'.repeat(lives)}`);

        // Render retro Space Invaders frame on TV canvas
        ctx.fillStyle = '#060912';
        ctx.fillRect(0, 0, W, H);
        // Stars
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let i = 0; i < 24; i++) ctx.fillRect((i * 73) % W, (i * 41) % (H - 50), 2, 2);

        // Shields
        for (const s of shields) {
          if (s.hp <= 0) continue;
          ctx.fillStyle = `rgba(92, 224, 130, ${0.35 + s.hp * 0.13})`;
          ctx.fillRect(s.x, s.y, s.w, s.h);
        }

        // Aliens
        for (const a of aliveAliens) {
          ctx.fillStyle = a.color;
          ctx.fillRect(a.x - 14, a.y - 8, 28, 14);
          ctx.fillRect(a.x - 10, a.y - 12, 20, 4);
          ctx.fillRect(a.x - 16, a.y + 6, 6, 4);
          ctx.fillRect(a.x + 10, a.y + 6, 6, 4);
          ctx.fillStyle = '#060912';
          ctx.fillRect(a.x - 8, a.y - 4, 4, 4);
          ctx.fillRect(a.x + 4, a.y - 4, 4, 4);
        }

        // Player Ship
        ctx.fillStyle = '#7ad7ff';
        ctx.fillRect(shipX - 18, shipY - 4, 36, 12);
        ctx.fillRect(shipX - 6, shipY - 12, 12, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(shipX - 2, shipY - 16, 4, 4);

        // Bullets
        ctx.fillStyle = '#ffe066';
        for (const b of playerBullets) ctx.fillRect(b.x - 2, b.y - 8, 4, 12);
        ctx.fillStyle = '#ff5964';
        for (const eb of enemyBullets) ctx.fillRect(eb.x - 2, eb.y - 5, 4, 10);
      }
    };
  }

  // =========================================================================
  // SHARED FULL-DETAIL ORGANIC POND STAGE FOR DUCK MINIGAMES
  // =========================================================================
  function buildOrganicPondStage({ pondRx, pondRz, lilySpecs, dockAngle = 0.42 }) {
    const matGrass = makeMat(0x3f8235, 0.94);
    const matBank = makeMat(0xc4a472, 0.95);
    const matWater = makeWaterShaderMat();
    const matWood = makeWoodPlankMat(0x7d512f, 2, 2);
    const matRock = makeMat(0x7c8287, 0.9);
    const matRockDark = makeMat(0x5e6469, 0.92);
    const matReed = makeMat(0x4b8738, 0.85);
    const matCattail = makeMat(0x633a1e, 0.92);
    const matLily = makeMat(0x3a8f42, 0.78);
    const matLotus = makeMat(0xf7a8c4, 0.6);
    const matLotusCenter = makeMat(0xffdc5e, 0.5);
    const matTrunk = makeMat(0x6e4729, 0.95);
    const matFoliage = makeMat(0x36732d, 0.9);
    const matFoliageHi = makeMat(0x498c39, 0.88);
    const matCloud = makeEmissiveMat(0xffffff, 0xf2f9ff, 0.35);

    // Meadow ground + breeze grass
    addBox(stageGroup, [42, 0.4, 42], [0, -0.2, 0], matGrass);
    addBreezeGrass(stageGroup, 200, 14.5);

    // Sunny sky clouds
    for (const [cx, cy, cz] of [[-12, 8.2, -19], [1, 8.8, -21], [13, 7.8, -18], [-16, 7.2, -10]]) {
      addSphere(stageGroup, 2.0, [cx, cy, cz], matCloud, [1.5, 0.65, 1.0], 10, 8);
      addSphere(stageGroup, 1.45, [cx + 1.9, cy - 0.2, cz + 0.3], matCloud, [1.3, 0.6, 1.0], 10, 8);
    }

    // Organic irregular pond radius function (non-circular, natural shoreline)
    function pondRadiusAt(a) {
      const wave = 1.0 + 0.14 * Math.sin(2 * a + 0.4) + 0.09 * Math.cos(3 * a - 0.7) + 0.05 * Math.sin(5 * a + 1.1);
      return { rx: pondRx * wave, rz: pondRz * wave };
    }

    function isInsidePond(x, z, margin = 0.45) {
      const a = Math.atan2(z, x);
      const { rx, rz } = pondRadiusAt(a);
      const ex = Math.max(0.5, rx - margin);
      const ez = Math.max(0.5, rz - margin);
      return (x * x) / (ex * ex) + (z * z) / (ez * ez) <= 1.0;
    }

    function clampToPond(pos, margin = 0.55) {
      const a = Math.atan2(pos.z, pos.x);
      const { rx, rz } = pondRadiusAt(a);
      const ex = Math.max(0.5, rx - margin);
      const ez = Math.max(0.5, rz - margin);
      const d = Math.hypot(pos.x / ex, pos.z / ez);
      if (d > 1.0) {
        pos.x /= d;
        pos.z /= d;
      }
    }

    // Sandy/earthy organic bank & animated GLSL water surface
    const bankShape = new THREE.Shape();
    const waterShape = new THREE.Shape();
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const { rx, rz } = pondRadiusAt(a);
      const wx = Math.cos(a) * rx;
      const wz = Math.sin(a) * rz;
      const bx = wx * 1.12;
      const bz = wz * 1.12;
      if (i === 0) {
        bankShape.moveTo(bx, -bz);
        waterShape.moveTo(wx, -wz);
      } else {
        bankShape.lineTo(bx, -bz);
        waterShape.lineTo(wx, -wz);
      }
    }
    const bankGeo = new THREE.ShapeGeometry(bankShape, 24);
    bankGeo.rotateX(-Math.PI / 2);
    const bankMesh = new THREE.Mesh(bankGeo, matBank);
    bankMesh.position.y = 0.015;
    bankMesh.receiveShadow = true;
    stageGroup.add(bankMesh);

    const waterGeo = new THREE.ShapeGeometry(waterShape, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const posAttr = waterGeo.attributes.position;
    const uvAttr = waterGeo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, (posAttr.getX(i) / (pondRx * 2.4)) + 0.5, (posAttr.getZ(i) / (pondRz * 2.4)) + 0.5);
    }
    uvAttr.needsUpdate = true;
    const waterMesh = new THREE.Mesh(waterGeo, matWater);
    waterMesh.position.y = 0.045;
    waterMesh.receiveShadow = true;
    stageGroup.add(waterMesh);

    // Shoreline rocks, reeds & cattails around the organic pond
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.15;
      if (Math.abs(Math.atan2(Math.sin(a - dockAngle), Math.cos(a - dockAngle))) < 0.35) continue;
      const { rx, rz } = pondRadiusAt(a);
      const sx = Math.cos(a) * rx * 1.07;
      const sz = Math.sin(a) * rz * 1.07;
      if (i % 2 === 0) {
        addSphere(stageGroup, 0.24 + (i % 3) * 0.09, [sx, 0.09, sz], i % 4 === 0 ? matRock : matRockDark, [1.25, 0.58, 1.0], 8, 6);
      } else {
        for (let r = 0; r < 3; r++) {
          const ox = (r - 1) * 0.16;
          const oz = (r % 2 === 0 ? 0.12 : -0.10);
          const h = 0.85 + (r % 2) * 0.28;
          addCylinder(stageGroup, 0.03, 0.04, h, [sx + ox, h * 0.5, sz + oz], matReed, [0, 0, (r - 1) * 6], 6);
          if (r === 1) addCapsule(stageGroup, 0.055, 0.16, [sx + ox, h + 0.06, sz + oz], matCattail);
        }
      }
    }

    // Surrounding scenic trees & bushes behind the pond
    const treeCoords = [[-9.5, -6.5], [-4.5, -8.8], [3.5, -9.0], [9.8, -6.2], [-10.5, 1.5], [10.6, 0.5]];
    for (const [tx, tz] of treeCoords) {
      addCylinder(stageGroup, 0.24, 0.32, 2.0, [tx, 1.0, tz], matTrunk);
      addSphere(stageGroup, 1.35, [tx, 2.55, tz], matFoliage, [1.05, 0.95, 1.05], 10, 8);
      addSphere(stageGroup, 1.0, [tx + 0.65, 2.25, tz + 0.35], matFoliageHi, [1.0, 0.9, 1.0], 10, 8);
    }

    // Wooden dock ("muelle") at dockAngle
    const { rx: drx, rz: drz } = pondRadiusAt(dockAngle);
    const dockPos = new THREE.Vector3(Math.cos(dockAngle) * (drx * 0.92), 0, Math.sin(dockAngle) * (drz * 0.92));
    const dockGroup = new THREE.Group();
    dockGroup.position.copy(dockPos);
    dockGroup.rotation.y = -dockAngle + Math.PI / 2;
    stageGroup.add(dockGroup);
    addBox(dockGroup, [2.1, 0.14, 1.65], [0, 0.22, 0.45], matWood);
    for (const px of [-0.9, 0.9]) {
      for (const pz of [-0.25, 1.15]) {
        addCylinder(dockGroup, 0.09, 0.09, 0.68, [px, 0.34, pz], matWood);
      }
    }

    // Lily pads & lotus flowers
    const lilyPadList = [];
    for (const lp of lilySpecs) {
      const r = lp.r || 0.55;
      addCylinder(stageGroup, r, r, 0.035, [lp.x, 0.062, lp.z], matLily, [0, 0, 0], 14);
      if (lp.lotus) {
        addSphere(stageGroup, 0.16, [lp.x, 0.14, lp.z], matLotus, [1.2, 0.65, 1.2], 8, 6);
        addSphere(stageGroup, 0.08, [lp.x, 0.19, lp.z], matLotusCenter, [1.0, 0.8, 1.0], 8, 6);
      }
      lilyPadList.push({ x: lp.x, z: lp.z, r });
    }

    return { matWater, isInsidePond, clampToPond, dockPos, lilyPadList };
  }

  // =========================================================================
  // 9. SEMILLITAS PARA LOS PATITOS (25s: Click/Tap water to toss seeds to ducks!)
  // =========================================================================
  function startDuckSeeds() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsMode('none');

    const { matWater, isInsidePond, clampToPond, dockPos, lilyPadList } = buildOrganicPondStage({
      pondRx: 5.5,
      pondRz: 3.7,
      dockAngle: 1.15,
      lilySpecs: [
        { x: -3.2, z: -1.3, r: 0.64, lotus: true },
        { x: -0.9, z: -2.0, r: 0.54, lotus: false },
        { x: 2.8, z: -1.4, r: 0.62, lotus: true },
        { x: -2.6, z: 1.5, r: 0.56, lotus: false },
        { x: 0.6, z: 0.4, r: 0.52, lotus: false },
      ]
    });

    // Farmer standing on the dock tossing seeds
    const thrower = createFarmerPlayer();
    thrower.pos.set(dockPos.x + 0.35, 0.28, dockPos.z + 0.55);
    thrower.root.position.copy(thrower.pos);
    thrower.root.rotation.y = Math.atan2(-thrower.pos.x, -thrower.pos.z);
    stageGroup.add(thrower.root);

    // 4 adult ducks + 4 baby ducklings swimming happily in the pond
    const ducks = [];
    const adultSpots = [[-2.0, -0.3], [1.8, -0.5], [-0.4, 1.6], [3.1, 0.8]];
    adultSpots.forEach(([dx, dz], idx) => {
      const d = createDuck(idx, { pos: [dx, 0.04, dz], isSitting: false });
      d.swimSpeed = 2.0 + (idx % 2) * 0.35;
      d.wanderDir = new THREE.Vector3(Math.cos(idx * 1.7), 0, Math.sin(idx * 1.7));
      d.wanderTimer = 1.5 + idx * 0.4;
      d.eatHop = 0;
      stageGroup.add(d.root);
      ducks.push(d);
    });
    const babySpots = [[-1.3, 0.5], [1.1, -1.3], [2.2, 1.5], [-3.4, 0.4]];
    babySpots.forEach(([dx, dz], idx) => {
      const b = createDuckling({ pos: [dx, 0.04, dz], isSitting: false });
      b.swimSpeed = 2.25;
      b.wanderDir = new THREE.Vector3(Math.cos(idx * 2.1 + 0.5), 0, Math.sin(idx * 2.1 + 0.5));
      b.wanderTimer = 1.2 + idx * 0.35;
      b.eatHop = 0;
      stageGroup.add(b.root);
      ducks.push(b);
    });

    const matSeed = makeMat(0xf2c95c, 0.6);
    const matRipple = makeEmissiveMat(0xe8f9ff, 0xffffff, 0.55);
    const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06);
    const hitPt = new THREE.Vector3();

    const flyingSeeds = [];
    const floatingSeeds = [];
    const ripples = [];

    let score = 0;
    let timeLeft = 25;
    let statusMsg = '¡Toca el agua para lanzar semillitas!';
    let statusTimer = 0;

    function spawnRipple(x, z, maxScale = 1.5) {
      const ring = addTorus(stageGroup, 0.08, 0.14, [x, 0.06, z], matRipple, [0, 0, 0]);
      ripples.push({ mesh: ring, age: 0, life: 0.65, maxScale });
    }

    function tossSeedTo(tx, tz) {
      const g = new THREE.Group();
      addSphere(g, 0.085, [0, 0, 0], matSeed);
      addSphere(g, 0.065, [0.1, 0.02, 0.06], matSeed);
      addSphere(g, 0.065, [-0.09, 0.01, -0.05], matSeed);
      const start = new THREE.Vector3(thrower.pos.x, thrower.pos.y + 1.05, thrower.pos.z);
      g.position.copy(start);
      stageGroup.add(g);
      flyingSeeds.push({
        group: g,
        start,
        target: new THREE.Vector3(tx, 0.07, tz),
        t: 0,
        dur: 0.42,
      });
    }

    ui.showMinigameHUD('Semillitas para los Patitos (25s)', 'Tiempo: 25s | Patitos alimentados: 0', () => {
      exitMinigame(`¡Alimentaste a los patitos ${score} veces!`);
    });

    active = {
      id: 'duck_seeds',
      customCamera: true,
      skyColor: 0x87ceeb,
      onPointerDown(ndcX, ndcY) {
        pointerNDC.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectPlane(waterPlane, hitPt)) {
          if (isInsidePond(hitPt.x, hitPt.z, 0.25)) {
            tossSeedTo(hitPt.x, hitPt.z);
          } else {
            statusMsg = '¡Lanza dentro del agua del laguito!';
            statusTimer = 1.1;
          }
        }
      },
      update(dt, time) {
        matWater.uniforms.uTime.value = time;
        timeLeft -= dt;
        if (timeLeft <= 0) {
          exitMinigame(`¡Tiempo! Alimentaste a los patitos ${score} veces.`);
          return;
        }
        if (statusTimer > 0) {
          statusTimer -= dt;
          if (statusTimer <= 0) statusMsg = '¡Toca el agua para lanzar semillitas!';
        }

        // Update flying seed arcs
        for (let i = flyingSeeds.length - 1; i >= 0; i--) {
          const fs = flyingSeeds[i];
          fs.t += dt / fs.dur;
          if (fs.t >= 1) {
            // Check lily pad collision
            const hitLily = lilyPadList.some((lp) => Math.hypot(fs.target.x - lp.x, fs.target.z - lp.z) < lp.r + 0.14);
            if (hitLily) {
              stageGroup.remove(fs.group);
              statusMsg = '¡Rebotó en un nenúfar!';
              statusTimer = 1.0;
            } else {
              fs.group.position.copy(fs.target);
              floatingSeeds.push({ group: fs.group, pos: fs.target.clone(), age: 0 });
              spawnRipple(fs.target.x, fs.target.z, 1.8);
            }
            flyingSeeds.splice(i, 1);
          } else {
            fs.group.position.lerpVectors(fs.start, fs.target, fs.t);
            fs.group.position.y += Math.sin(fs.t * Math.PI) * 1.9;
          }
        }

        // Age out uneaten floating seeds
        for (let i = floatingSeeds.length - 1; i >= 0; i--) {
          const s = floatingSeeds[i];
          s.age += dt;
          s.group.position.y = 0.065 + Math.sin(time * 4.5 + i) * 0.018;
          if (s.age > 7.5) {
            stageGroup.remove(s.group);
            floatingSeeds.splice(i, 1);
          }
        }

        // Update ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.age += dt;
          const p = rp.age / rp.life;
          if (p >= 1) {
            stageGroup.remove(rp.mesh);
            ripples.splice(i, 1);
          } else {
            const sc = 1 + p * rp.maxScale;
            rp.mesh.scale.set(sc, 1, sc);
          }
        }

        // Ducks seek nearest floating seed or swim calmly
        for (const d of ducks) {
          d.update(dt);
          if (d.eatHop > 0) d.eatHop = Math.max(0, d.eatHop - dt * 2.8);

          let targetSeed = null;
          let bestDist = 7.5;
          for (const s of floatingSeeds) {
            const dist = Math.hypot(s.pos.x - d.root.position.x, s.pos.z - d.root.position.z);
            if (dist < bestDist) {
              bestDist = dist;
              targetSeed = s;
            }
          }

          if (targetSeed) {
            const dx = targetSeed.pos.x - d.root.position.x;
            const dz = targetSeed.pos.z - d.root.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.62) {
              // Ate the seeds!
              stageGroup.remove(targetSeed.group);
              const idx = floatingSeeds.indexOf(targetSeed);
              if (idx >= 0) floatingSeeds.splice(idx, 1);
              score++;
              d.eatHop = 1.0;
              spawnRipple(d.root.position.x, d.root.position.z, 2.2);
              audio.playSFX(d.sfx || 'sfx_duck.wav');
              statusMsg = '¡Ñam! +1 punto';
              statusTimer = 0.85;
            } else {
              const spd = d.swimSpeed * 1.45;
              d.root.position.x += (dx / dist) * spd * dt;
              d.root.position.z += (dz / dist) * spd * dt;
              d.visual.rotation.y = Math.atan2(dx, dz);
            }
          } else {
            d.wanderTimer -= dt;
            if (d.wanderTimer <= 0) {
              d.wanderTimer = 1.8 + Math.random() * 2.2;
              const a = Math.random() * Math.PI * 2;
              d.wanderDir.set(Math.cos(a), 0, Math.sin(a));
            }
            d.root.position.x += d.wanderDir.x * (d.swimSpeed * 0.55) * dt;
            d.root.position.z += d.wanderDir.z * (d.swimSpeed * 0.55) * dt;
            if (!isInsidePond(d.root.position.x, d.root.position.z, 0.72)) {
              clampToPond(d.root.position, 0.72);
              d.wanderDir.set(-d.root.position.x, 0, -d.root.position.z).normalize();
            }
            d.visual.rotation.y = Math.atan2(d.wanderDir.x, d.wanderDir.z);
          }

          // Gently skirt lily pads
          for (const lp of lilyPadList) {
            const lx = d.root.position.x - lp.x;
            const lz = d.root.position.z - lp.z;
            const ld = Math.hypot(lx, lz);
            const minD = lp.r + 0.35;
            if (ld < minD && ld > 0.001) {
              d.root.position.x = lp.x + (lx / ld) * minD;
              d.root.position.z = lp.z + (lz / ld) * minD;
            }
          }
          clampToPond(d.root.position, 0.65);
          d.root.position.y = 0.04 + Math.sin(time * 3.5 + d.root.position.x) * 0.025 + Math.sin(d.eatHop * Math.PI) * 0.28;
        }

        camera.position.set(0.4, 6.8, 7.9);
        camera.lookAt(0, 0.15, -0.35);
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | Alimentados: ${score} | ${statusMsg}`);
      }
    };
  }

  // =========================================================================
  // 10. RESCATE DE PATITOS BEBÉ (45s: Control Mamá Pata, infinite random 5-duckling waves!)
  // =========================================================================
  function startDuckRescue() {
    audio.playBGM('bgm_principal.mp3');
    ui.setControlsVisible(true);

    const { matWater, isInsidePond, clampToPond, dockPos, lilyPadList } = buildOrganicPondStage({
      pondRx: 6.4,
      pondRz: 4.5,
      dockAngle: 0.52,
      lilySpecs: [
        { x: -3.4, z: -1.8, r: 0.78, lotus: true },
        { x: -1.0, z: -2.4, r: 0.68, lotus: false },
        { x: 1.9, z: -2.1, r: 0.72, lotus: true },
        { x: -2.8, z: 1.6, r: 0.74, lotus: false },
        { x: 0.3, z: 0.2, r: 0.66, lotus: true },
        { x: 2.2, z: 1.9, r: 0.65, lotus: false },
        { x: -4.8, z: -0.1, r: 0.62, lotus: false },
      ]
    });

    // Golden safe zone ring right beside the wooden dock
    const safeZonePos = new THREE.Vector3(dockPos.x * 0.80, 0, dockPos.z * 0.80);
    const matBeacon = makeEmissiveMat(0xffe066, 0xffd23f, 0.95);
    const safeRing = addTorus(stageGroup, 0.95, 1.06, [safeZonePos.x, 0.08, safeZonePos.z], matBeacon, [0, 0, 0]);

    // Player controls Mamá Pata!
    const mama = createDuck(0, { pos: [safeZonePos.x - 0.8, 0.04, safeZonePos.z], isSitting: false });
    stageGroup.add(mama.root);
    const mamaPos = mama.root.position;
    let mamaYaw = -Math.PI * 0.75;
    mama.visual.rotation.y = mamaYaw;

    // Breadcrumb trail for smooth single-file duckling chain
    const trail = [];
    for (let i = 0; i < 160; i++) trail.push(mamaPos.clone());

    const ducklings = [];
    const rescuedOrder = [];
    let totalRescued = 0;
    let timeLeft = 45;
    let bannerTimer = 0;

    function spawnDucklingWave(count = 5) {
      for (const old of ducklings) {
        stageGroup.remove(old.duck.root);
        stageGroup.remove(old.halo);
      }
      ducklings.length = 0;
      rescuedOrder.length = 0;

      const placed = [];
      for (let i = 0; i < count; i++) {
        let bx = -2.0 + (i - 2) * 1.1;
        let bz = -1.5 + (i % 2) * 2.2;
        for (let attempt = 0; attempt < 50; attempt++) {
          const tx = (Math.random() * 2 - 1) * 5.8;
          const tz = (Math.random() * 2 - 1) * 4.0;
          if (!isInsidePond(tx, tz, 0.85)) continue;
          if (Math.hypot(tx - safeZonePos.x, tz - safeZonePos.z) < 2.3) continue;
          if (Math.hypot(tx - mamaPos.x, tz - mamaPos.z) < 1.6) continue;
          if (lilyPadList.some((lp) => Math.hypot(tx - lp.x, tz - lp.z) < lp.r + 0.55)) continue;
          if (placed.some(([px, pz]) => Math.hypot(tx - px, tz - pz) < 1.25)) continue;
          bx = tx;
          bz = tz;
          break;
        }
        placed.push([bx, bz]);
        const b = createDuckling({ pos: [bx, 0.04, bz], isSitting: false });
        stageGroup.add(b.root);
        const halo = addTorus(stageGroup, 0.26, 0.33, [bx, 0.07, bz], matBeacon, [0, 0, 0]);
        ducklings.push({ duck: b, halo, rescued: false, hop: 0 });
      }
    }
    spawnDucklingWave(5);

    ui.showMinigameHUD('Rescate de Patitos Bebé (45s)', 'Tiempo: 45s | Rescatados: 0 | Fila: 0/5', () => {
      exitMinigame(`Rescataste ${totalRescued} patitos bebé.`);
    });

    active = {
      id: 'duck_rescue',
      customCamera: true,
      skyColor: 0x87ceeb,
      update(dt, time, moveDir) {
        matWater.uniforms.uTime.value = time;
        timeLeft -= dt;
        if (timeLeft <= 0) {
          exitMinigame(`¡Tiempo! Rescataste ${totalRescued} patitos bebé en 45 segundos.`);
          return;
        }
        if (bannerTimer > 0) bannerTimer -= dt;

        // Pulse safe zone ring
        const pulse = 1.0 + Math.sin(time * 4.0) * 0.06;
        safeRing.scale.set(pulse, 1, pulse);

        mama.update(dt);

        if (moveDir && moveDir.lengthSq() > 0.001) {
          const speed = 4.5;
          const prevX = mamaPos.x;
          const prevZ = mamaPos.z;
          mamaPos.x += moveDir.x * speed * dt;
          mamaPos.z += moveDir.z * speed * dt;

          // Smoothly slide around lily pads
          for (const lp of lilyPadList) {
            const dx = mamaPos.x - lp.x;
            const dz = mamaPos.z - lp.z;
            const dist = Math.hypot(dx, dz);
            const minD = lp.r + 0.42;
            if (dist < minD && dist > 0.001) {
              mamaPos.x = lp.x + (dx / dist) * minD;
              mamaPos.z = lp.z + (dz / dist) * minD;
            }
          }
          clampToPond(mamaPos, 0.62);

          const moved = Math.hypot(mamaPos.x - prevX, mamaPos.z - prevZ);
          if (moved > 0.004) {
            const targetYaw = Math.atan2(mamaPos.x - prevX, mamaPos.z - prevZ);
            let diff = targetYaw - mamaYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            mamaYaw += diff * Math.min(1, dt * 10);
            mama.visual.rotation.y = mamaYaw;

            if (trail[0].distanceTo(mamaPos) > 0.14) {
              trail.unshift(mamaPos.clone());
              if (trail.length > 180) trail.pop();
            }
          }
        }
        mamaPos.y = 0.04 + Math.sin(time * 4.2) * 0.025;

        // Check & update the 5 baby ducklings
        for (const item of ducklings) {
          item.duck.update(dt);
          if (!item.rescued) {
            item.duck.root.position.y = 0.04 + Math.abs(Math.sin(time * 5.0 + item.duck.root.position.x)) * 0.06;
            item.halo.scale.set(pulse, 1, pulse);
            const d = Math.hypot(mamaPos.x - item.duck.root.position.x, mamaPos.z - item.duck.root.position.z);
            if (d < 1.25) {
              item.rescued = true;
              item.halo.visible = false;
              item.hop = 1.0;
              rescuedOrder.push(item);
              audio.playSFX(item.duck.sfx || 'sfx_chick.wav');
            }
          }
        }

        // Single-file chain following Mamá Pata's trail
        rescuedOrder.forEach((item, idx) => {
          const trailIdx = Math.min(trail.length - 1, (idx + 1) * 5);
          const target = trail[trailIdx];
          const cur = item.duck.root.position;
          const dx = target.x - cur.x;
          const dz = target.z - cur.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.06) {
            cur.x += dx * Math.min(1, dt * 7.5);
            cur.z += dz * Math.min(1, dt * 7.5);
            item.duck.visual.rotation.y = Math.atan2(dx, dz);
          }
          if (item.hop > 0) item.hop = Math.max(0, item.hop - dt * 2.5);
          cur.y = 0.04 + Math.sin(time * 4.5 + idx) * 0.02 + Math.sin(item.hop * Math.PI) * 0.25;
        });

        // Deliver all 5 ducklings to the golden dock -> +5 score & respawn fresh random wave!
        if (rescuedOrder.length === ducklings.length) {
          const distToDock = Math.hypot(mamaPos.x - safeZonePos.x, mamaPos.z - safeZonePos.z);
          if (distToDock < 1.65) {
            totalRescued += ducklings.length;
            audio.playSFX('sfx_duck.wav');
            bannerTimer = 1.6;
            spawnDucklingWave(5);
          }
        }

        const extra = bannerTimer > 0
          ? ' | ¡+5 rescatados! ¡Nuevos patitos!'
          : (rescuedOrder.length === ducklings.length ? ' | ¡Llévalos al muelle dorado!' : '');
        ui.updateMinigameSub(`Tiempo: ${Math.ceil(timeLeft)}s | Rescatados: ${totalRescued} | Fila: ${rescuedOrder.length}/5${extra}`);

        camera.position.set(mamaPos.x * 0.45 + 0.5, 7.6, mamaPos.z * 0.45 + 8.6);
        camera.lookAt(mamaPos.x * 0.5, 0.2, mamaPos.z * 0.5 - 0.3);
      }
    };
  }

  // =========================================================================
  // SHARED WEB-AUDIO FIREWORK SFX + SINGLE-DRAW-CALL GPU FIREWORKS ENGINE
  // =========================================================================
  let fwAudioCtx = null;
  function getFwAudioCtx() {
    try {
      if (!fwAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) fwAudioCtx = new AC();
      }
      if (fwAudioCtx && fwAudioCtx.state === 'suspended') fwAudioCtx.resume().catch(() => {});
      return fwAudioCtx;
    } catch (_) { return null; }
  }

  function playFireworkLaunchSFX(volume = 0.08) {
    const ctx = getFwAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.35;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2600, now + dur);
      filter.Q.value = 4.0;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  }

  function playFireworkBoomSFX(volume = 0.22) {
    const ctx = getFwAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // 1. Warm low thump
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.38);
      oscGain.gain.setValueAtTime(volume * 0.9, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(oscGain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);

      // 2. Crisp burst & sparkle crackle
      const dur = 0.72;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        const crackle = t > 0.22 && Math.random() < 0.06 ? 1.8 : 1.0;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8) * crackle;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
    } catch (_) {}
  }

  function createFireworksEngine(parent, opts = {}) {
    const maxParts = opts.maxParts || 720;
    const zMin = opts.zMin ?? -22;
    const zMax = opts.zMax ?? -13;
    const xSpread = opts.xSpread ?? 16;
    const yMin = opts.yMin ?? 4.8;
    const yMax = opts.yMax ?? 9.8;
    const sfxScale = opts.sfxScale ?? 1.0;
    const skyFlash = opts.skyFlash || null;

    const positions = new Float32Array(maxParts * 3);
    const colors = new Float32Array(maxParts * 3);
    for (let i = 0; i < maxParts; i++) positions[i * 3 + 1] = -999;

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Crisp 64x64 incandescent glowing firework spark sprite
    const sc = document.createElement('canvas');
    sc.width = 64; sc.height = 64;
    const sctx = sc.getContext('2d');
    const sg = sctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    sg.addColorStop(0.0, 'rgba(255,255,255,1)');
    sg.addColorStop(0.22, 'rgba(255,252,235,0.95)');
    sg.addColorStop(0.55, 'rgba(255,230,170,0.45)');
    sg.addColorStop(1.0, 'rgba(255,255,255,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const spriteTex = new THREE.CanvasTexture(sc);

    const pMat = new THREE.PointsMaterial({
      size: opts.pointSize || 1.35,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const pointsObj = new THREE.Points(pGeo, pMat);
    // CRITICAL: disable frustum culling so dynamic sky particles NEVER disappear!
    pointsObj.frustumCulled = false;
    parent.add(pointsObj);

    const particles = [];
    for (let i = 0; i < maxParts; i++) {
      particles.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, age: 0, life: 1, drag: 0.975, grav: 2.2, trail: false });
    }
    let nextIdx = 0;
    function spawnParticle(x, y, z, vx, vy, vz, colorHex, life, drag = 0.975, grav = 2.2, trail = false) {
      const p = particles[nextIdx];
      nextIdx = (nextIdx + 1) % maxParts;
      const c = new THREE.Color(colorHex);
      p.active = true;
      p.x = x; p.y = y; p.z = z;
      p.vx = vx; p.vy = vy; p.vz = vz;
      p.r = c.r; p.g = c.g; p.b = c.b;
      p.age = 0; p.life = life;
      p.drag = drag; p.grav = grav; p.trail = trail;
    }

    const PALETTES = [
      [0xffdf6b, 0xfff7cc, 0xff9f43], // Gold & Champagne
      [0xff5c9e, 0xffb3d6, 0xffe066], // Rose & Gold
      [0x4cc9ff, 0xa8e8ff, 0xffffff], // Electric Sky & Silver
      [0xc07bff, 0xff8ad4, 0xffe89c], // Violet & Pink
      [0x4be89c, 0xb8ffdb, 0xffe066], // Emerald & Gold
      [0xff6b57, 0xffc86b, 0xffffff], // Warm Crimson & Gold
    ];
    const rockets = [];
    let launchTimer = 0.12;

    function launchRocket() {
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const rx = (Math.random() - 0.5) * xSpread;
      const rz = zMin + Math.random() * (zMax - zMin);
      const targetY = yMin + Math.random() * (yMax - yMin);
      rockets.push({ x: rx, y: 0.6, z: rz, vy: 10.5 + Math.random() * 3.0, targetY, palette });
      if (sfxScale > 0) playFireworkLaunchSFX(0.07 * sfxScale);
    }

    function explodeRocket(r) {
      const count = opts.burstCount || 64;
      const kind = Math.random();
      // Bright white incandescent core flash
      for (let f = 0; f < 6; f++) {
        spawnParticle(r.x + (Math.random() - 0.5) * 0.3, r.y + (Math.random() - 0.5) * 0.3, r.z, 0, 0, 0, 0xffffff, 0.25, 0.9, 0);
      }
      for (let i = 0; i < count; i++) {
        const col = r.palette[i % r.palette.length];
        let vx, vy, vz, life = 1.5 + Math.random() * 0.7, drag = 0.972, grav = 2.1, trail = (i % 4 === 0);
        if (kind < 0.28) {
          // Crisp luminous ring burst
          const a = (i / count) * Math.PI * 2;
          const spd = 4.6 + (Math.random() - 0.5) * 0.7;
          vx = Math.cos(a) * spd; vy = Math.sin(a) * spd; vz = (Math.random() - 0.5) * 0.8;
        } else if (kind < 0.58) {
          // Golden Willow (long graceful drooping trails)
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 3.2 + Math.random() * 2.6;
          vx = Math.sin(phi) * Math.cos(theta) * spd;
          vy = Math.cos(phi) * spd + 0.8;
          vz = Math.sin(phi) * Math.sin(theta) * spd;
          life = 2.0 + Math.random() * 0.7;
          drag = 0.968;
          grav = 2.8;
        } else {
          // Double-layer Chrysanthemum (outer vivid shell + inner bright core)
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const isInner = i < count * 0.35;
          const spd = isInner ? (2.0 + Math.random() * 1.1) : (4.2 + Math.random() * 1.8);
          vx = Math.sin(phi) * Math.cos(theta) * spd;
          vy = Math.cos(phi) * spd;
          vz = Math.sin(phi) * Math.sin(theta) * spd;
        }
        spawnParticle(r.x, r.y, r.z, vx, vy, vz, col, life, drag, grav, trail);
      }
      if (sfxScale > 0) playFireworkBoomSFX(0.20 * sfxScale);
      if (skyFlash) {
        skyFlash.color.setHex(r.palette[0]);
        skyFlash.intensity = 2.6;
        skyFlash.position.set(r.x * 0.4, r.y, r.z * 0.5);
      }
    }

    return {
      update(dt) {
        launchTimer -= dt;
        if (launchTimer <= 0) {
          launchRocket();
          if (Math.random() < (opts.doubleChance ?? 0.38)) launchRocket();
          launchTimer = (opts.intervalMin ?? 0.6) + Math.random() * (opts.intervalSpan ?? 0.6);
        }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const rk = rockets[i];
          rk.y += rk.vy * dt;
          spawnParticle(rk.x, rk.y, rk.z, (Math.random() - 0.5) * 0.35, -1.0, (Math.random() - 0.5) * 0.35, 0xffe9a3, 0.36, 0.95, 1.2);
          if (rk.y >= rk.targetY) {
            explodeRocket(rk);
            rockets.splice(i, 1);
          }
        }
        if (skyFlash && skyFlash.intensity > 0) {
          skyFlash.intensity = Math.max(0, skyFlash.intensity - dt * 3.0);
        }
        const posArr = pGeo.attributes.position.array;
        const colArr = pGeo.attributes.color.array;
        for (let i = 0; i < maxParts; i++) {
          const p = particles[i];
          if (!p.active) continue;
          p.age += dt;
          if (p.age >= p.life) {
            p.active = false;
            posArr[i * 3 + 1] = -999;
            continue;
          }
          // Subtle sparkling trail behind main burst heads
          if (p.trail && p.age < p.life * 0.65 && Math.random() < 0.28) {
            spawnParticle(p.x, p.y, p.z, p.vx * 0.12, p.vy * 0.12 - 0.3, p.vz * 0.12, 0xfff0b8, 0.28, 0.94, 1.4, false);
          }
          p.vy -= p.grav * dt;
          const dPow = Math.pow(p.drag, dt * 60);
          p.vx *= dPow; p.vz *= dPow;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          const tNorm = p.age / p.life;
          // Twinkle near end of life for realistic sparkling fade!
          const twinkle = tNorm > 0.6 ? (0.65 + 0.35 * Math.sin(p.age * 38 + i)) : 1.0;
          const fade = Math.max(0, (1 - tNorm * tNorm) * twinkle);
          posArr[i * 3] = p.x; posArr[i * 3 + 1] = p.y; posArr[i * 3 + 2] = p.z;
          colArr[i * 3] = p.r * fade; colArr[i * 3 + 1] = p.g * fade; colArr[i * 3 + 2] = p.b * fade;
        }
        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;
      }
    };
  }

  // =========================================================================
  // 11. BAILE ROMÁNTICO DE AÑO NUEVO + POEMA 1 (Manos unidas, cielo estrellado + fuegos!)
  // =========================================================================
  function startNYEDance() {
    audio.playBGM('bgm_nye_special.mp3');
    ui.setControlsMode('none');

    const matGrass = makeMat(0x285426, 0.94);
    const matHill = makeMat(0x19381e, 0.95);
    const matFloor = makeWoodPlankMat(0x8c5a32, 3, 3);
    const matWood = makeWoodPlankMat(0x523119, 2, 2);
    const matGold = makeEmissiveMat(0xf7cf52, 0xffd24c, 0.55);
    const matBulbG = makeEmissiveMat(0xffe787, 0xffcf40, 1.5);
    const matBulbR = makeEmissiveMat(0xff9ec4, 0xff6fa8, 1.35);
    const matBulbW = makeEmissiveMat(0xffffff, 0xfff4d6, 1.35);
    const matSilver = makeMat(0xe6edf5, 0.25, 0.55);
    const matRose = makeMat(0xf4a4b8, 0.3, 0.4);
    const matMoon = makeEmissiveMat(0xfff7dc, 0xfff0b8, 1.7);
    const matStar = makeEmissiveMat(0xffffff, 0xeef5ff, 1.9);
    const matFirefly = makeEmissiveMat(0xffe97d, 0xffd23f, 2.2);

    // Warm festive ground, distant hills & dance floor
    addBox(stageGroup, [44, 0.4, 44], [0, -0.2, 0], matGrass);
    addSphere(stageGroup, 14, [-14, -10.2, -24], matHill, [1.8, 0.7, 1.0], 12, 10);
    addSphere(stageGroup, 15, [14, -10.5, -24], matHill, [1.9, 0.7, 1.0], 12, 10);
    addCylinder(stageGroup, 3.0, 3.1, 0.1, [0, 0.05, 0], matFloor, [0, 0, 0], 28);
    addTorus(stageGroup, 2.92, 3.12, [0, 0.11, 0], matGold, [0, 0, 0]);
    addTorus(stageGroup, 1.2, 1.3, [0, 0.11, 0], matBulbG, [0, 0, 0]);

    // Warm spotlights illuminating the dancing couple
    const keyLight = new THREE.PointLight(0xffe2a8, 2.4, 16);
    keyLight.position.set(1.8, 3.4, 2.4);
    const rimLight = new THREE.PointLight(0xffb5d8, 1.5, 14);
    rimLight.position.set(-2.4, 2.8, -2.4);
    const skyFlash = new THREE.PointLight(0xffd25a, 0, 32);
    skyFlash.position.set(0, 9, -14);
    stageGroup.add(keyLight, rimLight, skyFlash);

    // 4 festive posts + overhead crossed fairy-light garlands + floating balloons
    const posts = [[-3.1, -3.1], [3.1, -3.1], [-3.1, 3.1], [3.1, 3.1]];
    for (const [px, pz] of posts) {
      addCylinder(stageGroup, 0.08, 0.10, 3.1, [px, 1.55, pz], matWood);
      addSphere(stageGroup, 0.15, [px, 3.16, pz], matBulbG);
      addSphere(stageGroup, 0.22, [px * 1.05, 2.2, pz * 1.05], matGold, [0.92, 1.15, 0.92], 10, 8);
      addSphere(stageGroup, 0.20, [px * 0.95, 2.55, pz * 1.08], matRose, [0.92, 1.15, 0.92], 10, 8);
      addSphere(stageGroup, 0.19, [px * 1.08, 2.45, pz * 0.95], matSilver, [0.92, 1.15, 0.92], 10, 8);
    }
    const garlands = [
      [[-3.1, 3.05, -3.1], [3.1, 3.05, 3.1]],
      [[3.1, 3.05, -3.1], [-3.1, 3.05, 3.1]],
      [[-3.1, 3.05, -3.1], [3.1, 3.05, -3.1]],
      [[-3.1, 3.05, 3.1], [3.1, 3.05, 3.1]],
    ];
    const bulbMats = [matBulbG, matBulbW, matBulbR];
    for (const [p1, p2] of garlands) {
      for (let i = 1; i < 9; i++) {
        const t = i / 9;
        const x = p1[0] + (p2[0] - p1[0]) * t;
        const y = p1[1] - Math.sin(t * Math.PI) * 0.52;
        const z = p1[2] + (p2[2] - p1[2]) * t;
        addSphere(stageGroup, 0.08, [x, y, z], bulbMats[i % bulbMats.length], [1, 1.15, 1], 7, 6);
      }
    }

    // Detailed starry sky all around + glowing moon + background fireworks!
    addSphere(stageGroup, 1.4, [-12, 11.5, -24], matMoon, [1, 1, 1], 14, 12);
    for (let i = 0; i < 110; i++) {
      const a = (i * 2.3999) % (Math.PI * 2);
      const r = 14 + (i % 8) * 2.4;
      const y = 3.8 + (i % 7) * 1.9;
      addSphere(stageGroup, 0.065 + (i % 3) * 0.025, [Math.cos(a) * r, y, Math.sin(a) * r], matStar, [1, 1, 1], 5, 5);
    }
    const bgFireworks = createFireworksEngine(stageGroup, {
      maxParts: 320, zMin: -22, zMax: -13, xSpread: 20, yMin: 4.5, yMax: 9.8,
      burstCount: 36, intervalMin: 0.9, intervalSpan: 0.85, doubleChance: 0.25,
      sfxScale: 0.55, skyFlash
    });

    const fireflies = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const rad = 1.8 + (i % 3) * 0.85;
      const ff = addSphere(stageGroup, 0.045, [Math.cos(a) * rad, 0.8 + (i % 4) * 0.45, Math.sin(a) * rad], matFirefly, [1, 1, 1], 6, 6);
      fireflies.push({ mesh: ff, angle: a, rad, baseY: ff.position.y, phase: i * 0.7 });
    }

    // The dancing couple TRULY holding hands (positioned close at +-0.265 with arms joined!)
    const couplePivot = new THREE.Group();
    couplePivot.position.set(0, 0.1, 0);
    stageGroup.add(couplePivot);

    const girl = createFarmerPlayer();
    girl.pos.set(0.265, 0, 0);
    girl.visual.rotation.y = -Math.PI / 2;
    couplePivot.add(girl.root);

    const boy = createFarmerBoy({ pos: [-0.265, 0, 0], yawDeg: 90 });
    couplePivot.add(boy.root);

    const DANCE_POEM = [
      'Mi amor, cuando las luces de este año comienzan a brillar,\nno existe otro lugar en el mundo donde quiera estar.',
      'Tomarte de la mano y bailar contigo bajo estas estrellas,\nconvierte cada segundo en la noche más bella.',
      'Mi princesita, gracias por llenar mis días de calma y calor,\npor hacer de cada sonrisa el regalo más grande de amor.',
      'Que este nuevo año nos encuentre siempre así, abrazados,\nriendo bajito, soñando despiertos y enamorados.',
      'Porque pase el tiempo que pase, mi reina, tú siempre serás\nmi comienzo favorito, mi cielo y mi eterna paz.',
      '¡Feliz Año Nuevo, mi amor! Gracias por existir en mi vida.',
    ];

    let elapsed = 0;
    let lastVerseIdx = -1;
    const camPos = new THREE.Vector3(0, 1.55, 3.85);
    const camLook = new THREE.Vector3(0, 1.15, 0);
    const desiredCamPos = new THREE.Vector3();
    const desiredCamLook = new THREE.Vector3();

    ui.showMinigameHUD('Baile de Año Nuevo', 'Bailando juntos bajo las estrellas y los fuegos artificiales', () => {
      exitMinigame('¡Qué hermoso baile de Año Nuevo!');
    });

    active = {
      id: 'nye_dance',
      customCamera: true,
      skyColor: 0x090e24,
      update(dt, time) {
        elapsed += dt;
        bgFireworks.update(dt);

        // Gentle waltz rotation & swaying steps
        couplePivot.rotation.y = elapsed * 0.32;
        const sway = Math.sin(elapsed * 2.1);
        const step = Math.abs(Math.sin(elapsed * 2.1)) * 0.04;
        couplePivot.position.y = 0.1 + step;

        // Arms extended straight forward so their hands literally touch and stay clasped!
        girl.leftArmPivot.rotation.x = -1.32 + sway * 0.06;
        girl.rightArmPivot.rotation.x = -1.32 - sway * 0.06;
        girl.leftArmPivot.rotation.z = 0.08;
        girl.rightArmPivot.rotation.z = -0.08;
        girl.leftLegPivot.rotation.x = sway * 0.2;
        girl.rightLegPivot.rotation.x = -sway * 0.2;
        girl.headPivot.rotation.z = sway * 0.07;

        boy.leftArm.rotation.x = -1.32 - sway * 0.06;
        boy.rightArm.rotation.x = -1.32 + sway * 0.06;
        boy.leftArm.rotation.z = 0.08;
        boy.rightArm.rotation.z = -0.08;
        boy.leftLeg.rotation.x = -sway * 0.2;
        boy.rightLeg.rotation.x = sway * 0.2;
        boy.head.rotation.z = -sway * 0.07;

        for (const f of fireflies) {
          f.angle += dt * 0.28;
          f.mesh.position.set(
            Math.cos(f.angle) * f.rad,
            f.baseY + Math.sin(time * 2.2 + f.phase) * 0.24,
            Math.sin(f.angle) * f.rad
          );
        }

        // Pull camera slightly further back so couple, hands, starry sky & fireworks all frame beautifully!
        const shot = Math.floor(elapsed / 6.5) % 4;
        if (shot === 0) {
          desiredCamPos.set(Math.sin(elapsed * 0.16) * 1.1, 1.52, 3.85);
          desiredCamLook.set(0, 1.18, -1.0);
        } else if (shot === 1) {
          desiredCamPos.set(2.85, 1.35, 2.75);
          desiredCamLook.set(0, 1.05, -0.5);
        } else if (shot === 2) {
          // Low upward angle showcasing both holding hands with starry sky & fireworks behind
          desiredCamPos.set(-2.35, 0.92, 2.95);
          desiredCamLook.set(0, 1.55, -2.5);
        } else {
          desiredCamPos.set(Math.sin(elapsed * 0.22) * 2.8, 1.72, 3.45);
          desiredCamLook.set(0, 1.15, -1.2);
        }
        camPos.lerp(desiredCamPos, Math.min(1, dt * 2.0));
        camLook.lerp(desiredCamLook, Math.min(1, dt * 2.2));
        camera.position.copy(camPos);
        camera.lookAt(camLook);

        const vIdx = Math.floor(elapsed / 6.5) % DANCE_POEM.length;
        if (vIdx !== lastVerseIdx) {
          lastVerseIdx = vIdx;
          if (ui.showPoemOverlay) {
            ui.showPoemOverlay('Alesito dice...', DANCE_POEM[vIdx]);
          }
        }
      }
    };
  }

  // =========================================================================
  // 12. FUEGOS ARTIFICIALES DE AÑO NUEVO (Vista desde atrás + GPU Points + SFX + Poema 2!)
  // =========================================================================
  function startNYEFireworks() {
    audio.playBGM('bgm_nye_special.mp3');
    ui.setControlsMode('none');

    const matGrass = makeMat(0x1f4222, 0.96);
    const matHill = makeMat(0x17331b, 0.96);
    const matWood = makeWoodPlankMat(0x523119, 2, 2);
    const matLantern = makeEmissiveMat(0xffdd78, 0xffca42, 1.4);
    const matMoon = makeEmissiveMat(0xfff7dc, 0xfff0b8, 1.7);
    const matStar = makeEmissiveMat(0xffffff, 0xe8f2ff, 1.8);

    addBox(stageGroup, [44, 0.4, 44], [0, -0.2, 0], matGrass);
    addSphere(stageGroup, 14, [-12, -10.5, -24], matHill, [1.8, 0.7, 1.0], 14, 10);
    addSphere(stageGroup, 15, [12, -10.8, -26], matHill, [1.9, 0.7, 1.0], 14, 10);
    for (let x = -7; x <= 7; x += 2.3) {
      addBox(stageGroup, [0.16, 1.05, 0.16], [x, 0.52, -2.4], matWood);
    }
    addBox(stageGroup, [15, 0.12, 0.08], [0, 0.82, -2.4], matWood);
    addBox(stageGroup, [15, 0.12, 0.08], [0, 0.42, -2.4], matWood);
    for (const lx of [-2.4, 2.4]) {
      addCylinder(stageGroup, 0.06, 0.08, 1.9, [lx, 0.95, -2.35], matWood);
      addBox(stageGroup, [0.22, 0.26, 0.22], [lx, 2.0, -2.35], matLantern);
    }
    const warmLight = new THREE.PointLight(0xffd584, 1.7, 12);
    warmLight.position.set(0, 1.9, -1.6);
    const skyFlash = new THREE.PointLight(0xffd25a, 0, 35);
    skyFlash.position.set(0, 10, -14);
    stageGroup.add(warmLight, skyFlash);

    addSphere(stageGroup, 1.35, [-11.5, 12.5, -28], matMoon, [1, 1, 1], 14, 12);
    for (let i = 0; i < 85; i++) {
      const sx = ((i * 37) % 44) - 22;
      const sy = 4.6 + ((i * 19) % 14);
      const sz = -25 - (i % 7) * 1.8;
      addSphere(stageGroup, 0.06 + (i % 3) * 0.022, [sx, sy, sz], matStar, [1, 1, 1], 5, 5);
    }

    const boy = createFarmerBoy({ pos: [-0.42, 0, -0.95], yawDeg: 180 });
    const girl = createFarmerPlayer();
    girl.pos.set(0.42, 0, -0.95);
    girl.visual.rotation.y = Math.PI;
    stageGroup.add(boy.root, girl.root);
    boy.head.rotation.x = -0.22;
    girl.headPivot.rotation.x = -0.22;

    const fireworks = createFireworksEngine(stageGroup, {
      maxParts: 460, zMin: -23, zMax: -14, xSpread: 17, yMin: 4.8, yMax: 9.8,
      burstCount: 46, intervalMin: 0.65, intervalSpan: 0.65, doubleChance: 0.35,
      sfxScale: 1.0, skyFlash
    });

    const FIREWORKS_POEM = [
      'Mira el cielo, mi amor, cómo estallan mil luces de colores,\ncelebrando el año nuevo y todos nuestros mejores sueños.',
      'Dicen que a medianoche hay que pedir un deseo al mirar arriba,\npero yo ya tengo el mío justo aquí, caminando a mi lado en la vida.',
      'Mi princesita, ni el fuego artificial más brillante de esta noche\npodría igualar la magia que nace cuando escucho tu voz.',
      'Mientras el reloj marca un nuevo comienzo para el mundo entero,\nmi único destino sigue siendo cuidarte, mi reina, con amor sincero.',
      'Quédate así conmigo, mirando las estrellas y este cielo encendido,\nporque contigo cada año nuevo es el milagro más bonito que he vivido.',
      '¡Feliz Año Nuevo, mi reina, mi princesita, mi amor! Por un año más juntos.',
    ];

    let elapsed = 0;
    let lastVerseIdx = -1;

    ui.showMinigameHUD('¡Feliz Año Nuevo!', 'Contemplando los fuegos artificiales juntos', () => {
      exitMinigame('¡Feliz Año Nuevo! Que este año esté lleno de amor y alegría.');
    });

    active = {
      id: 'nye_fireworks',
      customCamera: true,
      skyColor: 0x070b1a,
      update(dt, time) {
        elapsed += dt;
        boy.head.rotation.z = Math.sin(time * 1.1) * 0.04 - 0.05;
        girl.headPivot.rotation.z = Math.sin(time * 1.1 + 0.5) * 0.04 + 0.05;
        boy.visual.position.y = Math.abs(Math.sin(time * 1.8)) * 0.015;
        girl.visual.position.y = Math.abs(Math.sin(time * 1.8 + 0.3)) * 0.015;

        fireworks.update(dt);

        // Pull camera further back so both farmers are clearly framed from behind watching the whole sky!
        camera.position.set(Math.sin(time * 0.14) * 0.45, 2.15, 4.45);
        camera.lookAt(0, 2.25, -10.5);

        const vIdx = Math.floor(elapsed / 7.0) % FIREWORKS_POEM.length;
        if (vIdx !== lastVerseIdx) {
          lastVerseIdx = vIdx;
          if (ui.showPoemOverlay) {
            ui.showPoemOverlay('Alesito te susurra...', FIREWORKS_POEM[vIdx]);
          }
        }
      }
    };
  }

  return {
    requestStart,
    launchDirect: launch,
    isActive() { return !!active; },
    getActiveId() { return active ? active.id : ''; },
    isCustomCamera() { return active && active.customCamera; },
    getSkyColor() { return active ? active.skyColor : null; },
    onPointerDown(ndcX, ndcY) { if (active && active.onPointerDown) active.onPointerDown(ndcX, ndcY); },
    onPointerMove(ndcX, ndcY) { if (active && active.onPointerMove) active.onPointerMove(ndcX, ndcY); },
    onPointerUp() { if (active && active.onPointerUp) active.onPointerUp(); },
    onJumpKey() { if (active && active.onJumpKey) active.onJumpKey(); },
    onActionKey() { if (active && active.onActionKey) active.onActionKey(); },
    onKeyDown(k) { if (active && active.onKeyDown) active.onKeyDown(k); },
    onKeyUp(k) { if (active && active.onKeyUp) active.onKeyUp(k); },
    update(dt, time, moveDir) { if (active && active.update) active.update(dt, time, moveDir); },
  };
}
