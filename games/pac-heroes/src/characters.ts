import * as THREE from 'three';
import { GhostSpec, HeroShape, HeroSpec } from './level';

export interface HeroRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  cape: THREE.Group | null;
  aura: THREE.Mesh;
  baseBodyY: number;
}

export interface VillainRig {
  group: THREE.Group;
  body: THREE.Mesh;
  lobes: THREE.Mesh[];
  head: THREE.Group;
  shell: THREE.Object3D[];
  eyes: THREE.Mesh[];
  material: THREE.MeshPhysicalMaterial;
  baseColor: THREE.Color;
}

function armour(color: number, metalness = 0.85, roughness = 0.24, clearcoat = 0.5): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.22,
    reflectivity: 1,
  });
}

function cloth(color: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.78,
    sheen: 0.6,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35),
  });
}

function skinTone(color: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.0,
    roughness: 0.62,
    clearcoat: 0.12,
    clearcoatRoughness: 0.6,
  });
}

function glowMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 2.4,
    roughness: 0.2,
    metalness: 0,
  });
}

function plate(w: number, h: number, d: number, mat: THREE.Material, bevel = 0.012): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.bevel = bevel;
  return mesh;
}

function limb(radius: number, length: number, mat: THREE.Material, segments = 16): THREE.Mesh {
  return new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, segments), mat);
}

function armChain(
  parent: THREE.Object3D,
  side: number,
  mats: { suit: THREE.Material; accent: THREE.Material; dark: THREE.Material },
  scale: number,
  gauntlet: THREE.Material | null,
): { shoulder: THREE.Group; elbow: THREE.Group } {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.175 * scale, 0.66 * scale, 0);
  parent.add(shoulder);

  const upper = limb(0.048 * scale, 0.11 * scale, mats.suit);
  upper.position.y = -0.075 * scale;
  shoulder.add(upper);

  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.072 * scale, 20, 14), mats.accent);
  pauldron.scale.set(1.15, 0.82, 1.05);
  pauldron.position.y = 0.005 * scale;
  shoulder.add(pauldron);

  const elbow = new THREE.Group();
  elbow.position.y = -0.155 * scale;
  shoulder.add(elbow);

  const fore = limb(0.041 * scale, 0.1 * scale, gauntlet ?? mats.suit);
  fore.position.y = -0.06 * scale;
  elbow.add(fore);

  const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.045 * scale, 0.075 * scale, 16), mats.accent);
  bracer.position.y = -0.075 * scale;
  elbow.add(bracer);

  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.052 * scale, 18, 14), mats.accent);
  fist.position.y = -0.135 * scale;
  fist.scale.set(1, 0.92, 1.08);
  elbow.add(fist);

  for (let k = 0; k < 3; k++) {
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.017 * scale, 10, 8), mats.accent);
    knuckle.position.set((k - 1) * 0.024 * scale, -0.155 * scale, -0.028 * scale);
    elbow.add(knuckle);
  }

  return { shoulder, elbow };
}

function legChain(
  parent: THREE.Object3D,
  side: number,
  mats: { suit: THREE.Material; accent: THREE.Material; dark: THREE.Material; thigh: THREE.Material },
  scale: number,
): { hip: THREE.Group; knee: THREE.Group } {
  const hip = new THREE.Group();
  hip.position.set(side * 0.076 * scale, 0, 0);
  parent.add(hip);

  const thigh = limb(0.056 * scale, 0.11 * scale, mats.thigh);
  thigh.position.y = -0.075 * scale;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.16 * scale;
  hip.add(knee);

  const shin = limb(0.048 * scale, 0.1 * scale, mats.dark);
  shin.position.y = -0.06 * scale;
  knee.add(shin);

  const boot = plate(0.1 * scale, 0.055 * scale, 0.17 * scale, mats.accent);
  boot.position.set(0, -0.135 * scale, -0.025 * scale);
  knee.add(boot);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.05 * scale, 0.045 * scale, 14), mats.accent);
  cuff.position.y = -0.1 * scale;
  knee.add(cuff);

  return { hip, knee };
}

