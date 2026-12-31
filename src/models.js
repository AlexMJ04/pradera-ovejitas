import * as THREE from 'three';
import {
  makeMat, makeEmissiveMat, makeWoodPlankMat, makeHayMat,
  addSphere, addBox, addCylinder, addCapsule, addTorus, addPrism
} from './meshHelpers.js';

export const SHEEP_STYLES = {
  PINK_WINGED: 'PINK_WINGED',
  CREAM_CROWN: 'CREAM_CROWN',
};

export const ANIMAL_TYPES = {
  COW: 'COW',
  PIG: 'PIG',
  GOAT: 'GOAT',
  HORSE: 'HORSE',
};

const DIALOGUE_DATA = {
  COW: [
    ['Margarita', '¡Muuu~! La leche de esta mañana está fresquita y deliciosa.'],
    ['Canela', '¡Muuu~! Me encanta el heno dorado del establito.'],
    ['Estrella', '¡Muuu~! ¡Gracias por cuidarnos con tanto cariño!'],
  ],
  PIG: [
    ['Rosita', '¡Oink, oink! ¿Trajiste manzanas dulces? ¡Son mis favoritas!'],
    ['Tocino', '¡Oink! Este corral está muy limpiecito y cómodo.'],
  ],
  GOAT: [
    ['Nube', '¡Meee~! ¡Me encanta trepar a los fardos de heno!'],
    ['Copo', '¡Meee~! Tu vestidito azul combina con el cielo de la pradera.'],
  ],
  HORSE: [
    ['Relámpago', '¡Hiii~! Hoy galoparía por toda la pradera contigo.'],
    ['Lucero', '¡Hiii~! El agua fresca del abrevadero sabe a gloria.'],
  ],
};

const SLEEP_DIALOGUES = {
  COW: '¡Muuu... zzz! Duerme plácidamente soñando con tréboles...',
  PIG: '¡Oink... zzz! Ronca suavecito acurrucado en la paja...',
  GOAT: '¡Meee... zzz! Descansa tranquila hasta que salga el sol...',
  HORSE: '¡Hiii... zzz! Duerme de pie soñando con galopar...',
};

/**
 * 1:1 faithful chibi recreation of the farmer girl sticker (exact Godot colors & proportions).
 */
export function createFarmerPlayer() {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const skinMat = makeMat(0xead2bc, 0.8);
  const hairMat = makeMat(0xa8927e, 0.84);
  const hatMat = makeMat(0xd9c496, 0.86);
  const ribbonMat = makeMat(0x7c5f49, 0.82);
  const shirtMat = makeMat(0xedeae2, 0.82);
  const dressMat = makeMat(0x86acb8, 0.8);
  const bootsMat = makeMat(0xd4c298, 0.84);
  const eyeMat = makeMat(0x3a2b23, 0.35);
  const blushMat = makeMat(0xe8a4ac, 0.88);

  // Legs & rounded boots
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.11, 0.30, 0);
  leftLegPivot.rotation.y = THREE.MathUtils.degToRad(10);
  visual.add(leftLegPivot);
  addCapsule(leftLegPivot, 0.052, 0.14, [0, -0.06, 0], skinMat);
  addCapsule(leftLegPivot, 0.065, 0.14, [0, -0.18, 0.02], bootsMat, [90, 0, 0]);
  addCylinder(leftLegPivot, 0.064, 0.068, 0.08, [0, -0.14, 0], bootsMat);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.11, 0.30, 0);
  rightLegPivot.rotation.y = THREE.MathUtils.degToRad(-10);
  visual.add(rightLegPivot);
  addCapsule(rightLegPivot, 0.052, 0.14, [0, -0.06, 0], skinMat);
  addCapsule(rightLegPivot, 0.065, 0.14, [0, -0.18, 0.02], bootsMat, [90, 0, 0]);
  addCylinder(rightLegPivot, 0.064, 0.068, 0.08, [0, -0.14, 0], bootsMat);

  // Torso: white blouse + light-blue A-line overall dress + 2-petal Peter-Pan collar
  addCylinder(visual, 0.145, 0.255, 0.36, [0, 0.44, 0], dressMat);
  addCapsule(visual, 0.14, 0.24, [0, 0.59, 0], shirtMat);
  for (const sx of [-1, 1]) {
    addCapsule(visual, 0.025, 0.16, [sx * 0.08, 0.62, 0.01], dressMat, [8, 0, 0]);
  }
  addSphere(visual, 0.065, [-0.065, 0.70, 0.11], shirtMat, [1.15, 0.35, 0.85]);
  addSphere(visual, 0.065, [0.065, 0.70, 0.11], shirtMat, [1.15, 0.35, 0.85]);

  // White-sleeved arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.17, 0.65, 0);
  visual.add(leftArmPivot);
  addCapsule(leftArmPivot, 0.048, 0.14, [-0.02, -0.06, 0], shirtMat, [0, 0, -14]);
  addCapsule(leftArmPivot, 0.042, 0.12, [-0.04, -0.16, 0.02], skinMat, [0, 0, -10]);
  addSphere(leftArmPivot, 0.045, [-0.05, -0.22, 0.03], skinMat);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.17, 0.65, 0);
  visual.add(rightArmPivot);
  addCapsule(rightArmPivot, 0.048, 0.14, [0.02, -0.06, 0], shirtMat, [0, 0, 14]);
  addCapsule(rightArmPivot, 0.042, 0.12, [0.04, -0.16, 0.02], skinMat, [0, 0, 10]);
  addSphere(rightArmPivot, 0.045, [0.05, -0.22, 0.03], skinMat);

  // Held wooden bucket (hidden unless carrying in barn feed minigame)
  const heldBucket = new THREE.Group();
  heldBucket.position.set(0, 0.56, 0.34);
  heldBucket.visible = false;
  visual.add(heldBucket);
  const bucketWood = makeWoodPlankMat(0x8e5d38, 1, 1);
  const bucketMetal = makeMat(0x707882, 0.4, 0.7);
  addCylinder(heldBucket, 0.14, 0.11, 0.22, [0, 0, 0], bucketWood);
  addTorus(heldBucket, 0.132, 0.148, [0, 0.06, 0], bucketMetal, [90, 0, 0]);
  const bucketWater = addCylinder(heldBucket, 0.12, 0.12, 0.03, [0, 0.08, 0], makeMat(0x4ab5f2, 0.1));
  const bucketHay = new THREE.Group();
  addBox(bucketHay, [0.16, 0.12, 0.16], [0, 0.10, 0], makeHayMat(0xebc646, 1), [12, 20, 8]);
  heldBucket.add(bucketHay);
  const bucketApple = new THREE.Group();
  addSphere(bucketApple, 0.075, [0, 0.11, 0], makeMat(0xe03232, 0.35));
  addBox(bucketApple, [0.02, 0.04, 0.02], [0, 0.18, 0], makeMat(0x523118, 0.8));
  addSphere(bucketApple, 0.03, [0.03, 0.18, 0], makeMat(0x4eb542, 0.5), [1.3, 0.5, 0.7]);
  heldBucket.add(bucketApple);

  // Big round chibi head (exact sticker proportions)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0);
  visual.add(headPivot);

  addSphere(headPivot, 0.265, [0, 0, 0], skinMat, [1.1, 0.93, 0.95]);
  addSphere(headPivot, 0.055, [-0.285, -0.02, 0], skinMat, [0.7, 0.95, 0.7]);
  addSphere(headPivot, 0.055, [0.285, -0.02, 0], skinMat, [0.7, 0.95, 0.7]);

  for (const sx of [-1, 1]) {
    addSphere(headPivot, 0.032, [sx * 0.095, -0.01, 0.242], eyeMat, [0.72, 1.32, 0.45]);
    addCapsule(headPivot, 0.007, 0.032, [sx * 0.095, 0.078, 0.238], eyeMat, [0, 0, sx * 76]);
    addCapsule(headPivot, 0.007, 0.024, [sx * 0.116, 0.072, 0.236], eyeMat, [0, 0, sx * 55]);
    addSphere(headPivot, 0.042, [sx * 0.155, -0.06, 0.215], blushMat, [1.25, 0.7, 0.4]);
  }
  addCapsule(headPivot, 0.007, 0.028, [0, -0.092, 0.238], eyeMat, [0, 0, 90]);
  addCapsule(headPivot, 0.0065, 0.022, [-0.02, -0.085, 0.235], eyeMat, [0, 0, -52]);
  addCapsule(headPivot, 0.0065, 0.022, [0.02, -0.085, 0.235], eyeMat, [0, 0, 52]);

  // Hair cap + bangs + braided pigtails
  addSphere(headPivot, 0.272, [0, 0.05, -0.03], hairMat, [1.08, 0.92, 0.96]);
  addSphere(headPivot, 0.14, [-0.1, 0.14, 0.14], hairMat, [1.1, 0.68, 0.7]);
  addSphere(headPivot, 0.14, [0.1, 0.14, 0.14], hairMat, [1.1, 0.68, 0.7]);
  addCapsule(headPivot, 0.012, 0.06, [-0.04, 0.13, 0.225], eyeMat, [12, 0, 20]);
  addCapsule(headPivot, 0.012, 0.06, [0.04, 0.13, 0.225], eyeMat, [12, 0, 10]);

  for (const sx of [-1, 1]) {
    addSphere(headPivot, 0.072, [sx * 0.24, -0.15, -0.02], hairMat);
    addSphere(headPivot, 0.062, [sx * 0.30, -0.21, -0.02], hairMat);
    addCapsule(headPivot, 0.036, 0.08, [sx * 0.34, -0.25, -0.02], hairMat, [0, 0, sx * 45]);
  }

  // Big wide straw sun hat with ribbon
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.16, -0.01);
  headPivot.add(hatGroup);
  addCylinder(hatGroup, 0.44, 0.48, 0.045, [0, 0.02, 0], hatMat, [0, 0, 0], 22);
  addCylinder(hatGroup, 0.25, 0.29, 0.18, [0, 0.11, 0], hatMat, [0, 0, 0], 18);
  addCylinder(hatGroup, 0.278, 0.295, 0.05, [0, 0.065, 0], ribbonMat, [0, 0, 0], 18);

  const state = {
    root,
    visual,
    pos: root.position,
    velY: 0,
    onGround: true,
    walkTime: 0,
    idleTime: 0,
    facingYaw: 0,
    climbingStairs: false,
    carriedItem: '',
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headPivot,
    heldBucket,
    bucketWater,
    bucketHay,
    bucketApple,
    setCarriedItem(item) {
      this.carriedItem = item;
      heldBucket.visible = !!item;
      bucketWater.visible = item === 'agua';
      bucketHay.visible = item === 'heno';
      bucketApple.visible = item === 'manzana';
    },
    jump() {
      if (this.onGround && !this.climbingStairs) {
        this.velY = 6.2;
        this.onGround = false;
      }
    },
    applyRemoteState(x, y, z, yaw, moving, dt) {
      this.pos.x += (x - this.pos.x) * Math.min(1, dt * 14);
      this.pos.y += (y - this.pos.y) * Math.min(1, dt * 14);
      this.pos.z += (z - this.pos.z) * Math.min(1, dt * 14);
      let diff = yaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 14);
      visual.rotation.y = this.facingYaw;
      if (moving) {
        this.walkTime += dt * 11;
        const swing = Math.sin(this.walkTime) * 0.55;
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.7;
        rightArmPivot.rotation.x = swing * 0.7;
        visual.position.y = Math.abs(Math.sin(this.walkTime)) * 0.05;
        headPivot.rotation.z = Math.sin(this.walkTime * 0.5) * 0.04;
      } else {
        this.idleTime += dt;
        leftLegPivot.rotation.x *= 0.82;
        rightLegPivot.rotation.x *= 0.82;
        leftArmPivot.rotation.x *= 0.82;
        rightArmPivot.rotation.x *= 0.82;
        const beat = (this.idleTime * 116) / 60;
        visual.position.y = Math.abs(Math.sin(beat * Math.PI)) * 0.03;
        headPivot.rotation.z = Math.sin(beat * Math.PI * 0.5) * 0.05;
      }
    },
    update(dt, moveDir, colliders, bounds) {
      if (this.climbingStairs) return;

      const speed = 5.4;
      if (moveDir.lengthSq() > 0.001) {
        this.idleTime = 0;
        this.pos.x += moveDir.x * speed * dt;
        this.pos.z += moveDir.z * speed * dt;

        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 12);
        visual.rotation.y = this.facingYaw;

        this.walkTime += dt * 11;
        const swing = Math.sin(this.walkTime) * 0.55;
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = this.carriedItem ? -0.9 : -swing * 0.7;
        rightArmPivot.rotation.x = this.carriedItem ? -0.9 : swing * 0.7;
        visual.position.y = Math.abs(Math.sin(this.walkTime)) * 0.05;
        headPivot.rotation.z = Math.sin(this.walkTime * 0.5) * 0.04;
      } else {
        this.idleTime += dt;
        leftLegPivot.rotation.x *= 0.82;
        rightLegPivot.rotation.x *= 0.82;
        if (this.carriedItem) {
          leftArmPivot.rotation.x = -0.9;
          rightArmPivot.rotation.x = -0.9;
        } else {
          leftArmPivot.rotation.x *= 0.82;
          rightArmPivot.rotation.x *= 0.82;
        }
        // Subtle idle dance synced to ~116 BPM
        const beat = (this.idleTime * 116) / 60;
        visual.position.y = Math.abs(Math.sin(beat * Math.PI)) * 0.03;
        headPivot.rotation.z = Math.sin(beat * Math.PI * 0.5) * 0.05;
      }

      if (!this.onGround || this.pos.y > 0) {
        this.velY -= 18.0 * dt;
        this.pos.y += this.velY * dt;
        if (this.pos.y <= 0) {
          this.pos.y = 0;
          this.velY = 0;
          this.onGround = true;
        }
      }

      if (colliders && colliders.length) {
        const res = resolvePointCircle(this.pos.x, this.pos.z, 0.34, colliders);
        this.pos.x = res.x;
        this.pos.z = res.z;
      }
      if (bounds) {
        this.pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.pos.x));
        this.pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, this.pos.z));
      }
    }
  };
  return state;
}

