import * as THREE from 'three';

const matCache = new Map();
const texCache = new Map();

export function makeMat(hex, roughness = 0.82, metalness = 0.0) {
  const key = `${hex}_${roughness}_${metalness}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
  matCache.set(key, m);
  return m;
}

export function makeEmissiveMat(hex, emissiveHex, intensity = 1.8) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: emissiveHex,
    emissiveIntensity: intensity,
    roughness: 0.4,
  });
}

function toCssColor(hex) {
  return typeof hex === 'number' ? `#${hex.toString(16).padStart(6, '0')}` : hex;
}

export function makeWoodPlankMat(hex, repeatX = 4, repeatY = 4) {
  const cssHex = toCssColor(hex);
  const key = `wood_${cssHex}_${repeatX}_${repeatY}`;
  if (matCache.has(key)) return matCache.get(key);
  let tex = texCache.get(`wood_${cssHex}`);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = cssHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.34)';
    for (let y = 0; y < 128; y += 32) {
      ctx.fillRect(0, y, 128, 2);
      const jx = ((y / 32) * 48 + 32) % 128;
      ctx.fillRect(jx, y, 2, 32);
    }
    ctx.fillStyle = 'rgba(255, 235, 200, 0.08)';
    for (let y = 6; y < 128; y += 11) ctx.fillRect(0, y, 128, 2);
    tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(`wood_${cssHex}`, tex);
  }
  const cloned = tex.clone();
  cloned.needsUpdate = true;
  cloned.repeat.set(repeatX, repeatY);
  const m = new THREE.MeshStandardMaterial({ map: cloned, roughness: 0.85 });
  matCache.set(key, m);
  return m;
}

export function makeHayMat(hex = '#CCA341', repeat = 2) {
  const cssHex = toCssColor(hex);
  const key = `hay_${cssHex}_${repeat}`;
  if (matCache.has(key)) return matCache.get(key);
  let tex = texCache.get(`hay_${cssHex}`);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = cssHex;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 240; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,240,170,0.35)' : 'rgba(110,80,20,0.3)';
      ctx.lineWidth = 2;
      const x = (i * 37) % 128;
      const y = (i * 53) % 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y + 5);
      ctx.stroke();
    }
    tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(`hay_${hex}`, tex);
  }
  const cloned = tex.clone();
  cloned.needsUpdate = true;
  cloned.repeat.set(repeat, repeat);
  const m = new THREE.MeshStandardMaterial({ map: cloned, roughness: 0.94 });
  matCache.set(key, m);
  return m;
}

const deg = (d) => (d * Math.PI) / 180;

export function addSphere(parent, radius, pos, mat, scale = [1, 1, 1], segW = 12, segH = 8) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, segW, segH), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addBox(parent, size, pos, mat, rotDeg = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(deg(rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addCylinder(parent, topR, botR, h, pos, mat, rotDeg = [0, 0, 0], seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, h, seg), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(deg(rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addCapsule(parent, radius, totalH, pos, mat, rotDeg = [0, 0, 0]) {
  const bodyLen = Math.max(0.01, totalH - radius * 2);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, bodyLen, 6, 10), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(deg(rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addTorus(parent, innerR, outerR, pos, mat, rotDeg = [0, 0, 0]) {
  const tube = Math.max(0.005, (outerR - innerR) * 0.5);
  const r = innerR + tube;
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 16), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  // Godot TorusMesh lies in XZ plane by default; Three TorusGeometry lies in XY plane
  m.rotation.set(deg(90 + rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addPrism(parent, size, pos, mat, rotDeg = [0, 0, 0]) {
  // Triangular prism / gable roof
  const g = new THREE.ConeGeometry(0.5, 1.0, 4);
  g.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(g, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(size[0] * 1.414, size[1], size[2] * 1.414);
  m.rotation.set(deg(rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addHayBale(parent, pos, rotDeg = [90, 20, 0], radius = 0.45, length = 0.88) {
  const bale = new THREE.Group();
  bale.position.set(pos[0], pos[1], pos[2]);
  bale.rotation.set(deg(rotDeg[0]), deg(rotDeg[1]), deg(rotDeg[2]));
  parent.add(bale);
  const matHay = makeHayMat('#CCA341', 2);
  const matTwine = makeMat('#694127', 0.88);
  addCylinder(bale, radius, radius, length, [0, 0, 0], matHay, [0, 0, 0], 14);
  addTorus(bale, radius * 0.94, radius * 1.03, [0, length * 0.28, 0], matTwine);
  addTorus(bale, radius * 0.94, radius * 1.03, [0, -length * 0.28, 0], matTwine);
  return bale;
}

export function addCollider(colliders, cx, cz, sx, sz) {
  colliders.push({
    minX: cx - sx * 0.5,
    maxX: cx + sx * 0.5,
    minZ: cz - sz * 0.5,
    maxZ: cz + sz * 0.5,
  });
}

export function resolveCollisions(pos, radius, colliders) {
  for (const c of colliders) {
    const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = radius - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
    }
  }
}

export function addBreezeGrass(parent, count = 240, halfExtent = 15.8) {
  const geo = new THREE.ConeGeometry(0.06, 0.26, 3);
  geo.translate(0, 0.13, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#4B9E3F', roughness: 0.9 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const bases = [];
  for (let i = 0; i < count; i++) {
    let gx = (Math.random() * 2 - 1) * halfExtent;
    let gz = (Math.random() * 2 - 1) * halfExtent;
    if (Math.abs(gz - 1.4) < 1.0 && Math.abs(gx) < 8.0) gz += gz >= 1.4 ? 1.4 : -1.4;
    const s = 0.75 + Math.random() * 0.6;
    const ry = Math.random() * Math.PI * 2;
    bases.push({ x: gx, z: gz, s, ry, phase: gx * 0.6 + gz * 0.4 });
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  parent.add(inst);
  return {
    update(time) {
      for (let i = 0; i < count; i++) {
        const b = bases[i];
        dummy.position.set(b.x, 0, b.z);
        dummy.rotation.set(0, b.ry, Math.sin(time * 2.2 + b.phase) * 0.18);
        dummy.scale.set(b.s, b.s, b.s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Custom GLSL animated water shader with shimmering ripples & specular highlights.
 */
export function makeWaterShaderMat() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x287eb5) },
      uShallowColor: { value: new THREE.Color(0x5ec6f2) },
      uFoamColor: { value: new THREE.Color(0xdaf6ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        float wave1 = sin(dist * 16.0 - uTime * 3.2) * 0.5 + 0.5;
        float wave2 = sin(p.x * 12.0 + p.y * 10.0 + uTime * 2.4) * 0.5 + 0.5;
        float shimmer = smoothstep(0.72, 0.98, wave1 * 0.6 + wave2 * 0.4);
        vec3 col = mix(uShallowColor, uDeepColor, clamp(dist * 0.85, 0.0, 1.0));
        col = mix(col, uFoamColor, shimmer * 0.48);
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
  });
}

/**
 * Custom GLSL atmospheric sky dome shader with zenith-to-horizon gradient.
 */
export function createSkyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x57a9e6) },
      uHorizonColor: { value: new THREE.Color(0xcceeff) },
      uBottomColor: { value: new THREE.Color(0x356e2c) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), mat);
  return { dome, mat };
}
