"""水火、天气、电气、魔法与机械"""

import math

from .shapes import (
    arc,
    bark,
    block,
    blue,
    cone,
    copper,
    coral,
    cream,
    cutout,
    deep,
    face,
    finish,
    gold,
    green,
    honey,
    ink,
    iron,
    lathe,
    lime,
    mint,
    oval,
    part,
    pink,
    red,
    rod,
    sky,
    sphere,
    star,
    stroke,
    studs,
    violet,
    white,
)

# 水滴、火焰与闪电，使用层叠色块做亮边和反光。
for words, shade, light in [('water', '1481d6', '32c7f2'), ('poison', '62378f', 'b962d8')]:
    for i in range(3):
        cone(0, i * 0.051, 0, 0.644 - i * 0.069, 0.631 - i * 0.061, 0.055, [shade, light, white][i], 16)
    lathe(
        0,
        0.119,
        0,
        [(0, 0.253), (0.16, 0.407), (0.38, 0.471), (0.576, 0.416), (0.81, 0.25), (1.292, 0.015)],
        shade,
        14,
    )
    oval(0, 0.655, 0.16, 0.399, 0.459, 0.334, light, 12)
    oval(-0.159, 0.864, 0.434, 0.071, 0.132, 0.038, white)
    sphere(-0.253, 0.668, 0.434, 0.045, white)
    for x, y in [(-0.579, 0.551), (0.541, 0.877), (0.596, 0.329)]:
        oval(x, y, 0, 0.084, 0.128, 0.084, light)
    if words == 'water':
        arc(0, 0.131, 0, 0.571, 0.02, sky, flat=True)
        for x, y, z in [(-0.346, 0.246, 0.328), (0.433, 0.471, 0.244), (0.172, 1.196, 0.063)]:
            sphere(x, y, z, 0.045, white)
    else:
        oval(0, 0.639, 0.473, 0.204, 0.187, 0.053, cream)
        for x in (-0.076, 0.076):
            sphere(x, 0.673, 0.513, 0.044, ink)
        block(0, 0.478, 0.498, 0.188, 0.097, 0.067, white)
    finish(words, 1.46)

for words, base, outer, heart in [
    ('fire', bark, 'ed391c', gold),
    ('lava', ink, 'b52418', 'ff8431'),
    ('willowisp', deep, violet, sky),
]:
    for sign in (-1, 1):
        rod((-0.544, 0.116, sign * 0.325), (0.544, 0.164, -sign * 0.325), 0.129, base)
    for i in range(6):
        a = i * math.tau / 6
        x, z = 0.324 * math.cos(a), 0.324 * math.sin(a)
        rod((x, 0.2, z), (x * 1.27, 0.818 + 0.144 * (i % 3), z * 1.1), 0.196, outer, 0.008, 7)
    lathe(0, 0.199, 0, [(0, 0.399), (0.401, 0.474), (0.726, 0.306), (1.362, 0.02)], outer)
    for x, y, r in [(-0.068, 1.25, 0.311), (0.196, 0.81, 0.213), (-0.238, 0.72, 0.164)]:
        rod((x, 0.221, 0.341), (x + 0.112, y, 0.405), r, heart, 0.015)
    cone(0, 0.217, 0.514, 0.177, 0.008, 0.535, cream)
    sphere(0.31, 1.351, 0, 0.056, honey)
    sphere(-0.319, 1.121, 0.1, 0.072, heart)
    if words == 'fire':
        for i in range(7):
            a = math.tau * i / 7
            oval(
                0.554 * math.cos(a), 0.083, 0.554 * math.sin(a), 0.167, 0.107, 0.13, deep if i % 2 else iron, 7
            )
        for j in range(4):
            rod(
                (-0.301 + j * 0.183, 0.411, 0.43),
                (-0.264 + j * 0.183, 0.787 + 0.084 * j, 0.455),
                0.081,
                gold,
                0.009,
            )
    if words == 'lava':
        for j in range(6):
            a = j * math.pi / 3
            cone(0.479 * math.cos(a), 0, 0.479 * math.sin(a), 0.273, 0.116, 0.336 + j * 0.054, deep, 6)
    if words == 'willowisp':
        face(0, 0.729, 0.436, 0.119)
        arc(0, 0.894, 0, 0.516, 0.023, mint, flat=True)
    finish(words, 1.61)


