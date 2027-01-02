"""在 Blender 后台运行，导出立体绘本地形。坐标使用书页的横向、纵深和高度。"""
import bpy
import json
import math
import random
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(473)
materials = {}
objects = []
ground = []
root = Path(__file__).resolve().parents[1]
valley = json.loads((root / 'src/core/garden/valley.json').read_text())
extent_x = valley['halfWidth'] + 0.9
extent_z = valley['halfDepth'] + 0.9


def location(key):
    site = valley[key]
    return site['x'], site['z']


def material(color):
    if color not in materials:
        mat = bpy.data.materials.new(color)
        mat.diffuse_color = tuple((c / 255) ** 2.2 for c in bytes.fromhex(color)) + (1,)
        mat.roughness = 0.89
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = mat.diffuse_color
        shader.inputs['Roughness'].default_value = mat.roughness
        materials[color] = mat
    return materials[color]


def mesh(name, vertices, faces, color, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x, -z, y) for x, z, y in vertices], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(material(color))
    if bevel:
        mod = obj.modifiers.new('纸边', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    objects.append(obj)
    return obj


def slab(name, edge, thickness, color, bevel=0):
    count = len(edge)
    verts = edge + [(x, z, y - thickness) for x, z, y in edge]
    faces = [tuple(reversed(range(count))), tuple(range(count, count * 2))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, j, j + count, i + count))
    return mesh(name, verts, faces, color, bevel)


def box(x, z, y, w, d, h, color, bevel=0):
    return slab('构件', [(x + a*w/2, z + b*d/2, y) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]], h, color, bevel)


def cone(x, z, y, r, top, height, color, sides=9):
    # 直接生成截锥，避免每棵树都触发 Blender 的场景重算。
    edge = [(math.cos(math.tau*i/sides), math.sin(math.tau*i/sides)) for i in range(sides)]
    verts = [(x+dx*size, z+dz*size, level) for size, level in [(r,y),(top,y+height)] for dx,dz in edge]
    faces = [tuple(range(sides)), tuple(reversed(range(sides,sides*2)))]
    for i in range(sides):
        j = (i+1) % sides
        faces.append((i,i+sides,j+sides,j))
    return mesh('折面', verts, faces, color)


def stone(x, z, y, size, color):
    vertices = [(x,z,y-size*0.83), (x,z,y+size*0.83)]
    faces = []
    for i in range(10):
        a = math.pi*i/5
        vertices.append((x+math.cos(a)*size, z+math.sin(a)*size*0.87, y+size*(i%2-0.5)*0.74))
        faces.append((i % 2, i+2, (i+2)%10+2))
        faces.append((i+2, (i+1)%10+2, (i+2)%10+2))
    return mesh('碎石', vertices, faces, color)


def pages():
    # 在装订线处向下弯折，外边缘保留奶油色页边。
    for layer in range(10):
        width = extent_x + (1.14 if layer == 0 else 0.91 - layer * 0.025)
        depth = extent_z + (1.15 if layer == 0 else 0.91 - layer * 0.025)
        y = -1.01 + 0.084 * layer
        color = 'a8382e' if layer == 0 else ['edbd7d','f6daa0','ffedbd'][layer % 3]
        if layer == 9:
            color = 'ffedc7'
        coords = []
        for i in range(-32,33):
            x = i * width / 32
            h = y - 0.27 * math.exp(-abs(x)*2.5) + 0.05*math.sin(abs(x)*0.6)
            coords.extend([(x,-depth,h),(x,depth,h)])
        faces = [(i,i+1,i+3,i+2) for i in range(0,len(coords)-2,2)]
        obj = mesh('封面' if not layer else '弯曲书页', coords, faces, color)
        solid = obj.modifiers.new('纸张厚度', 'SOLIDIFY')
        solid.thickness = 0.24 if not layer else 0.078
        bevel = obj.modifiers.new('页角', 'BEVEL')
        bevel.width = 0.03
        bevel.segments = 2
    slab('书签', [(x,extent_z+z,-0.52) for x,z in [(14,-0.6),(15.5,-0.6),(15.5,2.6),(14.75,2.0),(14,2.6)]], 0.05, 'd94228')


def river(z):
    return -3.6 + math.sin(z*0.78)*1.15 + z*0.14 - max(0,z-5)*1.2


def island(edge):
    for y, color, thickness in [(-0.08, 'b57947', 0.32),(-0.035,'e2ad65',0.05),(0,'a9c755',0.05)]:
        surface = slab('剪纸草甸', [(x,z,y) for x,z in edge], thickness, color, 0.018)
        if y == 0:
            ground.append(surface)


pages()
left = []
right = []
steps = 160
for i in range(steps+1):
    z = (2*i/steps-1)*extent_z
    left.append((river(z)-0.74+rng.uniform(-0.08,0.08), z))
    right.append((river(z)+0.74+rng.uniform(-0.08,0.08), z))


def border(x, sign):
    return [(x + sign*0.085*math.sin(i*1.7), (i/40-1)*extent_z) for i in range(81)]


island(left + list(reversed(border(-extent_x, 1))))
island(border(extent_x, -1) + list(reversed(right)))
for w, color, height in [(0.93,'328da4',-0.15),(0.58,'5dbfd4',-0.14),(0.35,'8bdcd9',-0.13)]:
    points = []
    for i in range(steps+1):
        z = (2*i/steps-1)*extent_z
        x = river(z)
        points.extend([(x-w,z,height),(x+w,z,height)])
    ground.append(mesh('溪水',points,[(i,i+2,i+3,i+1) for i in range(0,steps*2,2)],color))
for i in range(91):
    z = rng.uniform(-15.7,15.7)
    box(river(z)+rng.uniform(-0.55,0.55),z,-0.105,rng.uniform(0.1,0.37),0.045,0.012,'e8ffff')

# 木桥与栅栏
for i in range(-7,8):
    x = -3.6 + i*0.23
    ground.append(box(x,0,0.12+0.22*math.cos(i/7*1.57),0.232,1.42,0.12,['e89d52','db8944','efb466'][i%3],0.014))
