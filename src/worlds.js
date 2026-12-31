import * as THREE from 'three';
import {
  makeMat, makeEmissiveMat, makeWoodPlankMat, makeHayMat, makeWaterShaderMat,
  addSphere, addBox, addCylinder, addCapsule, addTorus, addPrism, addHayBale,
  addCollider, addBreezeGrass
} from './meshHelpers.js';
import {
  SHEEP_STYLES, ANIMAL_TYPES,
  createSheep, createFarmAnimal, createHen, createChick, createGuitarProp, createFarmerBoy, separateSheep,
  createDuck, createDuckling
} from './models.js';

function addTrigger(triggers, x, z, radius, label, action) {
  triggers.push({ x, z, radius, label, action });
}

// =========================================================================
// NEW YEAR'S EVE DECORATION HELPERS (Lightweight & Festive across ALL maps!)
// =========================================================================
const NYE_MATS = {
  gold: makeEmissiveMat(0xf7cf52, 0xffd24c, 0.45),
  silver: makeMat(0xe6edf5, 0.25, 0.55),
  roseGold: makeMat(0xf4a4b8, 0.3, 0.4),
  champagne: makeMat(0xf7e3a8, 0.28, 0.45),
  bulbGold: makeEmissiveMat(0xffe787, 0xffcf40, 1.35),
  bulbWhite: makeEmissiveMat(0xffffff, 0xfff4d6, 1.25),
  bulbRose: makeEmissiveMat(0xff9ec4, 0xff6fa8, 1.2),
  bulbBlue: makeEmissiveMat(0x88d8ff, 0x56c2ff, 1.2),
  wire: makeMat(0x3a2e25, 0.8),
  bottle: makeMat(0x2d6b3c, 0.25, 0.2),
  tableCloth: makeMat(0xfaf3e3, 0.85),
};

function addNYEGarland(parent, p1, p2, count = 7, droop = 0.42) {
  const bulbs = [NYE_MATS.bulbGold, NYE_MATS.bulbWhite, NYE_MATS.bulbRose, NYE_MATS.bulbBlue];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = p1[0] + (p2[0] - p1[0]) * t;
    const y = p1[1] + (p2[1] - p1[1]) * t - Math.sin(t * Math.PI) * droop;
    const z = p1[2] + (p2[2] - p1[2]) * t;
    if (i > 0 && i < count) {
      addSphere(parent, 0.085, [x, y, z], bulbs[i % bulbs.length], [1, 1.15, 1], 7, 6);
    }
    if (i < count) {
      const nt = (i + 1) / count;
      const nx = p1[0] + (p2[0] - p1[0]) * nt;
      const ny = p1[1] + (p2[1] - p1[1]) * nt - Math.sin(nt * Math.PI) * droop;
      const nz = p1[2] + (p2[2] - p1[2]) * nt;
      const mx = (x + nx) * 0.5;
      const my = (y + ny) * 0.5;
      const mz = (z + nz) * 0.5;
      const len = Math.hypot(nx - x, ny - y, nz - z);
      const wire = addCylinder(parent, 0.012, 0.012, len, [mx, my, mz], NYE_MATS.wire, [0, 0, 0], 5);
      wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx - x, ny - y, nz - z).normalize());
    }
  }
}

function addNYEBalloonCluster(parent, pos, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.setScalar(scale);
  parent.add(g);
  const specs = [
    { off: [-0.22, 1.55, 0.06], mat: NYE_MATS.gold },
    { off: [0.22, 1.48, -0.05], mat: NYE_MATS.silver },
    { off: [0.0, 1.78, 0.0], mat: NYE_MATS.roseGold },
  ];
  for (const sp of specs) {
    addSphere(g, 0.21, sp.off, sp.mat, [0.92, 1.15, 0.92], 10, 8);
    const p1 = new THREE.Vector3(0, 0.10, 0);
    const p2 = new THREE.Vector3(sp.off[0], sp.off[1] - 0.22, sp.off[2]);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const dir = p2.clone().sub(p1);
    const len = dir.length();
    const str = addCylinder(g, 0.008, 0.008, len, [mid.x, mid.y, mid.z], NYE_MATS.wire, [0, 0, 0], 5);
    str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  addCylinder(g, 0.09, 0.11, 0.12, [0, 0.06, 0], NYE_MATS.gold);
}

function addNYEBannerSign(parent, pos, rotDegY, text, width = 3.2, height = 0.72) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#1e1938');
  grad.addColorStop(0.5, '#2d2252');
  grad.addColorStop(1, '#1e1938');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffd659';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffe57f';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const matFront = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0x3b2a10, emissiveIntensity: 0.35 });
  const grp = new THREE.Group();
  grp.position.set(pos[0], pos[1], pos[2]);
  grp.rotation.y = THREE.MathUtils.degToRad(rotDegY);
  parent.add(grp);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.12), matFront);
  grp.add(mesh);
}

function addNYEToastTable(parent, pos) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  addCylinder(g, 0.52, 0.52, 0.06, [0, 0.72, 0], NYE_MATS.tableCloth, [0, 0, 0], 14);
  addCylinder(g, 0.08, 0.14, 0.72, [0, 0.36, 0], NYE_MATS.gold);
  addCylinder(g, 0.06, 0.08, 0.34, [0, 0.92, 0], NYE_MATS.bottle);
  addCylinder(g, 0.025, 0.04, 0.12, [0, 1.13, 0], NYE_MATS.gold);
  for (const sx of [-0.22, 0.22]) {
    addCylinder(g, 0.055, 0.02, 0.12, [sx, 0.87, 0.1], NYE_MATS.champagne);
    addCylinder(g, 0.014, 0.04, 0.09, [sx, 0.78, 0.1], NYE_MATS.gold);
  }
}

function addFenceSegment(parent, colliders, pos, length, rotDegY, matWood, matCap, addCol = true) {
  const fence = new THREE.Group();
  fence.position.set(pos[0], pos[1], pos[2]);
  fence.rotation.y = THREE.MathUtils.degToRad(rotDegY);
  parent.add(fence);

  const posts = Math.max(2, Math.round(length / 2.0) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -length * 0.5 + (length / (posts - 1)) * i;
    addBox(fence, [0.2, 1.05, 0.2], [x, 0.52, 0], matWood);
    addBox(fence, [0.24, 0.08, 0.24], [x, 1.08, 0], matCap);
  }
  addBox(fence, [length, 0.13, 0.09], [0, 0.82, 0], matWood);
  addBox(fence, [length, 0.13, 0.09], [0, 0.42, 0], matWood);
  if (addCol) {
    if (Math.abs(rotDegY % 180) > 45) {
      addCollider(colliders, pos[0], pos[2], 0.4, length + 0.4);
    } else {
      addCollider(colliders, pos[0], pos[2], length + 0.4, 0.4);
    }
  }
}