export function buildHero(spec: HeroSpec): HeroRig {
  const scale = spec.bodyScale;
  const group = new THREE.Group();

  const suit = armour(spec.color);
  const accent = armour(spec.accent, 0.95, 0.18, 0.7);
  const dark = armour(0x1a2233, 0.6, 0.45, 0.2);
  const skin = skinTone(spec.shape === 'brute' ? 0x76ad5c : 0xd0a07a);
  const hair = cloth(0x2a1f18);
  const fabric = cloth(spec.shape === 'hammer' ? 0x6d1f2b : spec.color);
  const mats = { suit, accent, dark, thigh: spec.shape === 'brute' ? skin : dark };

  const body = new THREE.Group();
  body.position.y = 0.34 * scale;
  group.add(body);

  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.108 * scale, 0.095 * scale, 0.085 * scale, 24), dark);
  hips.position.y = 0.0;
  body.add(hips);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * scale, 0.115 * scale, 10, 28), spec.shape === 'brute' ? skin : suit);
  torso.name = 'torso';
  torso.position.y = 0.115 * scale;
  torso.scale.set(1.12, 1, 0.86);
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.118 * scale, 0.1 * scale, 0.075 * scale, 28), spec.shape === 'brute' ? skin : accent);
  chest.position.y = 0.155 * scale;
  chest.scale.set(1.14, 1, 0.88);
  body.add(chest);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.104 * scale, 0.017 * scale, 8, 28), accent);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.032 * scale;
  body.add(belt);

  for (const side of [-1, 1]) {
    const hipPlate = plate(0.075 * scale, 0.085 * scale, 0.055 * scale, accent);
    hipPlate.position.set(side * 0.088 * scale, 0.02 * scale, 0);
    hipPlate.rotation.z = side * 0.18;
    body.add(hipPlate);
  }

  const head = new THREE.Group();
  head.position.y = 0.245 * scale;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.098 * scale, 32, 24), spec.shape === 'brute' ? skin : suit);
  skull.name = 'head';
  skull.scale.set(1, 1.08, 0.96);
  head.add(skull);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.072 * scale, 24, 16, 0, Math.PI * 2, 1.2, 1.1), spec.shape === 'brute' ? skin : suit);
  jaw.position.y = -0.04 * scale;
  jaw.scale.set(1, 0.8, 0.95);
  head.add(jaw);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * scale, 0.05 * scale, 0.05 * scale, 14), dark);
  neck.position.y = -0.075 * scale;
  body.add(neck);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.25, metalness: 0 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x070a12, roughness: 0.2 });

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.026 * scale, 18, 14), eyeWhite);
    socket.name = 'eye';
    socket.position.set(side * 0.036 * scale, 0.012 * scale, -0.079 * scale);
    head.add(socket);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013 * scale, 14, 10), pupilMat);
    pupil.name = 'pupil';
    pupil.position.set(side * 0.037 * scale, 0.011 * scale, -0.095 * scale);
    head.add(pupil);
  }

  const brow = plate(0.13 * scale, 0.016 * scale, 0.024 * scale, spec.shape === 'brute' ? hair : dark);
  brow.position.set(0, 0.042 * scale, -0.082 * scale);
  head.add(brow);

  let cape: THREE.Group | null = null;

  if (spec.shape === 'armored') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.104 * scale, 32, 24, 0, Math.PI * 2, 0, 1.45), accent);
    helmet.scale.set(1, 1.1, 0.98);
    head.add(helmet);

    const faceplate = new THREE.Mesh(
      new THREE.SphereGeometry(0.101 * scale, 32, 20, Math.PI * 1.28, Math.PI * 0.44, 0.85, 1.15),
      accent,
    );
    faceplate.name = 'faceplate';
    faceplate.scale.set(1, 1.08, 0.99);
    head.add(faceplate);

    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.086 * scale, 0.004 * scale, 6, 28, Math.PI), dark);
    seam.rotation.x = Math.PI / 2;
    seam.position.set(0, 0.05 * scale, -0.03 * scale);
    head.add(seam);

    const visor = new THREE.MeshStandardMaterial({ color: 0x8ff0ff, emissive: 0x66e2ff, emissiveIntensity: 3, roughness: 0.1 });
    for (const side of [-1, 1]) {
      const slit = plate(0.034 * scale, 0.009 * scale, 0.012 * scale, visor);
      slit.name = 'visor';
      slit.position.set(side * 0.037 * scale, 0.012 * scale, -0.086 * scale);
      slit.rotation.z = side * 0.08;
      head.add(slit);
    }

    const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.036 * scale, 0.008 * scale, 8, 24), accent);
    reactorRing.name = 'reactor';
    reactorRing.position.set(0, 0.152 * scale, -0.088 * scale);
    body.add(reactorRing);
    const reactorCore = new THREE.Mesh(new THREE.CircleGeometry(0.03 * scale, 28), glowMaterial(0x9ff6ff));
    reactorCore.name = 'reactorCore';
    reactorCore.position.set(0, 0.152 * scale, -0.093 * scale);
    reactorCore.rotation.y = Math.PI;
    body.add(reactorCore);

    const repulsorRing = new THREE.Mesh(new THREE.CircleGeometry(0.02 * scale, 20), glowMaterial(0x9ff6ff));
    repulsorRing.position.set(0, -0.098 * scale, -0.03 * scale);
    repulsorRing.rotation.x = -Math.PI / 2;
    body.add(repulsorRing);

    for (const side of [-1, 1]) {
      const panel = plate(0.055 * scale, 0.075 * scale, 0.02 * scale, dark);
      panel.position.set(side * 0.062 * scale, 0.12 * scale, -0.078 * scale);
      panel.rotation.z = side * 0.12;
      body.add(panel);
    }
  } else if (spec.shape === 'shield') {
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.103 * scale, 32, 24, 0, Math.PI * 2, 0, 1.25), suit);
    cowl.scale.set(1, 1.08, 0.99);
    head.add(cowl);

    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.017 * scale, 0.045 * scale, 6), accent);
    wing.position.set(0.062 * scale, 0.062 * scale, -0.03 * scale);
    wing.rotation.z = -0.6;
    head.add(wing);

    const chin = plate(0.05 * scale, 0.028 * scale, 0.03 * scale, suit);
    chin.position.set(0, -0.062 * scale, -0.062 * scale);
    head.add(chin);

    const shield = new THREE.Group();
    shield.position.set(0, 0.135 * scale, 0.1 * scale);
    shield.rotation.x = -0.12;
    body.add(shield);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.125 * scale, 0.125 * scale, 0.014 * scale, 40), accent);
    disc.name = 'shield';
    disc.rotation.x = Math.PI / 2;
    shield.add(disc);

    for (const [radius, mat] of [
      [0.098, suit],
      [0.068, accent],
    ] as [number, THREE.Material][]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * scale, 0.007 * scale, 8, 40), mat);
      ring.position.z = -0.009 * scale;
      shield.add(ring);
    }

    const star = new THREE.Mesh(new THREE.CircleGeometry(0.042 * scale, 5), glowMaterial(0xf2f6ff));
    star.name = 'star';
    star.position.z = -0.012 * scale;
    star.rotation.y = Math.PI;
    shield.add(star);

    for (let i = 0; i < 3; i++) {
      const pouch = plate(0.036 * scale, 0.038 * scale, 0.026 * scale, dark);
      pouch.position.set((i - 1) * 0.045 * scale, 0.03 * scale, -0.086 * scale);
      body.add(pouch);
    }
  } else if (spec.shape === 'hammer') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.105 * scale, 32, 24, 0, Math.PI * 2, 0, 1.3), accent);
    helm.name = 'helm';
    helm.scale.set(1, 1.1, 1);
    head.add(helm);

    for (const side of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 0.088 * scale, 0.045 * scale, 0.005);
      wingGroup.rotation.z = side * 0.55;
      head.add(wingGroup);
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.026 * scale, 0.105 * scale, 8), accent);
      wing.name = 'wing';
      wing.position.y = 0.05 * scale;
      wingGroup.add(wing);
    }

    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scale, 24, 16, 0, Math.PI * 2, 1.35, 0.9), cloth(0xb8823f));
    beard.position.set(0, -0.045 * scale, -0.045 * scale);
    beard.scale.set(1, 0.85, 0.8);
    head.add(beard);

    cape = new THREE.Group();
    cape.name = 'cape';
    cape.position.set(0, 0.19 * scale, 0.07 * scale);
    body.add(cape);
    for (let i = 0; i < 3; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry((0.22 - i * 0.03) * scale, 0.14 * scale, 0.012 * scale), fabric);
      panel.position.set(0, -i * 0.13 * scale, i * 0.012 * scale);
      panel.rotation.x = 0.06 + i * 0.03;
      cape.add(panel);
    }

    for (let i = 0; i < 3; i++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry((0.055 - i * 0.014) * scale, (0.055 - i * 0.014) * scale, 0.008 * scale, 24), accent);
      disc.position.set(0, (0.155 - i * 0.004) * scale, -0.088 * scale);
      disc.rotation.x = Math.PI / 2;
      body.add(disc);
    }
  } else {
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.101 * scale, 28, 20, 0, Math.PI * 2, 0, 0.95), hair);
    hairCap.name = 'hair';
    hairCap.scale.set(1, 1.15, 1);
    head.add(hairCap);

    for (const side of [-1, 1]) {
      const trap = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scale, 20, 14), skin);
      trap.position.set(side * 0.098 * scale, 0.19 * scale, 0.01);
      trap.scale.set(1, 0.85, 0.9);
      body.add(trap);
    }

    const pecs = new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 22, 16), skin);
    pecs.position.set(0, 0.13 * scale, -0.03);
    pecs.scale.set(1.25, 0.7, 0.8);
    body.add(pecs);

    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.112 * scale, 0.098 * scale, 0.11 * scale, 22), cloth(0x5c37a8));
    shorts.name = 'shorts';
    shorts.position.y = 0.0;
    body.add(shorts);
  }

  const shoulderDefL = armChain(body, -1, { suit: spec.shape === 'brute' ? skin : suit, accent, dark }, scale, spec.shape === 'armored' ? accent : null);
  const shoulderDefR = armChain(body, 1, { suit: spec.shape === 'brute' ? skin : suit, accent, dark }, scale, spec.shape === 'armored' ? accent : null);
  const hipDefL = legChain(body, -1, mats, scale);
  const hipDefR = legChain(body, 1, mats, scale);

  if (spec.shape === 'hammer') {
    const grip = new THREE.Group();
    grip.position.set(0, -0.15 * scale, -0.02);
    grip.rotation.x = -1.35;
    shoulderDefR.elbow.add(grip);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.016 * scale, 0.26 * scale, 12), cloth(0x6b4a2f));
    handle.name = 'hammerHandle';
    handle.position.y = -0.1 * scale;
    grip.add(handle);

    for (let i = 0; i < 4; i++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.017 * scale, 0.004, 6, 14), cloth(0x4a3320));
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = (-0.19 + i * 0.028) * scale;
      grip.add(wrap);
    }

    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.105 * scale, 0.105 * scale), accent);
    headBlock.name = 'hammer';
    headBlock.position.y = -0.235 * scale;
    grip.add(headBlock);

    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.012 * scale, 0.085 * scale, 0.085 * scale), dark);
      face.position.set(side * 0.084 * scale, -0.235 * scale, 0);
      grip.add(face);
    }
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.2 * scale, 0.009, 6, 44),
    new THREE.MeshStandardMaterial({
      color: spec.accent,
      emissive: new THREE.Color(spec.accent),
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.55,
    }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.012;
  group.add(aura);

  const rig: HeroRig = {
    group,
    body,
    head,
    shoulderL: shoulderDefL.shoulder,
    shoulderR: shoulderDefR.shoulder,
    elbowL: shoulderDefL.elbow,
    elbowR: shoulderDefR.elbow,
    hipL: hipDefL.hip,
    hipR: hipDefR.hip,
    kneeL: hipDefL.knee,
    kneeR: hipDefR.knee,
    cape,
    aura,
    baseBodyY: 0.34 * scale,
  };

  group.userData.rig = rig;
  return rig;
}

