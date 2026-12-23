import * as THREE from 'three';
import { HeroRig } from './characters';
import { PowerKind } from './level';

export type HeroAnim = 'idle' | 'walk' | 'eat' | 'cast' | 'death' | 'spawn';

export interface Pose {
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  shoulderL: number;
  shoulderR: number;
  shoulderLz: number;
  shoulderRz: number;
  elbowL: number;
  elbowR: number;
  bodyY: number;
  bodyPitch: number;
  bodyRoll: number;
  bodySpin: number;
  headX: number;
  headY: number;
  capeX: number;
}

const CAST_TIME = 0.62;
const DEATH_TIME = 1.3;
const SPAWN_TIME = 0.5;

export function castDuration(): number {
  return CAST_TIME;
}

export function deathDuration(): number {
  return DEATH_TIME;
}

export function spawnDuration(): number {
  return SPAWN_TIME;
}

function blank(rig: HeroRig): Pose {
  return {
    hipL: 0,
    hipR: 0,
    kneeL: 0,
    kneeR: 0,
    shoulderL: 0,
    shoulderR: 0,
    shoulderLz: 0,
    shoulderRz: 0,
    elbowL: -0.2,
    elbowR: -0.2,
    bodyY: rig.baseBodyY,
    bodyPitch: 0,
    bodyRoll: 0,
    bodySpin: 0,
    headX: 0,
    headY: 0,
    capeX: 0,
  };
}

const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);
const easeIn = (t: number): number => t * t;

function idle(rig: HeroRig, t: number): Pose {
  const p = blank(rig);
  const breath = Math.sin(t * 2.1);
  p.bodyY += breath * 0.006;
  p.bodyPitch = breath * 0.02;
  p.shoulderLz = 0.16 + breath * 0.02;
  p.shoulderRz = -0.16 - breath * 0.02;
  p.elbowL = -0.24;
  p.elbowR = -0.24;
  p.headY = Math.sin(t * 1.3) * 0.14;
  p.headX = breath * 0.02;
  p.capeX = 0.06 + breath * 0.03;
  return p;
}

function walk(rig: HeroRig, t: number): Pose {
  const p = blank(rig);
  const stride = Math.sin(t * 13);
  const lift = Math.abs(Math.sin(t * 13));

  p.hipL = stride * 0.95;
  p.hipR = -stride * 0.95;
  p.kneeL = Math.max(0, -stride) * 1.15;
  p.kneeR = Math.max(0, stride) * 1.15;

  p.shoulderL = -stride * 0.95;
  p.shoulderR = stride * 0.95;
  p.shoulderLz = 0.14;
  p.shoulderRz = -0.14;
  p.elbowL = -0.45 - Math.max(0, stride) * 0.5;
  p.elbowR = -0.45 - Math.max(0, -stride) * 0.5;

  p.bodyY += lift * 0.022;
  p.bodyPitch = 0.12;
  p.bodyRoll = -stride * 0.07;
  p.headX = -0.06 + stride * 0.03;
  p.headY = stride * 0.05;
  p.capeX = 0.26 + Math.sin(t * 5.5) * 0.08;
  return p;
}

function eat(rig: HeroRig, t: number): Pose {
  const p = walk(rig, t);
  const chomp = Math.abs(Math.sin(t * 16));
  p.bodyPitch += chomp * 0.22;
  p.headX += chomp * 0.3;
  p.bodyY -= chomp * 0.012;
  return p;
}

function cast(rig: HeroRig, t: number, power: PowerKind): Pose {
  const p = blank(rig);
  const phase = Math.min(1, t / CAST_TIME);

  if (power === 'repulsor') {
    const wind = Math.min(1, phase / 0.3);
    const strike = phase > 0.3 ? Math.min(1, (phase - 0.3) / 0.22) : 0;
    p.shoulderL = -0.4 - wind * 0.5 + strike * 1.9;
    p.shoulderR = -0.4 - wind * 0.5 + strike * 1.9;
    p.shoulderLz = 0.5 - strike * 0.42;
    p.shoulderRz = -0.5 + strike * 0.42;
    p.elbowL = -1.1 + strike * 1.0;
    p.elbowR = -1.1 + strike * 1.0;
    p.bodyPitch = -0.12 * wind + strike * 0.2;
    p.bodyY += strike * 0.05;
  } else if (power === 'shield') {
    const wind = Math.min(1, phase / 0.28);
    const sweep = phase > 0.28 ? Math.min(1, (phase - 0.28) / 0.3) : 0;
    p.shoulderR = -0.3 - wind * 1.5 + sweep * 1.2;
    p.shoulderRz = -0.4 - sweep * 1.7;
    p.shoulderL = -0.2 + sweep * 0.5;
    p.shoulderLz = 0.5;
    p.elbowR = -0.9 + sweep * 0.7;
    p.bodyRoll = wind * -0.24 + sweep * 0.5;
    p.bodySpin = sweep * 0.5;
    p.headY = -sweep * 0.3;
  } else if (power === 'thunder') {
    const raise = Math.min(1, phase / 0.4);
    const slam = phase > 0.4 ? Math.min(1, (phase - 0.4) / 0.2) : 0;
    p.shoulderR = -2.5 * raise + slam * 3.1;
    p.shoulderL = -1.1 * raise + slam * 1.3;
    p.shoulderRz = -0.3;
    p.shoulderLz = 0.3;
    p.elbowR = -0.5 + raise * 0.3;
    p.bodyY += raise * 0.05 - slam * 0.06;
    p.bodyPitch = -0.16 * raise + slam * 0.3;
    p.headX = -raise * 0.18;
    p.capeX = 0.1 + raise * 0.35;
  } else {
    const crouch = Math.min(1, phase / 0.34);
    const pound = phase > 0.34 ? Math.min(1, (phase - 0.34) / 0.24) : 0;
    p.kneeL = crouch * 0.9 - pound * 0.7;
    p.kneeR = crouch * 0.9 - pound * 0.7;
    p.hipL = -crouch * 0.5 + pound * 0.4;
    p.hipR = -crouch * 0.5 + pound * 0.4;
    p.bodyY -= crouch * 0.08 - pound * 0.1;
    p.bodyPitch = crouch * 0.2 - pound * 0.3;
    p.shoulderL = -crouch * 0.4 + pound * 2.2;
    p.shoulderR = -crouch * 0.4 + pound * 2.2;
    p.shoulderLz = 0.3 + pound * 0.7;
    p.shoulderRz = -0.3 - pound * 0.7;
    p.elbowL = -0.8 + pound * 0.5;
    p.elbowR = -0.8 + pound * 0.5;
  }

  const settle = phase > 0.8 ? (phase - 0.8) / 0.2 : 0;
  if (settle > 0) {
    const resting = blank(rig);
    for (const key of Object.keys(p) as (keyof Pose)[]) {
      p[key] = p[key] + (resting[key] - p[key]) * settle;
    }
  }
  return p;
}

