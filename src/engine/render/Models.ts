import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Model = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
const sources = new Map<string, Promise<ReadonlyMap<string, Model>>>();

// 同一份 Blender 网格供菜单、关卡、问答和经营复用。每个场景只管理自己的实例。
export function loadModels(file: 'theatre/theatre.glb' | 'garden/figures.glb') {
  let pending = sources.get(file);
  if (!pending) {
    pending = new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'assets/' + file).then(({ scene }) => {
      const models = new Map<string, Model>();
      scene.traverse(node => {
        if (!(node instanceof T.Mesh)) return;
        node.geometry.computeBoundingBox();
        for (const key of (node.userData.words ?? node.name).split(' ')) models.set(key, node);
      });
      return models;
    }).catch(error => {
      sources.delete(file);
      throw error;
    });
    sources.set(file, pending);
  }
  return pending;
}

export function lighting(scene: T.Scene) {
  const sun = new T.DirectionalLight(0xffedc9, 2.18);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfff6e9, 0xffd7aa, 1.74));
  return sun;
}

// 缓存按网格实例区分，造物演化后换用新网格，旧缩略图随旧网格释放。
export function createPortraitRenderer(renderer: T.WebGLRenderer, restore?: () => void) {
  const portraits = new WeakMap<Model, HTMLCanvasElement>();
  return (model: Model, yaw = 0.36, tint?: string) => {
    const cached = !tint && yaw === 0.36;
    const photo = cached && portraits.get(model);
    const image = document.createElement('canvas');
    image.width = image.height = 144;
    const ctx = image.getContext('2d')!;
    if (photo) {
      ctx.drawImage(photo,0,0);
      return image;
    }
    const studio = new T.Scene();
    lighting(studio);
    const subject = model.clone();
    if (tint) {
      subject.material = subject.material.clone();
      subject.material.color.set(tint);
    }
    subject.rotation.set(0.21, yaw, 0);
    const bounds = new T.Box3().setFromObject(subject, true);
    subject.position.sub(bounds.getCenter(new T.Vector3()));
    studio.add(subject);
    const size = bounds.getSize(new T.Vector3());
    const half = Math.max(size.x, size.y)*0.54;
    const camera = new T.OrthographicCamera(-half,half,half,-half,0.01,100);
    camera.position.z = 30;
    const viewport = renderer.getViewport(new T.Vector4());
    const side = Math.min(144,viewport.z,viewport.w);
    try {
      renderer.setViewport(0, 0, side, side);
      renderer.render(studio, camera);
      const pixels = Math.round(side * renderer.getPixelRatio());
      ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - pixels, pixels, pixels, 0, 0, 144, 144);
    } finally {
      renderer.setViewport(viewport);
      if (tint) subject.material.dispose();
      restore?.();
    }
    if (cached) portraits.set(model,image);
    return image;
  };
}
