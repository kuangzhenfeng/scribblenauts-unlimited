"""建筑、桥梁与陈设"""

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
    mint,
    oval,
    pine,
    red,
    rod,
    sky,
    sphere,
    star,
    stroke,
    white,
)

for word in ('tower', 'castle', 'cottage', 'igloo', 'tent', 'well', 'fountain'):
    if word in ('tower', 'castle', 'cottage'):
        h = 1.581 if word == 'tower' else 0.903
        block(0, h / 2, 0, 1.139, h, 0.947, cream if word == 'cottage' else iron)
        block(0, 0.319, 0.487, 0.349, 0.638, 0.103, bark)
        sphere(0.097, 0.303, 0.536, 0.031, honey)
        cone(0, h, 0, 0.911, 0.023, 0.763, blue if word == 'castle' else red, 6)
        for x in (-0.389, 0.389):
            block(x, 0.561, 0.481, 0.191, 0.293, 0.048, deep)
            block(x, 0.561, 0.511, 0.026, 0.293, 0.019, honey)
        if word == 'cottage':
            block(-0.326, 1.396, -0.139, 0.159, 0.608, 0.221, copper)
            for side in (-1, 1):
                sphere(side * 0.484, 0.144, 0.502, 0.141, green)
        if word == 'tower':
            for y in (0.124, 0.872, 1.531):
                block(0, y, 0, 1.236, 0.104, 1.018, deep)
            rod((0, 1.22, 0.455), (0, 1.22, 0.525), 0.264, cream, n=16)
            stroke([(-0.126, 1.218, 0.537), (0, 1.22, 0.537), (0, 1.415, 0.537)], 0.029, ink)
        if word == 'castle':
            for x in (-0.619, 0.619):
                cone(x, 0, 0.316, 0.251, 0.246, 1.091, iron)
                cone(x, 1.076, 0.316, 0.291, 0.005, 0.446, red)
                block(x, 0.852, 0.551, 0.096, 0.223, 0.042, deep)
            for i in range(5):
                block(0.209 * (i - 2), 0.924, 0.461, 0.154, 0.236, 0.203, cream)
            cone(0, 1.53, 0, 0.021, 0.021, 0.481, bark)
            cutout([(0, 2.01), (0.429, 1.871), (0, 1.719)], 0, 0.058, red)
    if word == 'tent':
        for z in (-0.605, 0.605):
            for side in (-1, 1):
                rod((0, 1.247, z), (side * 1.097, 0.052, z * 1.23), 0.019, cream)
                cone(side * 1.097, 0, z * 1.23, 0.039, 0.037, 0.133, bark)
                rod((0, 1.26, z), (0.846 * side, 0, z), 0.046, copper)
        rod((0, 1.262, -0.719), (0, 1.262, 0.719), 0.047, bark)
        cutout([(-0.852, 0), (0, 1.259), (0.85, 0)], 0, 1.222, honey)
        cutout([(-0.419, 0), (0, 1.062), (0.427, 0)], 0.619, 0.038, deep)
        for side in (-1, 1):
            rod((0.91 * side, 0, 0.638), (-side * 0.162, 1.456, 0.638), 0.034, bark)
    if word == 'igloo':
        for i in range(5):
            r = 0.799 - 0.025 * i * i
            cone(0, 0.199 * i, 0, r, r - 0.044 * i, 0.19, white if i % 2 else 'cdeafa', 14)
        arc(0, 0.109, 0.787, 0.33, 0.126, sky, 0, 180)
        rod((0, 0.137, 0.617), (0, 0.137, 0.837), 0.244, deep)
    if word in ('well', 'fountain'):
        cone(0, 0, 0, 0.624, 0.624, 0.433, iron, 14)
        cone(0, 0.433, 0, 0.566, 0.566, 0.036, blue, 14)
        arc(0, 0.453, 0, 0.599, 0.058, cream, flat=True)
        if word == 'well':
            for side in (-1, 1):
                cone(side * 0.521, 0.391, 0, 0.051, 0.057, 0.931, bark)
            cone(0, 1.27, 0, 0.804, 0.016, 0.429, red, 6)
            rod((-0.54, 1.041, 0), (0.54, 1.041, 0), 0.061, copper)
            cone(0, 0.586, 0, 0.012, 0.012, 0.472, honey)
            cone(0, 0.526, 0, 0.122, 0.161, 0.2, bark)
        else:
            cone(0, 0.383, 0, 0.143, 0.108, 0.402, cream)
            cone(0, 0.772, 0, 0.109, 0.392, 0.122, iron)
            for i in range(6):
                x, z = math.cos(i * 1.047), math.sin(i * 1.047)
                stroke(
                    [
                        (0, 0.894, 0),
                        (x * 0.237, 1.362, z * 0.237),
                        (x * 0.494, 1.151, z * 0.494),
                        (x * 0.508, 0.481, z * 0.508),
                    ],
                    0.037,
                    sky,
                )
    finish(word, 1.956)
