"""用 Blender 构建立体绘本舞台。模型坐标为横向、高度、朝向观者的纵深。"""
import math
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1]
assets = root / 'public/assets/theatre'
assets.mkdir(parents=True, exist_ok=True)
rng = random.Random(2027)
paint = bpy.data.materials.new('彩纸')
paint.use_nodes = True
shader = paint.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = 0.86
pigment = paint.node_tree.nodes.new('ShaderNodeVertexColor')
pigment.layer_name = 'Color'
paint.node_tree.links.new(pigment.outputs['Color'], shader.inputs['Base Color'])
verts, faces, colors = [], [], []
smooth_faces = []
cream, paper, gold, amber = 'ffdfa0', 'fff5d9', 'ffcb3b', 'ee8432'
red, wine, plum, ink = 'e9443a', 'a82739', '622d52', '173451'
pine, fern, lime, mint = '116152', '489a48', 'acd03e', '54ddbe'
sky, blue, teal, navy = '81e5f7', '337dce', '10898e', '254277'
bark, sand, violet, rose = '93422d', 'f9b960', '8961cb', 'f5748d'


def solid(rows, color, smooth=False):
    count = len(rows[0])
    first = len(verts)
    for row in rows:
        verts.extend((x, -z, y) for x, y, z in row)
    last = len(verts) - count
    faces.append(tuple(range(first, first + count)))
    faces.append(tuple(reversed(range(last, last + count))))
    # 圆弧的侧面共享法线，端盖和折纸切边各自保留平面法线。
    if smooth:
        smooth_faces.extend(range(len(faces), len(faces)+last-first))
    for base in range(first, last, count):
        for i in range(count):
            a, b = base+i, base+(i+1)%count
            faces.append((a, a+count, b+count, b))
    colors.extend((tuple(c / 255 for c in bytes.fromhex(color)) + (1.0,)) * (len(verts)-first))


def finish(name):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    for index in smooth_faces:
        data.polygons[index].use_smooth = True
    smooth_faces.clear()
    attr = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    attr.data.foreach_set('color_srgb', colors)
    editable = bmesh.new()
    editable.from_mesh(data)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.to_mesh(data)
    editable.free()
    data.materials.append(paint)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    verts.clear()
    faces.clear()
    colors.clear()


def plate(points, z, thickness, color):
    solid([[(x,y,z+dz) for x,y in points] for dz in (-thickness/2,thickness/2)], color)


def box(x, y, z, w, h, d, color):
    plate([(x+i*w/2,y+j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]], z, d, color)


def spindle(x, y, z, profile, color, n=10, depth=1, smooth=False):
    circle = [(math.cos(i*math.tau/n), math.sin(i*math.tau/n)) for i in range(n)]
    solid([[(x+r*a,y+h,z+r*b*depth) for a,b in circle] for h,r in profile], color, smooth)


def cone(x, y, z, r, top, h, color, n=10):
    spindle(x,y,z,[(0,r),(h,max(top,0.002))],color,n,smooth=n >= 8)


def puff(x, y, z, r, h, color, depth=0.85):
    # 按轮廓大小分配经纬线，花蕊等细节无需使用整片云的细分密度。
    extent = max(r,h)
    sides, rings = (22,13) if extent >= 1 else (14,9) if extent >= 0.4 else (9,5)
    profile = []
    for i in range(rings):
        angle = math.pi*((i+0.5)/rings-0.5)
        profile.append((h*math.sin(angle),r*math.cos(angle)))
    spindle(x,y,z,profile,color,sides,depth,smooth=True)


