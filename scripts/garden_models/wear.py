"""饰品、穿戴道具、背包与旅行装备"""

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
    finish,
    gold,
    honey,
    ink,
    iron,
    mint,
    oval,
    pine,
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

for word in ('coin', 'medal', 'clock', 'watch', 'shield', 'wheel'):
    color = {'coin': gold, 'medal': honey, 'clock': cream, 'watch': white, 'shield': red, 'wheel': ink}[word]
    for z, r, tint in [(0, 0.53, bark if word != 'wheel' else ink), (0.106, 0.487, color)]:
        rod((0, 0.539, z - 0.128), (0, 0.539, z + 0.12), r, tint, n=24)
    if word in ('clock', 'watch'):
        studs(0, 0.539, 0.232, 0.392, 12, 0.026, deep)
        rod((0, 0.54, 0.262), (-0.21, 0.731, 0.262), 0.028, ink)
        rod((0, 0.54, 0.262), (0, 0.863, 0.262), 0.024, red)
        if word == 'watch':
            block(0, 0.538, 0, 0.441, 1.991, 0.123, bark)
    elif word == 'wheel':
        arc(0, 0.54, 0.231, 0.327, 0.047, iron)
        for j in range(6):
            rod(
                (0, 0.539, 0.231),
                (0.317 * math.cos(j * 1.047), 0.539 + 0.317 * math.sin(j * 1.047), 0.231),
                0.029,
                iron,
            )
        sphere(0, 0.539, 0.247, 0.092, honey)
    else:
        star(0, 0.54, 0.241, 0.286, cream)
        studs(0, 0.539, 0.238, 0.412, 13, 0.032, honey if word == 'coin' else gold)
        if word == 'medal':
            for side in (-1, 1):
                rod((0, 0.872, 0), (0.343 * side, 1.662, 0), 0.108, blue, n=4)
        if word == 'shield':
            arc(0, 0.539, 0.199, 0.518, 0.052, iron)
            block(0, 0.542, -0.178, 0.144, 0.702, 0.131, bark)
    finish(word, 1.371)

for word in ('ring', 'necklace', 'chakram', 'glasses', 'goggles'):
    if word in ('glasses', 'goggles'):
        for side in (-1, 1):
            arc(side * 0.417, 0.427, 0, 0.362, 0.044 if word == 'glasses' else 0.099, deep)
            rod((side * 0.751, 0.462, 0), (side * 0.654, 0.354, -0.658), 0.036, deep)
            if word == 'goggles':
                rod((side * 0.417, 0.427, -0.097), (side * 0.417, 0.427, 0.041), 0.328, sky, n=16)
        block(0, 0.46, 0, 0.184, 0.073, 0.096, honey)
    else:
        arc(0, 0.632, 0, 0.498, 0.071 if word != 'necklace' else 0.025, gold)
        if word == 'ring':
            cone(0, 1.132, 0, 0.129, 0.264, 0.206, sky, 6)
            cone(0, 1.329, 0, 0.265, 0.147, 0.134, white, 6)
        if word == 'necklace':
            studs(0, 0.632, 0, 0.498, 18, 0.052, cream)
            star(0, 0.067, 0, 0.199, violet)
        if word == 'chakram':
            for i in range(10):
                a = math.tau * i / 10
                rod(
                    (0.514 * math.cos(a), 0.629 + 0.514 * math.sin(a), 0),
                    (0.711 * math.cos(a + 0.15), 0.629 + 0.711 * math.sin(a + 0.15), 0),
                    0.066,
                    iron,
                    0.008,
                    4,
                )
    finish(word, 1.32)