for x, y, z, r in [
    (-0.485, 0.572, 0, 0.341),
    (-0.152, 0.755, 0, 0.471),
    (0.316, 0.656, -0.063, 0.394),
    (0.589, 0.513, 0, 0.249),
]:
    sphere(x, y, z, r, white, 14)
oval(0, 0.461, 0, 0.753, 0.242, 0.384, sky)
face(-0.066, 0.654, 0.415, 0.17, 1.22)
for i in range(3):
    x = (i - 1) * 0.374
    y = 0.059 - 0.114 * (i % 2)
    sphere(x, y, 0, 0.086, blue)
    cone(x, y, 0, 0.086, 0.003, 0.152, blue)
finish('cloud', 1.62)


def bolt(x, y, z, r, color):
    shape = [
        (0.027, 1.42),
        (-0.4, 0.566),
        (-0.087, 0.566),
        (-0.3, 0),
        (0.449, 0.845),
        (0.132, 0.845),
        (0.501, 1.42),
    ]
    cutout([(x + r * a, y + r * b) for a, b in shape], z, 0.183 * r, color)


bolt(0, 0, 0, 1, 'c67414')
bolt(0, 0.056, 0.129, 0.928, 'ffdc29')
for side in (-1, 1):
    star(0.529 * side, 0.923 - 0.214 * side, 0, 0.144, gold, 4)
bolt(-0.029, 0.191, 0.201, 0.77, 'fff591')
for i in range(3):
    sphere(0.183 + i * 0.123, 0.379 + 0.127 * i, 0.124, 0.041, white)
finish('lightning', 1.58)

# 铜线圈发电机和镜面复制机。
for words, body, stripe in [
    ('generator', '21716d', honey),
    ('duplicator', '5c4597', mint),
    ('boiler', '9c482e', gold),
]:
    block(0, 0.134, 0, 1.361, 0.265, 0.928, ink)
    block(0, 0.536, 0, 1.233, 0.769, 0.838, body)
    for x in (-0.506, 0.506):
        block(x, 0.551, 0, 0.116, 0.892, 0.907, stripe)
        for y in (0.251, 0.799):
            sphere(x, y, 0.461, 0.044, cream)
        cone(x * 0.756, 0.921, 0, 0.133, 0.133, 0.296, ink)
        for j in range(3):
            cone(x * 0.756, 0.949 + j * 0.089, 0, 0.159, 0.159, 0.055, copper)
        sphere(x * 0.756, 1.249, 0, 0.124, stripe)
    for z, r, col in [(0.453, 0.387, ink), (0.509, 0.346, stripe), (0.54, 0.279, deep)]:
        rod((0, 0.561, z - 0.05), (0, 0.561, z + 0.043), r, col, n=16)
    if words == 'generator':
        bolt(-0.032, 0.353, 0.612, 0.299, gold)
        rod((-0.314, 1.235, 0), (0.3, 1.235, 0), 0.029, sky)
    else:
        star(0, 0.552, 0.628, 0.23, stripe, 6)
        sphere(0, 1.175, 0, 0.229, stripe)
    if words == 'generator':
        for side in (-1, 1):
            for i in range(4):
                block(side * 0.621, 0.381 + 0.106 * i, 0, 0.037, 0.048, 0.525, ink)
        studs(0, 0.56, 0.589, 0.317, 10, 0.026, cream)
        for i in range(3):
            cone(0, 0.897 + i * 0.052, 0, 0.155, 0.155, 0.034, copper)
    if words == 'duplicator':
        for side in (-1, 1):
            block(side * 0.742, 0.559, 0, 0.304, 0.102, 0.632, deep)
            star(side * 0.718, 0.852, 0.103, 0.139, mint, 4)
        arc(0, 1.19, 0, 0.306, 0.023, cream)
    if words == 'boiler':
        for x in (-0.355, 0.355):
            cone(x, 1.221, 0, 0.149, 0.123, 0.402, copper)
            cone(x, 1.563, 0, 0.157, 0.157, 0.067, ink)
            cone(x, 1.625, 0, 0.099, 0.098, 0.009, deep)
        for i in range(4):
            block(-0.158 + i * 0.104, 0.527, 0.659, 0.057, 0.268, 0.069, coral)
    finish(words, 1.68)