def line(start, end, width, color, n=7):
    axis = (Vector(end)-Vector(start)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [(u*math.cos(i*math.tau/n)+v*math.sin(i*math.tau/n))*width for i in range(n)]
    solid([[Vector(point)+delta for delta in ring] for point in (start,end)],color)


def medallion(x,y,z,r,color,n=12):
    line((x,y,z-0.04),(x,y,z+0.04),r,color,n)


def star(x,y,z,size,color):
    edge = []
    for i in range(10):
        a = i*math.pi/5
        r = size if i%2 == 0 else size*0.47
        edge.append((x+r*math.sin(a),y+r*math.cos(a)))
    plate(edge,z,size*0.25,color)


def bunting(x,y,z,span):
    for i in range(11):
        t = i/11
        left = (x+span*t,y-0.56*math.sin(math.pi*t),z)
        right = (left[0]+span/11,y-0.56*math.sin(math.pi*(i+1)/11),z)
        line(left,right,0.022,bark)
        plate([left[:2],right[:2],(left[0]+span/22,left[1]-span/17)],z,0.035,[red,gold,teal,cream][i%4])


def fir(x,y,z,s,snow=False):
    cone(x,y,z,s*0.08,s*0.058,s*0.7,bark)
    for i,c in enumerate([pine,'237e58','55a646']):
        radius = (0.36-0.053*i)*s
        base = y+(0.21+0.24*i)*s
        spindle(x,base,z,[(0,radius*0.88),(s*0.025,radius),(s*0.09,radius*0.95),
                          (s*0.46,radius*0.32),(s*0.58,radius*0.06)],c,12,smooth=True)
        if snow:
            cone(x,base+s*0.1,z,radius*0.93,0,s*0.51,paper,8)


def tower(x,y,z,s,roof):
    cone(x,y,z,0.55*s,0.47*s,2.2*s,cream,24)
    for i,c in enumerate([sand,red if roof==red else teal,cream]):
        cone(x,y+(1.86+0.12*i)*s,z,(0.54+0.04*i)*s,(0.56+0.04*i)*s,0.12*s,c,24)
    for side in (-1,1):
        wx = x+side*0.23*s
        box(wx,y+1.45*s,z+0.439*s,0.127*s,0.34*s,0.09*s,ink)
        medallion(wx,y+1.62*s,z+0.45*s,0.064*s,ink)
        box(wx,y+1.28*s,z+0.46*s,0.185*s,0.045*s,0.11*s,sand)
    spindle(x,y+2.22*s,z,[(0,0.74*s),(s*0.04,s*0.78),(s*0.11,s*0.74),
                         (s*0.25,s*0.59),(s*0.48,s*0.46),(s*1.57,0.03*s)],roof,28,smooth=True)
    cone(x,y+2.2*s,z,0.72*s,0.747*s,0.046*s,gold,28)
    cone(x,y+3.74*s,z,0.022*s,0.022*s,0.56*s,bark)
    puff(x,y+3.75*s,z,0.084*s,0.096*s,gold)
    plate([(x,y+4.33*s),(x+0.67*s,y+4.13*s),(x,y+3.98*s)],z,0.03,gold if roof==red else red)


def cottage(x,y,z,s,roof):
    box(x,y+0.59*s,z,1.59*s,1.18*s,1.27*s,cream)
    box(x+0.45*s,y+1.54*s,z-0.15*s,0.26*s,1.11*s,0.33*s,bark)
    plate([(x-1.04*s,y+1.05*s),(x+1.04*s,y+1.05*s),(x,y+2.01*s)],z,1.56*s,roof)
    for side in (-1,1):
        line((x,y+2.01*s,z+0.78*s),(x+side*1.04*s,y+1.05*s,z+0.78*s),0.044*s,sand,10)
    line((x,y+2.01*s,z-0.78*s),(x,y+2.01*s,z+0.78*s),0.053*s,roof,10)
    medallion(x,y+1.42*s,z+0.792*s,0.19*s,paper)
    medallion(x,y+1.42*s,z+0.814*s,0.126*s,ink)
    box(x,y+0.36*s,z+0.649*s,0.33*s,0.72*s,0.069*s,bark)
    for side in (-1,1):
        box(x+side*0.50*s,y+0.65*s,z+0.649*s,0.32*s,0.39*s,0.061*s,teal)
        box(x+side*0.50*s,y+0.65*s,z+0.691*s,0.049*s,0.39*s,0.03*s,paper)
        box(x+side*0.50*s,y+0.65*s,z+0.691*s,0.33*s,0.048*s,0.03*s,paper)


# 书脊两侧纸层向上翻卷，封面压出镶边，前方留出书签。
for side in (-1,1):
    for i in range(8):
        w = 8.32 if i==0 else 8.12-0.034*i
        h = -0.88+i*0.11
        rows = []
        for j in range(15):
            t = j/14
            height = h+0.35*math.sin(math.pi*t)*(i/7)+0.27*t*(i/7)
            depth = 5.18 if i==0 else 4.99-0.014*i
            rows.append([(side*t*w,height+dy,dz*depth) for dy,dz in [(0,-1),(0,1),(-0.17,1),(-0.17,-1)]])
        solid(rows, wine if i==0 else [sand,cream,paper][i%3])
    box(side*4.19,-0.89,5.195,8.1,0.048,0.035,gold)
    for x in (0.43,7.99):
        box(side*x,-0.919,5.22,0.132,0.206,0.086,gold)
plate([(-3.4,0.24),(-2.44,0.24),(-2.44,-1.76),(-2.92,-1.43),(-3.4,-1.76)],5.072,0.15,red)
star(-2.92,-0.55,5.185,0.34,gold)
finish('Book')

# 两岸间的折纸溪谷与栈桥。
for side in (-1,1):
    for i in range(12):
        x = side*rng.uniform(1.2,6.08)
        z = rng.uniform(-3.21,2.63)
        puff(x,0.28,z,1.54,0.61,rng.choice([fern,lime,'7fbd3e']),0.84)
    puff(side*3.63,0.31,0,3.25,0.61,'96c63e',1.2)
for i in range(16):
    z = i*0.565-4.13
    x = math.sin(z)*0.46
    puff(x,0.428,z,1.02,0.078,teal if i%2 else '35bfd2',0.65)
    box(x+0.44*math.cos(i),0.512,z,0.43,0.01,0.049,sky)
for i in range(15):
    x = (i-7)*0.22
    y = 1.04-0.121*x*x
    box(x,y,1.31,0.213,0.17,1.34,amber if i%2 else sand)
    for side in (-1,1):
        z = 1.31+side*0.58
        if i%2==0: cone(x,y,z,0.052,0.047,0.46,bark)
        puff(x,y+0.46,z,0.136,0.056,bark)
for x,z,s in [(-5.65,-2.54,3.25),(-4.29,-2.94,2.69),(5.27,-2.49,2.97),(4.1,-2.86,3.88),(-6.03,0.63,1.72),(5.77,0.87,1.89)]:
    cone(x,0.44,z,s*0.55,s*0.12,s*0.8,teal,18)
    spindle(x,0.44+s*0.66,z,[(0,s*0.221),(s*0.29,s*0.062),(s*0.33,s*0.036),
                              (s*0.34,s*0.012)],paper,18,smooth=True)
for i in range(31):
    side = rng.choice([-1,1])
    fir(side*rng.uniform(1.39,6.44),0.64,rng.uniform(-3.25,-0.55),rng.uniform(0.91,2.45))
for i in range(55):
    x = rng.choice([-1,1])*rng.uniform(1.43,5.69)
    z = rng.uniform(1.58,3.14)
    puff(x,0.74,z,0.191,0.243,fern)
    puff(x,0.983,z,0.125,0.121,rng.choice([gold,red,paper,rose]))
cottage(-4.06,0.8,0.08,1.29,red)
cottage(-2.22,0.8,-0.55,0.86,teal)
bunting(-4.12,3.07,0.84,6.18)
finish('Valley')

tower(0,0,-0.5,1.49,red)
box(0,0.88,0,2.63,1.76,1.22,paper)
for i in range(7): box(-1.29+i*0.43,1.86,0.48,0.226,0.38,0.32,cream)
for side in (-1,1): tower(side*1.36,0,0.26,0.93,teal)
box(0,0.46,0.63,0.93,0.92,0.11,bark)
medallion(0,0.91,0.65,0.46,bark)
star(0,0.79,0.762,0.328,gold)
finish('Keep')

# 空中信使的分色气囊、吊篮与系索。
for i in range(12):
    a = i*math.tau/12
    puff(0.78*math.cos(a),2.39,0.78*math.sin(a),0.487,1.34,[red,cream,amber,paper][i%4],1)
    if i%2==0:
        line((0.34*math.cos(a),0.53,0.34*math.sin(a)),(0.77*math.cos(a),1.46,0.77*math.sin(a)),0.016,bark)
puff(0,3.48,0,0.79,0.24,red,1)
cone(0,3.67,0,0.37,0.35,0.08,gold,24)
cone(0,1.12,0,0.48,0.91,0.57,red,12)
cone(0,1.18,0,0.557,0.662,0.14,gold,12)
spindle(0,0,0,[(0,0.25),(0.05,0.32),(0.47,0.41)],bark,18,smooth=True)
for i in range(4):
    r = 0.34+0.021*i
    cone(0,0.09+i*0.1,0,r,r+0.01,0.042,sand,18)
spindle(0,0.45,0,[(0,0.41),(0.03,0.45),(0.11,0.45),(0.14,0.41)],gold,18,smooth=True)
star(0,2.42,1.271,0.47,gold)
finish('Messenger')
for x,y,s in [(-0.94,0.15,0.59),(-0.28,0.44,0.83),(0.49,0.31,0.74),(1.17,0.1,0.45)]:
    puff(x,y,0,s,s*0.74,paper)
finish('Cloud')
star(0,0,0,0.5,gold)
finish('GuidingStar')
for side in (-1,1):
    plate([(0,0),(side*0.37,0.33),(side*1,0.39),(side*0.41,0.22),(0,-0.12)],0,0.105,paper)
finish('Gull')

# 封面远城。岛面为原点，岩柱和彩纸瀑布从草坪下沿垂落。
def island(x, y, z, r):
    spindle(x,y,z,[(-0.69*r,0.13*r),(-0.42*r,0.64*r),(-0.12*r,0.98*r),(0,r)],'63748c',11,0.72)
    for i in range(9):
        a = i*math.pi/8
        height = r*(0.33+0.33*math.sin(a)**2+0.13*math.cos(5*a))
        cone(x+0.79*r*math.cos(a),y-height,z+0.53*r*math.sin(a),0.022,r*0.23,height-0.12*r,
             ['526586','80849b','778398'][i%3],6)
    spindle(x,y,z,[(-0.21*r,0.89*r),(-0.08*r,1.05*r),(0,1.01*r)],fern,13,0.76)
    spindle(x,y,z,[(-0.07*r,1.06*r),(0.02*r,r)],lime,13,0.77)


island(-0.6,0,0,3.24)
island(5.5,0,-0.26,1.02)
for i in range(3):
    x = 2.16+i*1.1
    arch = [(x+0.47*math.cos(j*math.pi/10),-0.68+0.62*math.sin(j*math.pi/10)) for j in range(11)]
    plate([(x-0.55,-0.68),(x-0.55,0.18),(x+0.55,0.18),(x+0.55,-0.68),*arch],-0.37,0.49,cream)
    box(x,0.22,-0.37,1.1,0.09,0.62,sand)
    for j in range(3):
        box(x-0.37+j*0.37,0.33,-0.1,0.17,0.16,0.12,paper)
tower(5.45,0,-0.26,0.46,teal)
for x,y,z,s,roof in [(-1.71,0,-0.38,0.74,teal),(-0.45,0,-0.6,1.12,red),
                     (0.76,0,-0.45,0.82,teal),(-1.36,0,0.64,0.51,red),(0.3,0,0.68,0.54,red)]:
    tower(x,y,z,s,roof)
box(-0.5,0.83,0.35,1.86,1.66,0.91,paper)
medallion(-0.5,1.19,0.82,0.32,teal)
star(-0.5,1.19,0.91,0.24,gold)
box(-0.5,0.31,0.84,0.55,0.62,0.11,ink)
medallion(-0.5,0.62,0.84,0.27,ink)
for x,z,s in [(-2.51,0.26,0.63),(-1.76,1.36,0.39),(1.21,0.39,0.5)]:
    cottage(x,0,z,s,amber)
for x,z,s in [(-3.37,0,1.38),(-3,1,0.98),(-2.46,1.39,1.42),(1.02,1.34,1.12),(1.89,0.34,1.71),(5.93,0.13,0.96)]:
    fir(x,0,z,s)
for x,w,h,c in [(-0.87,0.37,2.37,'39c6d7'),(-0.49,0.42,2.96,sky),(-0.14,0.32,2.63,'40d7d6'),(0.09,0.14,1.89,paper)]:
    solid([[(x+dx,y,z+dz) for dx,dz in [(-w/2,0),(w/2,0),(w/2,0.08),(-w/2,0.08)]]
           for y,z in [(0.085,0.94),(0.09,2.43),(-0.1,2.65),(-h,2.73)]],c)
for x,y,s in [(-1,-2.35,0.43),(-0.42,-2.78,0.64),(0.09,-2.54,0.47),(0.64,-2.35,0.29)]:
    puff(x,y,2.75,s,s*0.66,paper)
finish('SkyCity')

# 风车岛与主城错开景深，帆叶绕轴心独立转动。
island(0,0,0,1.54)
cone(0,0,0,0.64,0.4,1.57,cream)
cone(0,1.54,0,0.64,0.02,0.71,red)
cottage(-0.87,0,0.21,0.43,teal)
fir(0.96,0,0.18,1.42)
finish('MillIsland')
for side in (-1,1):
    box(side*0.68,0,0,1.36,0.08,0.09,bark)
    box(0,side*0.68,0,0.08,1.36,0.09,bark)
    box(side*0.87,side*0.14,0,0.94,0.26,0.05,paper)
    box(-side*0.14,side*0.87,0,0.26,0.94,0.05,paper)
medallion(0,0,0.1,0.19,gold)
finish('MillSails')

# 云海的明暗面由同一盏舞台灯照亮。前后两排错开云峰。
for i,h in enumerate([1.28,0.87,1.44,0.76,0.5,1.07,0.77,0.44,0.95,1.57,1.06,1.72]):
    x = (i-5.5)*1.46
    puff(x,0,0,1.62,h,'fffaf4')
    puff(x+0.64,-0.28,0.95,1.24,0.65*h,'e6efff')
finish('CloudBank')

# 远、中、近景分别导出，运行时用同一正交相机产生分层视差。
palettes = {
    'jungle': ('6099ae','407e73','8bbf41','4e8e36','ad5736'),
    'snow': ('8494c7','397c9a','eefafc','84c6e2','526b97'),
    'desert': ('d37656','b94633','ffdb7a','ee9344','b34f34'),
    'cave': ('39345e','214663','70bfbd','337485','312a51'),
    'volcano': ('7c3549','49253b','f67435','a7382a','351e35'),
}


def shard(x,y,z,s,color):
    spindle(x,y,z,[(0,s*0.36),(s*1.54,s*0.29),(2*s,0.009)],color,5)


for theme,(far,mid,turf,edge,soil) in palettes.items():
    for i in range(15):
        x = (i-7)*2.49
        h = rng.uniform(3.2,8.4)
        if theme=='cave':
            shard(x,0,0,h/2,far if i%2 else '534378')
            cone(x,9.1-h*0.51,0,0.02,1.79,h*0.7,far,7)
        elif theme=='desert':
            puff(x,0,0,5.31,h*0.71,far if i%2 else 'eb9960')
        else:
            cone(x,0,0,h*0.71,0.41,h,far,8)
            cone(x,h*0.74,0,h*0.183+0.42,0.21,h*0.31,paper if theme!='volcano' else red,8)
    finish(theme+'-peaks')
    for i in range(21):
        x = (i-10)*1.57
        puff(x,0,0,3.5,rng.uniform(1.73,3.62),mid)
        if theme in ('jungle','snow'):
            fir(x,1.11,1,rng.uniform(1.38,3.51),theme=='snow')
        elif theme=='desert':
            cone(x,0,1,2.51,0,4.81,sand if i%2 else amber,4)
        elif theme=='cave':
            for j,c in enumerate([violet,teal,sky]):
                shard(x+0.41*j,0.35,1.4,rng.uniform(0.33,1.9),c)
        else:
            cone(x,0,1,rng.uniform(0.7,1.33),0.31,rng.uniform(1.18,3.69),plum,6)
            cone(x,0,1.66,0.43,0.17,rng.uniform(0.3,1.79),red,6)
    finish(theme+'-ridge')
    # 模块顶面 y=0，宽度 4，对齐关卡数据中的静态刚体。
    box(0,-0.23,0,4,0.39,0.83,soil)
    box(0,-0.114,0,4,0.109,0.88,edge)
    box(0,-0.047,0,4,0.094,0.96,turf)
    for i in range(10):
        x = -1.8+i*0.4
        plate([(x-0.2,-0.12),(x+0.2,-0.12),(x,-rng.uniform(0.18,0.31))],0.424,0.04,edge)
        box(x,-0.043,0.482,0.17,0.032,0.008,cream if theme!='snow' else paper)
    finish(theme+'-ledge')
    box(0,-2.13,0,4,4.2,0.78,soil)
    for i in range(6):
        box(0,-0.26-i*0.24,0.039,4,0.23,0.72,[edge,soil,cream,sand,cream,paper][i])
    for i in range(15):
        x = rng.uniform(-1.81,1.81)
        puff(x,rng.uniform(-0.47,-0.14),0.392,rng.uniform(0.045,0.138),0.052,soil,0.15)
    box(0,-1.64,0,4,0.23,0.92,wine)
    box(0,-1.64,0.47,4,0.031,0.03,gold)
    finish(theme+'-pages')
    # 具备同色轮廓的区域地标用于关卡图册及实际游玩场景。
    if theme=='jungle':
        cottage(0,0,0,1.55,red)
        tower(-1.59,0,-0.45,0.85,teal)
        fir(1.57,0,0.21,1.56)
    if theme=='snow':
        cottage(0,0,0,1.47,blue)
        for side in (-1,1):
            fir(side*1.55,0,0,2.69+side*0.45,True)
            line((side*1.57,1.59,1.19),(0,3.05,1.19),0.133,paper)
        for i in range(3): puff(0.66+i*0.29,3.19+i*0.39,0,0.25+i*0.1,0.26,paper)
    if theme=='cave':
        box(0,0.88,0,2.35,1.76,1.21,ink)
        medallion(0,1.75,0.49,1.205,ink)
        for i in range(13):
            angle = math.pi*i/12
            x,y = math.cos(angle),math.sin(angle)
            line((x*1.07,1.68+y*1.07,0.72),(x*1.45,1.68+y*1.45,0.72),0.191,teal if i%2 else mid)
        for side in (-1,1):
            box(1.27*side,0.83,0.53,0.39,1.66,0.46,teal)
            for i,c in enumerate([violet,sky,mint]): shard(side*(1.16+i*0.4),0,0.94,rng.uniform(0.51,1.25),c)
        line((0,2.85,0.85),(0,1.81,0.85),0.032,gold)
        star(0,1.67,0.86,0.41,gold)
    if theme=='desert':
        for x,h in [(0,2.16),(-1.35,1.43),(1.35,1.25)]:
            box(x,h/2,0,1.45,h,1.53,sand)
            box(x,h,0,1.54,0.23,1.61,red)
            puff(x,h+0.18,0,0.72,0.81,teal)
            cone(x,h+0.72,0,0.12,0.016,0.62,gold)
            box(x,0.43,0.777,0.58,0.86,0.09,bark)
            medallion(x,0.851,0.813,0.294,bark)
    if theme=='volcano':
        cone(0,0,0,2.12,0.59,2.6,plum,9)
        cone(0,2.34,0,0.82,0.57,0.33,red,9)
        cone(0,2.67,0,0.57,0.48,0.052,gold)
        for i in range(8):
            a = i*math.pi/4
            line((0.689*math.cos(a),2.57,0.689*math.sin(a)),(2.01*math.cos(a),0.17,2.01*math.sin(a)),0.089,amber)
            puff(0.5*math.cos(a),rng.uniform(2.82,3.75),0.31*math.sin(a),0.13,0.171,red if i%2 else gold)
    finish(theme+'-landmark')

# 每关独有的地标也用作地图缩略图。标点关采用铸字招牌，字形直接烘入彩纸网格。
def sign(mark):
    font = bpy.data.curves.new('Type', 'FONT')
    font.body = mark
    font.align_x = 'CENTER'
    font.align_y = 'CENTER'
    font.extrude = 0.045
    font.bevel_depth = 0.012
    font.resolution_u = 5
    obj = bpy.data.objects.new('Type', font)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    low, high = [Vector([fn(v.co[i] for v in mesh.vertices) for i in range(3)]) for fn in (min, max)]
    center = (low + high) / 2
    factor = 1.29 / max(high.x - low.x, high.y - low.y)
    offset = len(verts)
    for v in mesh.vertices:
        x, y, z = v.co - center
        verts.append((x * factor, -0.35 - z, 2.06 + y * factor))
        colors.extend((1.0, 0.96, 0.82, 1.0))
    for p in mesh.polygons:
        faces.append(tuple(offset + i for i in p.vertices))
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(font)


marks = {
    'comma-canopy': ',', 'question-cavern': '?', 'exclaim-snowfield': '!', 'colon-dunes': ':',
    'semicolon-volcano': ';', 'ellipsis-meadow': '...', 'bracket-cave': '[]', 'quote-snow': '"',
    'dash-desert': '-', 'slash-volcano': '/', 'parenthesis-grove': '()', 'asterisk-archive': '*',
    'plus-snowfield': '+', 'equals-desert': '=', 'hashtag-foundry': '#', 'arrow-meadow': '->',
    'ampersand-cavern': '&', 'final-mark': '.',
}
for i, (name, mark) in enumerate(marks.items()):
    accent = [pine, violet, blue, red, plum][i % 5]
    for side in (-1, 1):
        x = 0.95 * side
        box(x, 0.91, 0, 0.36, 1.82, 0.52, cream)
        box(x, 0.22, 0, 0.61, 0.44, 0.72, amber)
        cone(x, 1.73, 0, 0.45, 0.035, 1.05, accent, 7)
        puff(x, 2.77, 0, 0.1, 0.13, gold)
    medallion(0, 2.06, 0.05, 1.18, gold, 24)
    medallion(0, 2.06, 0.15, 1.05, accent, 24)
    sign(mark)
    finish('stage-' + name)

# 天文台、钟楼、铸造厂及市集各有不同的天际线。
for i, name in enumerate(['clockwork', 'syntax-station', 'sky-observatory', 'palindromeda']):
    roof = [red, teal, blue, violet][i]
    tower(-0.97, 0, -0.15, 0.53 + i * 0.06, roof)
    cone(0.26, 0, 0, 0.94, 0.73, 1.87, cream)
    cone(0.26, 1.78, 0, 0.92, 0.96, 0.16, gold)
    puff(0.26, 1.95, 0, 0.91, 0.97, roof, 1)
    if i < 2:
        medallion(0.26, 1.63, 0.96, 0.77, bark)
        medallion(0.26, 1.63, 1.06, 0.65, paper)
        for dx, dy in [(0.36, 0.11), (-0.15, 0.46)]:
            line((0.26, 1.63, 1.14), (0.26 + dx, 1.63 + dy, 1.14), 0.06, ink)
        if i == 1:
            cottage(1.33, 0, 0.06, 0.74, red)
    else:
        line((0.23, 2.27, 0.41), (1.68, 3.43, 0.55), 0.22, navy)
        line((1.29, 3.13, 0.51), (1.72, 3.48, 0.55), 0.33, gold)
        for j in range(i):
            star(-1.3 + j * 0.56, 3.39 + 0.52 * math.sin(j), 0.36, 0.21, gold)
    finish('stage-' + name)

for i, name in enumerate(['frost-fair', 'river-market', 'dune-caravan', 'aurora-camp', 'wildwood-theater']):
    roof = [blue, red, amber, violet, teal][i]
    for j in (-1, 0, 1):
        x = j * 1.32
        h = 1.91 - abs(j) * 0.79
        cone(x, 0, 0, 0.83, 0.71, h, cream, 8)
        cone(x, h, 0, 1.06, 0.019, h * 0.73, roof if j == 0 else [red, teal, blue, gold, rose][i], 8)
        box(x, h/2, 0.75, 0.57, h, 0.05, wine)
        puff(x, h * 1.73, 0, 0.104, 0.12, gold)
    bunting(-1.82, 2.17, 1.06, 3.64)
    if i == 4:
        star(0, 2.24, 0.88, 0.32, gold)
    if i == 3:
        fir(1.81, 0, 0.71, 2.22, True)
    finish('stage-' + name)

for i, name in enumerate(['ember-foundry', 'lava-laboratory', 'final-workshop']):
    for j in range(i + 1):
        x = j * 1.26 - 1.11
        h = 2.74 + math.sin(j * 3.9)
        cone(x, 0, -0.44, 0.41, 0.22, h, plum)
        cone(x, h, -0.44, 0.35, 0.34, 0.24, red)
        puff(x, h + 0.54, -0.44, 0.23, 0.21, cream)
    cottage(0, 0, 0, 1.32, [red, teal, navy][i])
    medallion(0, 0.82, 1.11, 0.72, bark)
    medallion(0, 0.82, 1.21, 0.53, amber)
    star(0, 0.82, 1.29, 0.43, gold)
    finish('stage-' + name)

for i, name in enumerate(['verdant-grove', 'ruined-garden', 'moonlit-cavern', 'crystal-archive', 'sand-scriptorium']):
    for j in range(4):
        x = j - 1.5
        h = 1.69 if i == 1 and j == 0 else 2.33
        cone(x, 0, 0, 0.27, 0.21, h, cream, 7)
        box(x, h, 0, 0.61, 0.24, 0.61, sand)
    plate([(-2, 2.48), (2, 2.48), (0, 3.53)], 0, 0.97, [pine, bark, navy, violet, red][i])
    star(0, 2.86, 0.54, 0.31, gold)
    if i < 2:
        fir(-1.83, 0, 0.58, 2.79 - i)
        fir(1.81, 0, 0.74, 1.65 + i)
    elif i < 4:
        for j in range(5):
            shard(-1.78 + 0.73 * j, 0, 0.55, 0.62 + 0.44 * math.sin(j + i), sky if i == 2 else violet)
    else:
        tower(-1.88, 0, -0.4, 0.91, teal)
    finish('stage-' + name)

# 门、路标和问答小剧场。
for side in (-1,1):
    box(side*0.81,0.79,0,0.32,1.58,0.51,cream)
    for h in (0.18,1.57): box(side*0.81,h,0,0.47,0.174,0.56,amber)
for i in range(13):
    a = math.pi*i/12
    line((0.62*math.cos(a),1.58+0.62*math.sin(a),0),(1.01*math.cos(a),1.58+1.01*math.sin(a),0),0.161,cream if i%2 else sand)
box(0,0.81,-0.15,1.36,1.62,0.08,teal)
medallion(0,1.53,-0.15,0.676,teal)
star(0,1.31,0.12,0.48,gold)
finish('Portal')
for x in (-1,0,1):
    box(x,0.48,0,0.156,0.96,0.22,bark)
    cone(x,0.96,0,0.18,0,0.256,sand,4)
for y in (0.28,0.78): box(0,y,0,2.44,0.17,0.12,sand)
finish('Fence')
fir(0,0,0,1.92)
finish('Fir')
cone(0,0,0,0.01,0.41,1.8,violet,5)
finish('Stalactite')
for i in range(3):
    a = math.pi*i/3
    line((-math.cos(a),-math.sin(a),0),(math.cos(a),math.sin(a),0),0.07,paper)
finish('Snowflake')
medallion(0,0,0,0.5,'ffffff',20)
finish('Contact')
for r,y,h,c in [(3.88,-0.71,0.28,wine),(3.77,-0.43,0.12,gold),(3.69,-0.31,0.17,red),(3.76,-0.14,0.14,cream)]:
    cone(0,y,0,r,r,h,c,40)
cone(0,0,0,3.43,3.43,0.033,'fac979',40)
for i in range(16):
    a = i*math.tau/16
    star(math.cos(a)*3.72,-0.24,math.sin(a)*3.72,0.088,paper)
finish('Podium')
for side in (-1,1):
    x = side*3.82
    cone(x,0,0,0.074,0.064,3.83,bark)
    puff(x,3.81,0,0.147,0.194,gold)
    for i in range(7):
        puff(x+side*i*0.47,0.12,0.39,0.61,0.61+rng.random()*0.75,fern if i%2 else lime)
        puff(x+side*i*0.47,0.87,0.91,0.14,0.141,red if i%2 else paper)
    fir(x*1.39,0,-0.41,4.37)
    fir(x*1.83,0,-0.91,6.06)
bunting(-3.82,3.74,0,7.64)
finish('Curtain')

# 分离的书本、书页和机关保留各自原点，方便运行时视差与动画。
bpy.ops.export_scene.gltf(filepath=str(assets/'theatre.glb'),export_format='GLB',
                          export_yup=True,export_cameras=False,export_lights=False)
print('Exported', len(bpy.context.scene.objects), 'story theatre meshes')