export function poseHero(rig: HeroRig, time: number, moving: boolean): void {
  const stride = moving ? Math.sin(time * 13) : Math.sin(time * 2.2) * 0.06;
  const lift = moving ? Math.abs(Math.sin(time * 13)) : Math.sin(time * 2.2) * 0.12;

  rig.hipL.rotation.x = stride * 0.75;
  rig.hipR.rotation.x = -stride * 0.75;
  rig.kneeL.rotation.x = Math.max(0, -stride) * 0.85;
  rig.kneeR.rotation.x = Math.max(0, stride) * 0.85;

  rig.shoulderL.rotation.x = -stride * 0.62;
  rig.shoulderR.rotation.x = stride * 0.62;
  rig.elbowL.rotation.x = -0.22 - Math.max(0, stride) * 0.42;
  rig.elbowR.rotation.x = -0.22 - Math.max(0, -stride) * 0.42;

  rig.body.position.y = rig.baseBodyY + (moving ? lift * 0.016 : lift * 0.006);
  rig.head.rotation.y = Math.sin(time * 1.6) * 0.06;
  rig.head.rotation.x = moving ? Math.sin(time * 13) * 0.03 : 0;

  if (rig.cape) {
    rig.cape.rotation.x = (moving ? 0.22 : 0.1) + Math.sin(time * 5.5) * 0.07;
  }
}

