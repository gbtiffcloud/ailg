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

// A dent is a shadow, not a void: it keeps the surface's own hue, darkened just
// enough to read as a crease and never brightened to white or crushed to black.
function dentMaterial(base: number): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(base).multiplyScalar(0.62);
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: color.clone().multiplyScalar(0.22),
    metalness: 0.2,
    roughness: 0.78,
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
  shoulder.position.set(side * 0.182 * scale, 0.17 * scale, 0);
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
  hip.position.set(side * 0.086 * scale, 0, 0);
  parent.add(hip);

  const thigh = limb(0.054 * scale, 0.145 * scale, mats.thigh);
  thigh.position.y = -0.09 * scale;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.195 * scale;
  hip.add(knee);

  const shin = limb(0.046 * scale, 0.13 * scale, mats.thigh);
  shin.position.y = -0.075 * scale;
  knee.add(shin);

  const boot = plate(0.1 * scale, 0.055 * scale, 0.17 * scale, mats.accent);
  boot.position.set(0, -0.16 * scale, -0.03 * scale);
  knee.add(boot);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.05 * scale, 0.045 * scale, 14), mats.accent);
  cuff.position.y = -0.125 * scale;
  knee.add(cuff);

  return { hip, knee };
}

export function buildHero(spec: HeroSpec): HeroRig {
  const scale = spec.bodyScale;
  const group = new THREE.Group();

  const suit = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    emissive: new THREE.Color(spec.color).multiplyScalar(0.55),
    emissiveIntensity: 1,
    metalness: 0.55,
    roughness: 0.32,
    clearcoat: 0.5,
    clearcoatRoughness: 0.22,
    reflectivity: 1,
  });
  const accent = new THREE.MeshPhysicalMaterial({
    color: spec.accent,
    emissive: new THREE.Color(spec.accent).multiplyScalar(0.8),
    emissiveIntensity: 1,
    metalness: 0.85,
    roughness: 0.2,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
    reflectivity: 1,
  });
  const dark = armour(0x1a2233, 0.6, 0.45, 0.2);
  const skin = skinTone(spec.shape === 'brute' ? 0x76ad5c : 0xd0a07a);
  const hair = cloth(0x2a1f18);
  // Trousers keep the hero's own hue so his legs stay visible against the dark
  // corridor floor instead of dissolving into it.
  const trouser = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color).multiplyScalar(0.42),
    emissive: new THREE.Color(spec.color).multiplyScalar(0.26),
    emissiveIntensity: 1,
    metalness: 0.3,
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.5,
  });
  const mats = { suit, accent, dark, thigh: spec.shape === 'brute' ? skin : trouser };

  const body = new THREE.Group();
  body.position.y = 0.4 * scale;
  group.add(body);

  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.108 * scale, 0.095 * scale, 0.085 * scale, 24), dark);
  hips.position.y = 0.0;
  body.add(hips);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * scale, 0.115 * scale, 10, 28), spec.shape === 'brute' ? skin : suit);
  torso.name = 'torso';
  torso.position.y = 0.115 * scale;
  torso.scale.set(1.22, 1, 0.9);
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.118 * scale, 0.1 * scale, 0.075 * scale, 28), spec.shape === 'brute' ? skin : accent);
  chest.position.y = 0.155 * scale;
  chest.scale.set(1.26, 1, 0.92);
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
  head.position.y = 0.238 * scale;
  head.scale.setScalar(1.06);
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

  if (spec.shape === 'bucket') {
    const tape = cloth(0xc2bda9);

    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.115 * scale, 0.19 * scale, 24, 1, true), suit);
    bucket.name = 'bucket';
    bucket.position.y = 0.02 * scale;
    head.add(bucket);

    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.1 * scale, 24), suit);
    cap.rotation.x = -Math.PI / 2;
    cap.position.y = 0.115 * scale;
    head.add(cap);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.113 * scale, 0.008 * scale, 8, 26), accent);
    rim.name = 'bucketRim';
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.072 * scale;
    head.add(rim);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1 * scale, 0.006 * scale, 6, 26, Math.PI), accent);
    handle.name = 'bucketHandle';
    handle.position.set(0.014 * scale, 0.112 * scale, 0);
    handle.rotation.z = 0.44;
    head.add(handle);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * scale, 0.005 * scale, 0.13 * scale, 8), dark);
    antenna.name = 'antenna';
    antenna.position.set(0.062 * scale, 0.175 * scale, 0.008 * scale);
    antenna.rotation.z = -0.6;
    head.add(antenna);

    const antennaKnob = new THREE.Mesh(new THREE.SphereGeometry(0.015 * scale, 12, 10), accent);
    antennaKnob.name = 'antennaKnob';
    antennaKnob.position.set(0.098 * scale, 0.23 * scale, 0.008 * scale);
    head.add(antennaKnob);

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0075 * scale, 8, 6), accent);
      rivet.name = 'rivet';
      rivet.position.set(Math.cos(angle) * 0.113 * scale, -0.03 * scale, Math.sin(angle) * 0.113 * scale);
      head.add(rivet);
    }

    for (const side of [-1, 1]) {
      const goggle = new THREE.Mesh(new THREE.TorusGeometry(0.033 * scale, 0.007 * scale, 8, 20), tape);
      goggle.name = 'goggle';
      goggle.position.set(side * 0.036 * scale, 0.012 * scale, -0.081 * scale);
      head.add(goggle);
    }

    const dent = new THREE.Mesh(new THREE.SphereGeometry(0.038 * scale, 12, 10), dentMaterial(spec.color));
    dent.name = 'dent';
    dent.position.set(-0.052 * scale, 0.05 * scale, -0.088 * scale);
    dent.scale.set(1, 0.62, 0.32);
    head.add(dent);

    for (const angle of [0.55, -0.6]) {
      const strip = plate(0.032 * scale, 0.12 * scale, 0.004 * scale, tape);
      strip.name = 'tape';
      strip.position.set(0, 0.13 * scale, -0.093 * scale);
      strip.rotation.z = angle;
      body.add(strip);
    }

    const bulbCage = new THREE.Mesh(new THREE.TorusGeometry(0.032 * scale, 0.006 * scale, 6, 18), dark);
    bulbCage.name = 'bulbCage';
    bulbCage.position.set(0, 0.152 * scale, -0.09 * scale);
    body.add(bulbCage);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026 * scale, 16, 12), glowMaterial(0xffcf72));
    bulb.name = 'bulb';
    bulb.position.set(0, 0.152 * scale, -0.092 * scale);
    body.add(bulb);
  } else if (spec.shape === 'lid') {
    const bowl = 0.114 * scale;
    const browLift = 0.052 * scale;
    const colander = new THREE.Mesh(new THREE.SphereGeometry(bowl, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), accent);
    colander.name = 'colander';
    colander.scale.set(1, 0.82, 1);
    colander.position.y = browLift;
    head.add(colander);

    const colanderRim = new THREE.Mesh(new THREE.TorusGeometry(bowl, 0.008 * scale, 8, 32), accent);
    colanderRim.name = 'colanderRim';
    colanderRim.rotation.x = Math.PI / 2;
    colanderRim.position.y = browLift;
    head.add(colanderRim);

    for (let i = 0; i < 10; i++) {
      const inner = i < 4;
      const angle = (inner ? i / 4 : (i - 4) / 6) * Math.PI * 2;
      const cone = (inner ? 0.42 : 0.78) * Math.PI * 0.5;
      const normal = new THREE.Vector3(Math.cos(angle) * Math.sin(cone), Math.cos(cone), Math.sin(angle) * Math.sin(cone));
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.011 * scale, 10), dark);
      hole.name = 'hole';
      hole.position.set(normal.x * bowl, normal.y * bowl * 0.82 + browLift, normal.z * bowl);
      hole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      head.add(hole);
    }

    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028 * scale, 0.006 * scale, 6, 16, Math.PI), accent);
      handle.name = 'handle';
      handle.position.set(side * (0.114 * scale), (0.052 + 0.002) * scale, 0);
      handle.rotation.y = Math.PI / 2;
      handle.rotation.z = side * 1.35;
      head.add(handle);
    }

    const lid = new THREE.Group();
    lid.position.set(0, 0.135 * scale, 0.1 * scale);
    lid.rotation.x = -0.12;
    body.add(lid);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.129 * scale, 0.129 * scale, 0.012 * scale, 40), accent);
    disc.name = 'lid';
    disc.rotation.x = Math.PI / 2;
    lid.add(disc);

    const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.127 * scale, 0.007 * scale, 6, 40), dark);
    lidRim.name = 'lidRim';
    lidRim.position.z = -0.004 * scale;
    lid.add(lidRim);

    const star = new THREE.Mesh(
      new THREE.CircleGeometry(0.048 * scale, 5),
      new THREE.MeshStandardMaterial({ color: 0xd0452f, roughness: 0.68, metalness: 0.06 }),
    );
    star.name = 'star';
    star.position.set(0.014 * scale, -0.012 * scale, 0.012 * scale);
    star.rotation.set(0, 0, 0.24);
    lid.add(star);

    const dent = new THREE.Mesh(new THREE.SphereGeometry(0.038 * scale, 12, 10), dentMaterial(spec.accent));
    dent.name = 'dent';
    dent.position.set(-0.058 * scale, 0.048 * scale, -0.004 * scale);
    dent.scale.set(1, 0.86, 0.18);
    lid.add(dent);
  } else if (spec.shape === 'mallet') {
    const glove = cloth(0xf0e39a);

    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.105 * scale, 32, 24, 0, Math.PI * 2, 0, 1.3), accent);
    helm.name = 'helm';
    helm.scale.set(1, 1.1, 1);
    head.add(helm);

    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.142 * scale, 0.012 * scale, 0.004);
      wing.rotation.z = side * 0.5;
      head.add(wing);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.04 * scale, 14, 12), glove);
      palm.name = 'wing';
      palm.scale.set(1, 1.05, 0.5);
      palm.position.set(side * 0.008 * scale, 0.036 * scale, 0);
      wing.add(palm);

      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095 * scale, 0.05 * scale, 4, 8), glove);
        finger.name = 'finger';
        finger.position.set((f - 1.5) * 0.021 * scale, 0.082 * scale, 0);
        finger.rotation.z = (f - 1.5) * 0.3;
        wing.add(finger);
      }
    }

    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.062 * scale, 24, 16, 0, Math.PI * 2, 1.35, 0.9),
      cloth(0xc08a44),
    );
    beard.name = 'beard';
    beard.position.set(0, -0.045 * scale, -0.045 * scale);
    beard.scale.set(1, 0.85, 0.8);
    head.add(beard);

    const towel = cloth(0xe8eef6);
    const stripe = cloth(0x8fa9c4);
    cape = new THREE.Group();
    cape.name = 'cape';
    cape.position.set(0, 0.19 * scale, 0.07 * scale);
    body.add(cape);

    for (let i = 0; i < 2; i++) {
      const width = (0.23 - i * 0.02) * scale;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(width, 0.17 * scale, 0.01 * scale), towel);
      panel.name = 'towel';
      panel.position.set(0, -i * 0.16 * scale, i * 0.01 * scale);
      panel.rotation.x = 0.06 + i * 0.03;
      cape.add(panel);

      for (let s = 0; s < 3; s++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(width, 0.018 * scale, 0.004 * scale), stripe);
        band.name = 'band';
        band.position.set(0, (-0.045 - s * 0.05) * scale, -0.007 * scale);
        cape.add(band);
      }
    }
  } else {
    const tulle = cloth(spec.accent);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.101 * scale, 28, 20, 0, Math.PI * 2, 0, 0.95), hair);
    hairCap.name = 'hair';
    hairCap.scale.set(1, 1.15, 1);
    head.add(hairCap);

    for (const side of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.028 * scale, 0.07 * scale, 8), hair);
      tuft.name = 'tuft';
      tuft.position.set(side * 0.055 * scale, 0.1 * scale, 0.015 * scale);
      tuft.rotation.z = side * 0.55;
      head.add(tuft);
    }

    const bowlerBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * scale, 0.052 * scale, 0.007 * scale, 22), cloth(0x23272f));
    bowlerBrim.name = 'bowler';
    bowlerBrim.position.set(0, 0.112 * scale, 0);
    bowlerBrim.rotation.z = 0.14;
    head.add(bowlerBrim);

    const bowlerCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * scale, 0.04 * scale, 0.045 * scale, 20), cloth(0x23272f));
    bowlerCrown.position.set(0, 0.136 * scale, 0);
    bowlerCrown.rotation.z = 0.14;
    head.add(bowlerCrown);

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

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.112 * scale, 0.185 * scale, 0.095 * scale, 26, 1, true), tulle);
    skirt.name = 'tutu';
    skirt.position.y = -0.008 * scale;
    body.add(skirt);

    for (let i = 0; i < 3; i++) {
      const frill = new THREE.Mesh(new THREE.TorusGeometry((0.128 + i * 0.032) * scale, 0.012 * scale, 6, 26), tulle);
      frill.name = 'frill';
      frill.rotation.x = Math.PI / 2;
      frill.position.y = (0.014 - i * 0.03) * scale;
      body.add(frill);
    }
  }

  const shoulderDefL = armChain(body, -1, { suit: spec.shape === 'brute' ? skin : suit, accent, dark }, scale, spec.shape === 'bucket' ? accent : null);
  const shoulderDefR = armChain(body, 1, { suit: spec.shape === 'brute' ? skin : suit, accent, dark }, scale, spec.shape === 'bucket' ? accent : null);
  const hipDefL = legChain(body, -1, mats, scale);
  const hipDefR = legChain(body, 1, mats, scale);

  if (spec.shape === 'bucket') {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.082 * scale, 20, 14), accent);
    pauldron.name = 'pauldron';
    pauldron.scale.set(1.12, 0.66, 1.02);
    pauldron.position.set(-0.016 * scale, 0.03 * scale, 0);
    shoulderDefL.shoulder.add(pauldron);

    const kneePad = plate(0.082 * scale, 0.062 * scale, 0.055 * scale, accent);
    kneePad.name = 'kneePad';
    kneePad.position.set(0, -0.142 * scale, -0.058 * scale);
    hipDefR.knee.add(kneePad);

    const patch = plate(0.05 * scale, 0.05 * scale, 0.016 * scale, armour(0x8a6a3f, 0.7, 0.5, 0.2));
    patch.name = 'patch';
    patch.position.set(0.074 * scale, 0.088 * scale, -0.076 * scale);
    patch.rotation.z = 0.3;
    body.add(patch);
  }

  if (spec.shape === 'mallet') {
    const grip = new THREE.Group();
    grip.position.set(0, -0.15 * scale, -0.02);
    grip.rotation.x = -1.35;
    shoulderDefR.elbow.add(grip);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * scale, 0.015 * scale, 0.3 * scale, 12), cloth(0x9c7a4a));
    handle.name = 'malletHandle';
    handle.position.y = -0.11 * scale;
    grip.add(handle);

    for (let i = 0; i < 3; i++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.017 * scale, 0.004, 6, 14), cloth(0x4a3320));
      wrap.name = 'grip';
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = (-0.02 + i * 0.03) * scale;
      grip.add(wrap);
    }

    const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.18 * scale, 20), cloth(0x8a5a2b));
    mallet.name = 'mallet';
    mallet.rotation.z = Math.PI / 2;
    mallet.position.y = -0.27 * scale;
    grip.add(mallet);

    for (const side of [-1, 1]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.05 * scale, 0.006 * scale, 6, 20), cloth(0x5c3a1c));
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(side * 0.09 * scale, -0.27 * scale, 0);
      grip.add(hoop);
    }
  }

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.16 * scale, 0.005, 5, 40),
    new THREE.MeshStandardMaterial({
      color: spec.accent,
      emissive: new THREE.Color(spec.accent),
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.28,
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
    baseBodyY: 0.4 * scale,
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
  new THREE.Vector2(0.004, -0.3),
  new THREE.Vector2(0.215, -0.31),
  new THREE.Vector2(0.275, -0.22),
  new THREE.Vector2(0.292, 0.0),
  new THREE.Vector2(0.285, 0.16),
  new THREE.Vector2(0.24, 0.3),
  new THREE.Vector2(0.15, 0.39),
  new THREE.Vector2(0.005, 0.42),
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
    opacity: 0.97,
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

  const arms: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.255, 0.02, 0.02);
    shoulder.rotation.z = side * 0.42;
    group.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 6, 12), material);
    upper.position.y = -0.09;
    shoulder.add(upper);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), material);
    hand.position.y = -0.19;
    hand.scale.set(1, 0.9, 1.1);
    shoulder.add(hand);

    arms.push(shoulder);
  }

  const head = new THREE.Group();
  head.position.y = 0.17;
  head.scale.setScalar(0.92);
  group.add(head);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x080a12, roughness: 0.2 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x080b14, roughness: 0.8 });
  const eyes: THREE.Mesh[] = [];

  const addEye = (side: number, y: number, z: number, scaleX: number, mat: THREE.Material = eyeWhite): void => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 16), socketMat);
    socket.position.set(side * 0.088, y, z + 0.022);
    socket.scale.set(scaleX * 1.15, 1.3, 0.7);
    head.add(socket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 16), mat);
    eye.position.set(side * 0.088, y, z);
    eye.scale.set(scaleX, 1.15, 0.62);
    eyes.push(eye);
    head.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 12), pupilMat);
    pupil.position.set(side * 0.092, y, z - 0.03);
    head.add(pupil);
  };

  const wire = armour(0xb8c2cf, 0.95, 0.3, 0.35);
  const tin = armour(0xb9c3d2, 0.9, 0.34, 0.3);
  const brass = armour(0xd8b44a, 0.95, 0.22, 0.7);
  const card = cloth(0xe4dcc0);
  const bone = new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.5 });
  const emberRed = new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0xff3a1c, emissiveIntensity: 2.6, roughness: 0.2 });
  const props: THREE.Object3D[] = [];

  if (spec.id === 'bamboozle') {
    for (const side of [-1, 1]) {
      const antler = new THREE.Group();
      antler.position.set(side * 0.17, 0.18, 0);
      antler.rotation.z = side * -0.3;
      antler.rotation.y = side * 0.32;
      head.add(antler);

      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.007, 6, 20, Math.PI * 1.35), wire);
      loop.name = 'antler';
      loop.position.y = 0.055;
      antler.add(loop);

      const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8), wire);
      hook.name = 'hook';
      hook.position.set(side * 0.046, 0.116, 0);
      hook.rotation.z = side * 1.1;
      antler.add(hook);
    }

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.152, 0.07, 14, 1, true), card);
    crown.name = 'crown';
    crown.position.y = 0.275;
    crown.rotation.z = 0.1;
    head.add(crown);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.055, 4), card);
      point.name = 'crownPoint';
      point.position.set(Math.cos(angle) * 0.13, 0.335, Math.sin(angle) * 0.13);
      point.rotation.z = -0.1;
      head.add(point);
    }

    addEye(-1, 0.02, -0.29, 1);
    addEye(1, 0.02, -0.29, 1);

    const grin = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 18, Math.PI), socketMat);
    grin.name = 'grin';
    grin.rotation.x = Math.PI;
    grin.position.set(0, -0.11, -0.31);
    head.add(grin);

    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 8, 30), card);
    ruff.name = 'ruff';
    ruff.rotation.x = Math.PI / 2;
    ruff.position.y = 0.135;
    group.add(ruff);
    props.push(ruff);
  } else if (spec.id === 'tinpot') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.32, 24), tin);
    can.name = 'tinHead';
    can.position.set(0, 0.03, -0.09);
    head.add(can);

    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.211 - i * 0.007, 0.011, 6, 26), wire);
      rib.name = 'rib';
      rib.rotation.x = Math.PI / 2;
      rib.position.set(0, -0.09 + i * 0.1, -0.09);
      head.add(rib);
    }

    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.005, 5, 12), brass);
      coil.name = 'spring';
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0.13, 0.21 + i * 0.022, -0.06);
      head.add(coil);
    }

    addEye(-1, 0.04, -0.31, 1.1, emberRed);
    addEye(1, 0.04, -0.31, 0.85, brass);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.04), socketMat);
    mouth.name = 'mouth';
    mouth.position.set(0, -0.11, -0.3);
    head.add(mouth);

    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.03), tin);
      tooth.name = 'tooth';
      tooth.position.set((i - 1.5) * 0.045, -0.11, -0.315);
      head.add(tooth);
    }

    const windKey = new THREE.Group();
    windKey.name = 'windKey';
    windKey.position.set(0, 0.06, 0.26);
    group.add(windKey);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), brass);
    shaft.rotation.x = Math.PI / 2;
    windKey.add(shaft);

    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 18, Math.PI), brass);
      blade.name = 'keyBlade';
      blade.rotation.x = Math.PI / 2;
      blade.rotation.z = side > 0 ? 0 : Math.PI;
      windKey.add(blade);
    }
    props.push(windKey);
  } else if (spec.id === 'grape') {
    const skinMat = skinTone(0x9a6fc4);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24, 0, Math.PI * 2, 0, 1.05), skinMat);
    face.scale.set(0.95, 1.0, 0.6);
    face.position.set(0, 0.02, -0.13);
    head.add(face);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), skinMat);
    chin.name = 'chin';
    chin.scale.set(1.15, 0.52, 0.72);
    chin.position.set(0, -0.196, -0.262);
    chin.rotation.x = 0.24;
    head.add(chin);

    for (let i = 0; i < 3; i++) {
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.17 - i * 0.035, 0.014, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x6f4a96, roughness: 0.7 }),
      );
      ridge.name = 'ridge';
      ridge.position.set(0, -0.15 - i * 0.032, -0.325 + i * 0.012);
      head.add(ridge);
    }

    addEye(-1, 0.05, -0.3, 1);
    addEye(1, 0.05, -0.3, 1);

    const mitt = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x4f8a3d, roughness: 0.82, metalness: 0.05, sheen: 0.5, sheenColor: new THREE.Color(0x9ed08a) }),
    );
    mitt.name = 'mitt';
    mitt.scale.set(1.15, 1.1, 1.05);
    mitt.position.y = -0.19;
    arms[0].add(mitt);
  } else {
    const skinMat = skinTone(0xb5342e);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24, 0, Math.PI * 2, 0, 1.05), skinMat);
    face.scale.set(0.95, 1.0, 0.6);
    face.position.set(0, 0.02, -0.13);
    head.add(face);

    addEye(-1, 0.05, -0.3, 1.12, socketMat);
    addEye(1, 0.05, -0.3, 1.12, socketMat);

    const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.05, 6), socketMat);
    nasal.name = 'nasal';
    nasal.position.set(0, -0.03, -0.315);
    nasal.rotation.x = Math.PI;
    head.add(nasal);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), bone);
    jaw.name = 'jaw';
    jaw.position.set(0, -0.145, -0.315);
    head.add(jaw);

    for (let i = 0; i < 4; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036 + (i % 2) * 0.016, 0.03), bone);
      tooth.name = 'tooth';
      tooth.position.set((i - 1.5) * 0.045, -0.108, -0.322);
      tooth.rotation.z = (i - 1.5) * 0.12;
      head.add(tooth);
    }

    const nightcap = new THREE.Group();
    nightcap.name = 'nightcap';
    nightcap.position.set(0, 0.215, -0.05);
    head.add(nightcap);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 18, 1, true), cloth(0x2f3f7a));
    cone.position.y = 0.11;
    cone.rotation.z = 0.34;
    nightcap.add(cone);

    const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), cloth(0xf2f2f2));
    pompom.name = 'pompom';
    pompom.position.set(-0.104, 0.262, 0);
    nightcap.add(pompom);
  }

  const shell = [...head.children.filter((child) => !eyes.includes(child as THREE.Mesh)), ...arms, ...props];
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
    rig.material.opacity = 0.9;
    return;
  }

  rig.material.color.copy(rig.baseColor);
  rig.material.emissive.copy(rig.baseColor).multiplyScalar(0.18);
  rig.material.opacity = 0.97;
}

export function faceCamera(rig: VillainRig, cameraPosition: { x: number; z: number }, weight = 1): void {
  const gx = rig.group.position.x;
  const gz = rig.group.position.z;
  const angle = Math.atan2(-(cameraPosition.x - gx), -(cameraPosition.z - gz));
  const local = angle - rig.group.rotation.y;
  let diff = ((local - rig.head.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  rig.head.rotation.y += diff * weight;
  rig.head.rotation.y = Math.atan2(Math.sin(rig.head.rotation.y), Math.cos(rig.head.rotation.y));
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