for word in ('pillar', 'statue', 'sculpture', 'totem-mini', 'gravestone', 'coffin', 'altar'):
    if word == 'coffin':
        cutout(
            [(-0.273, 0), (-0.499, 1.173), (-0.309, 1.563), (0.309, 1.563), (0.499, 1.173), (0.273, 0)],
            0,
            0.374,
            bark,
        )
        block(0, 0.829, 0.217, 0.087, 0.649, 0.046, honey)
        block(0, 0.988, 0.216, 0.407, 0.082, 0.051, honey)
    else:
        block(0, 0.133, 0, 1.081, 0.264, 0.821, iron)
    if word == 'pillar':
        cone(0, 0.209, 0, 0.353, 0.321, 1.264, cream, 12)
        block(0, 1.476, 0, 0.974, 0.191, 0.791, white)
        for j in range(10):
            cone(0.336 * math.cos(j * 0.628), 0.241, 0.336 * math.sin(j * 0.628), 0.037, 0.029, 1.112, white)
    if word == 'statue':
        cone(0, 0.239, 0, 0.315, 0.214, 0.739, cream)
        sphere(0, 1.201, 0, 0.316, cream)
        rod((-0.326, 0.871, 0), (-0.533, 1.526, 0), 0.097, cream)
        star(-0.526, 1.598, 0, 0.186, honey)
    if word == 'sculpture':
        for i in range(3):
            arc(0.119 * (-1) ** i, 0.593 + i * 0.40, 0, 0.293, 0.089, (copper, honey, cream)[i])
    if word == 'totem-mini':
        for i, col in enumerate((pine, copper, coral)):
            block(0, 0.463 + 0.418 * i, 0, 0.616, 0.41, 0.531, col)
            face(0, 0.521 + i * 0.418, 0.26, 0.151)
            rod((0, 0.422 + i * 0.418, 0.251), (0, 0.382 + i * 0.418, 0.439), 0.078, gold, 0.013, 4)
        for side in (-1, 1):
            rod((0, 0.831, 0), (side * 0.826, 1.428, 0), 0.301, pine, 0.017, 4)
    if word == 'gravestone':
        block(0, 0.613, 0, 0.765, 0.973, 0.292, iron)
        rod((0, 1.074, -0.147), (0, 1.074, 0.147), 0.383, iron, n=16)
        for j in range(3):
            block(0, 0.579 + 0.117 * j, 0.156, 0.427 - j * 0.051, 0.037, 0.025, deep)
    if word == 'altar':
        block(0, 0.463, 0, 0.83, 0.517, 0.649, deep)
        block(0, 0.763, 0, 1.476, 0.183, 0.943, cream)
        for side in (-1, 1):
            cone(side * 0.483, 0.847, 0, 0.068, 0.065, 0.323, white)
            cone(side * 0.483, 1.163, 0, 0.063, 0.007, 0.167, honey)
        star(0, 1.037, 0, 0.238, gold)
    finish(word, 1.742)
for word in (
    'gate',
    'arch',
    'door',
    'elevator',
    'bridge',
    'fence-stone',
    'ladder',
    'loom',
    'stairs',
    'escalator',
):
    if word in ('stairs', 'escalator'):
        for i in range(6):
            block(0, 0.104 + i * 0.102, -i * 0.216, 0.931, 0.208 + i * 0.204, 0.218, iron if i % 2 else deep)
            if word == 'escalator':
                for side in (-1, 1):
                    block(side * 0.481, 0.48 + i * 0.19, -i * 0.216, 0.082, 0.711, 0.223, sky)
        if word == 'escalator':
            for side in (-1, 1):
                rod((side * 0.481, 0.788, 0.107), (side * 0.481, 1.913, -1.197), 0.061, ink)
    elif word in ('bridge', 'fence-stone'):
        if word == 'bridge':
            for i in range(-4, 5):
                h = 0.296 - 0.013 * i * i
                block(i * 0.219, h, 0, 0.209, 0.162, 0.904, copper)
                for side in (-1, 1):
                    cone(0.219 * i, h, 0.387 * side, 0.044, 0.044, 0.418, bark)
            for side in (-1, 1):
                stroke([(i * 0.219, 0.718 - 0.013 * i * i, 0.387 * side) for i in range(-4, 5)], 0.047, honey)
        else:
            for i in range(3):
                for j in range(4):
                    block(
                        j * 0.427 + 0.134 * (i % 2),
                        0.127 + i * 0.257,
                        0,
                        0.418,
                        0.253,
                        0.391,
                        iron if (i + j) % 2 else '859ba6',
                    )
    else:
        for side in (-1, 1):
            block(side * 0.477, 0.723, 0, 0.136, 1.45, 0.221, iron if word in ('arch', 'elevator') else bark)
        if word == 'arch':
            arc(0, 1.443, 0, 0.478, 0.118, iron, 0, 180)
        else:
            block(0, 1.432, 0, 1.084, 0.117, 0.221, copper)
        if word == 'door':
            block(0, 0.68, 0, 0.862, 1.376, 0.167, copper)
            sphere(0.312, 0.691, 0.144, 0.079, gold)
            block(0, 1.036, 0.084, 0.516, 0.405, 0.058, sky)
        if word == 'elevator':
            for side in (-1, 1):
                block(side * 0.211, 0.691, 0, 0.401, 1.361, 0.123, iron)
            block(0, 1.543, 0, 0.476, 0.17, 0.217, deep)
            star(0, 1.543, 0.124, 0.069, mint, 4)
        if word == 'gate':
            for j in range(-2, 3):
                cone(0.166 * j, 0, 0, 0.034, 0.034, 1.481, deep)
                cone(0.166 * j, 1.472, 0, 0.072, 0.004, 0.183, honey, 5)
            block(0, 0.29, 0, 1.054, 0.071, 0.077, deep)
        if word == 'ladder':
            for j in range(5):
                block(0, 0.167 + j * 0.254, 0, 0.93, 0.079, 0.141, honey)
        if word == 'loom':
            block(0, 0.087, 0, 0.951, 0.143, 0.165, copper)
            for j in range(11):
                cone(-0.387 + j * 0.077, 0.085, 0, 0.022, 0.022, 1.346, cream)
            for j in range(5):
                block(0, 0.211 + j * 0.087, 0, 0.812, 0.079, 0.061, red if j % 2 else honey)
    finish(word, 1.891)

