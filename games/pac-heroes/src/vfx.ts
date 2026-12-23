import * as THREE from 'three';

interface Effect {
  objects: THREE.Object3D[];
  time: number;
  duration: number;
  update(dt: number, progress: number): void;
  dispose(): void;
}

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export class Vfx {
  private effects: Effect[] = [];
  private spawnCount = 0;

  constructor(private parent: THREE.Object3D) {}

  get active(): number {
    return this.effects.length;
  }

  get totalSpawned(): number {
    return this.spawnCount;
  }

  private glow(color: number, opacity: number): THREE.MeshBasicMaterial {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  private push(effect: Effect): void {
    this.effects.push(effect);
    this.spawnCount++;
    for (const object of effect.objects) this.parent.add(object);
  }

  ring(at: Point3, color: number, radius = 1.6, duration = 0.5): void {
    const group = new THREE.Group();
    group.position.set(at.x, at.y + 0.03, at.z);
    const flat = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), this.glow(color, 0.9));
    flat.rotation.x = -Math.PI / 2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 40, 1, true), this.glow(color, 0.35));
    wall.position.y = 0.25;
    group.add(flat, wall);

    this.push({
      objects: [group],
      time: 0,
      duration,
      update: (_dt, p) => {
        const scale = 0.2 + p * radius;
        group.scale.setScalar(scale);
        const fade = 1 - p;
        (flat.material as THREE.MeshBasicMaterial).opacity = 0.95 * fade;
        (wall.material as THREE.MeshBasicMaterial).opacity = 0.35 * fade;
      },
      dispose: () => {
        flat.geometry.dispose();
        wall.geometry.dispose();
        (flat.material as THREE.Material).dispose();
        (wall.material as THREE.Material).dispose();
      },
    });
  }

  burst(at: Point3, color: number, count = 16, speed = 2.6, duration = 0.55): void {
    const group = new THREE.Group();
    group.position.set(at.x, at.y, at.z);
    const shards: THREE.Mesh[] = [];
    const velocities: THREE.Vector3[] = [];
    const geo = new THREE.TetrahedronGeometry(0.055);

    for (let i = 0; i < count; i++) {
      const shard = new THREE.Mesh(geo, this.glow(color, 1));
      const angle = (i / count) * Math.PI * 2;
      const tilt = Math.random() * 0.9;
      velocities.push(
        new THREE.Vector3(Math.cos(angle) * speed, 1.4 + tilt * speed * 0.5, Math.sin(angle) * speed),
      );
      shards.push(shard);
      group.add(shard);
    }

    this.push({
      objects: [group],
      time: 0,
      duration,
      update: (dt, p) => {
        shards.forEach((shard, i) => {
          const v = velocities[i];
          shard.position.x += v.x * dt;
          shard.position.y += v.y * dt;
          shard.position.z += v.z * dt;
          v.y -= 9 * dt;
          shard.rotation.x += dt * 8;
          shard.rotation.y += dt * 6;
          const mat = shard.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 1 - p) * 1;
          shard.scale.setScalar(Math.max(0.2, 1 - p * 0.7));
        });
      },
      dispose: () => {
        geo.dispose();
        for (const shard of shards) (shard.material as THREE.Material).dispose();
      },
    });
  }

  pillar(at: Point3, color: number, height = 3.4, duration = 0.45): void {
    const material = this.glow(color, 0.85);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, height, 20, 1, true), material);
    mesh.position.set(at.x, at.y + height / 2 + 0.9, at.z);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, height, 12), this.glow(0xffffff, 0.8));
    core.position.copy(mesh.position);
    core.position.y -= height * 0.08;

    this.push({
      objects: [mesh, core],
      time: 0,
      duration,
      update: (_dt, p) => {
        const grow = Math.min(1, p * 3);
        mesh.scale.set(1 + p * 1.4, grow, 1 + p * 1.4);
        core.scale.set(1, grow, 1);
        material.opacity = 0.9 * (1 - p);
        (core.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - p);
      },
      dispose: () => {
        mesh.geometry.dispose();
        core.geometry.dispose();
        material.dispose();
        (core.material as THREE.Material).dispose();
      },
    });
  }

  beam(from: Point3, to: Point3, color: number, duration = 0.3): void {
    const start = new THREE.Vector3(from.x, from.y, from.z);
    const end = new THREE.Vector3(to.x, to.y, to.z);
    const distance = start.distanceTo(end);
    const material = this.glow(color, 1);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, distance, 10, 1, true), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());

    this.push({
      objects: [mesh],
      time: 0,
      duration,
      update: (_dt, p) => {
        const width = 1 + Math.sin(p * Math.PI) * 1.6;
        mesh.scale.set(width, 1, width);
        material.opacity = 1 - p;
      },
      dispose: () => {
        mesh.geometry.dispose();
        material.dispose();
      },
    });
  }

  frost(at: Point3, color = 0x9fe4ff, duration = 0.7): void {
    this.ring(at, color, 3.4, duration);
    const group = new THREE.Group();
    group.position.set(at.x, at.y, at.z);
    const shards: THREE.Mesh[] = [];
    const geo = new THREE.ConeGeometry(0.07, 0.42, 5);
    for (let i = 0; i < 12; i++) {
      const shard = new THREE.Mesh(geo, this.glow(color, 0.95));
      const angle = (i / 12) * Math.PI * 2;
      shard.position.set(Math.cos(angle) * 0.32, 0.18, Math.sin(angle) * 0.32);
      shard.rotation.z = Math.cos(angle) * 0.5;
      shard.rotation.x = Math.sin(angle) * 0.5;
      shards.push(shard);
      group.add(shard);
    }

    this.push({
      objects: [group],
      time: 0,
      duration,
      update: (_dt, p) => {
        const spread = 0.32 + p * 1.5;
        shards.forEach((shard, i) => {
          const angle = (i / 12) * Math.PI * 2;
          shard.position.x = Math.cos(angle) * spread;
          shard.position.z = Math.sin(angle) * spread;
          shard.position.y = 0.18 + Math.sin(p * Math.PI) * 0.4;
          (shard.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - p);
        });
      },
      dispose: () => {
        geo.dispose();
        for (const shard of shards) (shard.material as THREE.Material).dispose();
      },
    });
  }

  update(dt: number): void {
    const alive: Effect[] = [];
    for (const effect of this.effects) {
      effect.time += dt;
      const progress = Math.min(1, effect.time / effect.duration);
      effect.update(dt, progress);
      if (effect.time >= effect.duration) {
        for (const object of effect.objects) this.parent.remove(object);
        effect.dispose();
      } else {
        alive.push(effect);
      }
    }
    this.effects = alive;
  }

  clear(): void {
    for (const effect of this.effects) {
      for (const object of effect.objects) this.parent.remove(object);
      effect.dispose();
    }
    this.effects = [];
  }
}