rod((-0.421, 0.083, 0), (0.213, 1.108, 0), 0.085, '7b399c', 0.061)
for j in range(4):
    sphere(-0.398 + j * 0.161, 0.124 + j * 0.256, 0, 0.092, honey)
star(0.307, 1.286, 0, 0.52, 'bd6b1c')
star(0.307, 1.309, 0.091, 0.472, gold)
star(0.307, 1.309, 0.208, 0.269, cream)
sphere(0.306, 1.317, 0.266, 0.126, violet)
star(-0.259, 1.266, 0, 0.134, mint, 4)
for i in range(5):
    a = math.tau * i / 5
    sphere(0.307 + 0.343 * math.sin(a), 1.309 + 0.343 * math.cos(a), 0.145, 0.038, white)
arc(0.308, 1.306, 0.221, 0.148, 0.021, honey)
finish('wand', 1.72)

for word, shade in [('oil', '53405b'), ('mercury', '91b6cc'), ('tar', ink), ('dew', mint)]:
    if word == 'dew':
        oval(0, 0.105, 0, 0.671, 0.107, 0.381, green)
        stroke([(-0.589, 0.178, 0), (0, 0.212, 0), (0.68, 0.125, 0)], 0.021, lime)
        sphere(0, 0.37, 0, 0.254, sky)
        sphere(0.334, 0.269, 0.046, 0.097, sky)
    elif word == 'oil':
        cone(0, 0, 0, 0.432, 0.432, 0.857, ink, 16)
        for y in (0.09, 0.668):
            cone(0, y, 0, 0.451, 0.451, 0.063, iron, 16)
        cone(0.213, 0.857, 0, 0.09, 0.096, 0.083, honey)
        oval(0, 0.386, 0.416, 0.119, 0.133, 0.06, gold)
        cone(0, 0.44, 0.426, 0.107, 0.004, 0.156, gold)
    else:
        oval(0, 0.154, 0, 0.689, 0.145, 0.569, shade)
        for i in range(4):
            x, z = 0.475 * math.cos(i * 1.81), 0.41 * math.sin(i * 1.81)
            sphere(x, 0.238 + i * 0.031, z, 0.137 + i * 0.026, shade)
            sphere(x - 0.042, 0.351 + i * 0.048, z + 0.078, 0.036, white if word == 'mercury' else violet)
        if word == 'mercury':
            sphere(0, 0.548, 0, 0.309, iron)
    finish(word, 1.29)
cone(0, 0, 0, 0.087, 0.162, 0.852, bark)
for i in range(3):
    cone(0, 0.736 + i * 0.091, 0, 0.193, 0.233, 0.076, iron)
for i in range(5):
    x = (i - 2) * 0.073
    rod((x, 0.961, 0), (x + 0.069, 1.593 - abs(x) * 2, 0.017 * i), 0.11, red if i % 2 else gold, 0.006)