for z in (-0.68,0.68):
    for i in (-1,0,1):
        x = -3.6+i*1.52
        box(x,z,0.84,0.17,0.18,0.94,'864729',0.02)
        box(x,z,0.92,0.22,0.23,0.1,'ffc776',0.02)
    box(-3.6,z,0.72,3.17,0.095,0.12,'b76036',0.02)
for x,z in [(-7,-3.1),(6.75,-2.55),(5.7,4.35)]:
    for i in range(5):
        box(x-1.22+i*0.61,z,0.57,0.19,0.15,0.62,'f7c883',0.04)
    for y in (0.21,0.43):
        box(x,z+0.05,y,2.82,0.11,0.095,'aa6739')

# 风车塔楼、屋顶和叶片
x,z = 6.16,-4.16
cone(x,z,0,1.02,0.69,2.5,'ffe1a1',12)
cone(x,z,0,1.06,1.04,0.27,'bb6743',12)
cone(x,z,2.3,1.19,0.06,1.35,'d94b2c',12)
cone(x,z,2.22,1.14,1.19,0.15,'923d29',12)
box(x,z+0.91,1.06,0.54,0.17,1.06,'793b2b',0.06)
for side in (-1,1):
    box(x+side*0.5,z+0.66,1.7,0.3,0.18,0.43,'396470',0.04)
rotor_start = len(objects)
for i in range(4):
    angle = i*math.pi/2+0.53
    def blade(u,v):
        return (x+math.cos(angle)*u-math.sin(angle)*v,z+1.12,2.43+math.sin(angle)*u+math.cos(angle)*v)
    coords = [blade(0,-0.065),blade(1.87,-0.065),blade(1.87,0.065),blade(0,0.065)]
    obj = mesh('风车木轴',coords,[(0,1,2,3)],'744024')
    obj.modifiers.new('厚度','SOLIDIFY').thickness = 0.08
    obj = mesh('帆布',[blade(0.48,0.06),blade(1.85,0.06),blade(1.85,0.51),blade(0.58,0.29)],[(0,1,2,3)],'fff0c6')
    obj.modifiers.new('厚度','SOLIDIFY').thickness = 0.05
stone(x,z+1.2,2.43,0.23,'d98636')
rotor = objects[rotor_start:]
hub = (x,-z-1.12,2.43)

# 岸边散石、松树和低矮花丛
for i in range(24):
    z = rng.choice([-1,1])*rng.uniform(1.2,5.4)
    stone(river(z)+rng.choice([-1,1])*0.84,z,0.03,rng.uniform(0.12,0.34),rng.choice(['9b987e','b7b8a4','d2c8a8']))
for x,z,h in [(-7.73,-4.6,2.8),(-6.74,-4.91,2.1),(-5.71,-4.75,2.4),(-8.05,0.83,1.75),(8.1,-4.8,2.0),(7.72,2.1,1.62),(3.45,-5.1,1.95),(2.69,-5.31,1.4),(-0.32,-4.93,1.2)]:
    cone(x,z,0,0.16,0.1,h*0.57,'784031')
    for i, color in enumerate(['28734c','4a9347','7eb947']):
        cone(x,z,h*(0.18+i*0.2),h*(0.33-i*0.052),0.025,h*0.46,color,8)
for i in range(39):
    x = rng.uniform(-8.3,8.3)
    z = rng.choice([-1,1])*rng.uniform(4.83,5.54)
    if abs(x-river(z)) < 1.02:
        continue
    for j in range(3):
        stone(x+0.26*j,z,rng.uniform(0.04,0.18),rng.uniform(0.18,0.4),rng.choice(['729f38','438955','8bb73a']))
for i in range(82):
    x,z = rng.uniform(-8.32,8.32),rng.uniform(-5.4,5.36)
    if abs(x-river(z)) < 1 or abs(x)<3 and abs(z)<2:
        continue
    if i%3 == 0:
        for j in range(5):
            cone(x+0.095*math.cos(j*1.257),z+0.095*math.sin(j*1.257),0.022,0.077,0.077,0.035,'fff5ce',6)
        cone(x,z,0.062,0.07,0.06,0.05,'f99a27',7)
    else:
        for j in range(3):
            cone(x+j*0.092,z,0,0.073,0.01,rng.uniform(0.13,0.28),'699e36',4)

# 苹果树和蘑菇集中在书边，留出中央操作区。
for x,z,h in [(-1.7,-4.94,2.65),(-7.61,3.8,1.91),(8.06,3.5,1.83)]:
    cone(x,z,0,0.14*h,0.054*h,0.75*h,'864729')
    for dx,dz,dy,r,color in [(-0.21,0,0.66,0.29,'438955'),(0.22,0,0.7,0.27,'729f38'),(0,0,0.91,0.32,'8bb73a'),(0,0.14,0.76,0.25,'729f38')]:
        stone(x+dx*h,z+dz*h,dy*h,h*r,color)
    for dx,dz,dy in [(-0.27,0.21,0.72),(0.05,0.33,0.69),(0.24,0.18,0.81),(-0.07,0.22,1.01)]:
        stone(x+dx*h,z+dz*h,dy*h,0.076*h,'ef4228')
for x,z in [(-6.24,4.83),(-6.7,-2.5),(3.2,4.6),(1.8,-4.46),(7.6,-1.5)]:
    for dx,h in [(0,0.43),(0.34,0.27)]:
        cone(x+dx,z,0,h*0.22,h*0.18,h*0.7,'fff0c6')
        cone(x+dx,z,h*0.64,h*0.52,h*0.18,h*0.43,'ef4228')


# 每座建筑分三层导出，随对应生产区的建设进度展开。
buildings = {}
sx, sz = location('springs')
fx, fz = location('forge')
gx, gz = location('grove')
shops = [(-6.48, -1.47, '308476'), (4.59, 3.64, 'bd472e'), (4.18, -3.41, '386484'),
         (sx+3.18,sz-2.5,'287997'), (fx-3.4,fz-2.8,'963c2b'), (gx+3.4,gz-2.45,'725397')]