function resolvePointCircle(px, pz, r, colliders) {
  let x = px;
  let z = pz;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const cx = Math.max(c.minX, Math.min(x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = r - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        const left = Math.abs(x - c.minX);
        const right = Math.abs(c.maxX - x);
        const top = Math.abs(z - c.minZ);
        const bot = Math.abs(c.maxZ - z);
        const m = Math.min(left, right, top, bot);
        if (m === left) x = c.minX - r;
        else if (m === right) x = c.maxX + r;
        else if (m === top) z = c.minZ - r;
        else z = c.maxZ + r;
      }
    }
  }
  return { x, z };
}

function createFeatheredWing(side, mat) {
  const wing = new THREE.Group();
  addCapsule(wing, 0.07, 0.28, [side * 0.12, 0.12, -0.04], mat, [15, 0, -side * 58]);
  addCapsule(wing, 0.06, 0.23, [side * 0.16, 0.05, -0.06], mat, [15, 0, -side * 72]);
  addCapsule(wing, 0.05, 0.18, [side * 0.14, -0.02, -0.08], mat, [15, 0, -side * 86]);
  return wing;
}

/**
 * Exact 1:1 Godot Sheep models (PINK_WINGED & CREAM_CROWN).
 */
export function createSheep(style = SHEEP_STYLES.PINK_WINGED, opts = {}) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const isPink = style === SHEEP_STYLES.PINK_WINGED;
  let leftWing;
  let rightWing;
  let wand = null;

  if (isPink) {
    const woolMat = makeMat(0xe6a0bc, 0.88);
    const woolHi = makeMat(0xf0b8cf, 0.88);
    const faceMat = makeMat(0xf2dfc4, 0.8);
    const eyeMat = makeMat(0x4a2433, 0.2);
    const shineMat = makeMat(0xf5f5f5, 0.15);
    const blushMat = makeMat(0xdf7a96, 0.85);
    const wingMat = makeMat(0xf2f0ec, 0.72);
    const hoofMat = makeMat(0xebd4b4, 0.78);

    addSphere(visual, 0.45, [0, 0.5, 0], woolMat, [1.06, 0.96, 1.18]);
    const puffs = [
      [0.26, 0.56, 0.16], [-0.26, 0.56, 0.16],
      [0.24, 0.54, -0.22], [-0.24, 0.54, -0.22],
      [0, 0.74, 0.04], [0, 0.68, -0.24],
      [0.18, 0.34, 0.22], [-0.18, 0.34, 0.22],
      [0, 0.48, -0.38]
    ];
    for (const p of puffs) addSphere(visual, 0.27, p, woolHi);
    addSphere(visual, 0.17, [-0.09, 0.61, 0.32], woolHi);
    addSphere(visual, 0.17, [0.09, 0.61, 0.32], woolHi);

    addSphere(visual, 0.24, [0, 0.46, 0.34], faceMat, [1.08, 0.92, 0.78]);
    for (const sx of [-1, 1]) {
      addSphere(visual, 0.048, [sx * 0.088, 0.5, 0.49], eyeMat, [0.95, 1.15, 0.6]);
      addSphere(visual, 0.017, [sx * 0.088 + 0.015, 0.52, 0.515], shineMat);
      addSphere(visual, 0.056, [sx * 0.145, 0.425, 0.465], blushMat, [1.25, 0.75, 0.45]);
    }
    addCapsule(visual, 0.075, 0.22, [-0.33, 0.5, 0.22], woolMat, [15, 0, 52]);
    addCapsule(visual, 0.075, 0.22, [0.33, 0.5, 0.22], woolMat, [15, 0, -52]);
    for (const off of [[-0.18, 0.1, 0.22], [0.18, 0.1, 0.22], [-0.18, 0.1, -0.22], [0.18, 0.1, -0.22]]) {
      addCapsule(visual, 0.058, 0.18, off, hoofMat);
    }

    leftWing = createFeatheredWing(-1, wingMat);
    leftWing.position.set(-0.16, 0.84, -0.02);
    visual.add(leftWing);
    rightWing = createFeatheredWing(1, wingMat);
    rightWing.position.set(0.16, 0.84, -0.02);
    visual.add(rightWing);
  } else {
    visual.scale.setScalar(0.65);
    const woolMat = makeMat(0xc7b6a4, 0.88);
    const woolHi = makeMat(0xd6c7b6, 0.88);
    const faceMat = makeMat(0xebb692, 0.8);
    const eyeMat = makeMat(0x45271e, 0.25);
    const blushMat = makeMat(0xde7a92, 0.85);
    const goldMat = makeMat(0xe3b228, 0.4, 0.12);
    const gemMat = makeMat(0xd94a64, 0.25, 0.1);
    const stickMat = makeMat(0x6e4026, 0.82);

    addSphere(visual, 0.43, [0, 0.52, 0], woolMat, [1.02, 1.06, 1.05]);
    for (const p of [[0.24, 0.56, 0.12], [-0.24, 0.56, 0.12], [0.22, 0.52, -0.18], [-0.22, 0.52, -0.18], [0, 0.76, 0.02], [0, 0.34, 0.16]]) {
      addSphere(visual, 0.25, p, woolHi);
    }
    addSphere(visual, 0.22, [0, 0.56, 0.33], faceMat, [1.12, 0.86, 0.72]);
    addCapsule(visual, 0.018, 0.07, [-0.08, 0.6, 0.47], eyeMat, [0, 0, 72]);
    addCapsule(visual, 0.018, 0.07, [0.08, 0.6, 0.47], eyeMat, [0, 0, -72]);
    addSphere(visual, 0.048, [-0.14, 0.53, 0.45], blushMat, [1.2, 0.75, 0.45]);
    addSphere(visual, 0.048, [0.14, 0.53, 0.45], blushMat, [1.2, 0.75, 0.45]);
    addCapsule(visual, 0.068, 0.24, [-0.35, 0.56, 0.14], woolMat, [0, 0, 35]);
    addCapsule(visual, 0.068, 0.24, [0.35, 0.56, 0.14], woolMat, [0, 0, -35]);

    const crown = new THREE.Group();
    crown.position.set(0, 0.96, 0.08);
    crown.rotation.set(THREE.MathUtils.degToRad(10), 0, THREE.MathUtils.degToRad(-6));
    visual.add(crown);
    addCylinder(crown, 0.145, 0.12, 0.09, [0, 0, 0], goldMat);
    addTorus(crown, 0.11, 0.14, [0, -0.04, 0], goldMat);
    addPrism(crown, [0.08, 0.13, 0.06], [-0.085, 0.09, 0], goldMat);
    addPrism(crown, [0.08, 0.16, 0.06], [0, 0.11, 0], goldMat);
    addPrism(crown, [0.08, 0.13, 0.06], [0.085, 0.09, 0], goldMat);
    addSphere(crown, 0.028, [0, 0.01, 0.135], gemMat);

    for (const off of [[-0.16, 0.1, 0.16], [0.16, 0.1, 0.16], [-0.16, 0.1, -0.16], [0.16, 0.1, -0.16]]) {
      addCapsule(visual, 0.052, 0.16, off, faceMat);
    }

    leftWing = createFeatheredWing(-1, goldMat);
    leftWing.scale.setScalar(0.85);
    leftWing.position.set(-0.14, 0.65, -0.3);
    visual.add(leftWing);
    rightWing = createFeatheredWing(1, goldMat);
    rightWing.scale.setScalar(0.85);
    rightWing.position.set(0.14, 0.65, -0.3);
    visual.add(rightWing);

    wand = new THREE.Group();
    wand.position.set(0.36, 0.45, 0.25);
    wand.rotation.set(THREE.MathUtils.degToRad(25), 0, THREE.MathUtils.degToRad(-25));
    visual.add(wand);
    addCylinder(wand, 0.018, 0.018, 0.38, [0, 0.15, 0], stickMat);
    addSphere(wand, 0.055, [0, 0.36, 0], goldMat);
    for (let i = 0; i < 5; i++) {
      const ang = THREE.MathUtils.degToRad(i * 72);
      addPrism(wand, [0.045, 0.075, 0.03], [Math.sin(ang) * 0.065, 0.36 + Math.cos(ang) * 0.065, 0], goldMat, [0, 0, -i * 72]);
    }
  }

  const startPos = opts.pos || [0, 0, 0];
  root.position.set(startPos[0], startPos[1] || 0, startPos[2]);
  const initYaw = opts.initialYawDeg ? THREE.MathUtils.degToRad(opts.initialYawDeg) : Math.random() * Math.PI * 2;
  visual.rotation.y = initYaw;

  // New Year's Eve dotted party hat for exterior sheep!
  const SHEEP_NYE_MEMES = [
    '¡Beee~! No me digas que ya es Año Nuevo, todavía ni termino mi siesta. ¡Feliz Año Nuevo!',
    '¡Beee~! Me puse mi gorrito de puntitos elegante solo por esta noche. ¡Feliz Año Nuevo!',
    '¡Beee~! A las 12 no me busquen, voy a comer 12 briznas de heno. ¡Feliz Año Nuevo!',
    '¡Beee~! Este año mi propósito es saltar la cerca sin tropezarme. ¡Feliz Año Nuevo!',
    '¡Beee~! Modo fiesta activado, traigan el juguito de manzana. ¡Feliz Año Nuevo!',
    '¡Beee~! Si pestañeas te pierdes los fuegos artificiales, humano. ¡Feliz Año Nuevo!',
    '¡Beee~! ¿Otra vez Año Nuevo? Qué rápido pasa el tiempo en la pradera. ¡Feliz Año Nuevo!',
    '¡Beee~! Soy oficialmente la ovejita más fachera del 2027. ¡Feliz Año Nuevo!',
    '¡Beee~! Prometo no quedarme atascada en el laguito este año. ¡Feliz Año Nuevo!',
    '¡Beee~! ¡Baila en el Centro de la Fiesta, que yo aplaudo con las pezuñas! ¡Feliz Año Nuevo!',
  ];
  if (opts.partyHat) {
    const hatColors = [0xff5d8f, 0x3fa9f5, 0xf7c948, 0x9b6bff, 0x45d18c];
    const dotColors = [0xffffff, 0xffe45e, 0xff8fab, 0x7ae7ff];
    const baseIdx = (opts.partyHatIndex || 0) % hatColors.length;
    const coneMat = makeMat(hatColors[baseIdx], 0.52);
    const dotMat = makeMat(dotColors[(baseIdx + 1) % dotColors.length], 0.35);
    const pomMat = makeEmissiveMat(0xffe77a, 0xffd23f, 0.45);
    const hatGroup = new THREE.Group();
    if (isPink) {
      hatGroup.position.set(0, 0.72, 0.30);
      hatGroup.rotation.set(THREE.MathUtils.degToRad(16), 0, THREE.MathUtils.degToRad(-8));
    } else {
      hatGroup.position.set(0.06, 1.06, 0.14);
      hatGroup.rotation.set(THREE.MathUtils.degToRad(14), 0, THREE.MathUtils.degToRad(-12));
    }
    visual.add(hatGroup);
    addCylinder(hatGroup, 0.012, 0.145, 0.34, [0, 0.17, 0], coneMat, [0, 0, 0], 14);
    addTorus(hatGroup, 0.13, 0.155, [0, 0.01, 0], pomMat, [0, 0, 0]);
    addSphere(hatGroup, 0.048, [0, 0.355, 0], pomMat, [1, 1, 1], 8, 6);
    // Polka dots around the cone
    for (let d = 0; d < 6; d++) {
      const a = (d / 6) * Math.PI * 2;
      const h = d % 2 === 0 ? 0.11 : 0.21;
      const rad = d % 2 === 0 ? 0.105 : 0.068;
      addSphere(hatGroup, 0.022, [Math.cos(a) * rad, h, Math.sin(a) * rad], dotMat, [1, 1, 1], 6, 6);
    }
  }
  const nyeDialogue = opts.partyHat
    ? SHEEP_NYE_MEMES[(opts.partyHatIndex || 0) % SHEEP_NYE_MEMES.length]
    : (opts.dialogue || '¡Beee~!');

  return {
    root,
    visual,
    style,
    isPink,
    isAnimal: true,
    species: 'SHEEP',
    animalName: opts.name || (isPink ? 'Ovejita Rosa' : 'Ovejita Hada'),
    dialogue: nyeDialogue,
    sleepDialogue: opts.stayPosed ? 'Oh, son dos ovejitas durmiendo... ¡Feliz Año Nuevo!' : nyeDialogue,
    focusHeight: opts.stayPosed ? 0.45 : 0.5,
    sfx: 'sheep',
    pos: root.position,
    facingYaw: initYaw,
    targetPos: null,
    waitTimer: Math.random() * 1.2,
    stuckTimer: 0,
    lastPos: new THREE.Vector3(startPos[0], 0, startPos[2]),
    hopPhase: Math.random() * 6.28,
    jumpTimer: Math.random() * 4 + 2.5,
    jumpY: 0,
    jumpVel: 0,
    hoverPhase: Math.random() * 6.28,
    lockedInCorral: false,
    herdingActive: false,
    sleeping: false,
    stayPosed: !!opts.stayPosed,
    leftWing,
    rightWing,
    setSleeping(val) {
      // Only barn-posed sheep sleep; exterior sheep roam freely day & night!
      this.sleeping = this.stayPosed ? val : false;
      if (this.sleeping) {
        visual.position.y = isPink ? -0.06 : 0.12;
      } else {
        visual.position.y = 0;
      }
    },
    animateWings(t) {
      const flap = Math.sin(t) * 0.45;
      leftWing.rotation.z = flap;
      rightWing.rotation.z = -flap;
    },
    pickNewTarget(bounds, troughSpots) {
      const b = (this.lockedInCorral && opts.corralBounds) ? opts.corralBounds : (bounds || { minX: -15.5, maxX: 15.5, minZ: -15.5, maxZ: 15.5 });
      if (!this.lockedInCorral && !this.herdingActive && troughSpots && troughSpots.length && Math.random() < 0.22) {
        const sp = troughSpots[Math.floor(Math.random() * troughSpots.length)];
        this.targetPos = new THREE.Vector3(
          THREE.MathUtils.clamp(sp.x + (Math.random() - 0.5) * 2.4, b.minX, b.maxX),
          0,
          THREE.MathUtils.clamp(sp.z + (Math.random() - 0.5) * 2.4, b.minZ, b.maxZ)
        );
      } else {
        this.targetPos = new THREE.Vector3(
          b.minX + Math.random() * (b.maxX - b.minX),
          0,
          b.minZ + Math.random() * (b.maxZ - b.minZ)
        );
      }
      this.stuckTimer = 0;
    },
    update(dt, playerPos, colliders, bounds, troughSpots) {
      if (this.stayPosed) {
        visual.rotation.y = this.facingYaw;
        return;
      }

      if (!this.targetPos) this.pickNewTarget(bounds, troughSpots);

      // Herding push when player gets close
      let pushed = false;
      if (this.herdingActive && playerPos && !this.lockedInCorral) {
        const dx = this.pos.x - playerPos.x;
        const dz = this.pos.z - playerPos.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.6 && d > 0.01) {
          const b = bounds || { minX: -15.5, maxX: 15.5, minZ: -15.5, maxZ: 15.5 };
          this.targetPos.set(
            THREE.MathUtils.clamp(this.pos.x + (dx / d) * 3.5, b.minX, b.maxX),
            0,
            THREE.MathUtils.clamp(this.pos.z + (dz / d) * 3.5, b.minZ, b.maxZ)
          );
          this.waitTimer = 0;
          pushed = true;
        }
      }

      let isMoving = false;
      if (this.waitTimer > 0) {
        this.waitTimer -= dt;
      } else {
        const dx = this.targetPos.x - this.pos.x;
        const dz = this.targetPos.z - this.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.75) {
          this.waitTimer = 0.8 + Math.random() * 1.8;
          this.pickNewTarget(bounds, troughSpots);
        } else {
          isMoving = true;
          const speed = pushed ? 3.0 : (opts.walkSpeed || 1.75);
          const vx = (dx / dist) * speed;
          const vz = (dz / dist) * speed;
          this.pos.x += vx * dt;
          this.pos.z += vz * dt;

          const targetYaw = Math.atan2(vx, vz);
          let diff = targetYaw - this.facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.facingYaw += diff * Math.min(1, dt * 7);
          visual.rotation.y = this.facingYaw;
        }
      }

      const activeBounds = (this.lockedInCorral && opts.corralBounds) ? opts.corralBounds : bounds;
      if (activeBounds) {
        this.pos.x = THREE.MathUtils.clamp(this.pos.x, activeBounds.minX, activeBounds.maxX);
        this.pos.z = THREE.MathUtils.clamp(this.pos.z, activeBounds.minZ, activeBounds.maxZ);
      }

      if (colliders && colliders.length && !this.lockedInCorral) {
        const bx = this.pos.x;
        const bz = this.pos.z;
        const res = resolvePointCircle(bx, bz, 0.48, colliders);
        const pushX = res.x - bx;
        const pushZ = res.z - bz;
        this.pos.x = res.x;
        this.pos.z = res.z;
        // If sheep bumps into the pond edge or any obstacle, steer tangentially around it immediately!
        if (Math.hypot(pushX, pushZ) > 0.004 && isMoving) {
          const b = bounds || { minX: -19.5, maxX: 19.5, minZ: -19.5, maxZ: 19.5 };
          const len = Math.hypot(pushX, pushZ);
          const nx = pushX / len;
          const nz = pushZ / len;
          // Tangent vector (skirt smoothly around pond/fence) + slight outward bias
          const side = (this.hopPhase % 2 < 1) ? 1 : -1;
          const tx = -nz * side + nx * 0.45;
          const tz = nx * side + nz * 0.45;
          this.targetPos.set(
            THREE.MathUtils.clamp(this.pos.x + tx * 4.5, b.minX, b.maxX),
            0,
            THREE.MathUtils.clamp(this.pos.z + tz * 4.5, b.minZ, b.maxZ)
          );
          this.stuckTimer = 0;
        }
      }

      // Fast anti-stuck detector
      if (isMoving) {
        const moved = Math.hypot(this.pos.x - this.lastPos.x, this.pos.z - this.lastPos.z);
        if (moved < 0.004) {
          this.stuckTimer += dt;
          if (this.stuckTimer > 0.35) {
            this.pickNewTarget(bounds, troughSpots);
          }
        } else {
          this.stuckTimer = 0;
        }
      }
      this.lastPos.copy(this.pos);

      if (isPink) {
        this.hopPhase += dt * (isMoving ? 9.0 : 3.0);
        this.jumpTimer -= dt;
        if (isMoving && this.jumpTimer <= 0 && this.jumpY <= 0.01) {
          this.jumpTimer = Math.random() * 5 + 3.5;
          this.jumpVel = 3.8;
        }
        if (this.jumpVel !== 0 || this.jumpY > 0) {
          this.jumpVel -= 10.5 * dt;
          this.jumpY += this.jumpVel * dt;
          if (this.jumpY <= 0) { this.jumpY = 0; this.jumpVel = 0; }
        }
        const trot = isMoving ? Math.abs(Math.sin(this.hopPhase)) * 0.08 : 0;
        visual.position.y = trot + this.jumpY;
        const flap = this.jumpY > 0.05 ? Math.sin(this.hopPhase * 3.0) * 0.75 : Math.sin(this.hopPhase) * 0.16;
        leftWing.rotation.z = flap;
        rightWing.rotation.z = -flap;
      } else {
        this.hoverPhase += dt * 4.5;
        visual.position.y = 0.24 + Math.sin(this.hoverPhase) * 0.11;
        const flap = Math.sin(this.hoverPhase * 2.2) * 0.35;
        leftWing.rotation.z = flap;
        rightWing.rotation.z = -flap;
        if (wand) wand.rotation.z = THREE.MathUtils.degToRad(-25) + Math.sin(this.hoverPhase * 1.4) * 0.18;
      }
    }
  };
}