export function buildExteriorWorld() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const sheepList = [];
  const lanterns = [];
  const fireflies = [];
  const raycastWalls = [];

  // Exact Godot meadow greens & dirt paths
  const matGrassMain = makeMat(0x3f8034, 0.92);
  const matGrassOuter = makeMat(0x356e2c, 0.94);
  const matGrassPatch = makeMat(0x4a8f3d, 0.92);
  const matGrassDeep = makeMat(0x346b2b, 0.92);
  const matDirt = makeMat(0x9e7750, 0.95);
  const matStone = makeMat(0x868c91, 0.86);

  // Huge continuous outer meadow + expanded inner farm meadow (44 x 44)
  addBox(root, [180, 0.6, 180], [0, -0.32, 0], matGrassOuter);
  addBox(root, [44, 0.5, 44], [0, -0.25, 0], matGrassMain);

  for (const pos of [[-12.5, 0.004, 11.5], [12.5, 0.004, 11.5], [-12.5, 0.004, -1.5], [12.5, 0.004, -1.0], [0, 0.004, -12.5]]) {
    addCylinder(root, 2.2, 2.4, 0.008, pos, matGrassPatch, [0, 0, 0], 20);
  }
  for (const pos of [[-5, 0.004, 13], [6, 0.004, 13]]) {
    addCylinder(root, 2.0, 2.2, 0.008, pos, matGrassDeep, [0, 0, 0], 18);
  }

  // Dirt paths
  addBox(root, [2.2, 0.012, 8.2], [-7.5, 0.018, -1.6], matDirt);
  addBox(root, [17.2, 0.012, 2.2], [0, 0.018, 1.4], matDirt);
  addBox(root, [2.2, 0.012, 6.2], [7.5, 0.018, -2.0], matDirt);
  addBox(root, [2.2, 0.012, 3.6], [0, 0.018, 4.3], matDirt);

  // Stepping stones
  for (let i = 0; i < 12; i++) {
    const sx = -6.5 + i * 1.2;
    const sz = 1.4 + Math.sin(i * 2.1) * 0.35;
    addCylinder(root, 0.34, 0.38, 0.012, [sx, 0.03, sz], matStone, [0, 0, 0], 8);
  }

  // Expanded perimeter fence at half_extent = 21.5 with stone corner pillars
  const fenceWood = makeMat(0x784b2a, 0.88);
  const fenceDark = makeMat(0x57341c, 0.9);
  const halfExt = 21.5;
  addFenceSegment(root, colliders, [0, 0, -halfExt], halfExt * 2, 0, fenceWood, fenceDark);
  addFenceSegment(root, colliders, [0, 0, halfExt], halfExt * 2, 0, fenceWood, fenceDark);
  addFenceSegment(root, colliders, [-halfExt, 0, 0], halfExt * 2, 90, fenceWood, fenceDark);
  addFenceSegment(root, colliders, [halfExt, 0, 0], halfExt * 2, 90, fenceWood, fenceDark);
  for (const cx of [-halfExt, halfExt]) {
    for (const cz of [-halfExt, halfExt]) {
      addBox(root, [0.65, 1.35, 0.65], [cx, 0.67, cz], matStone);
      addBox(root, [0.75, 0.18, 0.75], [cx, 1.4, cz], fenceDark);
    }
  }

  // --- 1. GRANJITA at (-8.0, 0, -7.5) ---
  const house = new THREE.Group();
  house.position.set(-8.0, 0, -7.5);
  root.add(house);
  const matWall = makeMat(0xe3d4bc, 0.86);
  const matRoof = makeWoodPlankMat(0xad4934, 4, 3);
  const matWood = makeWoodPlankMat(0x693f24, 2, 2);
  const matWin = makeMat(0x64a8c7, 0.22);
  const matChimney = makeMat(0x943d30, 0.88);
  const matFlower = makeMat(0xdb6082, 0.8);
  addBox(house, [5.0, 0.4, 4.2], [0, 0.2, 0], matStone);
  const houseBody = addBox(house, [4.8, 2.7, 4.0], [0, 1.75, 0], matWall);
  raycastWalls.push(houseBody);
  addCollider(colliders, -8.0, -7.5, 5.2, 4.5);
  for (const bx of [-2.38, 2.38]) {
    for (const bz of [-1.98, 1.98]) addBox(house, [0.2, 2.75, 0.2], [bx, 1.75, bz], matWood);
  }
  addPrism(house, [5.6, 1.9, 4.7], [0, 4.05, 0], matRoof);
  addBox(house, [0.65, 1.5, 0.65], [-1.4, 4.4, -0.8], matChimney);
  addBox(house, [0.8, 0.14, 0.8], [-1.4, 5.2, -0.8], matStone);
  // Porch + door + windows with flower boxes
  addBox(house, [1.0, 1.8, 0.16], [0, 1.3, 2.02], matWood);
  addBox(house, [2.2, 0.22, 1.1], [0, 0.11, 2.55], matStone);
  addBox(house, [2.2, 0.12, 1.1], [0, 2.35, 2.55], matRoof, [12, 0, 0]);
  addCylinder(house, 0.08, 0.08, 2.1, [-0.95, 1.25, 2.95], matWood);
  addCylinder(house, 0.08, 0.08, 2.1, [0.95, 1.25, 2.95], matWood);
  addCollider(colliders, -8.0, -7.5 + 2.55, 2.3, 1.1);
  for (const wx of [-1.45, 1.45]) {
    addBox(house, [0.92, 0.92, 0.12], [wx, 1.8, 2.02], matWood);
    addBox(house, [0.74, 0.74, 0.14], [wx, 1.8, 2.03], matWin);
    addBox(house, [0.96, 0.22, 0.28], [wx, 1.22, 2.12], matWood);
    addSphere(house, 0.12, [wx - 0.22, 1.38, 2.15], matFlower);
    addSphere(house, 0.12, [wx + 0.22, 1.38, 2.15], matFlower);
  }
  addTrigger(triggers, -8.0, -4.7, 1.35, 'Entrar a la Casita', { type: 'zone', target: 'house_f1', spawn: [0, 0, 3.6] });

  // --- 2. ESTABLITO at (6.5, 0, -7.0) ---
  const barn = new THREE.Group();
  barn.position.set(6.5, 0, -7.0);
  root.add(barn);
  const matRed = makeWoodPlankMat(0x9e3530, 4, 2.5);
  const matTrim = makeMat(0xe8e1d5, 0.84);
  const matBarnRoof = makeWoodPlankMat(0x5c3727, 4, 3);
  const matHay = makeHayMat(0xcca341, 2);
  const matGold = makeMat(0xdfb23e, 0.4, 0.15);
  addBox(barn, [5.4, 0.35, 4.6], [0, 0.18, 0], matStone);
  const barnBody = addBox(barn, [5.2, 3.0, 4.4], [0, 1.85, 0], matRed);
  raycastWalls.push(barnBody);
  addCollider(colliders, 6.5, -7.0, 5.5, 4.7);
  for (const bx of [-2.58, 2.58]) {
    for (const bz of [-2.18, 2.18]) addBox(barn, [0.18, 3.0, 0.18], [bx, 1.85, bz], matTrim);
  }
  addPrism(barn, [5.9, 2.0, 5.0], [0, 4.35, 0], matBarnRoof);
  addBox(barn, [1.05, 0.22, 1.05], [0, 5.3, 0], matBarnRoof);
  addBox(barn, [0.85, 0.65, 0.85], [0, 5.7, 0], matTrim);
  addPrism(barn, [1.15, 0.55, 1.15], [0, 6.28, 0], matBarnRoof);
  // X-braced double doors + hay window + golden bell
  addBox(barn, [2.0, 2.15, 0.14], [0, 1.4, 2.22], matTrim);
  addBox(barn, [1.75, 1.98, 0.18], [0, 1.35, 2.23], matRed);
  addBox(barn, [0.1, 2.0, 0.22], [0, 1.35, 2.24], matTrim);
  addBox(barn, [0.1, 2.25, 0.22], [0, 1.35, 2.24], matTrim, [0, 0, 40]);
  addBox(barn, [0.1, 2.25, 0.22], [0, 1.35, 2.24], matTrim, [0, 0, -40]);
  addBox(barn, [0.95, 0.95, 0.14], [0, 2.95, 2.22], matTrim);
  addBox(barn, [0.75, 0.75, 0.18], [0, 2.95, 2.23], matHay);
  addSphere(barn, 0.12, [1.3, 2.35, 2.32], matGold);
  addTrigger(triggers, 6.5, -4.3, 1.45, 'Entrar al Establo', { type: 'zone', target: 'barn', spawn: [0, 0, 7.0] });

  // --- 3. GALLINERO at (13.0, 0, -6.5) ---
  const coop = new THREE.Group();
  coop.position.set(13.0, 0, -6.5);
  root.add(coop);
  const matCoopWood = makeWoodPlankMat(0xb5804b, 3, 2);
  const matCoopTrim = makeWoodPlankMat(0x734828, 2, 2);
  const coopBody = addBox(coop, [3.4, 2.0, 2.8], [0, 1.0, 0], matCoopWood);
  raycastWalls.push(coopBody);
  addCollider(colliders, 13.0, -6.5, 3.6, 3.0);
  addPrism(coop, [3.9, 1.3, 3.3], [0, 2.65, 0], matRoof);
  addBox(coop, [0.9, 1.45, 0.12], [-0.55, 0.72, 1.42], matCoopTrim);
  addBox(coop, [0.55, 0.6, 0.12], [0.8, 0.35, 1.42], makeMat(0x382316, 0.9));
  addBox(coop, [0.6, 0.08, 0.7], [0.8, 0.1, 1.75], matCoopTrim, [18, 0, 0]);
  addCylinder(coop, 0.35, 0.35, 0.65, [1.4, 0.32, 1.6], matHay, [90, 25, 0]);
  addTrigger(triggers, 12.45, -4.7, 1.35, 'Entrar al Gallinero', { type: 'zone', target: 'coop', spawn: [0, 0, 3.1] });

  // --- 4. POZITO at (-1.5, 0, -4.0) + 2 WOODEN BENCHES ---
  const well = new THREE.Group();
  well.position.set(-1.5, 0, -4.0);
  root.add(well);
  const matWater = makeWaterShaderMat();
  const matRipple = makeMat(0x88d4f5, 0.2);
  addCylinder(well, 0.8, 0.85, 0.7, [0, 0.35, 0], matStone);
  addCylinder(well, 0.62, 0.62, 0.65, [0, 0.38, 0], matWater);
  // Horizontal water ripples lying flat on the XZ water surface (addTorus defaults to XZ!)
  const ripple1 = addTorus(well, 0.18, 0.22, [0, 0.71, 0], matRipple, [0, 0, 0]);
  addTorus(well, 0.38, 0.41, [0, 0.71, 0], matRipple, [0, 0, 0]);
  addCylinder(well, 0.08, 0.08, 1.4, [-0.65, 1.0, 0], matWood);
  addCylinder(well, 0.08, 0.08, 1.4, [0.65, 1.0, 0], matWood);
  addPrism(well, [1.8, 0.75, 1.3], [0, 2.0, 0], makeMat(0xa64332, 0.82));
  addCollider(colliders, -1.5, -4.0, 1.75, 1.75);

  for (const b of [{ pos: [-3.8, 0, -4.0], rot: 90 }, { pos: [1.2, 0, -4.0], rot: -90 }]) {
    const bench = new THREE.Group();
    bench.position.set(b.pos[0], 0, b.pos[2]);
    bench.rotation.y = THREE.MathUtils.degToRad(b.rot);
    root.add(bench);
    addBox(bench, [1.5, 0.1, 0.5], [0, 0.42, 0], fenceWood);
    addBox(bench, [1.5, 0.4, 0.08], [0, 0.68, -0.2], fenceWood);
    addBox(bench, [0.12, 0.42, 0.42], [-0.6, 0.21, 0], fenceDark);
    addBox(bench, [0.12, 0.42, 0.42], [0.6, 0.21, 0], fenceDark);
    addCollider(colliders, b.pos[0], b.pos[2], 0.7, 1.6);
  }

  // --- 5. CORRAL DE ANIMALITOS at (0.0, 0.0, 6.0) ---
  const pasture = new THREE.Group();
  pasture.position.set(0, 0, 6.0);
  root.add(pasture);
  const pWood = makeMat(0x855734, 0.88);
  const pCap = makeMat(0x5e3b20, 0.9);
  addFenceSegment(root, colliders, [-4.8, 0, 6.0 - 3.5], 3.6, 0, pWood, pCap);
  addFenceSegment(root, colliders, [4.8, 0, 6.0 - 3.5], 3.6, 0, pWood, pCap);
  addFenceSegment(root, colliders, [-6.4, 0, 6.0 + 0.8], 5.4, 90, pWood, pCap);
  addFenceSegment(root, colliders, [6.4, 0, 6.0 + 0.8], 5.4, 90, pWood, pCap);
  addFenceSegment(root, colliders, [-4.2, 0, 6.0 + 4.0], 3.8, 0, pWood, pCap);
  addFenceSegment(root, colliders, [4.2, 0, 6.0 + 4.0], 3.8, 0, pWood, pCap);
  // Gate (closed when herding completes)
  const corralGate = new THREE.Group();
  addFenceSegment(corralGate, [], [0, 0, 2.5], 6.0, 0, pWood, pCap, false);
  corralGate.visible = false;
  root.add(corralGate);

  // Stacked hay bales + trough + feeder
  addHayBale(pasture, [-4.0, 0.45, -1.8], [90, 20, 0]);
  addHayBale(pasture, [-3.05, 0.45, -1.6], [90, 20, 0]);
  addHayBale(pasture, [-3.55, 1.15, -1.7], [90, 20, 0]);
  addCollider(colliders, -3.55, 6.0 - 1.7, 2.1, 1.4);

  const matTroughWood = makeWoodPlankMat(0x7c4f2d, 2, 1);
  const matTroughTrim = makeWoodPlankMat(0x523119, 1, 1);
  addBox(pasture, [2.1, 0.55, 0.95], [3.8, 0.28, -1.5], matTroughWood);
  addBox(pasture, [1.85, 0.12, 0.72], [3.8, 0.52, -1.5], matWater);
  // Horizontal water ripple on trough water
  const troughRipple = addTorus(pasture, 0.14, 0.17, [4.05, 0.585, -1.45], matRipple, [0, 0, 0]);
  addCollider(colliders, 3.8, 6.0 - 1.5, 2.2, 1.05);

  // Detailed textured hay feeder with corner posts, side planks & layered golden hay
  const feeder = new THREE.Group();
  feeder.position.set(3.5, 0, 2.1);
  feeder.rotation.y = THREE.MathUtils.degToRad(-15);
  pasture.add(feeder);
  addBox(feeder, [1.9, 0.46, 0.90], [0, 0.24, 0], matTroughWood);
  for (const fx of [-0.90, 0.90]) {
    for (const fz of [-0.42, 0.42]) {
      addBox(feeder, [0.12, 0.62, 0.12], [fx, 0.31, fz], matTroughTrim);
    }
  }
  addBox(feeder, [1.96, 0.08, 0.10], [0, 0.56, 0.42], matTroughTrim);
  addBox(feeder, [1.96, 0.08, 0.10], [0, 0.56, -0.42], matTroughTrim);
  addBox(feeder, [1.68, 0.24, 0.72], [0, 0.48, 0], matHay);
  addSphere(feeder, 0.34, [-0.38, 0.56, 0.02], matHay, [1.3, 0.6, 1.0]);
  addSphere(feeder, 0.36, [0.32, 0.57, -0.02], matHay, [1.3, 0.65, 1.0]);
  addCollider(colliders, 3.5, 6.0 + 2.1, 1.95, 0.95);

  // --- CENTRO DE LA FIESTA DE AÑO NUEVO (Replaces sleep_sheep & sheep_herd!) ---
  const partyCenter = new THREE.Group();
  partyCenter.position.set(0, 0, 6.2);
  root.add(partyCenter);

  // Polished wooden dance floor with glowing golden rim & central star emblem
  addCylinder(partyCenter, 2.75, 2.85, 0.08, [0, 0.04, 0], makeWoodPlankMat(0x8c5a32, 3, 3), [0, 0, 0], 24);
  addTorus(partyCenter, 2.68, 2.86, [0, 0.09, 0], NYE_MATS.gold, [0, 0, 0]);
  addTorus(partyCenter, 1.15, 1.25, [0, 0.09, 0], NYE_MATS.bulbGold, [0, 0, 0]);

  // Monumental New Year's Eve Arch at the entrance of the Party Center (z = 2.5)
  addCylinder(root, 0.12, 0.14, 3.3, [-2.2, 1.65, 2.5], NYE_MATS.gold);
  addCylinder(root, 0.12, 0.14, 3.3, [2.2, 1.65, 2.5], NYE_MATS.gold);
  addBox(root, [4.8, 0.18, 0.22], [0, 3.32, 2.5], NYE_MATS.gold);
  addNYEBannerSign(root, [0, 3.05, 2.5], 0, '¡FELIZ AÑO NUEVO!', 3.9, 0.78);
  addNYEBalloonCluster(root, [-2.55, 0, 2.55], 1.15);
  addNYEBalloonCluster(root, [2.55, 0, 2.55], 1.15);

  // Warm festive overhead lights over the Party Center & buildings so night is bright and cozy!
  const partyLight = new THREE.PointLight(0xffe099, 2.4, 18, 1.3);
  partyLight.position.set(0, 4.2, 6.2);
  const houseFestLight = new THREE.PointLight(0xffdc8c, 1.8, 16, 1.4);
  houseFestLight.position.set(-8.0, 4.0, -3.8);
  const barnFestLight = new THREE.PointLight(0xffdc8c, 1.8, 16, 1.4);
  barnFestLight.position.set(6.5, 4.2, -3.8);
  root.add(partyLight, houseFestLight, barnFestLight);

  // Detailed starry night sky + glowing moon visible from the farm!
  const matSkyStar = makeEmissiveMat(0xffffff, 0xeef6ff, 1.9);
  const matSkyMoon = makeEmissiveMat(0xfff6d4, 0xffeeb0, 1.7);
  addSphere(root, 2.4, [-24, 24, -36], matSkyMoon, [1, 1, 1], 14, 12);
  for (let i = 0; i < 95; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rad = 28 + (i % 9) * 3.2;
    const sy = 14 + (i % 7) * 2.6;
    addSphere(root, 0.11 + (i % 3) * 0.045, [Math.cos(a) * rad, sy, Math.sin(a) * rad], matSkyStar, [1, 1, 1], 5, 5);
  }

  // 4 corner party posts around the dance floor with crossed fairy-light garlands overhead
  const pPosts = [[-3.1, 3.4], [3.1, 3.4], [-3.1, 9.0], [3.1, 9.0]];
  for (const [px, pz] of pPosts) {
    addCylinder(root, 0.08, 0.10, 2.9, [px, 1.45, pz], fenceDark);
    addSphere(root, 0.16, [px, 2.96, pz], NYE_MATS.bulbGold);
  }
  addNYEGarland(root, [-3.1, 2.85, 3.4], [3.1, 2.85, 9.0], 9, 0.55);
  addNYEGarland(root, [3.1, 2.85, 3.4], [-3.1, 2.85, 9.0], 9, 0.55);
  addNYEGarland(root, [-3.1, 2.85, 3.4], [3.1, 2.85, 3.4], 7, 0.35);
  addNYEGarland(root, [-3.1, 2.85, 9.0], [3.1, 2.85, 9.0], 7, 0.35);
  addNYEBalloonCluster(root, [-3.4, 0, 9.2], 1.05);
  addNYEBalloonCluster(root, [3.4, 0, 9.2], 1.05);
  addNYEToastTable(root, [-2.9, 0, 6.2]);
  addCollider(colliders, -2.9, 6.2, 1.1, 1.1);
  addNYEBannerSign(root, [0, 1.35, 10.2], 0, 'CENTRO DE LA FIESTA', 2.8, 0.58);
  addCylinder(root, 0.08, 0.09, 1.3, [-1.1, 0.65, 10.2], fenceDark);
  addCylinder(root, 0.08, 0.09, 1.3, [1.1, 0.65, 10.2], fenceDark);
  addCollider(colliders, 0, 10.2, 2.5, 0.4);

  // Party Center Dance Trigger!
  addTrigger(triggers, 0, 6.2, 3.0, 'Centro de la Fiesta (Bailar Juntos)', { type: 'party_dance' });

  // NYE Garlands & Balloons decorating House, Barn, Coop & Duck House exteriors!
  addNYEGarland(root, [-11.4, 3.4, -5.2], [-4.6, 3.4, -5.2], 9, 0.45);
  addNYEBalloonCluster(root, [-10.6, 0, -4.5], 1.0);
  addNYEBalloonCluster(root, [-5.4, 0, -4.5], 1.0);
  addNYEGarland(root, [2.6, 3.6, -5.5], [10.4, 3.6, -5.5], 9, 0.45);
  addNYEBalloonCluster(root, [4.2, 0, -4.6], 1.0);
  addNYEBalloonCluster(root, [8.8, 0, -4.6], 1.0);
  addNYEGarland(root, [10.4, 2.6, -5.6], [14.6, 2.6, -5.6], 6, 0.32);
  addNYEBalloonCluster(root, [14.5, 0, -4.8], 0.9);
  addNYEGarland(root, [-5.2, 2.25, 2.8], [0.0, 2.25, -1.8], 7, 0.4);
  addNYEGarland(root, [0.0, 2.25, -1.8], [5.2, 2.25, 2.8], 7, 0.4);

  // --- 6. HUERTITO at (-12.8, 0, -6.5) + CESTITA at (-10.2, 0, -6.5) ---
  const garden = new THREE.Group();
  garden.position.set(-12.8, 0, -6.5);
  root.add(garden);
  addBox(garden, [3.6, 0.28, 4.6], [0, 0.14, 0], fenceWood);
  addBox(garden, [3.25, 0.3, 4.25], [0, 0.15, 0], makeMat(0x593b26, 0.96));
  addCollider(colliders, -12.8, -6.5, 3.6, 4.6);
  const matCabbage = makeMat(0x59a649, 0.82);
  const matCarrot = makeMat(0xde6b24, 0.8);
  for (let row = 0; row < 4; row++) {
    const rx = -1.1 + row * 0.72;
    for (let col = 0; col < 5; col++) {
      const rz = -1.5 + col * 0.75;
      if (row % 2 === 0) addSphere(garden, 0.2, [rx, 0.36, rz], matCabbage, [1.1, 0.8, 1.1]);
      else {
        addCylinder(garden, 0.08, 0.02, 0.18, [rx, 0.32, rz], matCarrot);
        addPrism(garden, [0.16, 0.18, 0.12], [rx, 0.44, rz], matCabbage);
      }
    }
  }
  const basket = new THREE.Group();
  basket.position.set(-10.2, 0, -6.5);
  root.add(basket);
  addCylinder(basket, 0.48, 0.34, 0.45, [0, 0.22, 0], fenceWood);
  addTorus(basket, 0.42, 0.49, [0, 0.44, 0], fenceDark, [90, 0, 0]);
  addTorus(basket, 0.42, 0.46, [0, 0.65, 0], fenceDark, [0, 0, 90]);
  addTrigger(triggers, -10.2, -6.5, 3.4, 'Huertito y Cestita', { type: 'minigame', id: 'garden_harvest' });

  // Guitar Stage Stand at (-4.8, 0, -4.5) + Barrels beside Barn
  addCylinder(root, 0.5, 0.55, 0.12, [-4.8, 0.06, -4.5], fenceDark);
  addCylinder(root, 0.05, 0.05, 0.9, [-4.8, 0.45, -4.5], fenceWood);
  addSphere(root, 0.18, [-4.8, 0.95, -4.5], makeMat(0xf0c248, 0.35));

  const matMetal = makeMat(0x8e969e, 0.45, 0.35);
  addCylinder(root, 0.34, 0.32, 0.85, [3.1, 0.425, -5.6], fenceWood);
  addTorus(root, 0.31, 0.35, [3.1, 0.65, -5.6], matMetal, [90, 0, 0]);
  addTorus(root, 0.31, 0.35, [3.1, 0.2, -5.6], matMetal, [90, 0, 0]);
  addCylinder(root, 0.18, 0.22, 0.55, [3.65, 0.275, -5.25], matMetal);
  addCollider(colliders, 3.3, -5.5, 1.2, 1.0);

  // --- 7. 7 LANTERN POSTS ---
  const matLantern = makeEmissiveMat(0xf0c248, 0xffd27d, 0.25);
  const lanternCoords = [
    [-5.2, 2.8], [5.2, 2.8], [0.0, -1.8],
    [-11.0, -2.5], [11.0, -2.5], [-12.0, 11.0], [12.0, 11.0]
  ];
  for (const [lx, lz] of lanternCoords) {
    addCylinder(root, 0.08, 0.11, 2.1, [lx, 1.05, lz], fenceDark);
    addBox(root, [0.32, 0.08, 0.32], [lx, 2.15, lz], fenceDark);
    addBox(root, [0.24, 0.28, 0.24], [lx, 2.32, lz], matLantern);
    addPrism(root, [0.38, 0.18, 0.38], [lx, 2.55, lz], fenceDark);
    addCollider(colliders, lx, lz, 0.35, 0.35);
    const light = new THREE.PointLight(0xffd27d, 0, 9.5, 1.6);
    light.position.set(lx, 2.32, lz);
    root.add(light);
    lanterns.push(light);
  }

  // --- 8. TREES, BUSHES, FLOWERS, GRASS BLADES & FIREFLIES ---
  const matLeaf1 = makeMat(0x367a2f, 0.88);
  const matLeaf2 = makeMat(0x468f3b, 0.88);
  const matBerry = makeMat(0xd64b65, 0.72);
  const treeSpots = [
    [-15.5, -14.5], [-15.5, 14.5], [15.5, -14.5], [15.5, 14.5],
    [-21, -18], [-22, -6], [-21, 8], [-20, 20],
    [21, -18], [22, -4], [21, 10], [20, 21],
    [-10, -21], [2, -22], [12, -21], [-11, 21], [1, 22], [13, 21]
  ];
  treeSpots.forEach(([tx, tz], i) => {
    const lm = i % 2 === 0 ? matLeaf1 : matLeaf2;
    addCylinder(root, 0.25, 0.36, 1.7, [tx, 0.85, tz], matWood);
    addSphere(root, 1.3, [tx, 2.3, tz], lm);
    addSphere(root, 0.9, [tx + 0.6, 2.0, tz + 0.35], lm);
    addSphere(root, 0.9, [tx - 0.55, 2.05, tz - 0.35], lm);
    if (Math.abs(tx) < 17.5 && Math.abs(tz) < 17.5) addCollider(colliders, tx, tz, 0.9, 0.9);
  });

  for (const [bx, bz] of [[-11.8, -7.5], [11.8, -7.0], [-13.5, 2.0], [13.5, 3.0]]) {
    addSphere(root, 0.55, [bx, 0.38, bz], matLeaf1);
    addSphere(root, 0.4, [bx + 0.35, 0.3, bz + 0.2], matLeaf2);
    addSphere(root, 0.08, [bx + 0.2, 0.55, bz + 0.42], matBerry);
    addSphere(root, 0.08, [bx - 0.2, 0.5, bz + 0.45], matBerry);
    addCollider(colliders, bx + 0.15, bz + 0.1, 1.1, 1.0);
  }

  const breeze = addBreezeGrass(root, 300, 19.5);
  const fireflyMat = makeEmissiveMat(0xd8ff6b, 0xc8ff4a, 2.0);
  for (let i = 0; i < 26; i++) {
    const ff = addSphere(root, 0.055, [(Math.random() - 0.5) * 30, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 30], fireflyMat, [1, 1, 1], 6, 8);
    ff.userData = { bx: ff.position.x, by: ff.position.y, bz: ff.position.z, phase: Math.random() * 6.28 };
    ff.visible = false;
    fireflies.push(ff);
  }

  const petalMats = [makeMat(0xe6c64c, 0.78), makeMat(0xe0779e, 0.78), makeMat(0xedeae4, 0.78)];
  const centerMat = makeMat(0xdb8512, 0.78);
  for (let i = 0; i < 36; i++) {
    const fx = ((i * 73) % 31) - 15.5;
    const fz = ((i * 47) % 31) - 15.5;
    addSphere(root, 0.06, [fx, 0.14, fz], centerMat, [1, 1, 1], 6, 8);
    for (let p = 0; p < 4; p++) {
      const a = p * Math.PI * 0.5;
      addSphere(root, 0.065, [fx + Math.cos(a) * 0.08, 0.13, fz + Math.sin(a) * 0.08], petalMats[i % 3], [1, 0.5, 1], 6, 8);
    }
  }

  // --- 9. 10 EXTERIOR SHEEP (exact Godot spawn coords!) ---
  const sheepBounds = { minX: -20.0, maxX: 20.0, minZ: -20.0, maxZ: 20.0 };
  const corralBounds = { minX: -5.6, maxX: 5.6, minZ: 3.1, maxZ: 9.4 };
  const troughSpots = [new THREE.Vector3(3.8, 0, 4.5), new THREE.Vector3(3.5, 0, 8.1)];
  const pinkSpawns = [[-2.0, 5.5], [2.2, 6.8], [9.5, 2.5], [-10.5, 4.5], [3.5, -12.0]];
  const creamSpawns = [[0.5, 5.0], [-4.0, 9.5], [7.0, 10.5], [-12.0, -1.5], [1.5, -1.0]];

  pinkSpawns.forEach((p, i) => {
    const s = createSheep(SHEEP_STYLES.PINK_WINGED, { pos: [p[0], 0, p[1]], name: `Ovejita Rosa`, corralBounds, partyHat: true, partyHatIndex: i });
    root.add(s.root);
    sheepList.push(s);
    interactables.push(s);
  });
  creamSpawns.forEach((p, i) => {
    const s = createSheep(SHEEP_STYLES.CREAM_CROWN, { pos: [p[0], 0, p[1]], name: `Ovejita Hada`, corralBounds, partyHat: true, partyHatIndex: i + 5 });
    root.add(s.root);
    sheepList.push(s);
    interactables.push(s);
  });

  // Jaspecito right beside the house door, directly beneath the right window!
  const boy = createFarmerBoy({ pos: [-6.55, 0, -5.0], yawDeg: 10 });
  root.add(boy.root);
  interactables.push(boy);

  // --- 10. LAGUITO ORGÁNICO AMPLIADO + CASITA DE PATOS SEPARADA + 4 PATOS GRANDES + 6 PATITOS BEBÉ ---
  const pondCenter = new THREE.Vector3(-12.6, 0, 13.0);
  const pondRx = 4.6;
  const pondRz = 3.1;
  const pondGroup = new THREE.Group();
  pondGroup.position.copy(pondCenter);
  root.add(pondGroup);

  // Organic deformed pond contour (NOT a perfect circle/oval!)
  function pondRadiusAt(angle, scale = 1.0) {
    const deform = 1.0 + 0.16 * Math.sin(angle * 2.0 + 0.4) + 0.11 * Math.cos(angle * 3.0 - 0.6) - 0.07 * Math.sin(angle * 5.0);
    return {
      x: Math.cos(angle) * pondRx * deform * scale,
      z: Math.sin(angle) * pondRz * deform * scale,
    };
  }
  function makeOrganicShape(scale = 1.0, segs = 40) {
    const sh = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const pt = pondRadiusAt(a, scale);
      if (i === 0) sh.moveTo(pt.x, -pt.z);
      else sh.lineTo(pt.x, -pt.z);
    }
    return sh;
  }

  const matBank = makeMat(0x6e5438, 0.92);
  const matLily = makeMat(0x4ba346, 0.78);
  const matLotus = makeMat(0xf49cb4, 0.65);
  const matReed = makeMat(0x4b7d38, 0.85);
  const matCattail = makeMat(0x5c3a21, 0.85);

  const bankGeo = new THREE.ShapeGeometry(makeOrganicShape(1.12, 42));
  bankGeo.rotateX(-Math.PI / 2);
  const bankMesh = new THREE.Mesh(bankGeo, matBank);
  bankMesh.position.y = 0.015;
  bankMesh.receiveShadow = true;
  pondGroup.add(bankMesh);

  const waterGeo = new THREE.ShapeGeometry(makeOrganicShape(1.0, 42));
  waterGeo.rotateX(-Math.PI / 2);
  // Normalize UVs to 0..1 for the GLSL water shader
  const posAttr = waterGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) / (pondRx * 2.2)) + 0.5;
    uvArr[i * 2 + 1] = (posAttr.getZ(i) / (pondRz * 2.2)) + 0.5;
  }
  waterGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const pondWater = new THREE.Mesh(waterGeo, matWater);
  pondWater.position.y = 0.032;
  pondGroup.add(pondWater);

  // Decorative shoreline rocks, reeds/cattails & floating lily pads
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pt = pondRadiusAt(a, 1.07);
    addSphere(pondGroup, 0.22 + (i % 3) * 0.09, [pt.x, 0.08, pt.z], matStone, [1.25, 0.65, 1.05], 8, 6);
    if (i % 3 === 0) {
      const rpt = pondRadiusAt(a, 1.14);
      addCylinder(pondGroup, 0.025, 0.035, 0.9, [rpt.x, 0.44, rpt.z], matReed);
      addCapsule(pondGroup, 0.045, 0.22, [rpt.x, 0.82, rpt.z], matCattail);
    }
  }
  for (const [lx, lz, hasFlower] of [[-2.2, 1.0, true], [2.4, -0.9, true], [0.5, 1.7, false], [-1.5, -1.5, false], [2.1, 1.1, true]]) {
    addCylinder(pondGroup, 0.36, 0.36, 0.02, [lx, 0.052, lz], matLily, [0, 0, 0], 14);
    if (hasFlower) addSphere(pondGroup, 0.11, [lx, 0.11, lz], matLotus, [1.1, 0.7, 1.1], 8, 6);
  }
  // Small wooden dock & two minigame signs on the pond shore
  addBox(pondGroup, [1.4, 0.14, 1.6], [3.6, 0.08, -1.6], matCoopTrim, [0, -25, 0]);
  addCylinder(pondGroup, 0.07, 0.07, 0.95, [4.1, 0.47, -2.2], fenceDark);
  addBox(pondGroup, [0.75, 0.45, 0.09], [4.1, 0.85, -2.2], fenceWood, [0, -25, 0]);
  addCollider(colliders, pondCenter.x, pondCenter.z, pondRx * 1.75, pondRz * 1.72);
  addTrigger(triggers, pondCenter.x + 4.3, pondCenter.z - 2.1, 2.2, 'Lanzar Semillitas a los Patitos', { type: 'minigame', id: 'duck_seeds' });
  addTrigger(triggers, pondCenter.x + 0.5, pondCenter.z - 3.9, 2.1, 'Rescate de Patitos Bebé', { type: 'minigame', id: 'duck_rescue' });

  // Casita de Patos cleanly separated from the pond at (-17.8, 0, 5.2)
  const duckHousePos = new THREE.Vector3(-17.8, 0, 5.2);
  const duckDoorPos = new THREE.Vector3(-17.2, 0, 6.6);
  const duckHouse = new THREE.Group();
  duckHouse.position.copy(duckHousePos);
  root.add(duckHouse);
  const matDuckWall = makeWoodPlankMat(0xc89a64, 3, 2);
  const matDuckRoof = makeWoodPlankMat(0x527d8a, 3, 2);
  const dhBody = addBox(duckHouse, [3.0, 1.85, 2.5], [0, 0.92, 0], matDuckWall);
  raycastWalls.push(dhBody);
  addPrism(duckHouse, [3.5, 1.2, 3.0], [0, 2.45, 0], matDuckRoof);
  addBox(duckHouse, [0.95, 1.25, 0.14], [0.4, 0.62, 1.26], makeMat(0x3a2415, 0.9));
  addBox(duckHouse, [1.12, 0.12, 0.16], [0.4, 1.28, 1.26], matCoopTrim);
  addBox(duckHouse, [0.92, 0.08, 0.95], [0.4, 0.08, 1.72], matCoopTrim, [14, 0, 0]);
  addNYEGarland(duckHouse, [-1.5, 1.9, 1.3], [1.5, 1.9, 1.3], 5, 0.25);
  addNYEBalloonCluster(duckHouse, [-1.7, 0, 1.4], 0.85);
  addCollider(colliders, duckHousePos.x, duckHousePos.z, 3.2, 2.7);
  addTrigger(triggers, duckDoorPos.x, duckDoorPos.z + 0.5, 1.6, 'Entrar a la Casita de Patos', {
    type: 'zone', target: 'duck_house', spawn: [0, 0, 3.0]
  });

  // 4 Adult Ducks + 6 Baby Ducklings (4 babies calmly follow Mother Duck #0 around the pond!)
  const allDucks = [];
  function randomPondPoint() {
    const a = Math.random() * Math.PI * 2;
    const r = 0.22 + Math.random() * 0.58;
    const pt = pondRadiusAt(a, r);
    return new THREE.Vector3(pondCenter.x + pt.x, 0, pondCenter.z + pt.z);
  }

  const motherDuck = createDuck(0, { pos: [pondCenter.x, 0.04, pondCenter.z], name: 'Mamá Pata' });
  motherDuck.swimTarget = randomPondPoint();
  motherDuck.insideHouse = false;
  root.add(motherDuck.root);
  allDucks.push(motherDuck);
  interactables.push(motherDuck);

  const followerBabies = [];
  for (let i = 0; i < 4; i++) {
    const b = createDuckling({ pos: [pondCenter.x - 0.55 * (i + 1), 0.04, pondCenter.z] });
    b.insideHouse = false;
    root.add(b.root);
    followerBabies.push(b);
    allDucks.push(b);
    interactables.push(b);
  }

  const freeDucks = [];
  for (let v = 1; v < 4; v++) {
    const sp = randomPondPoint();
    const d = createDuck(v, { pos: [sp.x, 0.04, sp.z], name: v === 1 ? 'Pato Verde' : 'Patito Grande' });
    d.swimTarget = randomPondPoint();
    d.insideHouse = false;
    root.add(d.root);
    freeDucks.push(d);
    allDucks.push(d);
    interactables.push(d);
  }
  for (let i = 0; i < 2; i++) {
    const sp = randomPondPoint();
    const b = createDuckling({ pos: [sp.x, 0.04, sp.z] });
    b.swimTarget = randomPondPoint();
    b.insideHouse = false;
    root.add(b.root);
    freeDucks.push(b);
    allDucks.push(b);
    interactables.push(b);
  }

  let ducksShouldRest = false;

  function moveDuckToward(d, target, speed, dt) {
    const dx = target.x - d.pos.x;
    const dz = target.z - d.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.16) return true;
    const step = Math.min(dist, speed * dt);
    d.pos.x += (dx / dist) * step;
    d.pos.z += (dz / dist) * step;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - d.facingYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    d.facingYaw += diff * Math.min(1, dt * 5);
    d.visual.rotation.y = d.facingYaw;
    return false;
  }

  return {
    name: 'exterior',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -20.4, maxX: 20.4, minZ: -20.4, maxZ: 20.4 },
    cameraMode: 'exterior',
    sheepList,
    corralGate,
    corralBounds,
    boy,
    setTimeState(state) {
      const restNow = (state === 'sunset' || state === 'night');
      if (!restNow && ducksShouldRest) {
        // Dawn/Day: ducks emerge from the duck house doorway and walk back out to the pond!
        allDucks.forEach((d, idx) => {
          if (d.insideHouse) {
            d.insideHouse = false;
            d.root.visible = true;
            d.pos.set(duckDoorPos.x + (idx % 3 - 1) * 0.25, 0.02, duckDoorPos.z + idx * 0.22);
          }
        });
      }
      ducksShouldRest = restNow;
    },
    setNightState(isNight) {
      for (const l of lanterns) l.intensity = isNight ? 2.2 : 0;
      for (const ff of fireflies) ff.visible = isNight;
      // Exterior sheep stay awake & walking at night!
      for (const s of sheepList) s.setSleeping(false);
    },
    update(dt, time, playerPos) {
      breeze.update(time);
      boy.update(dt);
      matWater.uniforms.uTime.value = time;
      const rScale = 1.0 + Math.sin(time * 2.5) * 0.20;
      ripple1.scale.set(rScale, rScale, 1.0);
      troughRipple.scale.set(rScale, rScale, 1.0);
      for (const ff of fireflies) {
        if (!ff.visible) continue;
        const u = ff.userData;
        ff.position.set(
          u.bx + Math.sin(time * 1.8 + u.phase) * 0.4,
          u.by + Math.cos(time * 2.34 + u.phase) * 0.25,
          u.bz + Math.cos(time * 1.44 + u.phase) * 0.4
        );
      }
      for (const s of sheepList) s.update(dt, playerPos, colliders, sheepBounds, troughSpots);
      separateSheep(sheepList);

      // Update Ducks & Ducklings (calm pond swimming + 4 babies following Mother Duck + sunset walk into house!)
      if (ducksShouldRest) {
        for (const d of allDucks) {
          if (d.insideHouse) continue;
          d.update(dt);
          if (moveDuckToward(d, duckDoorPos, 1.05, dt)) {
            d.insideHouse = true;
            d.root.visible = false;
          }
        }
      } else {
        // Mother Duck swims calmly around the pond
        motherDuck.update(dt);
        if (moveDuckToward(motherDuck, motherDuck.swimTarget, 0.72, dt)) {
          motherDuck.swimTarget = randomPondPoint();
        }
        // 4 Baby Ducklings follow Mother Duck in a calm single-file parade!
        let leader = motherDuck;
        for (const b of followerBabies) {
          b.update(dt);
          const dx = leader.pos.x - b.pos.x;
          const dz = leader.pos.z - b.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.56) {
            const followTarget = new THREE.Vector3(
              leader.pos.x - (dx / dist) * 0.52,
              0,
              leader.pos.z - (dz / dist) * 0.52
            );
            moveDuckToward(b, followTarget, 0.78, dt);
          }
          leader = b;
        }
        // Other 3 adult ducks & 2 ducklings roam calmly around the pond
        for (const d of freeDucks) {
          d.update(dt);
          if (moveDuckToward(d, d.swimTarget, 0.65, dt)) {
            d.swimTarget = randomPondPoint();
          }
        }
      }
    }
  };
}