for word in ('hat-top', 'cap', 'helmet', 'mask', 'crown', 'crown-flower'):
    if word == 'hat-top':
        cone(0, 0, 0, 0.592, 0.597, 0.061, ink, 16)
        cone(0, 0.048, 0, 0.381, 0.411, 0.746, ink, 16)
        cone(0, 0.069, 0, 0.397, 0.399, 0.136, red, 16)
    if word == 'cap':
        oval(0, 0.223, 0, 0.464, 0.336, 0.461, red)
        oval(0, 0.111, 0.416, 0.399, 0.051, 0.354, coral)
        star(0, 0.304, 0.449, 0.119, white)
    if word == 'helmet':
        oval(0, 0.461, 0, 0.518, 0.468, 0.488, iron)
        block(0, 0.428, 0.414, 0.816, 0.166, 0.148, ink)
        for j in range(5):
            block((j - 2) * 0.104, 0.219, 0.461, 0.047, 0.214, 0.041, deep)
        for j in range(5):
            sphere(0, 0.913 - 0.017 * j, -0.139 * j, 0.124, red)
    if word == 'mask':
        oval(0, 0.456, 0, 0.671, 0.385, 0.174, violet)
        for side in (-1, 1):
            oval(side * 0.273, 0.471, 0.153, 0.16, 0.089, 0.041, ink)
            rod((0.425 * side, 0.612, 0), (0.736 * side, 1.113, 0), 0.132, gold, 0.003)
    if word == 'crown':
        cone(0, 0, 0, 0.462, 0.506, 0.266, gold)
        for i in range(7):
            x, z = 0.414 * math.cos(i * 0.898), 0.414 * math.sin(i * 0.898)
            cone(x, 0.235, z, 0.157, 0.015, 0.384, gold, 5)
            sphere(x, 0.615, z, 0.058, red)
    if word == 'crown-flower':
        arc(0, 0.144, 0, 0.519, 0.067, pine, flat=True)
        for i in range(12):
            x, z = 0.499 * math.cos(i * 0.524), 0.499 * math.sin(i * 0.524)
            studs(x, 0.232, z, 0.081, 5, 0.058, pink if i % 2 else white, True)
            sphere(x, 0.251, z, 0.057, gold)
    finish(word, 1.342)
for word, color in [
    ('coat', red),
    ('dress', pink),
    ('shirt', white),
    ('apron', mint),
    ('robe', violet),
    ('armor', iron),
]:
    h = 1.322 if word in ('dress', 'robe') else 1.001
    flare = 0.583 if word in ('coat', 'dress', 'robe') else 0.387
    cutout(
        [
            (-flare, 0),
            (flare, 0),
            (0.339, h - 0.433),
            (0.593, h - 0.554),
            (0.738, h - 0.212),
            (0.272, h),
            (0, h - 0.148),
            (-0.272, h),
            (-0.738, h - 0.212),
            (-0.593, h - 0.554),
            (-0.339, h - 0.433),
        ],
        0,
        0.353,
        color,
    )
    if word == 'armor':
        for sign in (-1, 1):
            oval(sign * 0.493, 0.867, 0, 0.246, 0.179, 0.254, deep)
        star(0, 0.564, 0.205, 0.198, gold)
    if word in ('dress', 'robe'):
        block(0, h - 0.544, 0, 0.787, 0.092, 0.391, gold)
        if word == 'dress':
            for side in (-1, 1):
                oval(0.114 * side, h - 0.544, 0.212, 0.133, 0.084, 0.061, red)
        else:
            oval(0, h - 0.035, -0.14, 0.371, 0.32, 0.241, deep)
    if word == 'apron':
        block(0, 0.384, 0.202, 0.452, 0.274, 0.044, cream)
        arc(0, h - 0.03, 0, 0.236, 0.047, white, 0, 180)
    if word in ('coat', 'shirt'):
        for i in range(3):
            sphere(0, 0.233 + i * 0.2, 0.178, 0.047, gold if word == 'coat' else deep)
        for side in (-1, 1):
            rod((side * 0.252, h, 0.148), (0, h - 0.231, 0.216), 0.071, cream, 0.018, 4)
    finish(word)
arc(0, 0.867, 0, 0.398, 0.106, red, flat=True)
for i in range(2):
    block((i - 0.5) * 0.213, 0.488 + i * 0.126, 0.296, 0.203, 0.916 - i * 0.239, 0.096, coral)
    block((i - 0.5) * 0.213, 0.108 + i * 0.251, 0.296, 0.21, 0.074, 0.113, cream)