/**
 * Prevents sheep from ever overlapping inside one another.
 */
export function separateSheep(sheepList) {
  for (let i = 0; i < sheepList.length; i++) {
    for (let j = i + 1; j < sheepList.length; j++) {
      const a = sheepList[i];
      const b = sheepList[j];
      const minD = (a.isPink ? 0.50 : 0.36) + (b.isPink ? 0.50 : 0.36);
      const dx = b.pos.x - a.pos.x;
      const dz = b.pos.z - a.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        const nx = d > 1e-4 ? dx / d : 1;
        const nz = d > 1e-4 ? dz / d : 0;
        const push = (minD - d) * 0.5;
        a.pos.x -= nx * push;
        a.pos.z -= nz * push;
        b.pos.x += nx * push;
        b.pos.z += nz * push;
      }
    }
  }
}

export function createFarmAnimal(type, variant = 0) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  let headNode = null;
  let tailNode = null;

  if (type === ANIMAL_TYPES.COW) {
    const bodyCol = variant % 2 === 0 ? 0xede8de : 0x9e6843;
    const spotCol = variant % 2 === 0 ? 0x362e2a : 0xede8de;
    const matBody = makeMat(bodyCol, 0.84);
    const matSpot = makeMat(spotCol, 0.86);
    const matSnout = makeMat(0xeab4be, 0.75);
    const matNostril = makeMat(0x8f4f5c, 0.7);
    const matHorn = makeMat(0xdfceb0, 0.6);
    const matEye = makeMat(0x241b17, 0.15);
    const matShine = makeMat(0xffffff, 0.08);
    const matHoof = makeMat(0x3b322e, 0.85);
    const matCollar = makeMat(0xb8433e, 0.75);
    const matBell = makeMat(0xe3b228, 0.3, 0.25);

    addCapsule(visual, 0.43, 1.38, [0, 0.68, 0], matBody, [90, 0, 0]);
    addSphere(visual, 0.24, [0.24, 0.75, 0.15], matSpot, [0.7, 0.9, 1.15]);
    addSphere(visual, 0.22, [-0.22, 0.72, -0.2], matSpot, [0.7, 0.9, 1.0]);
    addSphere(visual, 0.18, [0.15, 0.88, -0.32], matSpot, [0.9, 0.6, 1.0]);
    addSphere(visual, 0.16, [0, 0.34, -0.22], matSnout, [1.0, 0.75, 1.1]); // Udder

    for (const lp of [[-0.22, 0.26, 0.36], [0.22, 0.26, 0.36], [-0.22, 0.26, -0.36], [0.22, 0.26, -0.36]]) {
      addCylinder(visual, 0.082, 0.072, 0.46, lp, matBody);
      addCylinder(visual, 0.075, 0.082, 0.1, [lp[0], lp[1] - 0.22, lp[2]], matHoof);
    }
    addTorus(visual, 0.26, 0.30, [0, 0.82, 0.56], matCollar, [68, 0, 0]);
    addCylinder(visual, 0.055, 0.075, 0.1, [0, 0.62, 0.72], matBell);

    headNode = new THREE.Group();
    headNode.position.set(0, 0.88, 0.68);
    visual.add(headNode);
    addSphere(headNode, 0.26, [0, 0, 0.08], matBody, [0.92, 0.95, 1.15]);
    addSphere(headNode, 0.14, [-0.1, 0.12, 0.16], matSpot, [0.9, 0.7, 0.9]);
    addSphere(headNode, 0.21, [0, -0.06, 0.28], matSnout, [1.12, 0.82, 0.82]);
    for (const sx of [-1, 1]) {
      addSphere(headNode, 0.028, [sx * 0.075, -0.03, 0.43], matNostril);
      addSphere(headNode, 0.042, [sx * 0.15, 0.07, 0.22], matEye);
      addSphere(headNode, 0.015, [sx * 0.15 + 0.012, 0.088, 0.25], matShine);
      addCapsule(headNode, 0.04, 0.17, [sx * 0.23, 0.07, 0.02], matSpot, [0, 0, -sx * 68]);
      addCapsule(headNode, 0.032, 0.16, [sx * 0.14, 0.23, 0.04], matHorn, [18, 0, -sx * 28]);
    }

    tailNode = new THREE.Group();
    tailNode.position.set(0, 0.82, -0.68);
    visual.add(tailNode);
    addCapsule(tailNode, 0.025, 0.42, [0, -0.18, -0.04], matBody, [18, 0, 0]);
    addSphere(tailNode, 0.06, [0, -0.38, -0.1], matSpot);
  } else if (type === ANIMAL_TYPES.PIG) {
    const matPink = makeMat(0xee9eb0, 0.8);
    const matSnout = makeMat(0xdc7c92, 0.75);
    const matNostril = makeMat(0x7d3b4b, 0.7);
    const matBlush = makeMat(0xe36d86, 0.85);
    const matEye = makeMat(0x2d1d22, 0.15);
    const matShine = makeMat(0xffffff, 0.08);
    const matHoof = makeMat(0x69464e, 0.85);

    addCapsule(visual, 0.31, 0.84, [0, 0.42, 0], matPink, [90, 0, 0]);
    for (const lp of [[-0.15, 0.15, 0.22], [0.15, 0.15, 0.22], [-0.15, 0.15, -0.22], [0.15, 0.15, -0.22]]) {
      addCylinder(visual, 0.062, 0.052, 0.24, lp, matPink);
      addCylinder(visual, 0.056, 0.06, 0.06, [lp[0], lp[1] - 0.12, lp[2]], matHoof);
    }

    headNode = new THREE.Group();
    headNode.position.set(0, 0.48, 0.42);
    visual.add(headNode);
    addSphere(headNode, 0.235, [0, 0, 0.05], matPink);
    addCylinder(headNode, 0.095, 0.105, 0.1, [0, -0.03, 0.26], matSnout, [90, 0, 0]);
    for (const sx of [-1, 1]) {
      addSphere(headNode, 0.022, [sx * 0.038, -0.03, 0.31], matNostril);
      addSphere(headNode, 0.032, [sx * 0.1, 0.055, 0.23], matEye);
      addSphere(headNode, 0.012, [sx * 0.1 + 0.009, 0.07, 0.25], matShine);
      addSphere(headNode, 0.042, [sx * 0.145, -0.03, 0.2], matBlush, [1.2, 0.7, 0.5]);
      addCapsule(headNode, 0.042, 0.15, [sx * 0.16, 0.15, 0.04], matPink, [42, 0, -sx * 35]);
    }

    tailNode = new THREE.Group();
    tailNode.position.set(0, 0.48, -0.42);
    visual.add(tailNode);
    addTorus(tailNode, 0.038, 0.058, [0, 0.04, -0.03], matSnout, [0, 90, 0]);
  } else if (type === ANIMAL_TYPES.GOAT) {
    const coat = variant % 2 === 0 ? 0xeae2d3 : 0x9c7a5b;
    const matBody = makeMat(coat, 0.86);
    const matHorn = makeMat(0x574a42, 0.65);
    const matEye = makeMat(0x2d221e, 0.15);
    const matShine = makeMat(0xffffff, 0.08);
    const matHoof = makeMat(0x3b322e, 0.85);
    const matBell = makeMat(0xe3b228, 0.3, 0.25);

    addCapsule(visual, 0.26, 0.86, [0, 0.52, 0], matBody, [90, 0, 0]);
    for (const lp of [[-0.14, 0.2, 0.24], [0.14, 0.2, 0.24], [-0.14, 0.2, -0.24], [0.14, 0.2, -0.24]]) {
      addCylinder(visual, 0.052, 0.044, 0.36, lp, matBody);
      addCylinder(visual, 0.046, 0.05, 0.06, [lp[0], lp[1] - 0.17, lp[2]], matHoof);
    }
    addSphere(visual, 0.04, [0, 0.58, 0.46], matBell);

    headNode = new THREE.Group();
    headNode.position.set(0, 0.72, 0.44);
    visual.add(headNode);
    addSphere(headNode, 0.19, [0, 0.02, 0.04], matBody, [0.92, 0.96, 1.12]);
    addSphere(headNode, 0.125, [0, -0.04, 0.20], matBody, [0.95, 0.8, 1.0]);
    addSphere(headNode, 0.035, [0, -0.02, 0.31], makeMat(0xe396a4, 0.75));
    addCapsule(headNode, 0.032, 0.12, [0, -0.14, 0.21], matBody, [12, 0, 0]);
    for (const sx of [-1, 1]) {
      addSphere(headNode, 0.032, [sx * 0.095, 0.06, 0.18], matEye);
      addSphere(headNode, 0.011, [sx * 0.095 + 0.009, 0.072, 0.205], matShine);
      addCapsule(headNode, 0.024, 0.18, [sx * 0.075, 0.20, -0.02], matHorn, [-32, 0, -sx * 18]);
      addCapsule(headNode, 0.032, 0.14, [sx * 0.16, 0.02, 0], matBody, [0, 0, -sx * 64]);
    }

    tailNode = new THREE.Group();
    tailNode.position.set(0, 0.62, -0.44);
    visual.add(tailNode);
    addCapsule(tailNode, 0.03, 0.14, [0, 0.04, -0.04], matBody, [-45, 0, 0]);
  } else {
    const coat = variant % 2 === 0 ? 0x8c5534 : 0xb87a48;
    const mane = variant % 2 === 0 ? 0x2b1d17 : 0xe3cfa9;
    const matBody = makeMat(coat, 0.74);
    const matMane = makeMat(mane, 0.84);
    const matEye = makeMat(0x1f1612, 0.14);
    const matShine = makeMat(0xffffff, 0.08);
    const matHoof = makeMat(0x2e2622, 0.85);
    const matBridle = makeMat(0x4d2d1b, 0.65);
    const matBlaze = makeMat(0xf0e9dc, 0.8);

    addCapsule(visual, 0.37, 1.48, [0, 0.88, 0], matBody, [90, 0, 0]);
    for (const lp of [[-0.2, 0.38, 0.45], [0.2, 0.38, 0.45], [-0.2, 0.38, -0.45], [0.2, 0.38, -0.45]]) {
      addCylinder(visual, 0.075, 0.056, 0.72, lp, matBody);
      addCylinder(visual, 0.062, 0.07, 0.1, [lp[0], lp[1] - 0.33, lp[2]], matHoof);
    }

    headNode = new THREE.Group();
    headNode.position.set(0, 1.05, 0.58);
    visual.add(headNode);
    addCapsule(headNode, 0.165, 0.6, [0, 0.22, 0.12], matBody, [32, 0, 0]);
    addCapsule(headNode, 0.135, 0.46, [0, 0.44, 0.35], matBody, [110, 0, 0]);
    addCapsule(headNode, 0.032, 0.26, [0, 0.49, 0.42], matBlaze, [110, 0, 0]);
    addTorus(headNode, 0.11, 0.135, [0, 0.39, 0.45], matBridle, [20, 0, 0]);
    addCapsule(headNode, 0.075, 0.56, [0, 0.29, -0.01], matMane, [32, 0, 0]);
    addSphere(headNode, 0.085, [0, 0.59, 0.26], matMane, [0.8, 1.0, 1.3]);
    for (const sx of [-1, 1]) {
      addSphere(headNode, 0.032, [sx * 0.105, 0.49, 0.33], matEye);
      addSphere(headNode, 0.012, [sx * 0.105 + 0.01, 0.505, 0.35], matShine);
      addPrism(headNode, [0.06, 0.15, 0.06], [sx * 0.08, 0.63, 0.22], matBody, [15, 0, -sx * 12]);
    }

    tailNode = new THREE.Group();
    tailNode.position.set(0, 1.02, -0.72);
    visual.add(tailNode);
    addCapsule(tailNode, 0.075, 0.68, [0, -0.3, -0.11], matMane, [22, 0, 0]);
  }

  const meta = {
    COW: { name: 'Vaca', text: '¡Muuuu~!', sleepText: 'Oh, es una vaquita durmiendo...', sfx: 'cow', focusH: 0.85 },
    PIG: { name: 'Cerdito', text: '¡Oink, oink!', sleepText: 'Oh, es un cerdito durmiendo...', sfx: 'pig', focusH: 0.45 },
    GOAT: { name: 'Cabra', text: '¡Beee-eh!', sleepText: 'Oh, es una cabrita durmiendo...', sfx: 'goat', focusH: 0.65 },
    HORSE: { name: 'Caballo', text: '¡Hiii-jaja!', sleepText: 'Oh, es un caballito durmiendo...', sfx: 'horse', focusH: 1.2 },
  }[type];

  return {
    root,
    visual,
    type,
    isAnimal: true,
    animalName: meta.name,
    dialogue: meta.text,
    sleepDialogue: meta.sleepText,
    focusHeight: meta.focusH,
    sfx: meta.sfx,
    sleeping: false,
    phase: Math.random() * 6.28,
    setSleeping(val) {
      this.sleeping = val;
      visual.position.y = val ? -0.22 : 0;
      if (headNode) headNode.rotation.x = val ? 0.35 : 0;
    },
    update(dt) {
      this.phase += dt * (this.sleeping ? 1.2 : 2.4);
      if (headNode) {
        headNode.rotation.x = this.sleeping ? 0.35 + Math.sin(this.phase) * 0.03 : Math.sin(this.phase) * 0.08;
        headNode.rotation.y = this.sleeping ? 0 : Math.sin(this.phase * 0.6) * 0.07;
      }
      if (tailNode) {
        tailNode.rotation.z = this.sleeping ? 0 : Math.sin(this.phase * 2.2) * 0.18;
      }
    }
  };
}

