"""冒险道具与玩具"""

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
    green,
    honey,
    ink,
    iron,
    mint,
    oval,
    pine,
    red,
    rod,
    sky,
    sphere,
    star,
    stroke,
    studs,
    white,
)

rod((0, 0.573, -0.074), (0, 0.573, 0.074), 0.561, honey, n=32)
for side in (-1, 1):
    arc(0, 0.573, side * 0.079, 0.504, 0.043, gold, steps=32)
    studs(0, 0.573, side * 0.078, 0.416, 16, 0.025, cream)
    star(0, 0.573, 0.098 * side, 0.33, gold)
finish('gold-coin', 1.04)

rod((-0.618, 0.156, 0), (0.26, 0.156, 0), 0.144, copper)
arc(0.26, 0.468, 0, 0.312, 0.144, copper, 270, 360)
cone(0.572, 0.468, 0, 0.144, 0.144, 0.398, copper)
cone(0.572, 0.783, 0, 0.196, 0.196, 0.107, gold)
cone(0.572, 0.888, 0, 0.128, 0.128, 0.006, ink)
for x in (-0.608, 0.011):
    rod((x, 0.156, 0), (x + 0.103, 0.156, 0), 0.192, gold, n=12)
finish('pipetool', 1.298)

for word, length, width in [
    ('sword', 1.084, 0.167),
    ('dagger', 0.581, 0.146),
    ('rapier', 1.346, 0.061),
    ('katana', 1.194, 0.084),
    ('machete', 0.884, 0.188),
    ('knife', 0.649, 0.126),
]:
    cone(0, 0, 0, 0.078, 0.084, 0.412, bark, 8)
    if word in ('knife', 'machete'):
        for y in (0.079, 0.207, 0.331):
            sphere(0, y, 0.079, 0.024, gold, 6)
        cone(0, 0.391, 0, 0.098, 0.098, 0.045, deep)
    if word not in ('knife', 'machete'):
        block(0, 0.396, 0, 0.382 if word == 'katana' else 0.649, 0.084, 0.136, gold)
        sphere(0, 0, 0, 0.091, red if word == 'sword' else gold)
    if word in ('sword', 'dagger', 'rapier'):
        cutout(
            [
                (-width, 0.443),
                (0, 0.391),
                (width, 0.443),
                (width * 0.691, 0.198 + length),
                (0, 0.4 + length),
                (-width * 0.691, 0.198 + length),
            ],
            0,
            0.084,
            iron,
        )
        rod((0, 0.419, 0.045), (0, 0.329 + length, 0.045), 0.032, white, 0.007)
        if word == 'rapier':
            arc(0, 0.259, 0, 0.269, 0.036, gold, 196, 366)
    else:
        bend = 0.263 if word == 'katana' else 0
        cutout(
            [
                (-width, 0.411),
                (width, 0.411),
                (width + bend, 0.196 + length),
                (bend - width, 0.4 + length),
                (-width + bend, 0.109 + length),
            ],
            0,
            0.087,
            iron,
        )
        rod((-width, 0.441, 0.046), (-width + bend, 0.414 + length, 0.046), 0.018, white)
    finish(word, 1.318 if length < 0.81 else 1.61)
for word in ('spear', 'arrow', 'halberd', 'mace', 'flail', 'staff-weapon', 'club'):
    cone(0, 0, 0, 0.052, 0.069, 1.279, bark)
    if word in ('spear', 'arrow', 'halberd'):
        for i in range(4):
            cone(0, 1.047 + i * 0.053, 0, 0.078, 0.081, 0.042, gold if i % 2 else red)
        if word == 'spear':
            cutout([(0, 1.187), (0.484, 1.074), (0.389, 1.004), (0.481, 0.883), (0, 1.067)], 0, 0.027, red)
        cone(0, 1.2, 0, 0.146, 0.003, 0.379, iron, 5)
        if word == 'arrow':
            for side in (-1, 1):
                rod((0, 0.344, 0), (side * 0.136, 0.044, 0), 0.077, coral, 0.025, 4)
        if word == 'halberd':
            cutout([(0, 1.056), (-0.374, 0.903), (-0.411, 1.435), (0, 1.197)], 0, 0.129, deep)
    if word in ('mace', 'flail'):
        x, y = (0, 1.249) if word == 'mace' else (0.509, 0.717)
        if word == 'flail':
            for j in range(6):
                arc(0.094 * j, 1.292 - 0.019 * j * j, 0, 0.073, 0.022, iron, steps=10)
        sphere(x, y, 0, 0.247, deep)
        for j in range(8):
            rod(
                (x, y, 0),
                (x + 0.372 * math.cos(j * 0.785), y + 0.372 * math.sin(j * 0.785), 0),
                0.134,
                iron,
                0.009,
                5,
            )
    if word == 'staff-weapon':
        arc(0, 1.331, 0, 0.21, 0.043, bark, 0, 292)
        sphere(0, 1.331, 0, 0.124, mint)
    if word == 'club':
        oval(0, 0.972, 0, 0.204, 0.566, 0.197, copper)
    finish(word)