finish('torch')
for word, coat in [
    ('ember', red),
    ('magma', coral),
    ('ash', iron),
    ('mud', bark),
    ('coal', ink),
    ('dust', 'd4ad77'),
    ('sand', cream),
    ('snow', white),
]:
    for i in range(7):
        a = math.tau * i / 7
        u, v = math.cos(a), math.sin(a)
        radius = 0.183 + 0.042 * (i % 3)
        if word in ('ember', 'coal'):
            oval(u * 0.369, 0.184, v * 0.311, radius, 0.193, radius, coat if i % 2 else deep, 6)
        elif word == 'magma':
            cone(0.421 * u, 0, 0.421 * v, 0.256, 0.196, 0.341 + 0.141 * (i % 3), ink, 6)
        else:
            oval(0.353 * u, 0.111, 0.339 * v, radius, 0.112, radius, coat, 8)
    if word == 'magma':
        cone(0, 0, 0, 0.671, 0.301, 0.437, coral)
    if word == 'ember':
        for i in range(6):
            sphere(0.171 * math.sin(i * 3.9), 0.338 + i * 0.121, 0.231 * math.cos(i), 0.043, gold)
    if word == 'snow':
        for i, r in enumerate((0.384, 0.264, 0.171)):
            sphere(0, 0.319 + i * 0.327, 0, r, white)
    if word == 'coal':
        oval(-0.085, 0.427, 0, 0.342, 0.224, 0.236, '41394b', 6)
    if word == 'mud':
        for i in range(3):
            arc(-0.194 + 0.206 * i, 0.226, 0, 0.108, 0.018, copper, flat=True)
    if word == 'dust':
        for i in range(9):
            sphere(0.303 * math.sin(i), 0.271 + 0.077 * i, 0.231 * math.cos(i), 0.056, coat)
    if word == 'sand':
        cone(0, 0.131, 0, 0.567, 0.041, 0.619, 'e6b764', 10)
        studs(0, 0.337, 0, 0.389, 8, 0.043, cream, True)
    if word == 'ash':
        cone(0, 0.122, 0, 0.442, 0.184, 0.232, iron, 7)
    finish(word, 1.31)

for word, coat in [
    ('cloud-element', white),
    ('rain', sky),
    ('storm', deep),
    ('snowfall', white),
    ('thunder', iron),
    ('hail', blue),
]:
    for x, y, r in [(-0.381, 0.778, 0.307), (0, 0.899, 0.439), (0.381, 0.769, 0.331), (0.064, 0.674, 0.344)]:
        sphere(x, y, 0, r, coat)
    if word == 'thunder':
        for i in range(3):
            arc(0, 0.789, 0.382, 0.286 + i * 0.179, 0.044, gold, -151, -29)
    if word == 'storm':
        bolt(0, 0, 0.292, 0.578, gold)
    if word == 'rain':
        for j in range(5):
            rod(((j - 2) * 0.217, 0.396, 0), ((j - 2) * 0.217 - 0.102, j % 2 * 0.124, 0), 0.041, blue, 0.022)
    if word == 'snowfall':
        for j in range(3):
            star((j - 1) * 0.378, 0.146 + j % 2 * 0.123, 0, 0.127, sky, 6)
    if word == 'hail':
        for j in range(4):
            sphere((j - 1.5) * 0.247, 0.121 + j % 2 * 0.172, 0, 0.098, white, 6)
    finish(word)
for word, coat in [('steam', white), ('gas', lime), ('smoke', iron), ('mist', sky)]:
    if word in ('steam', 'mist'):
        for j in range(3):
            points = []
            for i in range(11):
                offset = (j - 1) * 0.343 + 0.085 * math.sin(0.739 * i)
                points.append((offset, 0.124 * i, 0) if word == 'steam' else (0.145 * i, offset, j * 0.119))
            stroke(points, 0.075, coat)
    else:
        for i in range(7):
            radius = 0.129 + 0.038 * i
            sphere(
                0.174 * math.sin(i),
                0.14 + 0.173 * i,
                0,
                radius,
                coat if i % 2 else (green if word == 'gas' else deep),
            )
            if word == 'gas':
                sphere(-0.373, 0.17 + i * 0.178, 0.102, 0.057, green)
    finish(word)
for i in range(6):
    cone(math.sin(i) * 0.09, i * 0.21, 0, 0.096 + i * 0.09, 0.173 + i * 0.094, 0.187, sky if i % 2 else white)
    arc(math.sin(i) * 0.09, i * 0.21, 0, 0.203 + i * 0.092, 0.021, blue, i * 43, 174 + i * 43, True)
finish('tornado')
for j in range(3):
    rod((-0.725, j * 0.257, 0), (0.336 + j * 0.097, 0.257 * j, 0), 0.047, sky, 0.03)
    arc(0.336 + j * 0.097, 0.257 * j + 0.144, 0, 0.144, 0.033, sky, -90, 164)
