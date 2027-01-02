import * as T from 'three';
import { districts } from '@/core/garden/valley';
import { mulberry32 } from '@/util/rng';

// 三处远景共用一批纸屑，随区域分别表现雪花、火星和星晶反光。
export class Scenery {
  private wheel: T.Object3D;
  private rotor: T.Object3D;
  private boat: T.Object3D;
  private mooring: T.Vector3;
  private departure = -Infinity;
  private flecks: T.InstancedMesh;
  private seeds: { x: number; z: number; phase: number; speed: number }[] = [];
  private transform = new T.Object3D();
  readonly time = { value: 0 };

  constructor(landscape: T.Group, fleck: T.BufferGeometry) {
    this.flecks = new T.InstancedMesh(fleck, new T.MeshBasicMaterial(), 144);
    this.wheel = landscape.getObjectByName('Wheel')!;
    this.rotor = landscape.getObjectByName('Rotor')!;
    this.boat = landscape.getObjectByName('Boat')!;
    this.mooring = this.boat.position.clone();
    const random = mulberry32(7045);
    const colors = [0xffffff, 0xffb135, 0xfff0bd];
    for (let i = 0; i < this.flecks.count; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * [6, 1.28, 5.2][i % 3];
      this.seeds.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius * 0.76, phase: random(), speed: 0.14 + random() * 0.21 });
      this.flecks.setColorAt(i, new T.Color(colors[i % 3]));
    }
    this.flecks.frustumCulled = false;
    this.flecks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    landscape.add(this.flecks);
  }

  sail() { this.departure = performance.now(); }

  animate(now: number, reduced: boolean) {
    this.flecks.visible = !reduced;
    if (reduced) return;
    const t = now / 1000;
    this.time.value = t;
    this.rotor.rotation.z = -t * 0.45;
    this.wheel.rotation.z = t * 0.65;
    const progress = Math.min(1, (now - this.departure) / 9000);
    const sailing = 1 - Math.cos(2 * Math.PI * progress);
    this.boat.position.copy(this.mooring);
    this.boat.position.x += sailing * 1.85;
    this.boat.position.z += sailing * 0.19;
    this.boat.position.y += Math.sin(t * 1.84) * 0.045;
    this.boat.rotation.z = Math.sin(t * 1.45) * 0.036;
    this.boat.rotation.y = Math.sin(progress * 2 * Math.PI) * 0.34;

    const point = this.transform;
    const [, , , snow, forge, grove] = districts;
    this.seeds.forEach(({ x, z, phase, speed }, i) => {
      const age = (t * speed + phase) % 1;
      const fade = Math.sin(age * Math.PI);
      switch (i % 3) {
        case 0:
          point.position.set(snow.x + x + Math.cos(t + i) * 0.42, 5.4 * (1 - age), snow.z + z);
          point.scale.setScalar(0.051 * fade);
          break;
        case 1:
          if (i % 2) point.position.set(forge.x + 1.1 + x, 4.15 + age * 2.67, forge.z - 4.35 + z);
          else point.position.set(forge.x + 3.57 + x * 0.46, 0.54 + age * 1.7, forge.z + 0.37 + z * 0.43);
          point.scale.set(0.037, 0.095, 0.037).multiplyScalar(fade);
          break;
        default:
          point.position.set(grove.x + x, 0.2 + 1.95 * age, grove.z + z);
          point.scale.set(0.053, 0.154, 0.053).multiplyScalar(fade ** 5);
      }
      point.rotation.y = t + i;
      point.updateMatrix();
      this.flecks.setMatrixAt(i, point.matrix);
    });
    this.flecks.instanceMatrix.needsUpdate = true;
  }
}