for word in ('candle', 'lamp', 'clamp-lamp', 'lantern', 'trophy', 'bell'):
    if word == 'bell':
        lathe(
            0, 0.094, 0, [(0, 0.543), (0.131, 0.411), (0.617, 0.304), (0.767, 0.192), (0.801, 0.054)], honey, 18
        )
        arc(0, 0.963, 0, 0.118, 0.041, gold)
        sphere(0, 0.098, 0, 0.097, bark)
        arc(0, 0.113, 0, 0.523, 0.041, gold, flat=True)
    else:
        cone(0, 0, 0, 0.382, 0.296, 0.122, deep)
    if word == 'candle':
        cone(0, 0.109, 0, 0.206, 0.197, 0.761, cream)
        cone(0, 0.873, 0, 0.111, 0.007, 0.307, honey)
        for i in range(3):
            oval(-0.125 + i * 0.123, 0.796, 0.141, 0.053, 0.195 - i * 0.043, 0.066, white)
    if word == 'lamp':
        cone(0, 0.114, 0, 0.068, 0.067, 0.627, bark)
        cone(0, 0.675, 0, 0.472, 0.237, 0.473, honey, 14)
        arc(0, 0.691, 0, 0.474, 0.023, cream, flat=True)
    if word == 'clamp-lamp':
        stroke([(0, 0.121, 0), (-0.419, 0.682, 0), (0.248, 1.232, 0)], 0.053, iron)
        cone(0.287, 0.82, 0, 0.347, 0.119, 0.433, pine)
        sphere(0.279, 0.852, 0, 0.112, gold)
    if word == 'lantern':
        cone(0, 0.102, 0, 0.291, 0.297, 0.644, gold, 8)
        for x in (-0.218, 0.218):
            for z in (-0.216, 0.216):
                cone(x, 0.082, z, 0.029, 0.031, 0.699, bark)
        cone(0, 0.747, 0, 0.409, 0.093, 0.243, red, 8)
        arc(0, 1.039, 0, 0.152, 0.027, ink)
    if word == 'trophy':
        cone(0, 0.117, 0, 0.19, 0.091, 0.43, honey)
        cone(0, 0.509, 0, 0.136, 0.391, 0.576, gold)
        for side in (-1, 1):
            arc(side * 0.343, 0.847, 0, 0.193, 0.047, honey)
        star(0, 0.836, 0.313, 0.154, cream)
    finish(word, 1.412)
block(0, 0.451, 0, 0.834, 0.847, 0.17, red)
block(0, 0.452, 0.044, 0.813, 0.787, 0.211, cream)
block(-0.37, 0.451, 0, 0.151, 0.877, 0.252, bark)
star(0.061, 0.468, 0.18, 0.239, honey)
finish('book')
block(0, 0.532, 0, 0.839, 0.901, 0.081, cream)
for y in (0.129, 0.981):
    rod((-0.517, y, 0), (0.517, y, 0), 0.123, honey)
for i in range(4):
    block(0, 0.331 + i * 0.127, 0.047, 0.566 - 0.069 * (i % 2), 0.027, 0.022, bark)
finish('scroll')
