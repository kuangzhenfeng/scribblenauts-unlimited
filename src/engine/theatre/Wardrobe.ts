import * as T from 'three';

// Blender 的 _WARDROBE 依次保存部件编号、烘焙亮度和冷色补光，后两项在 sRGB 空间计算。
export function dressGeometry(source: T.BufferGeometry, shirt: unknown, pants: unknown, skin: unknown) {
  const palette = [undefined, shirt, pants, skin].map(value =>
    typeof value === 'string' && value ? new T.Color(value).convertLinearToSRGB() : undefined);
  if (!palette.some(Boolean)) return source;
  const regions = source.getAttribute('_wardrobe');
  const geometry = source.clone();
  const colors = geometry.getAttribute('color');
  const shaded = new T.Color();
  for (let i = 0; i < regions.count; i++) {
    const tint = palette[regions.getX(i)];
    if (!tint) continue;
    shaded.copy(tint).multiplyScalar(regions.getY(i));
    shaded.b += regions.getZ(i);
    shaded.convertSRGBToLinear();
    colors.setXYZ(i, Math.min(1, shaded.r), Math.min(1, shaded.g), Math.min(1, shaded.b));
  }
  return geometry;
}