export function createHen(colorIdx = 0, isSitting = false) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const colors = [0xf2ece1, 0xb85f39, 0x6b4b3b];
  const bodyMat = makeMat(colors[colorIdx % 3], 0.85);
  const combMat = makeMat(0xd43b3b, 0.75);
  const beakMat = makeMat(0xe89e28, 0.7);
  const eyeMat = makeMat(0x241b17, 0.2);

  const yOff = isSitting ? 0 : 0.16;
  addSphere(visual, 0.22, [0, 0.2 + yOff, 0], bodyMat, [0.92, 0.88, 1.2]);
  addSphere(visual, 0.13, [0, 0.36 + yOff, 0.18], bodyMat);
  addSphere(visual, 0.045, [0, 0.49 + yOff, 0.18], combMat, [0.6, 1.2, 1.2]);
  addPrism(visual, [0.06, 0.08, 0.06], [0, 0.35 + yOff, 0.31], beakMat, [90, 0, 0]);
  for (const sx of [-1, 1]) {
    addSphere(visual, 0.022, [sx * 0.095, 0.39 + yOff, 0.25], eyeMat);
    addSphere(visual, 0.11, [sx * 0.18, 0.22 + yOff, 0], bodyMat, [0.45, 0.8, 1.1]);
  }
  addPrism(visual, [0.12, 0.2, 0.12], [0, 0.32 + yOff, -0.24], bodyMat, [-35, 0, 0]);
  if (!isSitting) {
    addCylinder(visual, 0.018, 0.018, 0.18, [-0.08, 0.09, 0], beakMat);
    addCylinder(visual, 0.018, 0.018, 0.18, [0.08, 0.09, 0], beakMat);
  }

  return {
    root,
    visual,
    isAnimal: true,
    animalName: isSitting ? 'Gallinita Empollando' : 'Gallinita',
    dialogue: isSitting ? '¡Cloc, cloc~!' : '¡Cocorocó!',
    sleepDialogue: 'Cloc... zzz...',
    sfx: 'hen',
    sleeping: false,
    phase: Math.random() * 6.28,
    setSleeping(val) { this.sleeping = val; },
    update(dt) {
      this.phase += dt * (this.sleeping ? 1.5 : 3.2);
      if (isSitting || this.sleeping) {
        visual.rotation.z = Math.sin(this.phase) * 0.05;
      }
    }
  };
}