function addExitDoor(parent, pos, matWood, matDoorMat, matGold) {
  addBox(parent, [2.0, 0.04, 1.0], [pos[0], 0.02, pos[2]], matDoorMat);
  addBox(parent, [0.22, 2.2, 0.28], [pos[0] - 1.05, 1.1, pos[2] + 0.45], matWood);
  addBox(parent, [0.22, 2.2, 0.28], [pos[0] + 1.05, 1.1, pos[2] + 0.45], matWood);
  addBox(parent, [2.32, 0.22, 0.32], [pos[0], 2.25, pos[2] + 0.45], matWood);
  addSphere(parent, 0.11, [pos[0] + 0.85, 1.1, pos[2] + 0.3], matGold);
}

export function buildHouseF1World() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const raycastWalls = [];

  const matFloor = makeWoodPlankMat(0xa87b51, 6, 6);
  const matWall = makeMat(0xe8dcc8, 0.88);
  const matTrim = makeWoodPlankMat(0x6e4427, 2, 2);
  const matCab = makeWoodPlankMat(0x9e6e46, 2, 2);
  const matRug = makeMat(0xc95f73, 0.92);
  const matRugTrim = makeMat(0xebe0ce, 0.9);
  const matSofa = makeMat(0x5c8c9c, 0.86);
  const matCushion = makeMat(0xe3b85d, 0.86);
  const matCounter = makeMat(0xdcd3c4, 0.72);
  const matStove = makeMat(0x40464c, 0.5, 0.25);
  const matBlack = makeMat(0x1d2024, 0.4);
  const matSteel = makeMat(0xb8c0c7, 0.35, 0.5);
  const matFridge = makeMat(0xe2eaef, 0.45);
  const matLeaf = makeMat(0x47913e, 0.85);
  const matMatDoor = makeMat(0xc98a4b, 0.9);
  const matTV = makeMat(0x25292e, 0.35);
  const matScreen = makeMat(0x4a6e82, 0.2);
  const matLamp = makeEmissiveMat(0xf0c248, 0xffd275, 0.35);
  const matJarPink = makeMat(0xdf7e98, 0.45);
  const matJarBlue = makeMat(0x70acc2, 0.45);
  const matJarCream = makeMat(0xede6da, 0.45);
  const matGold = makeMat(0xe3b228, 0.3, 0.25);

  for (const [lx, ly, lz] of [[-3.5, 3.2, 1.0], [-3.5, 3.2, -3.5], [2.5, 3.2, -1.5]]) {
    const l = new THREE.PointLight(0xffe4b8, 1.4, 14);
    l.position.set(lx, ly, lz);
    root.add(l);
  }

  addBox(root, [14, 0.4, 11], [0, -0.2, 0], matFloor);
  raycastWalls.push(addBox(root, [14.4, 3.6, 0.35], [0, 1.8, -5.5], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.6, 11.2], [-7.0, 1.8, 0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.6, 11.2], [7.0, 1.8, 0], matWall));

  // SALA (Left)
  addBox(root, [4.5, 0.04, 3.8], [-3.8, 0.02, 1.6], matRug);
  addBox(root, [4.1, 0.05, 3.4], [-3.8, 0.025, 1.6], matRugTrim);
  addBox(root, [1.0, 0.45, 2.4], [-2.3, 0.25, 1.6], matSofa);
  addBox(root, [0.25, 0.68, 2.4], [-1.9, 0.66, 1.6], matSofa);
  addBox(root, [1.0, 0.55, 0.25], [-2.3, 0.5, 0.5], matSofa);
  addBox(root, [1.0, 0.55, 0.25], [-2.3, 0.5, 2.7], matSofa);
  addSphere(root, 0.2, [-2.25, 0.58, 1.1], matCushion);
  addSphere(root, 0.2, [-2.25, 0.58, 2.1], matCushion);
  addCollider(colliders, -2.25, 1.6, 1.1, 2.5);

  addBox(root, [0.95, 0.45, 0.95], [-4.2, 0.22, 3.9], matCushion);
  addBox(root, [0.95, 0.6, 0.22], [-4.2, 0.6, 4.3], matCushion);
  addCollider(colliders, -4.2, 4.0, 1.0, 1.0);

  for (const [px, pz] of [[-6.2, 4.4], [-1.8, 4.4]]) {
    addCylinder(root, 0.24, 0.18, 0.38, [px, 0.19, pz], matCab);
    addSphere(root, 0.34, [px, 0.56, pz], matLeaf);
    addCollider(colliders, px, pz, 0.6, 0.6);
  }
  addBox(root, [0.85, 0.65, 2.1], [-6.2, 0.32, 1.6], matTrim);
  addBox(root, [0.22, 0.95, 1.5], [-6.25, 1.15, 1.6], matTV);
  addBox(root, [0.05, 0.78, 1.3], [-6.12, 1.15, 1.6], matScreen);
  addCollider(colliders, -6.2, 1.6, 0.95, 2.2);

  addBox(root, [0.85, 0.36, 1.3], [-4.1, 0.18, 1.6], matTrim);
  addBox(root, [0.32, 0.06, 0.42], [-4.1, 0.39, 1.35], matJarBlue);
  addCylinder(root, 0.08, 0.06, 0.1, [-4.1, 0.41, 1.85], matJarCream);
  addCollider(colliders, -4.1, 1.6, 0.95, 1.4);
  addCylinder(root, 0.05, 0.18, 1.55, [-6.2, 0.78, -0.2], matTrim);
  addCylinder(root, 0.22, 0.34, 0.36, [-6.2, 1.65, -0.2], matLamp);

  // COCINA (Back Left)
  addBox(root, [1.15, 2.25, 1.1], [-6.1, 1.12, -4.65], matFridge);
  addBox(root, [1.17, 0.04, 0.04], [-6.1, 1.52, -4.09], matSteel);
  addBox(root, [0.05, 0.45, 0.06], [-5.7, 1.82, -4.06], matSteel);
  addBox(root, [0.05, 0.75, 0.06], [-5.7, 0.95, -4.06], matSteel);
  addBox(root, [3.2, 0.9, 1.1], [-3.85, 0.45, -4.65], matCounter);
  addBox(root, [3.3, 0.1, 1.2], [-3.85, 0.95, -4.65], matTrim);
  for (const cx of [-4.9, -4.0, -3.1, -2.5]) {
    addBox(root, [0.68, 0.68, 0.04], [cx, 0.46, -4.09], matCab);
    addSphere(root, 0.035, [cx + 0.22, 0.55, -4.05], matSteel);
  }
  addBox(root, [0.85, 0.05, 0.62], [-3.3, 1.01, -4.65], matSteel);
  addCylinder(root, 0.035, 0.04, 0.32, [-3.3, 1.16, -4.95], matSteel);
  addCapsule(root, 0.025, 0.18, [-3.3, 1.30, -4.85], matSteel, [75, 0, 0]);
  for (const ux of [-4.8, -3.8, -2.8]) {
    addBox(root, [0.92, 0.95, 0.62], [ux, 2.45, -5.0], matCab);
    addBox(root, [0.84, 0.85, 0.04], [ux, 2.45, -4.68], matTrim);
  }
  for (const j of [{ x: -5.15, m: matJarCream, h: 0.26 }, { x: -4.78, m: matJarPink, h: 0.22 }, { x: -4.42, m: matJarBlue, h: 0.24 }]) {
    addCylinder(root, 0.1, 0.1, j.h, [j.x, 1.0 + j.h * 0.5, -4.72], j.m);
    addCylinder(root, 0.11, 0.11, 0.04, [j.x, 1.0 + j.h + 0.02, -4.72], matTrim);
  }
  addBox(root, [1.15, 0.95, 1.15], [-1.6, 0.48, -4.65], matStove);
  addBox(root, [0.85, 0.48, 0.05], [-1.6, 0.42, -4.06], matBlack);
  addBox(root, [0.85, 0.04, 0.06], [-1.6, 0.72, -4.05], matSteel);
  for (const bx of [-1.85, -1.35]) {
    for (const bz of [-4.88, -4.42]) addCylinder(root, 0.14, 0.14, 0.03, [bx, 0.97, bz], matBlack);
  }
  addCylinder(root, 0.18, 0.16, 0.22, [-1.85, 1.09, -4.88], matSteel);
  addCylinder(root, 0.19, 0.17, 0.07, [-1.35, 1.02, -4.42], matBlack);
  addCollider(colliders, -3.8, -4.65, 5.8, 1.3);

  // COMEDOR
  addCylinder(root, 1.15, 1.15, 0.1, [1.2, 0.78, -2.3], matTrim, [0, 0, 0], 18);
  addCylinder(root, 0.12, 0.18, 0.75, [1.2, 0.38, -2.3], matTrim);
  addCylinder(root, 0.24, 0.14, 0.14, [1.2, 0.9, -2.3], matJarCream);
  addSphere(root, 0.1, [1.2, 0.98, -2.3], matLeaf);
  addCollider(colliders, 1.2, -2.3, 2.3, 2.3);
  for (const [ox, oz] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]]) {
    addBox(root, [0.5, 0.45, 0.5], [1.2 + ox, 0.22, -2.3 + oz], matTrim);
    addCylinder(root, 0.19, 0.19, 0.03, [1.2 + ox * 0.55, 0.85, -2.3 + oz * 0.55], matJarCream);
  }

  // ESCALERAS (Right-Back Corner)
  const stairX = 5.775;
  for (let s = 0; s < 9; s++) {
    addBox(root, [2.1, 0.34, 0.62], [stairX, 0.18 + s * 0.34, -0.3 - s * 0.58], matTrim);
  }
  addBox(root, [2.1, 0.34, 0.85], [stairX, 3.06, -4.9], matTrim);
  addBox(root, [0.14, 3.2, 5.2], [4.68, 1.6, -2.6], matCab);
  addCollider(colliders, stairX, -2.6, 2.2, 5.2);
  addTrigger(triggers, 5.7, 0.2, 1.25, 'Subir al Segundo Piso', { type: 'stairs_up', target: 'house_f2', spawn: [4.7, 0, 0.8] });

  addExitDoor(root, [0, 0, 4.8], matTrim, matMatDoor, matGold);
  addTrigger(triggers, 0, 4.8, 1.25, 'Salir a la Pradera', { type: 'zone', target: 'exterior', spawn: [-8.0, 0, -3.5] });

  root.add(createGuitarProp([-1.6, 0, 3.2], [0, 25, 0]));
  addTrigger(triggers, -1.6, 3.2, 1.8, 'Tocar Guitarrita', { type: 'minigame', id: 'guitar_rhythm', backdrop: 'house' });

  // New Kitchen Pancake Minigame trigger & Living Room TV Space Invaders trigger!
  addTrigger(triggers, -2.2, -3.4, 2.0, 'Cocinar Panqueques', { type: 'minigame', id: 'kitchen_pancakes' });
  addTrigger(triggers, -4.1, 1.6, 2.1, 'Jugar Space Invaders (TV)', { type: 'minigame', id: 'tv_space_invaders' });

  // Farmer Boy NPC in living room beside the sofa
  const boy = createFarmerBoy({ pos: [-1.0, 0, 1.6], yawDeg: 45 });
  root.add(boy.root);
  interactables.push(boy);

  // NYE Interior Decorations (House F1)
  addNYEGarland(root, [-6.5, 3.05, -4.8], [4.4, 3.05, -4.8], 10, 0.35);
  addNYEGarland(root, [-6.5, 3.05, 0.5], [4.4, 3.05, 0.5], 9, 0.42);
  addNYEBannerSign(root, [1.2, 2.75, -5.05], 0, '¡FELIZ AÑO NUEVO!', 3.0, 0.62);
  addNYEBalloonCluster(root, [-6.0, 0, 4.1], 0.92);
  addNYEBalloonCluster(root, [3.8, 0, 4.1], 0.92);
  addCylinder(root, 0.055, 0.075, 0.32, [1.55, 0.98, -2.1], NYE_MATS.bottle);
  addCylinder(root, 0.05, 0.02, 0.12, [0.85, 0.90, -2.1], NYE_MATS.champagne);

  return {
    name: 'house_f1',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -6.3, maxX: 6.3, minZ: -4.8, maxZ: 4.9 },
    cameraMode: 'interior',
    boy,
    setNightState() { },
    update(dt) { boy.update(dt); }
  };
}