const GHOST_PROFILE: THREE.Vector2[] = [
  new THREE.Vector2(0.004, -0.26),
  new THREE.Vector2(0.24, -0.27),
  new THREE.Vector2(0.315, -0.2),
  new THREE.Vector2(0.33, 0.0),
  new THREE.Vector2(0.318, 0.12),
  new THREE.Vector2(0.262, 0.235),
  new THREE.Vector2(0.166, 0.315),
  new THREE.Vector2(0.005, 0.335),
];

export function buildVillain(spec: GhostSpec): VillainRig {
  const group = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    emissive: new THREE.Color(spec.color).multiplyScalar(0.18),
    emissiveIntensity: 1,
    metalness: 0.25,
    roughness: 0.4,
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    transparent: true,
    opacity: 0.93,
    transmission: 0,
    sheen: 0.4,
    sheenColor: new THREE.Color(spec.color).lerp(new THREE.Color(0xffffff), 0.5),
  });

  const body = new THREE.Mesh(new THREE.LatheGeometry(GHOST_PROFILE, 48), material);
  body.name = 'ghostBody';
  group.add(body);

  const lobes: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + Math.PI / 5;
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 14), material);
    lobe.position.set(Math.cos(angle) * 0.232, -0.245, Math.sin(angle) * 0.232);
    lobe.scale.set(1.1, 0.9, 1.1);
    lobes.push(lobe);
    group.add(lobe);
  }

  const head = new THREE.Group();
  head.position.y = 0.1;
  group.add(head);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x080a12, roughness: 0.2 });
  const eyes: THREE.Mesh[] = [];

  const addEye = (side: number, y: number, z: number, scaleX: number): void => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), new THREE.MeshStandardMaterial({ color: 0x0a0d16, roughness: 0.7 }));
    socket.position.set(side * 0.082, y, z + 0.014);
    socket.scale.set(scaleX, 1.25, 0.8);
    head.add(socket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 16), eyeWhite);
    eye.position.set(side * 0.082, y, z);
    eye.scale.set(scaleX, 1.2, 0.75);
    eyes.push(eye);
    head.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), pupilMat);
    pupil.position.set(side * 0.086, y, z - 0.026);
    head.add(pupil);
  };

  if (spec.id === 'loki') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 32, 24, 0, Math.PI * 2, 0, 1.35), armour(0xd8b44a, 0.95, 0.2, 0.8));
    helm.position.y = 0.055;
    head.add(helm);

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.26, 10), armour(0xd8b44a, 0.95, 0.2, 0.8));
      horn.name = 'horn';
      horn.position.set(side * 0.1, 0.19, 0.02);
      horn.rotation.z = side * 0.42;
      horn.rotation.x = -0.15;
      head.add(horn);
    }

    addEye(-1, 0.02, -0.115, 1);
    addEye(1, 0.02, -0.115, 1);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.235, 0.06, 28, 1, true), armour(0x7a6a2a, 0.9, 0.3, 0.4));
    collar.position.y = 0.05;
    group.add(collar);
  } else if (spec.id === 'ultron') {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 32, 24), armour(0xb9c3d2, 0.95, 0.22, 0.8));
    skull.name = 'ultronHead';
    skull.scale.set(1, 1.05, 0.95);
    head.add(skull);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.03), new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 0.6 }));
    mouth.position.set(0, -0.055, -0.125);
    head.add(mouth);

    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.02), armour(0xd7dee8, 0.95, 0.2, 0.6));
      tooth.position.set((i - 1.5) * 0.032, -0.054, -0.136);
      head.add(tooth);
    }

    const redEye = new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0xff3a1c, emissiveIntensity: 3.2, roughness: 0.1 });
    for (const side of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), new THREE.MeshStandardMaterial({ color: 0x0a0d16, roughness: 0.7 }));
      socket.position.set(side * 0.062, 0.028, -0.104);
      socket.scale.set(1.1, 1.2, 0.8);
      head.add(socket);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 16), redEye);
      eye.position.set(side * 0.062, 0.028, -0.118);
      eye.scale.set(1.1, 1.15, 0.7);
      eyes.push(eye);
      head.add(eye);
    }

    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI), armour(0xb9c3d2, 0.95, 0.2, 0.7));
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.085;
    head.add(crown);
  } else if (spec.id === 'thanos') {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.148, 32, 24), skinTone(0x9a6fc4));
    skull.scale.set(1, 1.06, 0.95);
    head.add(skull);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), skinTone(0x9a6fc4));
    chin.name = 'chin';
    chin.position.set(0, -0.085, -0.075);
    chin.scale.set(1.25, 0.9, 1.1);
    head.add(chin);

    for (let i = 0; i < 3; i++) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.1 - i * 0.016, 0.006, 0.012), new THREE.MeshStandardMaterial({ color: 0x6f4a96, roughness: 0.7 }));
      groove.position.set(0, -0.07 - i * 0.014, -0.14 + i * 0.004);
      head.add(groove);
    }

    addEye(-1, 0.035, -0.115, 1);
    addEye(1, 0.035, -0.115, 1);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.245, 0.075, 30, 1, true), armour(0xd8b44a, 0.95, 0.22, 0.7));
    cuff.position.y = 0.045;
    group.add(cuff);
  } else {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.146, 32, 24), skinTone(0xb5342e));
    skull.scale.set(1, 1.04, 0.95);
    head.add(skull);

    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.5 }));
      tooth.name = 'tooth';
      tooth.position.set((i - 1.5) * 0.03, -0.075, -0.135);
      head.add(tooth);
    }

    const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.035, 6), new THREE.MeshStandardMaterial({ color: 0x3a0f0d, roughness: 0.8 }));
    nasal.position.set(0, -0.035, -0.145);
    nasal.rotation.x = Math.PI;
    head.add(nasal);

    for (const side of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), new THREE.MeshStandardMaterial({ color: 0x1a0808, roughness: 0.85 }));
      socket.position.set(side * 0.066, 0.03, -0.112);
      socket.scale.set(1.1, 1.25, 0.85);
      head.add(socket);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff7a4a, emissive: 0xff5522, emissiveIntensity: 2.6, roughness: 0.2 }));
      ember.position.set(side * 0.066, 0.03, -0.128);
      eyes.push(ember);
      head.add(ember);
    }

    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.12, 26, 1, true), cloth(0x241f2c));
    hood.position.y = 0.02;
    group.add(hood);
  }

  const shell = head.children.filter((child) => !eyes.includes(child as THREE.Mesh));
  return { group, body, lobes, head, shell, eyes, material, baseColor: new THREE.Color(spec.color) };
}

