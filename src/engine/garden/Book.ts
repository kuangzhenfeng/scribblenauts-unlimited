import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadModels, type Model } from '../render/Models';
import RAPIER from '@dimforge/rapier3d-compat';
import { radius, range, type Piece, type World } from '@/core/garden/world';
import { Figures } from './Figures';
import { festivalStart, type Burst, type Link } from '@/core/garden/production';
import { districtLevel, districts, limits, milestones } from '@/core/garden/valley';
import { Scenery } from './Scenery';
import { families } from '@/core/garden/requests';

const up = new T.Vector3(0, 1, 0);
const rotation = { x: 0, y: 0, z: 0, w: 1 };
export const initPhysics = RAPIER.init();

export class Book {
  private renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 320);
  private ray = new T.Raycaster();
  private plane = new T.Plane(up, 0);
  private terrain: T.Object3D;
  private scenery: Scenery;
  private buildings: T.Object3D[][];
  private neighbors: { resident: Model; souvenir: Model }[];
  private region = new T.Vector3(0, 0, -1);
  private down = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  private heights = new Map<number, T.Vector3>();
  private focus = new T.Vector3(0, 0, -1);
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private sun = new T.DirectionalLight(0xffefd1, 2.2);
  readonly figures: Figures;
  private guideLines = new T.Group();
  private lightning = new T.Group();
  private fruit: { mesh: T.Mesh; curve: T.QuadraticBezierCurve3; delay: number }[] = [];
  private sparks: T.InstancedMesh;
  private origins: T.Vector3[] = [];
  private pulse = -Infinity;
  private surge = false;
  private pulsing = new Set<number>();
  readonly center = new T.Vector3();
  private defaultZoom = 1;
  private origin = new T.Vector3();
  overview = false;
  focused?: Set<number>;
  zoom = 1;
  readonly canvas = this.renderer.domElement;

  constructor(landscape: T.Group, library: ReadonlyMap<string, Model>) {
    this.figures = new Figures(library, this.renderer);
    this.scene.add(this.figures.group);
    this.sparks = new T.InstancedMesh(this.figures.fleck, new T.MeshBasicMaterial({ color: 0xffdc59 }), 96);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    const sun = this.sun;
    sun.position.set(-7, 16, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 32, bottom: -32, far: 100 });
    sun.position.multiplyScalar(2);
    sun.shadow.normalBias = 0.045;
    this.scene.add(sun, new T.HemisphereLight(0xfff9e9, 0xf1bb8c, 1.48));
    this.buildings = districts.map((_, i) => milestones.map((_, level) => landscape.getObjectByName('Site' + i + 'Tier' + (level + 1))!));
    this.terrain = landscape.getObjectByName('Ground')!;
    landscape.updateMatrixWorld();
    // 居民是书页的一部分，和可拖动的造物共用模型，但不占容量、不参与生产。
    this.neighbors = families.map(({ guest, home, keepsake }) => {
      const site = districts[home];
      const display = (type: string, offset: number, scale: number) => {
        const model = library.get(type)!.clone();
        const x = site.x + offset, z = site.z + site.radius * 0.86;
        model.position.set(x, this.height(x, z), z);
        model.scale.setScalar(scale);
        model.rotation.y = 0.18;
        this.figures.group.add(model);
        return model;
      };
      return { resident: display(guest, -0.78, 0.88), souvenir: display(keepsake, 0.38, 0.62) };
    });
    landscape.traverse(node => {
      if (node instanceof T.Mesh) {
        node.castShadow = node.receiveShadow = true;
        node.material.side = T.DoubleSide;
        if (node.material.name === '124c49') {
          node.castShadow = false;
          node.material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
              'float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));\n' +
              'outgoingLight *= .79 + grain * .27;\n#include <opaque_fragment>');
          };
        }
        // 在纸面材质上绘制范围，沿着溪流和桥面起伏。
        if (node.parent === this.terrain) {
          const material: T.MeshStandardMaterial = node.material;
          const water = ['328da4','5dbfd4','8bdcd9','44799a','56bad5','9ee9ed','3a969d','52c5c7','71d9cb','6bcce1'].includes(material.name);
          material.onBeforeCompile = shader => {
            shader.uniforms.focus = { value: this.focus };
            shader.uniforms.region = { value: this.region };
            shader.uniforms.paperTime = this.scenery.time;
            shader.uniforms.isWater = { value: Number(water) };
            shader.vertexShader = 'varying vec2 meadowXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>',
              '#include <begin_vertex>\n meadowXZ = (modelMatrix * vec4(position, 1.)).xz;');
            shader.fragmentShader = 'varying vec2 meadowXZ; uniform vec3 focus; uniform vec3 region; uniform float paperTime; uniform float isWater;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',
              'float d = distance(meadowXZ, focus.xy) - focus.z;\n' +
              'float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));\n' +
              'outgoingLight *= .83 + grain * .14 + .065*sin(meadowXZ.x*4.+sin(meadowXZ.y*3.))*cos(meadowXZ.y*4.);\n' +
              'if (isWater > .5) {\n' +
              '  float ripple = sin(27.*meadowXZ.y + 3.*sin(1.6*meadowXZ.x + .9*paperTime) - 2.1*paperTime);\n' +
              '  float gleam = sin(7.*meadowXZ.x + 8.*meadowXZ.y + 1.8*paperTime);\n' +
              '  outgoingLight += vec3(.46,.7,.7)*smoothstep(1.73,1.99,ripple+gleam);\n' +
              '}\n' +
              'float border = distance(meadowXZ, region.xy) - region.z;\n' +
              'outgoingLight += vec3(.07,.65,.7) * (.33 * step(border,0.) + 1. - smoothstep(.02,.07,abs(border)));\n' +
              'outgoingLight += vec3(.95,.72,.23) * (.12 * step(d, 0.) + 1. - smoothstep(.008, .04, abs(d)));\n' +
              '#include <opaque_fragment>');
          };
        }
      }
    });
    this.scenery = new Scenery(landscape, this.figures.fleck);
    this.scene.add(landscape);
    this.sparks.frustumCulled = false;
    this.scene.add(this.lightning, this.sparks, this.guideLines);
    this.resize();
  }

  static async assets() {
    // 地形的材质和着色器由本局修改，只有造物网格跨场景共享。
    const [landscape, models] = await Promise.all([
      new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'assets/garden/orchard.glb'),
      loadModels('garden/figures.glb'),
    ]);
    return new Book(landscape.scene, models);
  }
  resize() {
    const aspect = innerWidth / innerHeight;
    const useDefault = this.zoom === this.defaultZoom;
    this.defaultZoom = aspect < 0.8 ? 1.65 : 1.35;
    if (useDefault) this.zoom = this.defaultZoom;
    const width = aspect < 0.8 ? 9 : Math.max(11.8, 8.1 * aspect);
    const height = width / aspect;
    // 横屏时将操作中心上移，给底部造物栏留出空间。
    const offset = aspect > 1 && !this.overview ? -height * 0.13 : 0;
    Object.assign(this.camera, { left: -width, right: width, top: height + offset, bottom: -height + offset });
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.updateProjectionMatrix();
  }

  get mapZoom() {
    return Math.min(this.camera.right / (limits[0] + 7), (this.camera.top - this.camera.bottom) / (limits[1] * 2.95));
  }

  focusAt(point: { x: number; z: number }) {
    this.center.set(T.MathUtils.clamp(point.x, -limits[0], limits[0]), 0, T.MathUtils.clamp(point.z, -limits[1], limits[1]));
    this.zoom = this.defaultZoom;
  }

  // 视图切换后，下一帧渲染之前的点击也必须按新相机拾取。
  frame(hero: Piece, follow: boolean) {
    const center = this.overview ? this.origin : follow ? new T.Vector3(hero.x, 0, hero.z) : this.center;
    this.camera.position.set(center.x + 24, 68, center.z + 84);
    this.camera.lookAt(center);
    this.camera.zoom = this.overview ? this.mapZoom : follow ? Math.max(1.75, this.zoom) : this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  private height(x: number, z: number) {
    this.down.ray.origin.set(x, 2, z);
    return this.down.intersectObject(this.terrain)[0]?.point.y ?? -1;
  }

  private floor(p: Piece) {
    // 预览会复制世界，按编号和实际位置复用地面高度。
    const saved = this.heights.get(p.id);
    if (saved && saved.x === p.x && saved.z === p.z) return saved.y;
    const height = this.height(p.x, p.z);
    this.heights.set(p.id, new T.Vector3(p.x, height, p.z));
    return height;
  }

  point(x: number, y: number, terrain = false) {
    this.ray.setFromCamera(new T.Vector2(x * 2 / innerWidth - 1, 1 - y * 2 / innerHeight), this.camera);
    const hit = terrain && this.ray.intersectObject(this.terrain)[0];
    return hit ? hit.point : this.ray.ray.intersectPlane(this.plane, new T.Vector3())!;
  }

  hit(x: number, y: number, except?: number) {
    this.point(x, y);
    return this.figures.hit(this.ray, except)?.id;
  }

  // 实体表面优先于地面，书页外松手取消。
  dropPoint(x: number, y: number, except?: number) {
    this.point(x, y);
    return this.figures.hit(this.ray, except) ?? this.ray.intersectObject(this.terrain)[0]?.point;
  }
  private previewCleanup() {
    for (const line of this.guideLines.children) {
      if (line instanceof T.Line) { line.geometry.dispose(); line.material.dispose(); }
    }
    this.guideLines.clear();
  }

  preview(w: World, piece?: Piece, links: Link[] = []) {
    this.previewCleanup();
    this.figures.preview(w, piece, piece ? this.floor(piece) : 0);
    if (!piece) return;
    const origin = new T.Vector3(piece.x, this.floor(piece) + piece.y + radius(piece), piece.z);
    const shown = new Set<number>();
    for (const link of links) {
      const other = link.from.id === piece.id ? link.to : link.from;
      if (shown.has(other.id)) continue;
      if (this.focused && !this.focused.has(other.id)) continue;
      shown.add(other.id);
      const end = new T.Vector3(other.x, this.floor(other) + other.y + radius(other), other.z);
      const middle = origin.clone().lerp(end, 0.5);
      middle.y += 2;
      const curve = new T.QuadraticBezierCurve3(origin, middle, end);
      const geometry = new T.BufferGeometry().setFromPoints(curve.getPoints(24));
      const line = new T.Line(geometry, new T.LineDashedMaterial({ color: 0xfff9ba, dashSize: 0.14, gapSize: 0.07, depthTest: false, transparent: true }));
      line.computeLineDistances();
      line.renderOrder = 4;
      this.guideLines.add(line);
    }
  }

  project(p: Piece | { x: number; z: number }) {
    const y = 'type' in p ? this.floor(p) + p.y + radius(p) * 2.65 : 0.35;
    const point = new T.Vector3(p.x, y, p.z).project(this.camera);
    return { x: (1 + point.x) * innerWidth / 2, y: (1 - point.y) * innerHeight / 2 };
  }

  contact(a: Piece, b: Piece) {
    const ra = radius(a), rb = radius(b);
    if (Math.hypot(a.x - b.x, a.z - b.z) > ra + rb) return false;
    return new RAPIER.Ball(ra).intersectsShape({ x: a.x, y: this.floor(a) + a.y + ra, z: a.z }, rotation,
      new RAPIER.Ball(rb), { x: b.x, y: this.floor(b) + b.y + rb, z: b.z }, rotation);
  }

  flash(burst: Burst) {
    this.clearBolts();
    if (burst.delivery) this.scenery.sail();
    this.pulsing = new Set(burst.route);
    this.surge = burst.manual;
    this.pulse = performance.now();
    const colors = { grow: 0xffcd58, feed: 0xfef18c, power: 0x90fbff, rain: 0xa1deff, copy: 0xffb3ff, burn: 0xff8334 };
    const links: Link[] = [];
    for (const { source, helper } of burst.goods) {
      if (helper && helper !== source) links.push({ from: helper, to: source, path: 'copy' });
    }
    links.push(...burst.links);
    for (const { from: a, to: b, path } of links) {
      if (this.origins.length >= (burst.manual ? 6 : 3)) break;
      if (this.focused && (!this.focused.has(a.id) || !this.focused.has(b.id))) continue;
      if (path === 'feed' && a.kind === 'grow') continue;
      const start = new T.Vector3(a.x, this.floor(a) + a.y + 0.7, a.z);
      const end = new T.Vector3(b.x, this.floor(b) + b.y + 0.7, b.z);
      this.origins.push(end);
      if (path === 'grow') start.y += 0.85;
      const apex = start.clone().lerp(end, 0.5);
      apex.y += this.surge ? 2.4 : 1.25;
      const curve = new T.QuadraticBezierCurve3(start, apex, end);
      if (path === 'grow' && a.kind === 'grow' && !this.reduced.matches) {
        const mesh = this.figures.fruit();
        this.fruit.push({ mesh, curve, delay: this.lightning.children.length * 22 });
        this.lightning.add(mesh);
      }
      const tube = new T.Mesh(new T.TubeGeometry(curve, 16, this.surge ? 0.058 : 0.032, 5),
        new T.MeshBasicMaterial({ color: colors[path], depthTest: false, transparent: true, opacity: 0.94 }));
      this.lightning.add(tube);
    }
  }

  private animateBurst(elapsed: number) {
    this.sparks.visible = false;
    if (!this.origins.length) return;
    if (elapsed > 2300) return this.clearBolts();
    for (let i = 0; i < this.lightning.children.length; i++) {
      const age = elapsed - i * 22;
      this.lightning.children[i].visible = age >= 0 && age < 850;
    }
    if (this.reduced.matches) return;
    for (const { mesh, curve, delay } of this.fruit) {
      curve.getPoint(T.MathUtils.clamp((elapsed - delay) / 850, 0, 1), mesh.position);
    }
    this.sparks.visible = true;
    this.sparks.count = this.surge ? 96 : 12;
    const spark = new T.Object3D();
    for (let i = 0; i < this.sparks.count; i++) {
      const t = T.MathUtils.clamp((elapsed - i % 7 * 63) / 1300, 0, 1);
      const r = (this.surge ? 3.2 : 1.1) * t;
      spark.position.copy(this.origins[i % this.origins.length]);
      spark.position.x += Math.sin(i * 2.4) * r;
      spark.position.z += Math.cos(i * 2.4) * r;
      spark.position.y += (this.surge ? 12 : 6) * t * (1 - t);
      spark.scale.set(0.084, 0.168, 0.084).multiplyScalar(Math.sin(Math.PI * t));
      spark.rotation.z = i + t * 4;
      spark.updateMatrix();
      this.sparks.setMatrixAt(i, spark.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }

  private clearBolts() {
    for (const mesh of this.lightning.children) {
      if (mesh instanceof T.Mesh && mesh.geometry instanceof T.TubeGeometry) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
    this.lightning.clear();
    this.fruit.length = this.origins.length = 0;
  }

  render(w: World, selected: Piece | undefined, follow: boolean, highlight: number) {
    this.frame(w.pieces[0], follow);
    const site = this.overview ? undefined : districts[highlight];
    if (site) this.region.set(site.x, site.z, site.radius);
    else this.region.z = -1;
    const now = performance.now();
    this.neighbors.forEach(({ resident, souvenir }, i) => {
      const { guest } = families[i];
      resident.visible = w.village.residents.includes(guest);
      souvenir.visible = w.village.souvenirs.includes(guest);
      if (!this.reduced.matches) resident.rotation.z = 0.05 * Math.sin(now * 0.003 + i);
    });
    this.buildings.forEach((parts, i) => {
      const level = districtLevel(w.districts[i]);
      parts.forEach((part, tier) => {
        if (!part.visible && tier < level) part.userData.built = now;
        part.visible = tier < level;
        if (part.visible && part.userData.built && !this.reduced.matches) {
          const t = Math.min(1, (now - part.userData.built) / 680);
          part.scale.y = 1 - (1 - t) ** 3 * Math.cos(6.5 * t);
        } else part.scale.y = 1;
      });
    });
    if (selected && !this.overview) this.focus.set(selected.x, selected.z, range(w));
    else this.focus.z = -1;
    const elapsed = now - this.pulse;
    this.scenery.animate(now, this.reduced.matches);
    const intensity = this.surge && !this.reduced.matches ? Math.max(0, 1 - elapsed / 1500) : 0;
    const festival = w.streak >= festivalStart;
    this.sun.color.set(festival ? 0xffce79 : 0xffefd1);
    this.sun.intensity = (festival ? 3.1 : 2.2) - intensity * 1.6;
    this.animateBurst(elapsed);
    const reduced = this.reduced.matches;
    const bounce = !reduced && elapsed < 540 ? Math.sin(elapsed * Math.PI / 540) * (this.surge ? 0.16 : 0.08) : 0;
    this.figures.render(w, selected, p => this.floor(p), reduced ? 0 : now, follow && !reduced, this.pulsing, bounce, this.focused);
    if (this.heights.size > w.pieces.length + 32) this.heights.clear();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.previewCleanup();
    this.clearBolts();
    this.figures.dispose();
    this.scene.traverse(obj => {
      if (obj instanceof T.Mesh) { obj.geometry.dispose(); obj.material.dispose(); }
      if (obj instanceof T.InstancedMesh) obj.dispose();
    });
    this.sun.shadow.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