export function buildHouseF2World() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const raycastWalls = [];

  const matFloor = makeWoodPlankMat(0xb88b5e, 5.5, 5.5);
  const matWall = makeMat(0xeadccb, 0.88);
  const matWood = makeWoodPlankMat(0x6e4427, 2, 2);
  const matCab = makeWoodPlankMat(0x9e6e46, 2, 2);
  const matBed = makeMat(0xde8ca8, 0.88);
  const matPillow = makeMat(0xede6da, 0.85);
  const matRug = makeMat(0x739aa8, 0.9);
  const matLamp = makeEmissiveMat(0xf0c248, 0xffd68a, 0.5);
  const matMirror = makeMat(0x9cd0e6, 0.12, 0.3);
  const matLeaf = makeMat(0x47913e, 0.85);
  const matGold = makeMat(0xe3b228, 0.3, 0.25);
  const matDark = makeMat(0x241b16, 0.95);

  const l1 = new THREE.PointLight(0xffe4b8, 1.4, 13);
  l1.position.set(-1.5, 3.0, -1.0);
  const l2 = new THREE.PointLight(0xffd68a, 0.9, 6);
  l2.position.set(-2.3, 1.3, -4.2);
  root.add(l1, l2);

  addBox(root, [12, 0.4, 10], [0, -0.2, 0], matFloor);
  raycastWalls.push(addBox(root, [12.4, 3.4, 0.35], [0, 1.7, -5.0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.4, 10.2], [-6.0, 1.7, 0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.4, 10.2], [6.0, 1.7, 0], matWall));

  addBox(root, [1.6, 1.2, 0.14], [-1.2, 2.05, -4.82], matWood);
  addBox(root, [1.35, 0.95, 0.16], [-1.2, 2.05, -4.8], matMirror);
  addBox(root, [1.1, 0.85, 0.08], [1.5, 2.1, -4.82], matWood);
  addBox(root, [0.9, 0.65, 0.1], [1.5, 2.1, -4.8], matBed);
  addCylinder(root, 2.2, 2.2, 0.03, [-0.6, 0.015, 0.5], matRug, [0, 0, 0], 24);

  // Bed flush against Back & Left walls
  addBox(root, [2.2, 0.45, 3.0], [-4.65, 0.25, -3.25], matWood);
  addBox(root, [2.0, 0.32, 2.7], [-4.65, 0.56, -3.15], matBed);
  addBox(root, [2.2, 1.25, 0.22], [-4.65, 0.72, -4.72], matWood);
  addBox(root, [2.2, 0.65, 0.18], [-4.65, 0.42, -1.7], matWood);
  addSphere(root, 0.32, [-4.65, 0.78, -4.15], matPillow, [1.8, 0.55, 0.9]);
  addCollider(colliders, -4.65, -3.25, 2.3, 3.2);
  addTrigger(triggers, -3.1, -3.25, 2.2, 'Dormir en la cama', { type: 'sleep_bed' });

  // Nightstand + lamp
  addBox(root, [0.85, 0.65, 0.85], [-2.8, 0.32, -4.35], matCab);
  addCylinder(root, 0.08, 0.12, 0.22, [-2.8, 0.76, -4.35], matWood);
  addCylinder(root, 0.16, 0.26, 0.26, [-2.8, 0.95, -4.35], matLamp);
  addCollider(colliders, -2.8, -4.35, 0.95, 0.95);

  // Chest of drawers + mirror
  addBox(root, [1.5, 1.15, 0.85], [-0.3, 0.58, -4.35], matCab);
  for (const dy of [0.25, 0.58, 0.92]) {
    addBox(root, [1.3, 0.24, 0.04], [-0.3, dy, -3.91], matWood);
    addSphere(root, 0.035, [-0.3, dy, -3.88], matGold);
  }
  addBox(root, [1.0, 1.1, 0.1], [-0.3, 1.72, -4.65], matWood);
  addBox(root, [0.82, 0.92, 0.12], [-0.3, 1.72, -4.62], matMirror);
  addCollider(colliders, -0.3, -4.35, 1.6, 0.95);

  // Wardrobe
  addBox(root, [1.85, 2.35, 0.95], [1.8, 1.18, -4.3], matCab);
  addBox(root, [0.82, 2.1, 0.04], [1.36, 1.18, -3.81], matWood);
  addBox(root, [0.82, 2.1, 0.04], [2.24, 1.18, -3.81], matWood);
  addCollider(colliders, 1.8, -4.3, 1.95, 1.05);

  // Desk & Chair & Plant
  addBox(root, [1.9, 0.78, 0.95], [-4.5, 0.39, 2.2], matWood);
  addBox(root, [0.4, 0.06, 0.3], [-4.5, 0.81, 2.2], matBed);
  addBox(root, [0.6, 0.45, 0.6], [-3.1, 0.22, 2.2], matRug);
  addCylinder(root, 0.22, 0.16, 0.35, [-5.2, 0.18, 3.6], matCab);
  addSphere(root, 0.32, [-5.2, 0.55, 3.6], matLeaf);
  addCollider(colliders, -4.3, 2.2, 2.2, 1.2);

  // Visible Stairwell Down
  const stairX = 4.775;
  addBox(root, [2.1, 0.05, 4.4], [stairX, 0.015, -2.5], matDark);
  for (let s = 0; s < 7; s++) {
    addBox(root, [1.95, 0.16, 0.52], [stairX, -0.08 - s * 0.22, -0.6 - s * 0.54], matWood);
  }
  addBox(root, [0.14, 0.85, 4.4], [3.68, 0.42, -2.5], matWood);
  addBox(root, [0.24, 0.95, 0.24], [3.68, 0.48, -0.35], matCab);
  addBox(root, [0.24, 0.95, 0.24], [5.75, 0.48, -0.35], matCab);
  addCollider(colliders, stairX, -2.5, 2.2, 4.5);
  addTrigger(triggers, 4.7, 0.1, 1.25, 'Bajar al Primer Piso', { type: 'stairs_down', target: 'house_f1', spawn: [5.6, 0, 1.2] });

  // Farmer Boy NPC in bedroom right beside the bed
  const boy = createFarmerBoy({ pos: [-2.8, 0, -2.5], yawDeg: 90 });
  root.add(boy.root);
  interactables.push(boy);

  // NYE Interior Decorations (House F2)
  addNYEGarland(root, [-5.7, 2.95, -4.7], [3.5, 2.95, -4.7], 9, 0.35);
  addNYEGarland(root, [-5.7, 2.95, 2.0], [3.5, 2.95, 2.0], 8, 0.4);
  addNYEBalloonCluster(root, [-5.2, 0, -1.0], 0.88);
  addNYEBalloonCluster(root, [2.8, 0, 3.6], 0.9);

  return {
    name: 'house_f2',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -5.4, maxX: 5.4, minZ: -4.3, maxZ: 4.4 },
    cameraMode: 'interior',
    boy,
    setNightState() { },
    update(dt) { boy.update(dt); }
  };
}