for site, (x, z, color) in enumerate(shops):
    start = len(objects)
    box(x,z,0.19,1.94,1.48,0.22,'874629',0.04)
    for i in range(9):
        box(x-0.84+i*0.21,z,0.25,0.2,1.54,0.08,'e9b36a',0.02)
    for dx in (-0.78,0.78):
        for dz in (-0.6,0.6):
            box(x+dx,z+dz,1.38,0.11,0.11,1.25,'703b24')
    buildings[f'Site{site}Tier1'] = objects[start:]
    start = len(objects)
    box(x,z,1.36,1.55,1.19,1.1,'ffdd93',0.035)
    box(x,z+0.62,1.02,0.48,0.09,0.78,color,0.035)
    for dx in (-0.54,0.54):
        box(x+dx,z+0.62,1.19,0.32,0.09,0.43,'672e22')
        box(x+dx,z+0.68,1.14,0.24,0.04,0.33,'ffba35')
    for side in (-1,1):
        for i in range(7):
            box(x+side*(0.07+i*0.14),z,2.01-i*0.11,0.18,1.62,0.17,color,0.02)
    box(x,z,2.11,0.19,1.72,0.17,'813327',0.03)
    buildings[f'Site{site}Tier2'] = objects[start:]
    start = len(objects)
    box(x+0.54,z-0.3,2.23,0.26,0.28,0.77,'a7492c')
    box(x+0.54,z-0.3,2.32,0.36,0.38,0.12,'ffc776')
    for i in range(7):
        dx = x-0.84+i*0.28
        box(dx,z+0.87,1.26,0.28,0.53,0.09,color if i%2 else 'fff2c9')
        box(dx,z+1.11,1.24,0.28,0.06,0.16,color if i%2 else 'fff2c9',0.025)
    for i in range(3):
        stone(x-0.66+i*0.14,z+0.83,0.38,0.13,'ed5936')
    buildings[f'Site{site}Tier3'] = objects[start:]

# 沿书页边缘铺设高低错落的花田和金色麦穗。
for i in range(116):
    x = rng.uniform(-8.37,8.22)
    z = rng.choice([-1,1])*rng.uniform(4.47,5.53)
    if abs(x-river(z)) < 0.95:
        continue
    h = rng.uniform(0.22,0.46)
    cone(x,z,0,0.035,0.024,h,'51823b',5)
    stone(x,z,h,0.12,rng.choice(['ffb22c','f86a48','fff7db','ffde58']))


def patch(x, z, y, rx, rz, color, thickness=0.028, wobble=0.07, sides=48):
    edge = []
    for i in range(sides):
        a = i*math.tau/sides
        distortion = 1+wobble*(math.sin(3*a)+math.cos(5*a+0.32)+0.4*math.cos(9*a))
        edge.append((x+rx*math.cos(a)*distortion,z+rz*math.sin(a)*distortion,y))
    surface = slab('套色纸层',edge,thickness,color)
    ground.append(surface)