finish('wind')
for j, col in enumerate((red, honey, gold, green, blue, violet)):
    arc(0, 0, 0, 0.985 - j * 0.091, 0.053, col, 0, 180, steps=28)
for side in (-1, 1):
    oval(0.736 * side, 0, 0, 0.336, 0.138, 0.207, white)
finish('rainbow')
for word, color in [
    ('spark', gold),
    ('energy', honey),
    ('plasma', violet),
    ('force', blue),
    ('void', ink),
    ('light', cream),
    ('shadow-element', deep),
    ('electricity', sky),
]:
    if word == 'spark':
        for j in range(5):
            a = math.tau * j / 5
            star(0.632 * math.cos(a), 0.562 + 0.632 * math.sin(a), 0.049, 0.066, honey, 4)
        star(0, 0.562, 0, 0.539, gold, 8)
        star(0, 0.562, 0.151, 0.316, white, 4)
    elif word == 'electricity':
        arc(0, 0.513, 0, 0.593, 0.019, sky, 33, 161)
        arc(0, 0.513, 0, 0.593, 0.024, blue, 213, 341)
        for i in range(3):
            bolt(
                (i - 1) * 0.384, 0.146 * (i % 2), 0.086 * i, 0.661 if i == 1 else 0.487, blue if i % 2 else sky
            )
    else:
        sphere(0, 0.663, 0, 0.398, color)
        if word == 'force':
            for j in range(3):
                arc(0, 0.663, 0, 0.433 + j * 0.117, 0.025, sky, 0, 360, j % 2 == 0)
        if word == 'light':
            for j in range(10):
                a = j * math.tau / 10
                rod((0, 0.663, 0), (0.736 * math.cos(a), 0.663 + 0.736 * math.sin(a), 0), 0.077, gold, 0.016)
        if word == 'void':
            arc(0, 0.663, 0, 0.558, 0.095, violet, flat=True)
        if word == 'shadow-element':
            for i in range(5):
                cone((i - 2) * 0.124, 0, 0, 0.012, 0.112, 0.607, deep)
            face(0, 0.712, 0.368, 0.144)
        if word == 'energy':
            arc(0, 0.663, 0, 0.512, 0.037, gold)
            bolt(0, 0.306, 0.421, 0.469, white)
        if word == 'plasma':
            for j in range(6):
                a = j * math.pi / 3
                stroke(
                    [
                        (0, 0.663, 0.387),
                        (0.291 * math.cos(a + 0.354), 0.663 + 0.291 * math.sin(a + 0.354), 0.399),
                        (0.664 * math.cos(a), 0.663 + 0.664 * math.sin(a), 0.104),
                    ],
                    0.023,
                    pink,
                )
    finish(word, 1.424)

for word in ('iceberg', 'ice', 'frost', 'glass'):
    if word == 'frost':
        for i in range(6):
            a = i * math.pi / 3
            x, y = math.cos(a), math.sin(a)
            rod((0, 0.601, 0), (x * 0.643, 0.601 + 0.643 * y, 0), 0.047, sky)
            for side in (-1, 1):
                rod(
                    (0.321 * x, 0.601 + 0.321 * y, 0),
                    (0.494 * x + 0.131 * y * side, 0.601 + 0.494 * y - 0.131 * x * side, 0),
                    0.029,
                    white,
                )
    elif word == 'iceberg':
        oval(0, 0.136, 0, 0.692, 0.141, 0.519, blue)
        for i in range(3):
            cone((i - 1) * 0.269, 0.185, 0, 0.364, 0.066, 0.772 + 0.528 * (i % 2), white if i % 2 else sky, 6)
    else:
        d = 0.848 if word == 'ice' else 0.092
        block(0, 0.481, 0, 1.016, 0.954, d, sky if word == 'ice' else 'b5e9f1')
        for x in (-0.278, 0.031):
            rod((x, 0.269, d / 2), (x + 0.238, 0.689, d / 2), 0.027, white)
        if word == 'ice':
            block(0, 0.113, 0, 1.021, 0.174, 0.863, blue)
    finish(word, 1.353)