export function buildBarnWorld() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const animals = [];
  const raycastWalls = [];

  const matFloor = makeWoodPlankMat(0x7a5234, 7, 7);
  const matAisle = makeWoodPlankMat(0x966a46, 3, 8);
  const matWall = makeWoodPlankMat(0x8f322d, 6, 2.5);
  const matWood = makeWoodPlankMat(0x694127, 2.5, 2.5);
  const matRail = makeWoodPlankMat(0x8a5b3a, 2.5, 2.5);
  const matHay = makeHayMat(0xcca341, 3);
  const matWater = makeMat(0x3b99c9, 0.2);
  const matLantern = makeEmissiveMat(0xf0c248, 0xffdc9e, 0.4);
  const matDoor = makeMat(0xc98a4b, 0.9);
  const matGold = makeMat(0xe3b228, 0.3, 0.25);

  addBox(root, [16, 0.4, 18], [0, -0.2, 0], matFloor);
  addBox(root, [4.6, 0.03, 17.6], [0, 0.015, 0], matAisle);
  raycastWalls.push(addBox(root, [16.4, 4.4, 0.4], [0, 2.2, -9.0], matWall));
  raycastWalls.push(addBox(root, [0.4, 4.4, 18.2], [-8.0, 2.2, 0], matWall));
  raycastWalls.push(addBox(root, [0.4, 4.4, 18.2], [8.0, 2.2, 0], matWall));

  for (const rz of [-5.5, 0, 5.5]) {
    addBox(root, [15.6, 0.25, 0.25], [0, 4.1, rz], matWood);
    addCylinder(root, 0.04, 0.04, 0.6, [0, 3.7, rz], matWood);
    addBox(root, [0.28, 0.34, 0.28], [0, 3.3, rz], matLantern);
    const l = new THREE.PointLight(0xffdc9e, 1.6, 13);
    l.position.set(0, 3.1, rz);
    root.add(l);
  }

  function buildStall(cx, cz, sign) {
    const st = new THREE.Group();
    st.position.set(cx, 0, cz);
    root.add(st);
    addBox(st, [4.6, 0.04, 4.2], [0, 0.02, 0], matHay);
    for (const dz of [-2.3, 2.3]) {
      addBox(st, [5.2, 1.35, 0.16], [0, 0.67, dz], matWood);
      addCollider(colliders, cx, cz + dz, 5.2, 0.3);
    }
    const fx = sign * 2.55;
    addBox(st, [0.2, 1.5, 0.2], [fx, 0.75, -2.3], matWood);
    addBox(st, [0.2, 1.5, 0.2], [fx, 0.75, 2.3], matWood);
    addBox(st, [0.12, 0.14, 4.6], [fx, 1.15, 0], matRail);
    addBox(st, [0.12, 0.14, 4.6], [fx, 0.75, 0], matRail);
    addBox(st, [0.12, 0.14, 4.6], [fx, 0.38, 0], matRail);
    addCollider(colliders, cx + fx, cz, 0.35, 4.6);
    addCylinder(st, 0.22, 0.18, 0.35, [-sign * 1.8, 0.18, -1.6], matWood);
    addCylinder(st, 0.19, 0.19, 0.05, [-sign * 1.8, 0.34, -1.6], matWater);
  }

  buildStall(-5.2, -5.8, 1);
  buildStall(-5.2, -0.3, 1);
  buildStall(-5.2, 5.2, 1);
  buildStall(5.2, -5.8, -1);
  buildStall(5.2, -0.3, -1);
  buildStall(5.2, 5.2, -1);

  const placements = [
    [ANIMAL_TYPES.COW, 0, [-5.3, 0, -5.8], 75],
    [ANIMAL_TYPES.COW, 1, [-4.4, 0, -6.6], 110],
    [ANIMAL_TYPES.PIG, 0, [-5.2, 0, -0.8], 80],
    [ANIMAL_TYPES.PIG, 1, [-4.6, 0, 0.4], 100],
    [ANIMAL_TYPES.HORSE, 0, [-5.1, 0, 5.2], 85],
    [ANIMAL_TYPES.GOAT, 0, [5.1, 0, -6.3], -85],
    [ANIMAL_TYPES.GOAT, 1, [4.8, 0, -5.0], -105],
    [ANIMAL_TYPES.HORSE, 1, [5.1, 0, 5.2], -85],
  ];
  for (const [t, v, p, yaw] of placements) {
    const a = createFarmAnimal(t, v);
    a.root.position.set(p[0], 0, p[2]);
    a.root.rotation.y = THREE.MathUtils.degToRad(yaw);
    root.add(a.root);
    animals.push(a);
    interactables.push(a);
  }

  const s1 = createSheep(SHEEP_STYLES.PINK_WINGED, { pos: [4.5, 0, -0.95], stayPosed: true, initialYawDeg: -90, name: 'Ovejitas' });
  const s2 = createSheep(SHEEP_STYLES.CREAM_CROWN, { pos: [4.5, 0, 0.35], stayPosed: true, initialYawDeg: -90, name: 'Ovejitas' });
  root.add(s1.root, s2.root);
  animals.push(s1, s2);
  interactables.push(s1, s2);

  for (const bp of [[-1.3, 0.45, -7.8], [1.3, 0.45, -7.8], [0, 0.45, -8.0]]) {
    addHayBale(root, bp, [90, 0, 0], 0.42, 0.85);
  }
  addCollider(colliders, 0, -7.9, 3.4, 1.2);
  addTrigger(triggers, 0, -7.2, 1.8, 'Alimentar Animalitos', { type: 'minigame', id: 'barn_feed' });

  addExitDoor(root, [0, 0, 8.2], matWood, matDoor, matGold);
  addTrigger(triggers, 0, 8.2, 1.4, 'Salir a la Pradera', { type: 'zone', target: 'exterior', spawn: [6.5, 0, -3.0] });

  root.add(createGuitarProp([-1.9, 0, -6.4], [0, 20, 0]));
  addTrigger(triggers, -1.9, -6.4, 1.6, 'Tocar Guitarrita', { type: 'minigame', id: 'guitar_rhythm', backdrop: 'barn' });

  // Farmer Boy NPC in barn right in front of the left horse stall
  const boy = createFarmerBoy({ pos: [-1.8, 0, 5.2], yawDeg: -90 });
  root.add(boy.root);
  interactables.push(boy);

  // NYE Interior Decorations (Barn)
  addNYEGarland(root, [-7.6, 3.9, -5.5], [7.6, 3.9, -5.5], 11, 0.48);
  addNYEGarland(root, [-7.6, 3.9, 0.0], [7.6, 3.9, 0.0], 11, 0.48);
  addNYEGarland(root, [-7.6, 3.9, 5.5], [7.6, 3.9, 5.5], 11, 0.48);
  addNYEBannerSign(root, [0, 3.45, -8.65], 0, '¡FELIZ AÑO NUEVO!', 3.6, 0.72);
  addNYEBalloonCluster(root, [-2.0, 0, 7.7], 0.95);
  addNYEBalloonCluster(root, [2.0, 0, 7.7], 0.95);

  return {
    name: 'barn',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -7.3, maxX: 7.3, minZ: -8.3, maxZ: 8.4 },
    cameraMode: 'interior',
    boy,
    setNightState(isNight) {
      for (const a of animals) a.setSleeping(isNight);
    },
    update(dt) {
      boy.update(dt);
      for (const a of animals) {
        if (a.species !== 'SHEEP') a.update(dt);
      }
    }
  };
}