export function createChick(isBlack = false) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const bodyMat = makeMat(isBlack ? 0x2b2624 : 0xf5d342, 0.85);
  const beakMat = makeMat(0xe88e24, 0.7);
  const eyeMat = makeMat(isBlack ? 0xf2f0ec : 0x1a1412, 0.2);

  addSphere(visual, 0.14, [0, 0.14, 0], bodyMat);
  addPrism(visual, [0.05, 0.07, 0.05], [0, 0.15, 0.15], beakMat, [90, 0, 0]);
  addSphere(visual, 0.018, [-0.06, 0.18, 0.11], eyeMat);
  addSphere(visual, 0.018, [0.06, 0.18, 0.11], eyeMat);

  return {
    root,
    visual,
    isAnimal: true,
    animalName: isBlack ? 'Pollito Negro' : 'Pollito',
    dialogue: '¡Pío, pío!',
    sleepDialogue: 'Pío... zzz...',
    sfx: 'chick',
    sleeping: false,
    phase: Math.random() * 6.28,
    setSleeping(val) { this.sleeping = val; },
    update(dt) {
      this.phase += dt * 5.0;
      if (!this.sleeping) {
        visual.position.y = Math.abs(Math.sin(this.phase)) * 0.025;
      }
    }
  };
}

/**
 * Creates a cute 3D Adult Duck (4 color variants: white, mallard-green head, cream, warm brown).
 */