for word, coat in [
    ('metal', iron),
    ('brick', coral),
    ('whetstone', deep),
    ('clay', copper),
    ('sponge', gold),
    ('stone', '77808f'),
    ('ore', deep),
    ('sulfur', honey),
    ('salt', white),
    ('chalk', white),
]:
    if word in ('metal', 'brick', 'whetstone', 'sponge'):
        block(0, 0.278, 0, 1.14, 0.556, 0.682, coat)
        if word == 'metal':
            block(0, 0.603, 0, 0.986, 0.153, 0.566, 'cbd6e8')
        if word == 'whetstone':
            block(0, 0.042, 0, 1.24, 0.126, 0.765, bark)
        for i in range(3):
            if word == 'brick':
                cone(-0.368 + i * 0.368, 0.553, 0, 0.114, 0.114, 0.012, bark)
            if word == 'sponge':
                sphere(-0.346 + 0.322 * i, 0.254 + 0.145 * (i % 2), 0.328, 0.068, honey)
                sphere(-0.292 + i * 0.311, 0.546, 0.087 * (-1) ** i, 0.085, honey)
    if word in ('ore', 'stone', 'clay'):
        oval(0, 0.386, 0, 0.631, 0.386, 0.472, coat, 7)
        if word == 'ore':
            for j in range(4):
                cone(
                    -0.264 + j * 0.182, 0.596, 0.137 * (-1) ** j, 0.134, 0.011, 0.284 + 0.149 * (j % 2), gold, 5
                )
        if word == 'clay':
            arc(0, 0.694, 0, 0.223, 0.139, copper, flat=True)
        if word == 'stone':
            oval(-0.466, 0.172, 0.245, 0.243, 0.172, 0.206, deep, 7)
            oval(0.398, 0.084, 0.281, 0.176, 0.084, 0.127, iron, 6)
            for i in range(4):
                oval(-0.271 + i * 0.114, 0.717, 0.072 * (-1) ** i, 0.127, 0.068, 0.129, green, 7)
    if word in ('sulfur', 'salt'):
        for j in range(7):
            x, z = math.sin(j * 2.4) * 0.348, math.cos(j * 2.4) * 0.34
            if word == 'salt':
                block(x, 0.17 + (j % 2) * 0.068, z, 0.329, 0.358, 0.309, white)
            else:
                cone(x, 0, z, 0.268, 0.093, 0.471 + j * 0.052, gold, 5)
    if word == 'chalk':
        for i in range(3):
            rod((-0.329, 0.108, 0.213 * i), (-0.254, 0.108, 0.213 * i), 0.101, cream)
            rod((-0.232, 0.108, 0.213 * i), (-0.203, 0.108, 0.213 * i), 0.101, honey)
        for i in range(3):
            rod((-0.464, 0.108, 0.213 * i), (0.514 - i * 0.077, 0.108, 0.213 * i), 0.097, (pink, white, sky)[i])
    finish(word, 1.246)