function death(rig: HeroRig, t: number): Pose {
  const p = blank(rig);
  const phase = Math.min(1, t / DEATH_TIME);
  p.bodySpin = easeOut(phase) * Math.PI * 2.2;
  p.bodyPitch = -easeIn(phase) * 1.2;
  p.bodyY -= easeIn(phase) * 0.28;
  p.shoulderL = -2.2 * easeOut(phase);
  p.shoulderR = -2.2 * easeOut(phase);
  p.shoulderLz = 0.7;
  p.shoulderRz = -0.7;
  p.kneeL = 0.7 * phase;
  p.kneeR = 0.7 * phase;
  p.headX = -0.3 * phase;
  return p;
}

function spawn(rig: HeroRig, t: number): Pose {
  const p = blank(rig);
  const phase = Math.min(1, t / SPAWN_TIME);
  p.bodyY -= (1 - easeOut(phase)) * 0.3;
  p.bodyPitch = (1 - easeOut(phase)) * 0.4;
  p.shoulderL = -0.8 * (1 - phase);
  p.shoulderR = -0.8 * (1 - phase);
  p.headX = (1 - phase) * 0.2;
  return p;
}

function poseFor(rig: HeroRig, anim: HeroAnim, t: number, power: PowerKind): Pose {
  switch (anim) {
    case 'walk':
      return walk(rig, t);
    case 'eat':
      return eat(rig, t);
    case 'cast':
      return cast(rig, t, power);
    case 'death':
      return death(rig, t);
    case 'spawn':
      return spawn(rig, t);
    default:
      return idle(rig, t);
  }
}

export function applyPose(rig: HeroRig, pose: Pose): void {
  rig.hipL.rotation.x = pose.hipL;
  rig.hipR.rotation.x = pose.hipR;
  rig.kneeL.rotation.x = pose.kneeL;
  rig.kneeR.rotation.x = pose.kneeR;

  rig.shoulderL.rotation.x = pose.shoulderL;
  rig.shoulderR.rotation.x = pose.shoulderR;
  rig.shoulderL.rotation.z = pose.shoulderLz;
  rig.shoulderR.rotation.z = pose.shoulderRz;
  rig.elbowL.rotation.x = pose.elbowL;
  rig.elbowR.rotation.x = pose.elbowR;

  rig.body.position.y = pose.bodyY;
  rig.body.rotation.x = pose.bodyPitch;
  rig.body.rotation.z = pose.bodyRoll;
  rig.body.rotation.y = pose.bodySpin;

  rig.head.rotation.x = pose.headX;
  rig.head.rotation.y = pose.headY;
  if (rig.cape) rig.cape.rotation.x = pose.capeX;
}

export function animateHero(
  rig: HeroRig,
  anim: HeroAnim,
  t: number,
  dt: number,
  power: PowerKind,
): void {
  const target = poseFor(rig, anim, t, power);
  const stored = rig.group.userData.pose as Pose | undefined;

  if (!stored) {
    rig.group.userData.pose = target;
    applyPose(rig, target);
    return;
  }

  const blend = 1 - Math.exp(-22 * Math.max(0.0001, dt));
  for (const key of Object.keys(target) as (keyof Pose)[]) {
    stored[key] += (target[key] - stored[key]) * blend;
  }
  applyPose(rig, stored);
}

export function resetHeroAnim(rig: HeroRig): void {
  rig.group.userData.pose = undefined;
  rig.body.rotation.set(0, 0, 0);
}

export function heroClipFinished(anim: HeroAnim, t: number): boolean {
  if (anim === 'cast') return t >= CAST_TIME;
  if (anim === 'death') return t >= DEATH_TIME;
  if (anim === 'spawn') return t >= SPAWN_TIME;
  if (anim === 'eat') return t >= 0.22;
  return false;
}

export function heroAnimFor(moving: boolean): HeroAnim {
  return moving ? 'walk' : 'idle';
}

export const ANIM_TIMES = { CAST_TIME, DEATH_TIME, SPAWN_TIME };
export type { THREE };