export function createDuck(variant = 0, opts = {}) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const isMallard = variant === 1;
  const bodyColors = [0xfaf6ee, 0xc7b9a5, 0xf3e4c6, 0xb8865c];
  const headColors = [0xfaf6ee, 0x2a6b48, 0xf3e4c6, 0x9e6c45];
  const matBody = makeMat(bodyColors[variant % 4], 0.82);
  const matHead = makeMat(headColors[variant % 4], 0.78);
  const matWing = makeMat(variant === 0 ? 0xebe4d6 : 0x8c6e54, 0.85);
  const matBill = makeMat(0xf29a2e, 0.55);
  const matEye = makeMat(0x1f1612, 0.15);
  const matShine = makeMat(0xffffff, 0.1);

  // Plump rounded duck body + tail + folded wings
  addSphere(visual, 0.24, [0, 0.22, 0], matBody, [0.95, 0.82, 1.32]);
  addPrism(visual, [0.14, 0.16, 0.18], [0, 0.28, -0.28], matBody, [-35, 0, 0]);
  for (const sx of [-1, 1]) {
    addSphere(visual, 0.12, [sx * 0.20, 0.23, -0.02], matWing, [0.42, 0.72, 1.2]);
  }
  // Neck & head
  addCylinder(visual, 0.085, 0.105, 0.16, [0, 0.36, 0.18], matHead);
  if (isMallard) {
    addTorus(visual, 0.082, 0.098, [0, 0.34, 0.18], makeMat(0xfaf8f5, 0.8), [0, 0, 0]);
  }
  addSphere(visual, 0.14, [0, 0.47, 0.20], matHead, [0.96, 0.94, 1.04]);
  // Broad flat orange duck bill
  addBox(visual, [0.13, 0.045, 0.15], [0, 0.44, 0.34], matBill);
  // Glossy eyes with shine
  for (const sx of [-1, 1]) {
    addSphere(visual, 0.024, [sx * 0.10, 0.50, 0.27], matEye);
    addSphere(visual, 0.009, [sx * 0.10 + 0.007, 0.51, 0.285], matShine);
  }
  // Webbed feet (hidden slightly when swimming)
  if (!opts.isSitting) {
    addCylinder(visual, 0.018, 0.018, 0.12, [-0.08, 0.06, 0.02], matBill);
    addCylinder(visual, 0.018, 0.018, 0.12, [0.08, 0.06, 0.02], matBill);
    addBox(visual, [0.08, 0.02, 0.11], [-0.08, 0.01, 0.05], matBill);
    addBox(visual, [0.08, 0.02, 0.11], [0.08, 0.01, 0.05], matBill);
  }

  const pos = opts.pos || [0, 0, 0];
  root.position.set(pos[0], pos[1] || 0, pos[2]);

  return {
    root,
    visual,
    isAnimal: true,
    species: 'DUCK',
    animalName: opts.name || (variant === 0 ? 'Mamá Pata' : 'Patito Grande'),
    dialogue: opts.dialogue || '¡Cuac, cuac~! Qué fresquita está el agua del laguito.',
    sleepDialogue: 'Cuac... zzz... Duerme acurrucado en su nidito.',
    focusHeight: 0.45,
    sfx: 'duck',
    pos: root.position,
    facingYaw: opts.yaw || 0,
    sleeping: !!opts.isSitting,
    phase: Math.random() * 6.28,
    setSleeping(val) {
      this.sleeping = val;
      visual.position.y = val ? -0.05 : 0;
    },
    update(dt) {
      this.phase += dt * (this.sleeping ? 1.5 : 3.2);
      if (this.sleeping) {
        visual.rotation.z = Math.sin(this.phase) * 0.04;
      } else {
        visual.rotation.z = Math.sin(this.phase) * 0.06;
        visual.position.y = Math.sin(this.phase * 1.4) * 0.02;
      }
    }
  };
}

/**
 * Creates a tiny fluffy yellow Baby Duckling ("patito bebé").
 */
export function createDuckling(opts = {}) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const matBody = makeMat(0xfce055, 0.85);
  const matBill = makeMat(0xf0932b, 0.55);
  const matEye = makeMat(0x1c1410, 0.15);

  addSphere(visual, 0.12, [0, 0.13, 0], matBody, [0.95, 0.88, 1.2]);
  addSphere(visual, 0.095, [0, 0.24, 0.09], matBody);
  addBox(visual, [0.075, 0.028, 0.08], [0, 0.22, 0.19], matBill);
  addSphere(visual, 0.016, [-0.055, 0.26, 0.15], matEye);
  addSphere(visual, 0.016, [0.055, 0.26, 0.15], matEye);

  const pos = opts.pos || [0, 0, 0];
  root.position.set(pos[0], pos[1] || 0, pos[2]);

  return {
    root,
    visual,
    isAnimal: true,
    species: 'DUCKLING',
    animalName: 'Patito Bebé',
    dialogue: '¡Cuac, cuac! ¡Siguiendo a mamá por el laguito!',
    sleepDialogue: 'Pío-cuac... zzz... Duerme hecho una bolita en el nido.',
    focusHeight: 0.26,
    sfx: 'duck',
    pos: root.position,
    facingYaw: 0,
    sleeping: !!opts.isSitting,
    phase: Math.random() * 6.28,
    setSleeping(val) { this.sleeping = val; },
    update(dt) {
      this.phase += dt * (this.sleeping ? 1.8 : 4.5);
      visual.position.y = this.sleeping ? 0 : Math.abs(Math.sin(this.phase)) * 0.022;
      visual.rotation.z = Math.sin(this.phase) * 0.06;
    }
  };
}

export function createGuitarProp(pos = [0, 0, 0], rotDeg = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(
    THREE.MathUtils.degToRad(rotDeg[0]),
    THREE.MathUtils.degToRad(rotDeg[1]),
    THREE.MathUtils.degToRad(rotDeg[2])
  );
  const bodyWood = makeWoodPlankMat(0xc47b3b, 1, 1);
  const darkWood = makeMat(0x4b2a17, 0.65);
  const holeMat = makeMat(0x1f130c, 0.9);
  addSphere(g, 0.20, [0, 0.20, 0], bodyWood, [1.0, 1.0, 0.35]);
  addSphere(g, 0.15, [0, 0.38, 0], bodyWood, [1.0, 1.0, 0.35]);
  addCylinder(g, 0.06, 0.06, 0.02, [0, 0.34, 0.065], holeMat, [90, 0, 0]);
  addBox(g, [0.065, 0.44, 0.03], [0, 0.66, 0.01], darkWood);
  addBox(g, [0.09, 0.11, 0.03], [0, 0.91, 0.01], bodyWood);
  return g;
}

