"""立体绘本造型。坐标顺序为横向、高度、纵深，正面朝向玩家。"""

import math
from itertools import pairwise

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

paint = bpy.data.materials.new('Gouache')
paint.use_nodes = True
shader = paint.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = 0.79
colors = paint.node_tree.nodes.new('ShaderNodeVertexColor')
colors.layer_name = 'Color'
paint.node_tree.links.new(colors.outputs['Color'], shader.inputs['Base Color'])
vertices, faces, pigments = [], [], []
wardrobe = {}
registered = set()
ink, bark, honey, cream, white = '302339', '914629', 'f5a028', 'ffe7ac', 'fff7e2'
red, coral, green, lime, pine = 'd42c36', 'ff6540', '439c51', 'a1cb3a', '17624e'
blue, sky, mint, deep, violet = '328adc', '79dfff', '5ad9bf', '204960', '8966d6'
gold, iron, copper, pink = 'ffcf3e', 'a3bcc3', 'bd5c2c', 'fa90a1'


def part(points, polygons, color):
    start = len(vertices)
    vertices.extend(points)
    faces.extend(tuple(start + index for index in face) for face in polygons)
    # 用部件标记区分穿戴区域，同色的腰带、鞋和面部装饰保持原样。
    if isinstance(color, tuple):
        color, region = color
        for index in range(start, len(vertices)):
            wardrobe[index] = (region, 1.0, 0.0)
    rgb = tuple(c / 255 for c in bytes.fromhex(color)) + (1.0,)
    pigments.extend([rgb] * len(points))


def rings(rows, color):
    n = len(rows[0])
    last = (len(rows) - 1) * n
    panels = [tuple(range(n)), tuple(reversed(range(last, last + n)))]
    for base in range(0, last, n):
        for i in range(n):
            a, b = base + i, base + (i + 1) % n
            panels.append((a, a + n, b + n, b))
    part([point for row in rows for point in row], panels, color)


# 造物会被拿起、骑乘和染色。只烘焙造物自身的接缝阴影，场景光照在游戏中计算。
def shade(mesh):
    tree = BVHTree.FromBMesh(mesh)
    for vertex in mesh.verts:
        position = vertex.co
        normal = vertex.normal
        origin = position + normal * 0.004
        tangent = normal.orthogonal().normalized()
        bitangent = normal.cross(tangent)
        occlusion = 0.0
        for direction in (normal, normal + tangent, normal - tangent, normal + bitangent, normal - bitangent):
            hit, surface, _, distance = tree.ray_cast(origin, direction, 0.22)
            if hit is not None and surface.dot(direction) < 0:
                occlusion += 1 - distance / 0.22
        height = min(1, position.z / 1.2)
        r, g, b, alpha = pigments[vertex.index]
        # 底色偏冷，向上的表面保留暖色纸张的高光。
        value = 0.934 + height * 0.067 + normal.z * 0.052 - occlusion * 0.053
        blue_lift = (1 - height) * 0.025
        if vertex.index in wardrobe:
            wardrobe[vertex.index] = (wardrobe[vertex.index][0], value, blue_lift)
        pigments[vertex.index] = (r * value, g * value, b * value + blue_lift, alpha)


def finish(word, size=1.52):
    if word in registered or len(word.split()) != 1:
        raise ValueError(f'Expected one unique model: {word}')
    registered.add(word)
    lo, hi = [Vector([op(axis) for axis in zip(*vertices)]) for op in (min, max)]
    center = (lo + hi) / 2
    factor = size / max(hi - lo)
    points = [((x - center.x) * factor, (center.z - z) * factor, (y - lo.y) * factor) for x, y, z in vertices]
    data = bpy.data.meshes.new(word)
    data.from_pydata(points, [], faces)
    editable = bmesh.new()
    editable.from_mesh(data)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.normal_update()
    if word != 'fleck':
        # 平滑曲面，纸片厚边和切面保留折痕。
        for panel in editable.faces:
            panel.smooth = True
        for edge in editable.edges:
            edge.smooth = edge.calc_face_angle(math.pi) < math.radians(52)
        shade(editable)
    editable.to_mesh(data)
    editable.free()
    attribute = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    attribute.data.foreach_set('color_srgb', [v for rgb in pigments for v in rgb])
    if wardrobe:
        attribute = data.attributes.new(name='_WARDROBE', type='FLOAT_VECTOR', domain='POINT')
        attribute.data.foreach_set('vector', [v for i in range(len(vertices)) for v in wardrobe.get(i, (0, 0, 0))])
        wardrobe.clear()
    data.materials.append(paint)
    obj = bpy.data.objects.new(word, data)
    obj['words'] = word
    obj['category'] = bpy.context.collection.name
    bpy.context.collection.objects.link(obj)
    vertices.clear()
    faces.clear()
    pigments.clear()