def trail(points, y, width, color):
    # 先把折角裁成缓弯，相邻色纸共用中心线和收口。
    for _ in range(2):
        softened = [points[0]]
        for a,b in zip(points,points[1:]):
            softened.extend([Vector(a).lerp(Vector(b),t) for t in (0.25,0.75)])
        points = softened + [points[-1]]
    vertices = []
    for i, (x,z) in enumerate(points):
        direction = (Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized()
        radius = width*(1+0.055*math.sin(x*1.7+z*0.79))
        for side in (-1,1):
            vertices.append((x-direction.y*radius*side, z+direction.x*radius*side, y))
    ground.append(mesh('纸带', vertices, [(i,i+1,i+3,i+2) for i in range(0,len(vertices)-2,2)], color))


def pine(x,z,h,snow=False):
    cone(x,z,0,h*0.071,h*0.04,h*0.58,'744632',7)
    palette = ['275769','347581','529799'] if snow else ['235e45','398b54','7cb346']
    for i,color in enumerate(palette):
        base = h*(0.17+0.21*i)
        r = h*(0.31-i*0.049)
        cone(x,z,base,r,0.02,h*0.45,color,8)
        if snow:
            cone(x,z,base+h*0.1,r*0.89,0.011,h*0.37,'e8fbfc',8)


def mountain(x,z,r,h,colors):
    # 共用山脊的折面，峰顶略向后倾。
    edges = [(rng.uniform(0.79,1.18),i*math.tau/10) for i in range(10)]
    rings = []
    for offset,scale in [(0,1),(0.34,0.69),(0.68,0.39),(1,0.036)]:
        ring = []
        for i,(variation,a) in enumerate(edges):
            dy = 0.094*math.cos(i*math.pi) if offset in (0.34,0.68) else 0
            ring.append((x+r*(math.cos(a)*variation*scale+offset*0.17),z+r*math.sin(a)*variation*scale*0.79,h*(offset+dy)))
        rings.append(ring)
    for i,color in enumerate(colors):
        faces = [(j,j+10,(j+1)%10+10,(j+1)%10) for j in range(10)]
        mesh('折纸山峦',rings[i]+rings[i+1],faces,color)


def crystal(x,z,r,h,color):
    cone(x,z,0.09,r*0.76,r,h*0.68,color,5)
    cone(x,z,0.09+h*0.68,r,0.008,h*0.32,'eaebff' if color == '57d6d7' else 'e7b9ff',5)


def mushroom(x,z,h,color):
    cone(x,z,0,h*0.19,h*0.115,h*0.68,'ffedd0',8)
    cone(x,z,h*0.56,h*0.36,h*0.51,h*0.1,'f5cfb0',9)
    cone(x,z,h*0.66,h*0.53,h*0.25,h*0.3,color,9)
    cone(x,z,h*0.96,h*0.25,0.03,h*0.08,color,9)
    for i in range(5):
        a = i*math.tau/5
        stone(x+math.cos(a)*0.36*h,z+math.sin(a)*0.36*h,h*0.83,h*0.068,'fff4d1')


# 先在整本书上铺设路径。用浅色路肩标出通往三个新地点的岔道。
routes = [
    [(-5.1,0),(-5.3,0),(-6.9,-0.16)],
    [(-2.06,0),(-1.14,-0.3),(0.46,-1.03),(1.97,-1.2),(4.16,-0.6),(6.7,-1.0)],
    [(1.6,-1.06),(2.3,0.22),(2.18,2.02),(2.9,4.5)],
    [(-5.3,0),(-7.6,-0.2),(-9.6,-1.2),(-11,-3.6),(-13.6,-5.3),(-15.8,-7.6)],
    [(6.7,-1),(8.9,-0.9),(10,-1.2),(11.6,-3.4),(14.6,-5),(16,-7)],
    [(2.9,4.5),(3.5,6),(5.3,7.4),(7.9,7.8),(9.7,9.4),(11,10.3)],
    [(-7.6,-0.2),(-9.2,1.7),(-10.2,4.5),(-13,5.5),(-15.1,7.6),(-16.8,9.1)],
    [(8.9,-0.9),(11.8,1.5),(13.3,2.3),(16.8,2.9),(17.5,5.3),(15.1,9.3),(13.3,10.6),(11,10.3)],
]
for route in routes:
    trail(route,0.111,0.48,'d49b5a')
    trail(route,0.117,0.43,'f0cd88')
    patch(*route[-1],0.118,0.45,0.45,'f0cd88',0.01,0.04,14)
    for (x,z),(tx,tz) in zip(route,route[1:]):
        for t in [0.1,0.45,0.72]:
            stone(x+(tx-x)*t+rng.uniform(-0.18,0.18),z+(tz-z)*t,0.098,0.099,'ffeab1')

# 雪泉。层叠积雪、冰蓝色峡谷、水磨与枢轴独立的木叶轮。
for i,color in enumerate(['479b94','78c7c9','b4e5ec','e4f4eb']):
    patch(sx,sz,0.016+i*0.023,7.36-0.36*i,6.18-0.41*i,color)
for dx,dz,r,h in [(-5,-4.5,2.6,4.4),(-2.3,-5.3,2.65,5.35),(0.6,-5.4,2.5,3.9),(4,-5.56,2.22,4.5),(6.4,-4,1.82,2.85)]:
    mountain(sx+dx,sz+dz,r,h,['47858c','83bdc6','f1ffff'])
stream = [(sx-1.7,sz-4.8),(sx-1.1,sz-3.3),(sx-2.1,sz-1.4),(sx-2.8,sz+1.7),(sx-2,sz+3.7),(-15.5,-2),(-13.7,0.3),(-11.8,0.76),(-9.7,2.75),(-6,2.85),(river(3)-0.61,3)]
for i,(width,color) in enumerate([(0.84,'44799a'),(0.72,'56bad5'),(0.32,'9ee9ed')]):
    trail(stream,0.091+i*0.006,width,color)
    patch(*stream[-1],0.092+i*0.006,width*0.86,width,color,0.17,0.05,14)
for i in range(4):
    box(sx-1.34+i*0.25,sz-3.95,2.1+0.17*math.sin(i),0.26,0.43,2.16,['48acd0','aceff7'][i%2])
for i in range(15):
    stone(sx-0.92+rng.uniform(-0.65,0.65),sz-3.64+rng.uniform(-0.2,0.2),0.17,rng.uniform(0.09,0.26),'f4ffff')
wheel_x, wheel_z = sx-2.76,sz-1.5
box(wheel_x, wheel_z-1, 1.62, 2.32, 1.24, 1.55, 'b26540',0.04)
for i in range(7):
    for side in (-1,1):
        box(wheel_x+side*(0.1+i*0.19),wheel_z-1,2.75-i*0.17,0.22,1.7,0.26,'2f607c')
        box(wheel_x+side*(0.1+i*0.19),wheel_z-1,2.86-i*0.17,0.22,1.75,0.13,'ebffff')
wheel_start = len(objects)
for i in range(12):
    a = i*math.tau/12
    def paddle(u,v):
        return (wheel_x+math.cos(a)*u-math.sin(a)*v,wheel_z,1.17+math.sin(a)*u+math.cos(a)*v)
    for low,high,half,color in [(0,1.14,0.045,'744029'),(0.92,1.15,0.31,'bc6736'),(1.05,1.15,0.32,'f6bc67')]:
        obj = mesh('水轮',[paddle(low,-half),paddle(high,-half),paddle(high,half),paddle(low,half)],[(0,1,2,3)],color)
        obj.modifiers.new('桨板','SOLIDIFY').thickness = 0.18
stone(wheel_x,wheel_z+0.12,1.17,0.27,'ffbd48')
wheel = objects[wheel_start:]
for dx,dz,h in [(-5.6,-2,3.8),(-4.8,0,2.2),(-6,1,2.9),(-5.4,2.2,1.9),(1.8,-3.65,2.26),(5.3,-1.9,2.5),(6.3,-0.9,1.9),(5.12,0.03,1.76),(1.6,4.3,1.22),(-1.7,4.2,1.05)]:
    pine(sx+dx,sz+dz,h,True)

# 赤岩。高低错落的玄武岩柱、火山口、熔流、拱门和黄铜炉身。
for i,color in enumerate(['c78c47','e5aa58','ba5b38','da7845']):
    patch(fx,fz,0.016+i*0.023,7.23-0.39*i,6.19-0.45*i,color)
for dx,dz,r,h in [(-5.5,-4.7,2.32,3.13),(-2.5,-5.32,2.52,4),(4.82,-4.47,2.23,3.42),(6.8,-2.7,1.45,2.45)]:
    mountain(fx+dx,fz+dz,r,h,['803c32','a75334','e28c48'])
vx,vz = fx+1.1,fz-4.35
for y,r,top,h,color in [(0,3,2.36,1.2,'763e39'),(1.2,2.36,1.25,2.45,'55353b'),(3.65,1.27,1.18,0.34,'b64427'),(3.99,1.18,1.04,0.12,'ff9b28'),(4.11,1.04,0.81,0.04,'ffe252')]:
    cone(vx,vz,y,r,top,h,color,11)
for a in [0.44,1.24,2.36,3.02]:
    coords = []
    for y,r in [(4.13,1.16),(3.65,1.34),(2.44,1.95),(2.07,2.1),(1.2,2.47),(0.08,3.08)]:
        a += rng.uniform(-0.18,0.18)
        for offset in (-0.061,0.061):
            coords.append((vx+r*math.cos(a+offset),vz+r*math.sin(a+offset),y))
    mesh('熔岩',coords,[(i,i+1,i+3,i+2) for i in range(0,10,2)],'ff8524')
for side in (-1,1):
    for i in range(11):
        x = fx+side*rng.uniform(4.48,6.92)
        z = fz+rng.uniform(-2.3,3.2)
        h = rng.uniform(0.53,2.67)
        cone(x,z,0,0.58,0.51,h,'744044',6)
        cone(x,z,h,0.51,0.49,0.16,'b9633a',6)
for i,(width,color) in enumerate([(0.61,'783530'),(0.39,'f04b15'),(0.14,'ffbb32')]):
    trail([(vx+1.8,vz+1.45),(fx+3.38,fz-1.3),(fx+2.8,fz+2.7),(fx+4.26,fz+4.3),(fx+5.45,fz+4.37)],0.099+i*0.006,width,color)
    patch(fx+5.45,fz+4.37,0.099+i*0.006,width+0.24,width+0.09,color)
kx,kz = fx+3.57, fz-1.14
for y,r,top,h,color in [(0,1.42,1.41,0.33,'453445'),(0.33,1.32,1,1.47,'97472d'),(1.8,1.21,1.21,0.25,'f0ac42'),(2.05,1.12,0.52,0.7,'473741'),(2.75,0.56,0.55,1,'843a29'),(3.75,0.72,0.73,0.22,'e5963b')]:
    cone(kx,kz,y,r,top,h,color,10)
for i,color in enumerate(['51313a','f45815','ffd84b']):
    box(kx,kz+1.2+i*0.09,1.28-i*0.18,1.29-i*0.29,0.23,0.98-i*0.19,color,0.08)
for i in range(7):
    box(fx-1.08+i*0.34,fz+3.49,0.14,0.29,0.74,0.12,'6c4544')

# 星晶花园。花瓣状纸层和依次变小的晶簇围出供玩家布置的空地。
for i,color in enumerate(['608f80','807eae','ab95cd','b5abd7']):
    patch(gx,gz,0.016+i*0.023,7.02-0.41*i,5.05-0.48*i,color,0.029,0.045)
for i in range(3):
    patch(gx-3.9,gz-2,0.113+i*0.005,1.82-i*0.31,1.05-i*0.12,['473985','685fc8','6bcce1'][i])
for dx,dz,h in [(-4.34,-2,3.35),(-2.6,-3.6,1.88),(4.92,-1.38,3.7),(5.52,1.29,2.4),(-5.4,0.48,1.42),(2.72,3.5,1.24),(-2.74,3.53,1.2)]:
    for i,color in enumerate(['7553c8','57d6d7','c764ce']):
        crystal(gx+dx+[0,0.58,-0.54][i],gz+dz+i*0.21,0.21+h*0.09,h*[1,0.62,0.46][i],color)
for i in range(13):
    a = math.pi*i/12
    block = box(gx+1.87*math.cos(a),gz-3.45,1.3+1.87*math.sin(a),0.52,0.64,0.51,'ffe7a4' if i%3==0 else '735098',0.043)
for side in (-1,1):
    cone(gx+side*1.86,gz-3.45,0,0.42,0.26,1.3,'553a8d',7)
for dx,dz in [(-4,2.4),(3.14,1.96),(0.6,4.12),(-0.86,-4.14)]:
    mushroom(gx+dx,gz+dz,1.46,'bd4ec0')
    mushroom(gx+dx+0.68,gz+dz+0.44,0.88,'f0809c')

# 西南湖湾。把帆船独立导出，便于交付时驶离码头。
hx,hz = location('harbor')
for i,color in enumerate(['d4ba6a','ffe38e','3a969d','52c5c7','71d9cb']):
    patch(hx,hz,0.021+i*0.014,6.42-i*0.49,4.04-i*0.3,color,0.019)
for i in range(13):
    box(-14.57-i*0.265,9.18,0.24,0.245,1.03,0.12,['c3814b','e9b375'][i%2])
for x in [-14.68,-16,-17.84]:
    for side in [-1,1]:
        cone(x,9.18+side*0.48,0,0.093,0.084,0.55,'845736',7)
boat_start = len(objects)
hull = [(-20.8,10.75),(-18.34,10.75),(-17.8,11.16),(-18.34,11.65),(-20.55,11.65)]
slab('帆船',[(x,z,0.43) for x,z in hull],0.36,'993d32')
slab('船舷',[(x,z,0.49) for x,z in hull],0.075,'f4b448',0.02)
for i in range(4):
    stone(-20.28+i*0.53,11.64,0.316,0.084,'ffecb0')
cone(-19.45,11.17,0.4,0.075,0.06,2.92,'663425',7)
for side in (-1,1):
    sail = mesh('风帆',[(-19.45+side*0.08,11.17,0.76),(-19.45+side*1.21,11.17,0.76),(-19.45+side*0.08,11.14,2.83+side*0.24),(-19.45+side*0.52,11.43,1.23)],[(0,1,3),(1,2,3),(2,0,3)],'ffefca' if side>0 else 'f36637')
    sail.modifiers.new('帆布厚度','SOLIDIFY').thickness = 0.018
mesh('桅杆旗',[(-19.46,11.12,3.21),(-19.46,11.12,3.55),(-20.16,11.09,3.46)],[(0,1,2)],'dc3829')
boat = objects[boat_start:]
for i in range(28):
    x,z = rng.uniform(-20.9,-13.5),rng.uniform(9.26,12.64)
    box(x,z,0.094,rng.uniform(0.12,0.53),0.04,0.012,'d8fff0')
for i in range(3):
    x,z = -20.74+i*2.62,3.75-i*0.55
    patch(x,z,0.025,1.23,1.84,'a5823e',0.025,0.03,16)
    for row in range(5):
        for col in range(6):
            h = rng.uniform(0.28,0.57)
            cone(x+(row-2)*0.42,z+(col-2.5)*0.51,0.024,0.18,0.058,h,['ffcf48','eeb535','ffdf70'][col%3],6)

# 让边缘有连续的高低变化，留出道路和场地的视线。
for x,z,h in [(-10,-13,2.4),(-8.4,-12.48,3.7),(-7.1,-13.7,2.62),(-0.7,-13.14,3.12),(1.8,-13.6,2.41),(4.5,-12.9,3.8),(7.4,-13.34,2.8)]:
    mountain(x,z,2.36,h,['477d47','699c53','d5dd9a'])
for i in range(82):
    x,z = rng.uniform(-23.9,23.9),rng.uniform(-15,15)
    if abs(x-river(z)) < 1.19 or abs(x)<8.9 and abs(z)<6:
        continue
    if abs(x)<22.4 and abs(z)<13 and not (abs(x)<8.19 and abs(z)>8.91):
        continue
    if x>8 and z<-3 or x<-11 and z>7 or 4<x<17 and z>8:
        continue
    pine(x,z,rng.uniform(1.26,3.04),x<-10 and z<0)
for i in range(160):
    x,z = rng.uniform(-24.52,24.52),rng.uniform(-15.61,15.61)
    if abs(x-river(z))<1.05 or (abs(x)<8.5 and abs(z)<5.5) or (x<-11 and z>7):
        continue
    if any((x-cx)**2+(z-cz)**2<16 for cx,cz in [(sx,sz),(fx,fz),(gx,gz)]):
        continue
    for j in range(3):
        stone(x+j*0.23,z,0.093,rng.uniform(0.13,0.33),['438459','699e36','8db04a'][j])
    if i%2:
        stone(x+0.14,z+0.04,0.34,0.12,rng.choice(['ffb042','fff1bb','fc7756']))


def pennants(x,z,end_x,end_z,h,count):
    for px,pz in [(x,z),(end_x,end_z)]:
        cone(px,pz,0,0.075,0.06,h,'8b4d28',7)
        stone(px,pz,h,0.117,'ffb82c')
    def cord(t,drop=0):
        return (x+t*(end_x-x),z+t*(end_z-z),h-0.08-0.35*math.sin(t*math.pi)-drop)
    for i in range(count):
        t = i/count
        panel = [cord(t),cord(t+1/count),cord(t+1/count,0.03),cord(t,0.03)]
        mesh('挂绳',panel,[(0,1,2,3)],'723824')
        triangle = [cord(t+0.1/count),cord(t+0.9/count),cord(t+0.49/count,0.33)]
        mesh('彩旗',triangle,[(0,1,2)],['e95838','ffd250','279e92','fff0b6'][i%4])


def lamp(x,z):
    cone(x,z,0,0.15,0.12,0.26,'925331',7)
    cone(x,z,0.26,0.07,0.064,0.79,'784731',7)
    cone(x,z,1.05,0.16,0.22,0.33,'ffe687',6)
    cone(x,z,1.39,0.29,0.035,0.24,'326457',6)
    stone(x,z,1.65,0.064,'ffbc42')


def barrel(x,z,y,size):
    cone(x,z,y,size*0.58,size*0.62,size,'b56337',10)
    for t in [0.19,0.78]:
        cone(x,z,y+size*t,size*0.65,size*0.65,size*0.12,'61443a',10)
    cone(x,z,y+size,size*0.58,size*0.52,0.035,'e6ac58',10)


# 码头、灯塔、集市路标和路边仓储。尽量沿纸层边缘陈设，给造物留出空地。
lx,lz = hx-3.95,hz-3.19
for y,r,top,height,color in [(0,1.2,1.1,0.46,'806350'),(0.46,0.86,0.74,0.94,'fff0c6'),(1.4,0.74,0.63,0.94,'d95636'),(2.34,0.63,0.55,0.87,'fff0c6'),(3.21,0.83,0.83,0.19,'335557'),(3.4,0.49,0.49,0.75,'ffdb64'),(4.15,0.72,0.031,0.63,'d9532f')]:
    cone(lx,lz,y,r,top,height,color,12)
for i in range(6):
    a = i*math.pi/3
    cone(lx+0.51*math.cos(a),lz+0.51*math.sin(a),3.35,0.039,0.039,0.84,'704232',6)
for y,dz in [(1.03,0.77),(2.02,0.65),(2.93,0.55)]:
    box(lx,lz+dz,y,0.24,0.12,0.3,'28474a',0.023)
for x,z in [(-15.26,9.37),(-15.9,9.12),(-14.91,8.98)]:
    barrel(x,z,0.24,0.45)
for x,z in [(-5.4,-0.98),(-1.91,-0.99),(3.48,-1.86),(8.98,0.11),(4.43,5.81),(-9.64,3.96),(-17.61,8.77),(gx+2.28,gz-3.09),(gx-2.21,gz-3.21)]:
    lamp(x,z)
pennants(-16.98,7.1,-13.46,8.11,1.99,8)
pennants(-6.7,-3.2,-2.85,-4.9,2.18,11)
pennants(1.42,-4.3,4.6,-4.88,1.89,9)
pennants(0.64,5.15,3.72,5.19,1.12,8)
pennants(sx-4.02,sz-2.21,sx-0.91,sz-3.17,2.8,8)
for x,z in [(7.16,-2.66),(-5.97,-0.84),(fx+2.08,fz-2.4),(-11.71,5.31)]:
    barrel(x,z,0.08,0.62)
    barrel(x+0.54,z+0.43,0.08,0.44)

# 沿水岸铺芦苇和卵石。水面保留空隙，露出水流和纸边。
for i in range(41):
    z = rng.uniform(-14.1,14.4)
    if abs(z) < 1.41 or abs(z-3) < 1.2:
        continue
    x = river(z) + rng.choice([-1,1])*rng.uniform(0.73,1.15)
    for j in range(4):
        h = rng.uniform(0.19,0.56)
        cone(x+j*0.075,z+0.06*(j%2),-0.04,0.093,0.005,h,['4e8f55','80ab39','91ac31'][j%3],4)
    cone(x+0.1,z,0,0.026,0.02,0.54,'547434',5)
    cone(x+0.1,z,0.51,0.06,0.05,0.21,'b15f26',6)
for i in range(34):
    t = rng.uniform(0,math.tau)
    x,z = hx+4.69*math.cos(t), hz+2.97*math.sin(t)
    stone(x,z,0.12,rng.uniform(0.12,0.33),'d8bc7c')
    cone(x+0.16,z,0.06,0.13,0.02,rng.uniform(0.22,0.54),'659748',5)
for i in range(12):
    t = (i+0.2)*math.tau/12
    x,z = hx+3.96*math.cos(t),hz+2.24*math.sin(t)
    cone(x,z,0.102,0.24,0.23,0.032,'539859',10)
    if i%3 == 0:
        for j in range(5):
            cone(x+0.08*math.cos(j*1.257),z+0.08*math.sin(j*1.257),0.14,0.045,0.09,0.095,'ffb0ad',5)

# 雪松下的雪堆、赤岩边缘的矿脉和晶簇旁的金色碎片。
for i in range(45):
    a = rng.uniform(0,math.tau)
    x,z = sx+5.91*math.cos(a),sz+4.49*math.sin(a)
    if x<sx-1.6 and x>sx-3.45 or z>sz+3.4 and x>sx and x<sx+4:
        continue
    stone(x,z,0.083,rng.uniform(0.19,0.51),'ecfbf9')
    stone(x+0.21,z+0.24,0.099,rng.uniform(0.11,0.26),'bfebf0')
for i in range(27):
    a = rng.uniform(0,math.tau)
    x,z = fx+5.49*math.cos(a),fz+4.21*math.sin(a)
    for j in range(3):
        stone(x+0.25*j,z+0.14*(j%2),0.13,rng.uniform(0.14,0.41),['824334','a45038','693941'][j])
    if i%2:
        stone(x+0.29,z,0.34,0.14,'ffa92f')
for i in range(7):
    box(fx+3.14+0.141*i,fz+1.5,0.31,0.079,0.08,0.81,'60302d')
for i in range(44):
    t = rng.uniform(0,math.tau)
    x,z = gx+rng.uniform(4.1,5.51)*math.cos(t),gz+3.56*math.sin(t)
    for j in range(3):
        cone(x+j*0.132,z+rng.uniform(-0.18,0.18),0.07,0.088,0.006,rng.uniform(0.13,0.34),['92549f','eb81bb','fff592'][j],4)


# 书外是一张可从任意方向观看的手工桌。桌面与装饰都在书页下面，不参与落点拾取。
desk_start = len(objects)
table_y = -1.563
box(0,0,table_y,360,360,0.31,'124c49')


def pencil(x, z, angle, length, color):
    axis = Vector((math.cos(angle), -math.sin(angle), 0))
    base = Vector((x,-z,table_y+0.309))
    for offset, radius, tip, distance, paint in [(0,0.33,0.33,length,color),
            (length,0.33,0.077,1.14,'f7bb72'),(length+1.14,0.077,0.007,0.36,color),
            (-0.484,0.34,0.34,0.484,'ffd269'),(-0.918,0.31,0.31,0.444,'fc7756')]:
        obj = cone(0,0,0,radius,tip,distance,paint,8)
        obj.rotation_euler = axis.to_track_quat('Z','Y').to_euler()
        obj.location = base+axis*offset


def gold_star(x,z,r,phase):
    edge = []
    for i in range(10):
        a = i*math.pi/5+phase
        scale = r if i%2 == 0 else r*0.44
        edge.append((x+scale*math.cos(a),z+scale*math.sin(a),table_y+0.069))
    slab('烫金星',edge,0.055,'ebad36',0.013)


def paper_leaf(x,z,a,length,width,y,paint):
    def local(t,s,h):
        return (x+math.cos(a)*length*t-math.sin(a)*width*s, z+math.sin(a)*length*t+math.cos(a)*width*s, y+h)
    edge = [local(0,0,0),local(0.39,0.88,0.046),local(0.72,0.67,0.09),local(1,0,0.146),
            local(0.72,-0.67,0.09),local(0.39,-0.88,0.046),local(0.53,0,0.325)]
    leaf = mesh('折纸叶片',edge,[(i,6,(i+1)%6) for i in range(6)],paint)
    leaf.modifiers.new('纸厚','SOLIDIFY').thickness = 0.032


def daisy(x,z,size,petals,paint):
    for i in range(petals):
        paper_leaf(x,z,i*math.tau/petals,size,3.8*size/petals,table_y+0.239,paint)
    cone(x,z,table_y+0.253,size*0.351,size*0.261,0.342,'f69b16',12)
    for i in range(8):
        a = i*math.pi/4
        stone(x+size*0.172*math.cos(a),z+size*0.172*math.sin(a),table_y+0.637,size*0.068,'ffe677')


for x,z,turn,color in [(-30.6,16.41,-0.71,'dfa329'), (-29.3,18.33,-0.79,'ed5431'),
                       (30.9,-15.9,2.19,'459aa1'),(32.1,-13.9,2.13,'73ba63')]:
    pencil(x,z,turn,8.84,color)
for x,z,phase in [(-27.3,-12.6,-0.92),(-21.6,-19.6,0.14),(22.2,20.38,3.63),(28.2,13.82,2.86),(-9.5,21.7,3.1)]:
    for i in range(11):
        paper_leaf(x,z,phase-2.47+0.405*i,2.85+(i%3)*0.83,0.973,table_y+0.103,
                   ['93bb62','397a61','79a343','e5b434'][i%4])
    daisy(x,z,2.479,11,'f98529' if x<0 else 'ffba32')
    daisy(x-2.13,z+1.322,1.189,7,'ffecbd')
    daisy(x+2.371,z-1.141,0.947,8,'fff3d1')
for i in range(98):
    x,z = rng.uniform(-33,33),rng.uniform(-29,29)
    if abs(x)>26.78 or abs(z)>18.981:
        gold_star(x,z,rng.uniform(0.111,0.57),i)

# 黄铜罗盘、墨水瓶与蜡封。
x,z=9.19,-23.01
for i,(r,color) in enumerate([(3.582,'8a4725'),(3.479,'e7a22c'),(3.264,'fcda84'),(3.081,'153e41'),(2.81,'f7deb0')]):
    cone(x,z,table_y+0.063*i,r,r,0.096,color,48)
for i in range(32):
    a = math.tau*i/32
    span = 0.366 if i%4==0 else 0.183
    tick = box(0,0,0,span,0.067,0.079,'9d5030')
    tick.location = (x+math.cos(a)*(2.58-span/2),-z-math.sin(a)*(2.58-span/2),table_y+0.407)
    tick.rotation_euler.z = -a
for i in range(8):
    a = i*math.pi/4+0.331
    radius = 2.27 if i%2 == 0 else 1.265
    points = [(x+r*math.cos(a+d), z+r*math.sin(a+d),table_y+0.411) for r,d in [(0.395,-0.739),(radius,0),(0.395,0.739)]]
    slab('罗盘指针',points,0.079,'c73825' if i==6 else '216461')
cone(x,z,table_y+0.396,0.429,0.297,0.185,'ce7628')
for x,z,paint in [(-2,22.351,'315e80'),(-4.27,23.149,'e87c25'),(17.93,-20.51,'a83431')]:
    cone(x,z,table_y,1.036,0.92,0.977,paint,8)
    cone(x,z,table_y+0.95,0.737,0.604,0.395,'ffda82',12)
    cone(x,z,table_y+1.326,0.532,0.497,0.331,'94432a',10)
desk = objects[desk_start:]

# 草屑与田埂使用实际折面，水道、道路和建设地台覆盖在其上。
for shade in ['fef4ac','d5e88c','77a745','94b543']:
    points, triangles = [], []
    for i in range(701):
        x,z = rng.uniform(-24.6,24.6),rng.uniform(-15.7,15.7)
        if abs(x-river(z))<0.829: continue
        j = len(points)
        size = rng.uniform(0.026,0.103)
        points.extend([(x-size,z,0.006),(x,z+0.041,0.006),(x+size,z,0.007),(x,z-0.039,0.01)])
        triangles.extend([(j,j+1,j+2),(j+2,j+3,j)])
    mesh('草地纸纤维',points,triangles,shade)

# 田园、牧场和机械工坊各有专属屋顶与门前陈列。
for site,(x,z,color) in enumerate(shops):
    start = len(objects)
    for side in (-1,1):
        box(x+side*0.521,z+0.699,0.936,0.427,0.247,0.097,'703126')
        for j in range(3):
            px = x+side*0.521+(j-1)*0.115
            stone(px,z+0.708,1.015,0.103,'42854b')
            stone(px,z+0.767,1.063,0.063,['ffcd39','fff8cf','fa7164'][j])
    if site == 0:
        for j in range(4):
            box(x-0.612+j*0.353,z+1.021,0.494,0.326,0.297,0.164,'a45224')
            for k in (-1,1): stone(x-0.612+j*0.353+0.074*k,z+1.019,0.619,0.091,['ef3428','fdd346'][j%2])
    elif site == 1:
        cone(x-0.786,z-0.326,0.235,0.36,0.33,1.959,'efd59c')
        cone(x-0.786,z-0.326,2.191,0.435,0.029,0.621,'b63824')
        for y in (0.793,1.647,2.078): cone(x-0.786,z-0.326,y,0.358,0.351,0.048,'883826')
    elif site == 2:
        for i in range(2):
            cone(x-0.637+0.279*i,z-0.273,1.47,0.11,0.105,0.949+i*0.245,'355667')
            for j in range(3): cone(x-0.637+0.279*i,z-0.273,2.087+0.143*j+0.239*i,0.135,0.135,0.057,'ffa035')
    elif site == 3:
        for side in (-1,1):
            for i in range(7):
                box(x+side*(0.067+i*0.141),z,2.12-i*0.11,0.192,1.652,0.128,'e5f7f2',0.024)
    elif site == 4:
        for j in range(2):
            cone(x+0.716,z+0.89,0.358+j*0.251,0.246,0.215,0.224,'934423',7)
        cone(x+0.716,z+0.89,0.833,0.173,0.017,0.348,'ff9f1d',7)
    else:
        for side in (-1,1):
            cone(x+side*0.734,z+0.905,0.273,0.128,0.129,0.425,'9754b4',6)
            cone(x+side*0.734,z+0.905,0.696,0.129,0.014,0.196,'81fffd',6)
        cone(x,z,2.12,0.358,0.036,0.795,'9f63c6',7)
        stone(x,z,2.98,0.129,'ffd86d')
    buildings[f'Site{site}Tier3'].extend(objects[start:])


def join(parts, name):
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    bpy.context.object.name = name


# 保留风车枢轴，地表单独供射线拾取，余下的静态几何按材质合并。
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.object.convert(target='MESH')
separate = set(rotor + wheel + boat + ground + desk)
for parts in buildings.values():
    separate.update(parts)
join([obj for obj in objects if obj not in separate], 'Orchard')
for name, parts in buildings.items():
    join(parts, name)
join(desk, 'Desk')
join(ground, 'Ground')
join(boat, 'Boat')
bpy.context.scene.cursor.location = (-19.45,-11.17,0.38)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
join(wheel, 'Wheel')
bpy.context.scene.cursor.location = (wheel_x, -wheel_z, 1.17)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
join(rotor, 'Rotor')
bpy.context.scene.cursor.location = hub
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
output = root / 'public/assets/garden/orchard.glb'
output.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', export_yup=True, export_apply=True)