// =========================================================================
// CHIBI FARMER BOY NPC (matching sticker proportions + poetic non-repeating dialogues)
// =========================================================================
const BOY_POEMS = {
  night: [
    'Qué noche tan linda, pero no tan linda como tú.',
    'Las estrellas brillan mucho esta noche, pero ninguna ilumina tanto como tus ojitos.',
    'Ni mil luciérnagas en la pradera podrían competir con la luz que traes a mi vida.',
    'Cuando cae la noche y todo duerme, mi lugar favorito sigue siendo a tu lado.',
    'La luna parece sonreír cada vez que caminamos juntos bajo el cielo oscuro.',
    'Si el cielo nocturno fuera un poema, tú serías mi verso favorito.',
    'Me encanta escuchar el silencio de la noche contigo; todo se siente en paz.',
    '¿Viste las luciérnagas? Parecen bailar solo cuando pasas por la pradera.',
    'A veces me quedo mirando el cielo y solo pienso en lo afortunado que soy de tenerte.',
    'Incluso en la noche más tranquila, mi corazón late más fuerte cuando te acercas.',
  ],
  sunset: [
    'Ni por muy hermoso que sea el atardecer, dejaría de amar más tu sonrisa.',
    'El cielo se pinta de dorado, pero el color más bonito del día eres tú.',
    'Qué paz da ver caer el sol sabiendo que comparto esta pradera contigo.',
    'Cada atardecer a tu lado se siente como un pequeño poema que no quiero que termine.',
    'Aunque el sol se esconda pronto, tu cariño mantiene tibio todo este lugar.',
    'Esta luz dorada de la tarde te queda increíble... pareces sacada de un cuento.',
    'Me gusta quedarme aquí un ratito viendo cómo cambia el cielo contigo.',
    'Cuando cae la tarde siempre me dan ganas de abrazarte y quedarnos viendo la pradera.',
  ],
  day: [
    'El sol brilla en la pradera, pero tú haces que todo florezca de verdad.',
    'Con tu sombrerito y esa sonrisa, haces que hasta las ovejitas se pongan más felices.',
    'No importa cuántos días pasen aquí, siempre me enamora verte cuidar la granjita.',
    'Si pudiera escribir un poema por cada vez que sonríes, no me alcanzaría el cuaderno.',
    'Qué bonito es despertar y saber que hoy también puedo caminar contigo.',
    'La brisa de la pradera es suave, pero nada es tan dulce como estar cerca de ti.',
    '¿Ya fuiste a ver el huertito? Te traje buena suerte para que salgan las mejores zanahorias.',
    'Cada vez que pasas por aquí me alegras el día entero, aunque solo me mires un segundo.',
    '¿Sabías que las ovejitas te siguen con la mirada? Bueno, yo también hago lo mismo.',
    'Hoy hace un día precioso... perfecto para preparar unos panqueques juntos en la cocina.',
  ],
  barn: [
    'Mira qué tranquilo está el caballito; creo que también sabe lo especial que eres.',
    'El establito siempre huele a heno dorado, pero se siente mucho más cálido cuando llegas tú.',
    'Estaba saludando al caballito, pero prefiero mil veces hablar contigo.',
  ],
  coop: [
    'Cuidar los niditos contigo hace que hasta los pollitos pío-pío parezcan cantar de alegría.',
    'Qué tiernos son los pollitos, aunque nada me derrite el corazón tanto como tu sonrisa.',
    'Estaba vigilando que los huevitos estén bien calentitos en el nido.',
  ],
  house_f1: [
    'Esta casita se siente como un hogar de verdad solo porque estás aquí conmigo.',
    'Descansa un poquito en la sala si quieres; yo siempre disfruto simplemente mirándote.',
    '¿Jugamos un ratito en el televisor o preparamos panqueques en la cocina?',
  ],
  house_f2: [
    'Nuestro cuartito es tan acogedor... aquí cada día termina con paz a tu lado.',
    'Cuando te canses de cuidar la granjita, aquí siempre tienes un refugio conmigo.',
    'Qué rica se ve la camita... siempre me da paz estar aquí arriba contigo.',
  ],
};

const boyDialogueBags = {};

export function getBoyPoeticDialogue(timeState = 'day', zoneName = 'exterior') {
  const key = `${timeState}_${zoneName}`;
  if (!boyDialogueBags[key] || boyDialogueBags[key].length === 0) {
    const base = [...(BOY_POEMS[timeState] || BOY_POEMS.day)];
    if (BOY_POEMS[zoneName]) base.push(...BOY_POEMS[zoneName]);
    // Fisher-Yates shuffle so dialogues are completely random and never repeat until all are seen
    for (let i = base.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [base[i], base[j]] = [base[j], base[i]];
    }
    boyDialogueBags[key] = base;
  }
  return boyDialogueBags[key].pop();
}

/**
 * Creates the Chibi Farmer Boy NPC (1:1 proportions with the farmer girl & sticker palette).
 */
export function createFarmerBoy(opts = {}) {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);

  const skinMat = makeMat(0xfadcc2, 0.8);
  const hairMat = makeMat(0xb59478, 0.84);
  const hatMat = makeMat(0xf7d9a4, 0.86);
  const ribbonMat = makeMat(0x7c5f49, 0.82);
  const shirtMat = makeMat(0xf6bfa8, 0.82);
  const overallMat = makeMat(0xb6d7cf, 0.82);
  const pocketMat = makeMat(0x9ec4ba, 0.82);
  const buttonMat = makeMat(0x5c3e2a, 0.5);
  const bootsMat = makeMat(0xc49a6c, 0.84);
  const eyeMat = makeMat(0x4a3426, 0.35);
  const blushMat = makeMat(0xf4b3b3, 0.88);

  // Legs & rounded tan boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.30, 0);
  visual.add(leftLeg);
  addCylinder(leftLeg, 0.072, 0.068, 0.13, [0, -0.04, 0], overallMat);
  addCapsule(leftLeg, 0.066, 0.14, [0, -0.18, 0.02], bootsMat, [90, 0, 0]);
  addCylinder(leftLeg, 0.066, 0.070, 0.10, [0, -0.14, 0], bootsMat);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.30, 0);
  visual.add(rightLeg);
  addCylinder(rightLeg, 0.072, 0.068, 0.13, [0, -0.04, 0], overallMat);
  addCapsule(rightLeg, 0.066, 0.14, [0, -0.18, 0.02], bootsMat, [90, 0, 0]);
  addCylinder(rightLeg, 0.066, 0.070, 0.10, [0, -0.14, 0], bootsMat);

  // Torso: peach shirt + mint-blue overalls + front pocket + straps + buttons
  addCylinder(visual, 0.175, 0.215, 0.32, [0, 0.44, 0], overallMat);
  addCapsule(visual, 0.145, 0.24, [0, 0.59, 0], shirtMat);
  addBox(visual, [0.22, 0.20, 0.06], [0, 0.56, 0.14], overallMat);
  addBox(visual, [0.13, 0.095, 0.03], [0, 0.50, 0.175], pocketMat);
  for (const sx of [-1, 1]) {
    addCapsule(visual, 0.028, 0.17, [sx * 0.082, 0.63, 0.01], overallMat, [8, 0, 0]);
    addSphere(visual, 0.022, [sx * 0.082, 0.62, 0.175], buttonMat);
  }

  // Arms (peach sleeves + skin hands)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.18, 0.64, 0);
  visual.add(leftArm);
  addCapsule(leftArm, 0.048, 0.13, [-0.02, -0.05, 0], shirtMat, [0, 0, -16]);
  addCapsule(leftArm, 0.043, 0.12, [-0.04, -0.15, 0.02], skinMat, [0, 0, -10]);
  addSphere(leftArm, 0.046, [-0.05, -0.21, 0.03], skinMat);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.18, 0.64, 0);
  visual.add(rightArm);
  addCapsule(rightArm, 0.048, 0.13, [0.02, -0.05, 0], shirtMat, [0, 0, 16]);
  addCapsule(rightArm, 0.043, 0.12, [0.04, -0.15, 0.02], skinMat, [0, 0, 10]);
  addSphere(rightArm, 0.046, [0.05, -0.21, 0.03], skinMat);

  // Big round chibi head (exact sticker silhouette)
  const head = new THREE.Group();
  head.position.set(0, 0.94, 0);
  visual.add(head);

  addSphere(head, 0.265, [0, 0, 0], skinMat, [1.1, 0.93, 0.95]);
  addSphere(head, 0.058, [-0.285, -0.02, 0], skinMat, [0.72, 0.95, 0.72]);
  addSphere(head, 0.058, [0.285, -0.02, 0], skinMat, [0.72, 0.95, 0.72]);

  for (const sx of [-1, 1]) {
    addSphere(head, 0.034, [sx * 0.10, -0.01, 0.242], eyeMat, [0.88, 1.12, 0.5]);
    addSphere(head, 0.046, [sx * 0.165, -0.06, 0.212], blushMat, [1.2, 0.75, 0.45]);
  }
  // Sweet curved smile
  addCapsule(head, 0.008, 0.032, [0, -0.065, 0.242], eyeMat, [0, 0, 90]);
  addCapsule(head, 0.007, 0.024, [-0.024, -0.056, 0.238], eyeMat, [0, 0, -52]);
  addCapsule(head, 0.007, 0.024, [0.024, -0.056, 0.238], eyeMat, [0, 0, 52]);

  // Short wavy light-brown hair (no pigtails)
  addSphere(head, 0.272, [0, 0.05, -0.03], hairMat, [1.08, 0.92, 0.96]);
  addSphere(head, 0.135, [-0.11, 0.13, 0.15], hairMat, [1.15, 0.65, 0.7]);
  addSphere(head, 0.135, [0.02, 0.14, 0.16], hairMat, [1.15, 0.62, 0.7]);
  addSphere(head, 0.125, [0.14, 0.12, 0.14], hairMat, [1.1, 0.65, 0.7]);

  // Big wide straw sun hat with warm brown ribbon band
  const hat = new THREE.Group();
  hat.position.set(0, 0.16, -0.01);
  head.add(hat);
  addCylinder(hat, 0.45, 0.49, 0.045, [0, 0.02, 0], hatMat, [0, 0, 0], 22);
  addCylinder(hat, 0.255, 0.295, 0.19, [0, 0.115, 0], hatMat, [0, 0, 0], 18);
  addCylinder(hat, 0.282, 0.298, 0.05, [0, 0.065, 0], ribbonMat, [0, 0, 0], 18);

  const pos = opts.pos || [0, 0, 0];
  root.position.set(pos[0], pos[1] || 0, pos[2]);
  const initYaw = opts.yawDeg ? THREE.MathUtils.degToRad(opts.yawDeg) : 0;
  visual.rotation.y = initYaw;

  return {
    root,
    visual,
    isBoyNPC: true,
    isAnimal: true,
    animalName: 'Jaspecito',
    focusHeight: 0.78,
    sfx: '',
    pos: root.position,
    homePos: new THREE.Vector3(pos[0], pos[1] || 0, pos[2]),
    homeYaw: initYaw,
    facingYaw: initYaw,
    walkTime: 0,
    idleTime: 0,
    lyingInBed: false,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    setLyingInBed(val) {
      this.lyingInBed = val;
      if (val) {
        // Snug against the left wall (-5.12), lying face-up with head resting right on the pillow (z = -4.15)!
        root.position.set(-5.12, 0.78, -3.15);
        visual.rotation.set(-Math.PI / 2, 0, 0);
        visual.position.set(0, 0, 0);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = 0;
        rightArm.rotation.x = 0;
      } else {
        visual.rotation.set(0, this.facingYaw, 0);
      }
    },
    walkToward(targetPos, dt, speed = 2.8) {
      const dx = targetPos.x - root.position.x;
      const dz = targetPos.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.18) {
        leftLeg.rotation.x *= 0.8;
        rightLeg.rotation.x *= 0.8;
        return true;
      }
      const step = Math.min(dist, speed * dt);
      root.position.x += (dx / dist) * step;
      root.position.z += (dz / dist) * step;
      this.facingYaw = Math.atan2(dx, dz);
      visual.rotation.set(0, this.facingYaw, 0);
      this.walkTime += dt * 10;
      const sw = Math.sin(this.walkTime) * 0.5;
      leftLeg.rotation.x = sw;
      rightLeg.rotation.x = -sw;
      leftArm.rotation.x = -sw * 0.6;
      rightArm.rotation.x = sw * 0.6;
      visual.position.y = Math.abs(Math.sin(this.walkTime)) * 0.04;
      return false;
    },
    facePoint(pt) {
      if (this.lyingInBed) return;
      const dx = pt.x - root.position.x;
      const dz = pt.z - root.position.z;
      if (Math.hypot(dx, dz) > 0.05) {
        this.facingYaw = Math.atan2(dx, dz);
        visual.rotation.y = this.facingYaw;
      }
    },
    update(dt) {
      this.idleTime += dt;
      if (this.lyingInBed) {
        head.rotation.z = Math.sin(this.idleTime * 1.2) * 0.03;
        return;
      }
      visual.position.y = Math.abs(Math.sin(this.idleTime * 2.4)) * 0.022;
      head.rotation.z = Math.sin(this.idleTime * 1.5) * 0.04;
    }
  };
}