export function styleVillain(
  rig: VillainRig,
  state: 'house' | 'active' | 'dead',
  frightened: boolean,
  flash: boolean,
  frozen: boolean,
): void {
  const eyesOnly = state === 'dead';
  rig.body.visible = !eyesOnly;
  for (const lobe of rig.lobes) lobe.visible = !eyesOnly;
  for (const part of rig.shell) part.visible = !eyesOnly;

  if (eyesOnly) {
    rig.material.opacity = 0;
    return;
  }

  if (frozen) {
    rig.material.color.setHex(0x9fe4ff);
    rig.material.emissive.setHex(0x2f8fd8);
    rig.material.opacity = 0.9;
    return;
  }

  if (frightened) {
    rig.material.color.setHex(flash ? 0xf4f7ff : 0x2438c8);
    rig.material.emissive.setHex(flash ? 0x8890ff : 0x1a2ba8);
    rig.material.opacity = 0.84;
    return;
  }

  rig.material.color.copy(rig.baseColor);
  rig.material.emissive.copy(rig.baseColor).multiplyScalar(0.18);
  rig.material.opacity = 0.93;
}

export function poseVillain(rig: VillainRig, time: number, frozen: boolean): void {
  const rate = frozen ? 1.2 : 4.4;
  const wobble = Math.sin(time * rate);
  rig.body.scale.set(1 + wobble * 0.022, 1 - wobble * 0.03, 1 + wobble * 0.022);
  rig.lobes.forEach((lobe, i) => {
    const wave = Math.sin(time * rate + i * 1.1) * 0.04;
    lobe.position.y = -0.245 + wave;
    lobe.scale.set(1.1 + wave, 0.9 - wave, 1.1 + wave);
  });
  rig.head.rotation.z = Math.sin(time * (rate * 0.4)) * 0.06;
}

export type { HeroShape };