def lathe(x, y, z, profile, color, n=10, depth=1):
    rows = []
    for height, radius in profile:
        rows.append(
            [
                (
                    x + radius * math.cos(i * math.tau / n),
                    y + height,
                    z + depth * radius * math.sin(i * math.tau / n),
                )
                for i in range(n)
            ]
        )
    rings(rows, color)


def oval(x, y, z, w, h, d, color, n=12):
    profile = [(h * math.sin(a), w * math.cos(a)) for a in (-1.42, -1.03, -0.53, 0, 0.53, 1.03, 1.42)]
    lathe(x, y, z, profile, color, n, d / w)


def sphere(x, y, z, r, color, n=9):
    oval(x, y, z, r, r, r, color, n)


def cone(x, y, z, base, top, height, color, n=10):
    lathe(x, y, z, [(0, base), (height, max(0.001, top))], color, n)


def rod(start, end, width, color, tip=None, n=8):
    axis = (Vector(end) - Vector(start)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    circle = [math.cos(math.tau * i / n) * u + math.sin(math.tau * i / n) * v for i in range(n)]
    rings(
        [
            [tuple(Vector(point) + offset * r) for offset in circle]
            for point, r in ((start, width), (end, tip if tip is not None else width))
        ],
        color,
    )


def block(x, y, z, width, height, depth, color):
    w, h, d = width / 2, height / 2, depth / 2
    bevel = min(w, h, d) * 0.24
    rows = []
    for dy, inset in [(-h, bevel), (-h + bevel, 0), (h - bevel, 0), (h, bevel)]:
        a, b = w - inset, d - inset
        edge = [
            (a - bevel, b),
            (-a + bevel, b),
            (-a, b - bevel),
            (-a, -b + bevel),
            (-a + bevel, -b),
            (a - bevel, -b),
            (a, -b + bevel),
            (a, b - bevel),
        ]
        rows.append([(x + dx, y + dy, z + dz) for dx, dz in edge])
    rings(rows, color)


def cutout(profile, z, depth, color):
    rings([[(x, y, z + dz) for x, y in profile] for dz in (-depth / 2, depth / 2)], color)


def star(x, y, z, r, color, tips=5):
    edge = []
    for i in range(tips * 2):
        a = math.pi * i / tips
        length = r if i % 2 == 0 else r * 0.49
        edge.append((x + length * math.sin(a), y + length * math.cos(a)))
    cutout(edge, z, r * 0.42, color)


def face(x, y, z, spacing, scale=1):
    for side in [-1, 1]:
        px = x + side * spacing
        oval(px, y, z, 0.046 * scale, 0.065 * scale, 0.037 * scale, ink, 8)
        sphere(px - 0.01 * scale, y + 0.024 * scale, z + 0.032 * scale, 0.014 * scale, white, 6)


def leaf(x, y, z, side, size, color):
    tip = (x + size * side, y + size * 0.55, z)
    mid = (x + size * side * 0.46, y + size * 0.258, z)
    rod((x, y, z), mid, size * 0.046, color, size * 0.23, 5)
    rod(mid, tip, size * 0.23, color, 0.005, 5)
    rod((x, y, z + size * 0.04), (mid[0], mid[1], z + size * 0.217), size * 0.028, lime, 0.016, 5)


def stroke(points, width, color, sides=6):
    for start, end in pairwise(points):
        rod(start, end, width, color, n=sides)


def arc(x, y, z, radius, width, color, start=0, end=360, flat=False, steps=20):
    # 弯曲管道、光环和手柄通过截面连续放样，避免每一段各自封口。
    rows = []
    for i in range(steps + 1):
        angle = math.radians(start + (end - start) * i / steps)
        row = []
        for j in range(8):
            phase = math.tau * j / 8
            r = radius + width * math.cos(phase)
            u, v, d = r * math.cos(angle), r * math.sin(angle), width * math.sin(phase)
            row.append((x + u, y + d, z + v) if flat else (x + u, y + v, z + d))
        rows.append(row)
    rings(rows, color)


def studs(x, y, z, radius, count, size, color, flat=False):
    for i in range(count):
        angle = i * math.tau / count
        u, v = radius * math.cos(angle), radius * math.sin(angle)
        sphere(x + u, y if flat else y + v, z + v if flat else z, size, color, 6)