finish('scarf')
cutout([(0, 0), (-0.259, 0.276), (-0.117, 1.052), (0.117, 1.052), (0.259, 0.276)], 0, 0.121, deep)
block(0, 1.112, 0, 0.362, 0.218, 0.151, red)
for i in range(4):
    width = 0.223 - 0.028 * i
    y = 0.207 + 0.178 * i
    cutout([(-width, y), (width, y + 0.081), (width, y + 0.135), (-width, y + 0.054)], 0.062, 0.012, coral)
block(0.05, 0.871, 0.078, 0.263, 0.037, 0.044, gold)
finish('tie', 1.207)
block(0, 0.932, 0, 0.739, 0.347, 0.351, blue)
for side in (-1, 1):
    block(0.196 * side, 0.427, 0, 0.361, 0.861, 0.355, blue)
block(0, 1.056, 0, 0.753, 0.134, 0.373, bark)
block(0, 1.059, 0.223, 0.158, 0.122, 0.049, honey)
finish('pants')
oval(0, 0.415, 0, 0.329, 0.322, 0.206, red)
for j in range(4):
    oval((j - 1.5) * 0.144, 0.758, 0, 0.084, 0.298 - 0.037 * abs(j - 1), 0.102, red)
rod((-0.213, 0.397, 0), (-0.438, 0.705, 0), 0.123, red, 0.067)
block(0, 0.142, 0, 0.491, 0.173, 0.387, cream)
finish('glove', 1.174)
for word, color in [('boot', copper), ('sock', cream), ('shoe', blue), ('spring-shoes', red)]:
    oval(0.017, 0.213, 0, 0.536, 0.216, 0.249, color)
    h = {'boot': 0.637, 'sock': 0.845, 'shoe': 0.221, 'spring-shoes': 0.358}[word]
    cone(-0.251, 0.201, 0, 0.222, 0.244, h, color)
    cone(-0.251, 0.178 + h, 0, 0.263, 0.261, 0.096, bark if word == 'boot' else white)
    if word == 'sock':
        for y in (0.811, 0.944):
            cone(-0.251, y, 0, 0.254, 0.25, 0.062, red)
    else:
        block(0, 0.044, 0, 1.047, 0.093, 0.481, ink)
        for i in range(3):
            block(-0.032 + i * 0.084, 0.407 - i * 0.014, 0, 0.042, 0.043, 0.316, white)
    if word == 'spring-shoes':
        stroke(
            [(0.234 * math.cos(i * 0.554), -i * 0.015, 0.231 * math.sin(i * 0.554)) for i in range(39)],
            0.043,
            iron,
        )
        block(0, -0.593, 0, 0.636, 0.086, 0.511, deep)
    finish(word, 1.284)
for word, color, h in [
    ('backpack', red, 1.131),
    ('purse', pink, 0.733),
    ('suitcase', honey, 0.868),
    ('wallet', bark, 0.621),
    ('jetpack', iron, 1.153),
]:
    block(0, h / 2, 0, 1.061, h, 0.176 if word == 'wallet' else 0.517, color)
    if word == 'jetpack':
        for side in (-1, 1):
            cone(0.377 * side, 0, 0.218, 0.191, 0.196, 1.196, deep)
            cone(0.377 * side, -0.164, 0.218, 0.239, 0.144, 0.236, copper)
            cone(0.377 * side, -0.539, 0.218, 0.011, 0.184, 0.379, gold)
            sphere(0.377 * side, 1.203, 0.218, 0.194, red)
    elif word == 'wallet':
        block(0.332, 0.34, 0.091, 0.422, 0.156, 0.074, copper)
        sphere(0.223, 0.333, 0.145, 0.037, gold)
    else:
        arc(0, h, 0, 0.371 if word == 'purse' else 0.192, 0.047, bark, 0, 180)
        if word == 'suitcase':
            for x in (-0.369, 0.369):
                block(x, h / 2, 0, 0.114, h + 0.037, 0.546, bark)
        if word == 'backpack':
            block(0, 0.337, 0.311, 0.782, 0.416, 0.189, coral)
            for x in (-0.274, 0.274):
                block(x, 0.733, 0.278, 0.086, 0.619, 0.062, bark)
        if word == 'purse':
            cutout([(-0.498, h), (0.498, h), (0, 0.252)], 0.268, 0.044, red)
        block(0, h * 0.567, 0.298, 0.151, 0.139, 0.056, gold)
    finish(word, 1.414)