for word, color in [
    ('gem', violet),
    ('crystal', pink),
    ('crystal-shard', mint),
    ('amulet', green),
    ('quartz', sky),
    ('diamond', 'aeeeff'),
]:
    if word in ('crystal', 'quartz', 'crystal-shard'):
        if word != 'crystal-shard':
            for j in range(7):
                a = math.tau * j / 7
                cone(
                    0.319 * math.cos(a),
                    0,
                    0.259 * math.sin(a),
                    0.162,
                    0.015,
                    0.276 + 0.137 * (j % 2),
                    violet if word == 'crystal' else blue,
                    6,
                )
        for i in range({'crystal': 3, 'quartz': 5, 'crystal-shard': 1}[word]):
            x = 0.257 * ((i + 1) // 2) * (-1) ** i
            h = 1.026 - i * 0.147
            cone(x, 0, 0, 0.209, 0.233, h, color, 5)
            cone(x, h, 0, 0.233, 0.003, 0.316, white if word == 'quartz' else color, 5)
            cutout(
                [(x - 0.14, h * 0.58), (x - 0.05, h * 0.77), (x - 0.05, h * 0.966), (x - 0.14, h * 0.816)],
                0.207,
                0.014,
                cream,
            )
        if word == 'crystal-shard':
            star(0.189, 0.943, 0.196, 0.153, white, 4)
            star(-0.231, 0.417, 0.064, 0.088, sky, 4)
            cutout([(-0.129, 0.11), (0.076, 0.264), (0.077, 0.412), (-0.129, 0.252)], 0.206, 0.013, sky)
    else:
        sides = 7 if word == 'gem' else 10
        lathe(0, 0, 0, [(0, 0.016), (0.626, 0.593), (0.686, 0.593), (0.932, 0.391)], color, sides)
        for i in range(sides):
            a = i * math.tau / sides
            x, z = math.cos(a), math.sin(a)
            rod((0.593 * x, 0.687, 0.593 * z), (0.391 * x, 0.933, 0.391 * z), 0.009, white)
        arc(0, 0.656, 0, 0.594, 0.017, sky if word == 'diamond' else gold, flat=True, steps=sides)
        cutout([(-0.43, 0.67), (-0.26, 0.889), (-0.109, 0.902), (-0.231, 0.687)], 0.379, 0.033, white)
        if word == 'diamond':
            star(0.372, 0.985, 0.161, 0.128, white, 4)
        if word == 'amulet':
            arc(0, 1.076, 0, 0.147, 0.042, gold)
            arc(0, 0.647, 0, 0.561, 0.042, gold, flat=True)
    finish(word, 1.38)
for word, coat in [
    ('pearl', white),
    ('bubble', sky),
    ('crystal-ball', violet),
    ('ball', coral),
    ('slime', lime),
    ('balloon', pink),
]:
    oval(0, 0.594, 0, 0.517, 0.409 if word == 'slime' else 0.517, 0.519, coat, 16)
    oval(-0.154, 0.867, 0.387, 0.06, 0.089, 0.061, white)
    if word == 'pearl':
        arc(0, 0.172, 0, 0.332, 0.059, gold, flat=True)
    if word == 'bubble':
        for j in range(3):
            sphere(0.42 + j * 0.11, 0.236 + 0.164 * j, 0.221, 0.11 - j * 0.022, mint)
        arc(0, 0.597, 0.246, 0.464, 0.017, pink, -79, 44)
    if word == 'crystal-ball':
        cone(0, 0, 0, 0.436, 0.324, 0.253, gold)
        star(0.124, 0.531, 0.488, 0.143, cream, 4)
        studs(0, 0.213, 0, 0.334, 10, 0.057, deep, True)
    if word == 'slime':
        face(0, 0.661, 0.491, 0.164)
        studs(0, 0.248, 0, 0.329, 6, 0.152, lime, True)
    if word == 'ball':
        arc(0, 0.596, 0, 0.517, 0.025, cream, flat=True)
        arc(0, 0.596, 0, 0.517, 0.022, cream)
    if word == 'balloon':
        cone(0, -0.017, 0, 0.096, 0.023, 0.154, red)
        stroke([(0, 0, 0), (-0.104, -0.314, 0), (0.119, -0.722, 0)], 0.016, cream)
    finish(word, 1.345)
cone(0, 0, 0, 0.074, 0.051, 1.177, gold)
arc(0, 1.345, 0, 0.273, 0.056, gold)
star(0, 1.345, 0, 0.229, mint, 6)
sphere(0, 0.143, 0, 0.097, violet)
finish('scepter', 1.729)
star(0, 0.62, 0, 0.687, coral)
studs(0, 0.62, 0.154, 0.17, 5, 0.043, cream)
face(0, 0.648, 0.153, 0.091)
finish('starfish', 1.162)
# 粒子也是库中的实体，运行时只改变位置和大小。
part(
    [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)],
    [(a, b, c) for a in (0, 1) for b in (2, 3) for c in (4, 5)],
    white,
)
finish('fleck', 2)