/**
 * Playable Chibi Farmer Boy (same controls & API as createFarmerPlayer so Player 2 can play as him!).
 */
export function createFarmerBoyPlayer() {
  const npc = createFarmerBoy({ pos: [0, 0, 0], yawDeg: 0 });
  const { root, visual, leftLeg, rightLeg, leftArm, rightArm, head } = npc;

  // Held wooden bucket (for barn feed / garden minigames if boy plays them too)
  const heldBucket = new THREE.Group();
  heldBucket.position.set(0, 0.56, 0.34);
  heldBucket.visible = false;
  visual.add(heldBucket);
  const bucketWood = makeWoodPlankMat(0x8e5d38, 1, 1);
  const bucketMetal = makeMat(0x707882, 0.4, 0.7);
  addCylinder(heldBucket, 0.14, 0.11, 0.22, [0, 0, 0], bucketWood);
  addTorus(heldBucket, 0.132, 0.148, [0, 0.06, 0], bucketMetal, [90, 0, 0]);
  const bucketWater = addCylinder(heldBucket, 0.12, 0.12, 0.03, [0, 0.08, 0], makeMat(0x4ab5f2, 0.1));
  const bucketHay = new THREE.Group();
  addBox(bucketHay, [0.16, 0.12, 0.16], [0, 0.10, 0], makeHayMat(0xebc646, 1), [12, 20, 8]);
  heldBucket.add(bucketHay);
  const bucketApple = new THREE.Group();
  addSphere(bucketApple, 0.075, [0, 0.11, 0], makeMat(0xe03232, 0.35));
  heldBucket.add(bucketApple);

  return {
    root,
    visual,
    pos: root.position,
    velY: 0,
    onGround: true,
    walkTime: 0,
    idleTime: 0,
    facingYaw: 0,
    climbingStairs: false,
    carriedItem: '',
    leftLegPivot: leftLeg,
    rightLegPivot: rightLeg,
    leftArmPivot: leftArm,
    rightArmPivot: rightArm,
    headPivot: head,
    heldBucket,
    setCarriedItem(item) {
      this.carriedItem = item || '';
      heldBucket.visible = !!this.carriedItem;
      bucketWater.visible = item === 'agua';
      bucketHay.visible = item === 'heno';
      bucketApple.visible = item === 'manzana';
    },
    jump() {
      if (this.onGround && !this.climbingStairs) {
        this.velY = 6.2;
        this.onGround = false;
      }
    },
    applyRemoteState(x, y, z, yaw, moving, dt) {
      this.pos.x += (x - this.pos.x) * Math.min(1, dt * 14);
      this.pos.y += (y - this.pos.y) * Math.min(1, dt * 14);
      this.pos.z += (z - this.pos.z) * Math.min(1, dt * 14);
      let diff = yaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 14);
      visual.rotation.y = this.facingYaw;
      if (moving) {
        this.walkTime += dt * 11;
        const sw = Math.sin(this.walkTime) * 0.55;
        leftLeg.rotation.x = sw;
        rightLeg.rotation.x = -sw;
        leftArm.rotation.x = -sw * 0.7;
        rightArm.rotation.x = sw * 0.7;
        visual.position.y = Math.abs(Math.sin(this.walkTime)) * 0.045;
      } else {
        this.idleTime += dt;
        leftLeg.rotation.x *= 0.85;
        rightLeg.rotation.x *= 0.85;
        leftArm.rotation.x *= 0.85;
        rightArm.rotation.x *= 0.85;
        visual.position.y = Math.abs(Math.sin(this.idleTime * 2.4)) * 0.022;
      }
    },
    update(dt, moveDir, colliders, bounds) {
      if (this.climbingStairs) return;
      const speed = 5.4;
      const moving = moveDir && moveDir.lengthSq() > 0.001;
      if (moving) {
        const stepX = moveDir.x * speed * dt;
        const stepZ = moveDir.z * speed * dt;
        this.pos.x += stepX;
        this.pos.z += stepZ;
        const targetYaw = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 12);
        visual.rotation.y = this.facingYaw;
        this.walkTime += dt * 11;
        const sw = Math.sin(this.walkTime) * 0.55;
        leftLeg.rotation.x = sw;
        rightLeg.rotation.x = -sw;
        leftArm.rotation.x = this.carriedItem ? -0.95 : -sw * 0.7;
        rightArm.rotation.x = this.carriedItem ? -0.95 : sw * 0.7;
        visual.position.y = Math.abs(Math.sin(this.walkTime)) * 0.045;
      } else {
        this.idleTime += dt;
        leftLeg.rotation.x *= 0.85;
        rightLeg.rotation.x *= 0.85;
        leftArm.rotation.x = this.carriedItem ? -0.95 : leftArm.rotation.x * 0.85;
        rightArm.rotation.x = this.carriedItem ? -0.95 : rightArm.rotation.x * 0.85;
        visual.position.y = Math.abs(Math.sin(this.idleTime * 2.4)) * 0.022;
        head.rotation.z = Math.sin(this.idleTime * 1.5) * 0.04;
      }

      if (!this.onGround) {
        this.velY -= 16.0 * dt;
        this.pos.y += this.velY * dt;
        if (this.pos.y <= 0) {
          this.pos.y = 0;
          this.velY = 0;
          this.onGround = true;
        }
      }
      if (colliders && colliders.length) {
        const res = resolvePointCircle(this.pos.x, this.pos.z, 0.34, colliders);
        this.pos.x = res.x;
        this.pos.z = res.z;
      }
      if (bounds) {
        this.pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.pos.x));
        this.pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, this.pos.z));
      }
    }
  };
}