for word in ('gun', 'rifle', 'cannon', 'bullet', 'blowgun', 'drill'):
    if word == 'bullet':
        cone(0, 0, 0, 0.213, 0.214, 0.624, honey)
        cone(0, 0.605, 0, 0.211, 0.052, 0.31, copper)
        cone(0, 0, 0, 0.239, 0.239, 0.091, bark)
    elif word == 'blowgun':
        for i in range(7):
            x = -0.721 + 0.216 * i
            y = 0.197 + 0.093 * i
            rod((x, y, 0), (x + 0.067, y + 0.029, 0), 0.098, green if i % 2 else honey)
        rod((-0.741, 0.189, 0), (0.683, 0.804, 0), 0.087, bark)
        rod((0.622, 0.781, 0), (0.782, 0.843, 0), 0.089, green, 0.151)
    else:
        block(-0.221, 0.296, 0, 0.249, 0.513, 0.217, bark)
        rod((-0.463, 0.552, 0), (1.027 if word == 'rifle' else 0.639, 0.552, 0), 0.162, deep)
        if word == 'cannon':
            rod((-0.51, 0.546, 0), (0.688, 0.542, 0), 0.301, ink, 0.212)
            for side in (-1, 1):
                rod((0, 0.318, side * 0.241), (0, 0.318, side * 0.383), 0.321, bark, n=14)
        if word == 'rifle':
            block(-0.556, 0.476, 0, 0.522, 0.231, 0.167, copper)
        if word == 'drill':
            block(-0.046, 0.57, 0, 0.814, 0.387, 0.362, honey)
            rod((0.524, 0.548, 0), (1.046, 0.548, 0), 0.056, iron, 0.022)
            block(-0.236, 0, 0, 0.491, 0.167, 0.387, ink)
        if word == 'gun':
            block(0.034, 0.637, 0, 0.942, 0.173, 0.283, iron)
    finish(word, 1.338)
for word in ('bow', 'crossbow', 'slingshot', 'boomerang'):
    if word in ('bow', 'crossbow'):
        arc(0, 0.768, 0, 0.734, 0.054, bark, -81, 81)
        rod((0.109, 0.041, 0), (0.109, 1.495, 0), 0.017, cream)
        if word == 'crossbow':
            block(0.322, 0.768, 0, 1.343, 0.139, 0.149, copper)
    else:
        for side in (-1, 1):
            rod((0, 0.343, 0), (0.491 * side, 1.099, 0), 0.117, honey if word == 'boomerang' else bark)
        if word == 'slingshot':
            cone(0, -0.091, 0, 0.099, 0.094, 0.563, bark)
            rod((-0.491, 1.099, 0), (0.491, 1.099, 0), 0.019, cream)
        else:
            for side in (-1, 1):
                sphere(0.483 * side, 1.091, 0, 0.119, red)
    finish(word)
star(0, 0.612, 0, 0.624, iron, 4)
rod((0, 0.612, 0.116), (0, 0.612, 0.144), 0.108, ink)
arc(0, 0.612, 0.106, 0.149, 0.026, gold)
finish('shuriken', 1.124)
for word in ('bomb', 'grenade', 'dynamite', 'tnt'):
    if word == 'bomb':
        sphere(0, 0.511, 0, 0.511, ink, 12)
    if word == 'grenade':
        oval(0, 0.479, 0, 0.409, 0.511, 0.409, pine)
        for j in range(3):
            arc(0, 0.313 + j * 0.151, 0, 0.408, 0.037, deep, flat=True)
        arc(0.147, 1.106, 0, 0.143, 0.018, iron)
    if word == 'dynamite':
        for j in range(6):
            cone(0.226 * math.cos(j * 1.047), 0, 0.226 * math.sin(j * 1.047), 0.129, 0.129, 0.962, red)
        for y in (0.201, 0.72):
            cone(0, y, 0, 0.349, 0.352, 0.109, ink)
    if word == 'tnt':
        block(0, 0.494, 0, 0.974, 0.987, 0.792, red)
        block(0, 0.484, 0, 0.997, 0.275, 0.813, cream)
        star(0, 0.477, 0.419, 0.129, red, 4)
    cone(0, 0.907, 0, 0.151, 0.14, 0.221, iron)
    if word != 'grenade':
        rod((0, 1.099, 0), (0.344, 1.342, 0), 0.041, bark)
        star(0.349, 1.362, 0, 0.169, gold, 6)
    finish(word)
for word in ('umbrella', 'umbrella-rain'):
    cone(0, 0, 0, 0.039, 0.04, 1.021, deep)
    cone(0, 0.954, 0, 0.703, 0.039, 0.343, coral if word == 'umbrella' else blue, 8)
    arc(0.117, 0, 0, 0.117, 0.037, bark, 179, 367)
    if word == 'umbrella-rain':
        for i in range(8):
            rod((0, 1.317, 0), (0.709 * math.cos(i * 0.785), 0.963, 0.709 * math.sin(i * 0.785)), 0.014, cream)
        studs(0, 0.944, 0, 0.703, 8, 0.044, sky, True)
    finish(word)
cutout([(0, 0), (-0.508, 0.769), (0, 1.191), (0.508, 0.769)], 0, 0.089, coral)
stroke([(0, 1.191, 0.051), (0, -0.113, 0.051), (-0.129, -0.369, 0.079), (0.162, -0.726, 0.107)], 0.029, cream)
rod((-0.51, 0.769, 0.049), (0.51, 0.769, 0.049), 0.019, cream)
star(0, 0.681, 0.091, 0.235, gold)
finish('kite')
for i, col in enumerate((red, gold, mint, blue)):
    cone(0, 0.167 * i, 0, 0.431 - i * 0.074, 0.373 - i * 0.074, 0.172, col)
sphere(0, 0.787, 0, 0.167, coral)
finish('toy', 1.269)