export function buildCoopWorld() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const birds = [];
  const raycastWalls = [];

  const matFloor = makeWoodPlankMat(0x7d5432, 5.5, 5.5);
  const matStraw = makeHayMat(0xcca341, 2.5);
  const matStrawHi = makeHayMat(0xdfbb5e, 2.0);
  const matWall = makeWoodPlankMat(0xb88958, 4.5, 2.0);
  const matWood = makeWoodPlankMat(0x694127, 2.0, 2.0);
  const matDoor = makeMat(0xc98a4b, 0.9);
  const matGold = makeMat(0xe3b228, 0.3, 0.25);
  const matEgg = makeMat(0xf7f1e1, 0.7);

  const l = new THREE.PointLight(0xffdc9e, 1.6, 14);
  l.position.set(0, 2.8, -0.5);
  root.add(l);

  addBox(root, [12, 0.4, 10], [0, -0.2, 0], matFloor);
  for (const [sx, sz] of [[-2, 0.5], [2.2, -0.8], [0, 1.8], [-3.2, -2.0], [3, 2]]) {
    addCylinder(root, 1.4, 1.5, 0.018, [sx, 0.015, sz], matStraw, [0, 0, 0], 12);
    addCylinder(root, 0.9, 1.0, 0.022, [sx + 0.25, 0.019, sz - 0.2], matStrawHi, [0, 0, 0], 10);
  }

  raycastWalls.push(addBox(root, [12.4, 3.2, 0.35], [0, 1.6, -5.0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.2, 10.2], [-6.0, 1.6, 0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.2, 10.2], [6.0, 1.6, 0], matWall));

  const nestPos = [[-4.2, -4.1], [-2.1, -4.1], [0.0, -4.1], [2.1, -4.1], [-5.1, -1.2]];
  const dayHenSpots = [[-2.0, 0.8], [2.4, 1.1], [3.2, -1.6]];
  let freeHenIdx = 0;

  nestPos.forEach(([nx, nz], i) => {
    addBox(root, [1.32, 0.34, 1.12], [nx, 0.17, nz], matWood);
    addCylinder(root, 0.46, 0.50, 0.08, [nx, 0.35, nz], matStraw);
    addTorus(root, 0.30, 0.48, [nx, 0.40, nz], matStrawHi, [0, 0, 0]);
    addCollider(colliders, nx, nz, 1.38, 1.18);

    const isBrooding = i < 2;
    if (isBrooding) {
      addSphere(root, 0.08, [nx + 0.16, 0.42, nz + 0.14], matEgg, [0.85, 1.15, 0.85]);
      addSphere(root, 0.075, [nx - 0.14, 0.42, nz + 0.16], matEgg, [0.85, 1.15, 0.85]);
    }

    // 1 hen per nest (5 hens total: 2 brooding in nests by day, 3 wandering; all 5 sleep in nests at night)
    const h = createHen(i % 3, isBrooding);
    h.nestPos = [nx, 0.38, nz - 0.04];
    h.alwaysInNest = isBrooding;
    if (isBrooding) {
      h.dayPos = [...h.nestPos];
      h.root.position.set(...h.nestPos);
    } else {
      const spot = dayHenSpots[freeHenIdx++];
      h.dayPos = [spot[0], 0, spot[1]];
      h.root.position.set(...h.dayPos);
      h.userData = { dir: new THREE.Vector3(Math.cos(i * 1.4), 0, Math.sin(i * 1.4)), timer: 2.0 + i * 0.3 };
    }
    root.add(h.root);
    birds.push(h);
    interactables.push(h);

    // Exactly 2 chicks per nest with random color combo (yellow/yellow, black/black, yellow/black, or black/yellow)
    for (let cIdx = 0; cIdx < 2; cIdx++) {
      const isBlack = Math.random() < 0.5;
      const ch = createChick(isBlack);
      const offsetX = cIdx === 0 ? -0.24 : 0.24;
      const offsetZ = cIdx === 0 ? 0.16 : 0.14;
      ch.nestPos = [nx + offsetX, 0.39, nz + offsetZ];
      ch.alwaysInNest = false;
      ch.dayPos = [(Math.random() - 0.5) * 7.2, 0, -1.6 + Math.random() * 4.0];
      ch.root.position.set(...ch.dayPos);
      ch.userData = { dir: new THREE.Vector3(Math.cos(i * 2 + cIdx), 0, Math.sin(i * 2 + cIdx)), timer: 1.5 + Math.random() * 1.8 };
      root.add(ch.root);
      birds.push(ch);
      interactables.push(ch);
    }
  });

  // Visible Woven Basket ("cestita") in the coop to trigger Recoger Huevitos!
  const eggBasket = new THREE.Group();
  eggBasket.position.set(0.2, 0, -2.4);
  root.add(eggBasket);
  addCylinder(eggBasket, 0.46, 0.34, 0.42, [0, 0.21, 0], matWood);
  addTorus(eggBasket, 0.40, 0.47, [0, 0.42, 0], matWood, [0, 0, 0]);
  addTorus(eggBasket, 0.40, 0.44, [0, 0.62, 0], matWood, [0, 0, 90]);
  addSphere(eggBasket, 0.085, [-0.12, 0.34, 0.06], matEgg, [0.85, 1.15, 0.85]);
  addSphere(eggBasket, 0.085, [0.12, 0.34, -0.05], matEgg, [0.85, 1.15, 0.85]);
  addCollider(colliders, 0.2, -2.4, 0.95, 0.95);
  addTrigger(triggers, 0.2, -2.4, 1.85, 'Recoger Huevitos (Cestita)', { type: 'minigame', id: 'coop_eggs' });

  addExitDoor(root, [0, 0, 4.3], matWood, matDoor, matGold);
  addTrigger(triggers, 0, 4.3, 1.3, 'Salir a la Pradera', { type: 'zone', target: 'exterior', spawn: [12.45, 0, -3.5] });

  root.add(createGuitarProp([4.2, 0, 2.2], [0, -35, 0]));
  addTrigger(triggers, 4.2, 2.2, 2.0, 'Tocar Guitarrita', { type: 'minigame', id: 'guitar_rhythm', backdrop: 'coop' });

  // Farmer Boy NPC in coop right beside a nest
  const boy = createFarmerBoy({ pos: [-3.2, 0, -2.9], yawDeg: 25 });
  root.add(boy.root);
  interactables.push(boy);

  // NYE Interior Decorations (Coop)
  addNYEGarland(root, [-5.6, 2.75, -4.6], [5.6, 2.75, -4.6], 9, 0.35);
  addNYEGarland(root, [-5.6, 2.75, 1.5], [5.6, 2.75, 1.5], 9, 0.38);
  addNYEBannerSign(root, [0, 2.45, -4.75], 0, '¡FELIZ AÑO!', 2.6, 0.56);
  addNYEBalloonCluster(root, [-2.2, 0, 3.8], 0.85);
  addNYEBalloonCluster(root, [2.2, 0, 3.8], 0.85);

  return {
    name: 'coop',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -5.4, maxX: 5.4, minZ: -4.3, maxZ: 4.4 },
    cameraMode: 'interior',
    boy,
    setNightState(isNight) {
      for (const b of birds) {
        b.setSleeping(isNight);
        if (isNight && b.nestPos) {
          b.root.position.set(b.nestPos[0], b.nestPos[1], b.nestPos[2]);
          b.visual.rotation.y = 0;
        } else if (!isNight && !b.alwaysInNest && b.dayPos) {
          b.root.position.set(b.dayPos[0], b.dayPos[1], b.dayPos[2]);
        }
      }
    },
    update(dt) {
      boy.update(dt);
      for (const b of birds) {
        b.update(dt);
        if (b.userData && !b.sleeping) {
          b.userData.timer -= dt;
          if (b.userData.timer <= 0) {
            b.userData.timer = 1.6 + Math.random() * 2.2;
            const a = Math.random() * Math.PI * 2;
            b.userData.dir.set(Math.cos(a), 0, Math.sin(a));
          }
          b.root.position.x += b.userData.dir.x * 1.2 * dt;
          b.root.position.z += b.userData.dir.z * 1.2 * dt;
          if (b.root.position.x < -4.2 || b.root.position.x > 4.5) b.userData.dir.x *= -1;
          if (b.root.position.z < -2.4 || b.root.position.z > 2.8) b.userData.dir.z *= -1;
          b.visual.rotation.y = Math.atan2(b.userData.dir.x, b.userData.dir.z);
        }
      }
    }
  };
}

/**
 * Cozy Lakeside Duck House Interior ("Casita de Patos"):
 * During sunset & night, all 4 adult ducks + 6 baby ducklings sleep in their cozy woven nests!
 */
export function buildDuckHouseWorld() {
  const root = new THREE.Group();
  const colliders = [];
  const triggers = [];
  const interactables = [];
  const nestDucks = [];
  const raycastWalls = [];

  const matFloor = makeWoodPlankMat(0x8a613b, 5, 5);
  const matWall = makeWoodPlankMat(0xc49560, 4, 2);
  const matWood = makeWoodPlankMat(0x694127, 2, 2);
  const matStraw = makeHayMat(0xcca341, 2.5);
  const matStrawHi = makeHayMat(0xdfbb5e, 2.0);
  const matDoor = makeMat(0xc98a4b, 0.9);
  const matGold = makeMat(0xe3b228, 0.3, 0.25);
  const matWater = makeWaterShaderMat();

  const l = new THREE.PointLight(0xffdc9e, 1.8, 14);
  l.position.set(0, 2.8, -0.5);
  root.add(l);

  addBox(root, [10, 0.4, 9], [0, -0.2, 0], matFloor);
  raycastWalls.push(addBox(root, [10.4, 3.0, 0.35], [0, 1.5, -4.5], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.0, 9.2], [-5.0, 1.5, 0], matWall));
  raycastWalls.push(addBox(root, [0.35, 3.0, 9.2], [5.0, 1.5, 0], matWall));

  // Cozy indoor water drinking basin
  addBox(root, [1.8, 0.38, 0.9], [3.1, 0.19, 1.6], matWood);
  addBox(root, [1.55, 0.08, 0.68], [3.1, 0.36, 1.6], matWater);
  addCollider(colliders, 3.1, 1.6, 1.9, 1.0);

  // 6 Woven Straw Nests along the back & left wall for the 4 adult ducks + 6 baby ducklings
  const nestCoords = [
    [-3.4, -3.4], [-1.4, -3.4], [0.6, -3.4], [2.6, -3.4],
    [-3.8, -1.0], [-3.8, 1.2]
  ];
  nestCoords.forEach(([nx, nz], idx) => {
    addBox(root, [1.35, 0.26, 1.15], [nx, 0.13, nz], matWood);
    addCylinder(root, 0.48, 0.52, 0.08, [nx, 0.28, nz], matStraw);
    addTorus(root, 0.32, 0.50, [nx, 0.33, nz], matStrawHi, [0, 0, 0]);
    addCollider(colliders, nx, nz, 1.4, 1.2);

    if (idx < 4) {
      const adult = createDuck(idx, {
        pos: [nx, 0.30, nz],
        isSitting: true,
        name: idx === 0 ? 'Mamá Pata' : (idx === 1 ? 'Pato Verde' : 'Patito Grande'),
      });
      adult.setSleeping(true);
      root.add(adult.root);
      nestDucks.push(adult);
      interactables.push(adult);
      // Put 1 baby duckling snuggled next to Mother Duck & nest #1
      if (idx === 0 || idx === 1) {
        const b = createDuckling({ pos: [nx + 0.22, 0.31, nz + 0.16], isSitting: true });
        b.setSleeping(true);
        root.add(b.root);
        nestDucks.push(b);
        interactables.push(b);
      }
    } else {
      // 2 cozy baby ducklings snuggled together in each side nest (4 more = 6 total!)
      const b1 = createDuckling({ pos: [nx - 0.16, 0.31, nz + 0.06], isSitting: true });
      const b2 = createDuckling({ pos: [nx + 0.16, 0.31, nz - 0.06], isSitting: true });
      b1.setSleeping(true);
      b2.setSleeping(true);
      root.add(b1.root, b2.root);
      nestDucks.push(b1, b2);
      interactables.push(b1, b2);
    }
  });

  addExitDoor(root, [0, 0, 3.8], matWood, matDoor, matGold);
  addTrigger(triggers, 0, 3.8, 1.35, 'Salir a la Pradera', {
    type: 'zone', target: 'exterior', spawn: [-16.4, 0, 7.4]
  });

  // NYE Interior Decorations (Duck House)
  addNYEGarland(root, [-4.6, 2.55, -4.1], [4.6, 2.55, -4.1], 8, 0.32);
  addNYEGarland(root, [-4.6, 2.55, 1.2], [4.6, 2.55, 1.2], 8, 0.35);
  addNYEBannerSign(root, [0, 2.25, -4.25], 0, '¡FELIZ AÑO!', 2.5, 0.52);
  addNYEBalloonCluster(root, [-2.0, 0, 3.3], 0.82);
  addNYEBalloonCluster(root, [2.0, 0, 3.3], 0.82);

  return {
    name: 'duck_house',
    root,
    colliders,
    triggers,
    interactables,
    raycastWalls,
    bounds: { minX: -4.4, maxX: 4.4, minZ: -3.8, maxZ: 3.9 },
    cameraMode: 'interior',
    setTimeState(state) {
      const inside = (state === 'sunset' || state === 'night');
      for (const d of nestDucks) {
        d.root.visible = inside;
        d.setSleeping(true);
      }
    },
    setNightState() { },
    update(dt, time) {
      matWater.uniforms.uTime.value = time;
      for (const d of nestDucks) {
        if (d.root.visible) d.update(dt);
      }
    }
  };
}
