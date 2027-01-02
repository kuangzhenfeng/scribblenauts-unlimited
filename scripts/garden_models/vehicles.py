"""车辆、船只与飞行器"""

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
    white,
)

# 机械、车船和飞行器
for words, color, top in [
    ('car', coral, cream),
    ('taxi', gold, ink),
    ('truck', mint, white),
    ('van', sky, cream),
    ('bus', honey, cream),
    ('ambulance', white, red),
    ('tractor', green, deep),
    ('bulldozer', honey, deep),
    ('forklift', honey, ink),
    ('crane-vehicle', honey, cream),
    ('train-vehicle', pine, red),
    ('tank', pine, green),
]:
    block(0, 0.362, 0, 1.691, 0.426, 0.834, color)
    block(-0.108, 0.715, 0, 0.945, 0.474, 0.763, deep)
    block(-0.109, 0.955, 0, 1.076, 0.096, 0.829, top)
    for side in (-1, 1):
        for x in (-0.522, 0.513):
            rod((x, 0.246, side * 0.305), (x, 0.246, side * 0.506), 0.237, ink, n=12)
            rod((x, 0.246, side * 0.509), (x, 0.246, side * 0.538), 0.122, cream, n=10)
        block(-0.128, 0.745, side * 0.39, 0.069, 0.364, 0.077, top)
        sphere(0.829, 0.427, side * 0.269, 0.096, gold)
    if words.startswith('tractor'):
        cone(0.466, 0.564, 0, 0.074, 0.089, 0.617, ink)
    if words in ('car', 'taxi', 'truck', 'ambulance', 'van', 'bus'):
        for side in (-1, 1):
            block(0.305, 0.664, side * 0.488, 0.142, 0.092, 0.156, color)
            block(-0.829, 0.393, side * 0.326, 0.072, 0.151, 0.112, red)
            for x in (-0.522, 0.513):
                arc(x, 0.246, side * 0.51, 0.17, 0.017, deep, steps=16)
                rod((x, 0.246, side * 0.53), (x, 0.246, side * 0.561), 0.066, iron)
        for i in range(3):
            block(0.852, 0.31 + 0.055 * i, 0, 0.033, 0.032, 0.327, ink)
        for x in (-0.844, 0.844):
            block(x, 0.229, 0, 0.082, 0.089, 0.756, iron)
    if words == 'car':
        for z in (-0.142, 0.142):
            block(-0.102, 1.012, z, 0.898, 0.036, 0.052, coral)
            block(0.589, 0.577, z, 0.408, 0.026, 0.054, cream)
    if words == 'taxi':
        for side in (-1, 1):
            for i in range(10):
                block(-0.649 + 0.137 * i, 0.492, side * 0.419, 0.126, 0.083, 0.024, cream if i % 2 else ink)
    if words == 'bulldozer':
        block(0.908, 0.269, 0, 0.199, 0.49, 1.097, iron)
        block(1.058, 0.057, 0, 0.28, 0.095, 1.102, deep)
    if words == 'forklift':
        for side in (-1, 1):
            block(0.876, 0.706, side * 0.317, 0.085, 1.317, 0.097, ink)
            block(1.24, 0.09, side * 0.317, 0.841, 0.09, 0.128, deep)
    if words == 'crane-vehicle':
        rod((-0.586, 0.826, 0), (1.331, 1.642, 0), 0.146, honey, 0.066, 4)
        rod((1.331, 1.642, 0), (1.331, 0.79, 0), 0.023, ink)
        sphere(1.331, 0.79, 0, 0.106, red)
    if words in ('truck', 'ambulance'):
        block(-0.398, 0.819, 0, 0.939, 0.732, 0.9, white)
        if words == 'ambulance':
            for side in (-1, 1):
                block(-0.398, 0.837, side * 0.455, 0.398, 0.128, 0.052, red)
                block(-0.398, 0.837, side * 0.453, 0.128, 0.398, 0.052, red)
            block(0.242, 1.055, 0, 0.225, 0.139, 0.538, red)
    if words == 'bus':
        block(0, 0.788, 0, 1.63, 0.509, 0.834, color)
        for x in (-0.576, -0.192, 0.192, 0.576):
            block(x, 0.813, 0, 0.314, 0.301, 0.847, deep)
    if words == 'train-vehicle':
        rod((0, 0.64, 0), (0.822, 0.64, 0), 0.326, pine)
        cone(0.606, 0.892, 0, 0.117, 0.222, 0.38, ink)
        sphere(0.822, 0.65, 0, 0.134, gold)
    if words == 'taxi':
        block(0, 1.053, 0, 0.37, 0.149, 0.217, gold)
    if words == 'tank':
        rod((0, 0.816, 0), (1.359, 0.896, 0), 0.098, pine)
    if words == 'van':
        block(-0.239, 0.744, 0, 1.201, 0.531, 0.862, sky)
        for i in range(3):
            block(-0.622 + i * 0.347, 0.794, 0, 0.263, 0.285, 0.899, deep)
        block(-0.224, 1.027, 0, 1.312, 0.094, 0.874, cream)
    if words == 'tractor':
        for side in (-1, 1):
            rod((-0.496, 0.267, side * 0.331), (-0.496, 0.267, side * 0.617), 0.352, ink, n=16)
            rod((-0.496, 0.267, side * 0.611), (-0.496, 0.267, side * 0.638), 0.204, gold, n=16)
    if words == 'car':
        block(0.157, 0.781, 0, 0.211, 0.276, 0.787, '4b7f90')
        for side in (-1, 1):
            block(-0.039, 0.488, side * 0.418, 0.139, 0.038, 0.046, cream)
    if words == 'tank':
        for side in (-1, 1):
            block(0, 0.278, side * 0.451, 1.726, 0.396, 0.224, deep)
            for j in range(5):
                rod(
                    (j * 0.317 - 0.634, 0.264, side * 0.517),
                    (j * 0.317 - 0.634, 0.264, side * 0.59),
                    0.132,
                    iron,
                )
    finish(words, 1.922)
for words, color in [
    ('cart', bark),
    ('wagon', copper),
    ('carriage', deep),
    ('stroller', mint),
    ('sleigh', red),
]:
    block(0, 0.39, 0, 1.631, 0.216, 0.899, color)
    for side in (-1, 1):
        block(0, 0.671, side * 0.416, 1.613, 0.444, 0.106, color)
        block(side * 0.759, 0.666, 0, 0.1, 0.444, 0.842, color)
        if color == red:
            block(0, 0.135, side * 0.32, 1.839, 0.16, 0.105, gold)
            rod((0.838, 0.148, side * 0.32), (1.061, 0.39, side * 0.32), 0.073, gold)
        else:
            for x in (-0.546, 0.546):
                rod((x, 0.272, side * 0.388), (x, 0.272, side * 0.554), 0.276, ink)
                rod((x, 0.272, side * 0.54), (x, 0.272, side * 0.583), 0.128, honey)
        rod((0.743, 0.472, side * 0.324), (1.332, 0.694, side * 0.324), 0.052, bark)
    if words in ('wagon', 'carriage'):
        for x in (-0.638, 0, 0.638):
            arc(x, 0.915, 0, 0.42, 0.051, cream, 0, 180)
        if words == 'wagon':
            rod((-0.749, 0.952, 0), (0.745, 0.952, 0), 0.419, cream, n=16)
        else:
            for x in (-0.716, 0.716):
                for z in (-0.362, 0.362):
                    cone(x, 0.721, z, 0.041, 0.04, 0.578, honey)
            block(0, 1.311, 0, 1.648, 0.107, 0.947, deep)
            for side in (-1, 1):
                star(0, 0.654, side * 0.484, 0.143, gold)
    if words == 'stroller':
        oval(-0.429, 0.987, 0, 0.458, 0.441, 0.46, mint)
        oval(0.026, 0.811, 0, 0.411, 0.103, 0.3, cream)
    finish(words, 1.887)
cone(0, 0.397, 0, 0.262, 0.556, 0.382, green, 8)
rod((-0.487, 0.244, -0.124), (-0.487, 0.244, 0.124), 0.249, ink, n=16)
for z in (-0.237, 0.237):
    rod((-0.464, 0.267, z), (0.937, 0.731, z), 0.049, bark)
    cone(0.177, 0, z, 0.039, 0.039, 0.491, iron)
finish('wheelbarrow', 1.713)
block(0, 0.281, 0, 1.243, 0.211, 0.872, green)
block(-0.096, 0.467, 0, 0.623, 0.291, 0.482, red)
for side in (-1, 1):
    rod((-0.381, 0.322, side * 0.316), (-0.981, 1.228, side * 0.316), 0.046, iron)
    for x in (-0.419, 0.411):
        rod((x, 0.182, side * 0.324), (x, 0.182, side * 0.485), 0.176, ink)
rod((-0.981, 1.228, -0.316), (-0.981, 1.228, 0.316), 0.061, ink)
finish('lawnmower')
for words, color in [('bicycle', mint), ('motorcycle', red), ('scooter', gold)]:
    for x in (-0.586, 0.586):
        for i in range(12):
            a = i * math.pi / 6
            b = (i + 1) * math.pi / 6
            start = (x + 0.309 * math.cos(a), 0.371 + 0.309 * math.sin(a), 0)
            end = (x + 0.309 * math.cos(b), 0.371 + 0.309 * math.sin(b), 0)
            rod(start, end, 0.09 if color == red else 0.051, ink)
            if i % 2 == 0:
                rod((x, 0.371, 0), start, 0.017, iron)
        rod((x, 0.371, 0), (0, 0.326, 0), 0.049, color)
    rod((0.586, 0.371, 0), (0.377, 1.168, 0), 0.057, iron)
    rod((0.377, 1.168, -0.301), (0.377, 1.168, 0.301), 0.058, ink)
    if words == 'scooter':
        block(-0.04, 0.364, 0, 1.11, 0.135, 0.351, gold)
    else:
        rod((0, 0.326, 0), (-0.188, 0.949, 0), 0.055, color)
        rod((-0.586, 0.371, 0), (-0.184, 0.884, 0), 0.051, color)
        rod((-0.158, 0.777, 0), (0.445, 0.892, 0), 0.063, color)
        rod((0, 0.326, 0), (0.445, 0.892, 0), 0.047, color)
        oval(-0.216, 0.954, 0, 0.236, 0.063, 0.168, ink)
    if color == red:
        block(0, 0.543, 0, 0.592, 0.383, 0.344, iron)
        oval(0.153, 0.831, 0, 0.286, 0.189, 0.235, red)
        sphere(0.542, 0.969, 0, 0.145, gold)
    finish(words, 1.894)
for side in (-1, 1):
    block(0, 0.086, side * 0.221, 1.69, 0.101, 0.25, sky)
    rod((0.794, 0.09, side * 0.221), (0.981, 0.26, side * 0.221), 0.111, sky, 0.053, 4)
finish('skis', 1.71)
block(0, 0.264, 0, 1.691, 0.116, 0.571, coral)
for x in (-0.573, 0.573):
    rod((x, 0.103, -0.284), (x, 0.103, 0.284), 0.112, ink)
finish('skateboard', 1.571)

for words, color in [
    ('sailboat', white),
    ('ship', deep),
    ('ferry', deep),
    ('canoe', bark),
    ('boat', coral),
    ('plane', sky),
    ('helicopter', green),
    ('submarine', honey),
]:
    oval(0, 0.253, 0, 0.861, 0.253, 0.369, color)
    if color == white:
        cone(0, 0.348, 0, 0.034, 0.031, 1.132, bark)
        cutout([(0.061, 0.508), (0.691, 0.508), (0.061, 1.361)], 0, 0.062, coral)
        cutout([(-0.055, 0.527), (-0.506, 0.527), (-0.055, 1.145)], 0, 0.063, cream)
    if color == sky:
        block(-0.086, 0.241, 0, 0.494, 0.085, 1.976, white)
        block(-0.669, 0.464, 0, 0.211, 0.443, 0.081, red)
        block(-0.68, 0.316, 0, 0.325, 0.061, 0.703, red)
        oval(0.386, 0.426, 0, 0.256, 0.142, 0.195, deep)
        rod((0.84, 0.253, -0.457), (0.84, 0.253, 0.457), 0.051, red)
        sphere(0.858, 0.253, 0, 0.111, honey)
    if color == green:
        oval(0.241, 0.471, 0, 0.49, 0.45, 0.367, green)
        oval(0.517, 0.533, 0, 0.317, 0.29, 0.338, deep)
        rod((-0.307, 0.354, 0), (-1.082, 0.695, 0), 0.197, green, 0.088)
        block(-1.072, 0.732, 0, 0.144, 0.462, 0.107, gold)
        cone(0.204, 0.858, 0, 0.056, 0.053, 0.203, iron)
        block(0.204, 1.07, 0, 1.866, 0.059, 0.115, ink)
        block(0.204, 1.07, 0, 0.115, 0.063, 1.866, ink)
    if color == deep:
        block(-0.114, 0.596, 0, 1.138, 0.345, 0.538, white)
        block(-0.045, 0.795, 0, 0.931, 0.103, 0.576, red)
        cone(-0.299, 0.83, 0, 0.109, 0.134, 0.317, ink)
        for x in (-0.464, -0.18, 0.104, 0.384):
            block(x, 0.628, 0, 0.179, 0.15, 0.571, sky)
    if color == honey:
        block(-0.091, 0.563, 0, 0.464, 0.241, 0.382, honey)
        cone(0, 0.68, 0, 0.051, 0.051, 0.206, ink)
        rod((0, 0.858, 0), (0.205, 0.858, 0), 0.068, ink)
        for x in (-0.351, 0, 0.351):
            rod((x, 0.258, -0.375), (x, 0.258, 0.375), 0.098, deep)
    if words == 'ferry':
        for i in range(3):
            block(-0.322 + i * 0.323, 0.886, 0, 0.227, 0.187, 0.579, sky)
        block(0, 1.027, 0, 1.297, 0.097, 0.623, cream)
    if words in ('boat', 'canoe'):
        oval(0, 0.456, 0, 0.636, 0.071, 0.287, deep)
        for x in (-0.309, 0.309):
            block(x, 0.528, 0, 0.161, 0.053, 0.61, honey)
        if words == 'boat':
            for side in (-1, 1):
                rod((0.165, 0.579, 0), (-0.253, 0.278, side * 0.846), 0.042, bark)
                oval(-0.26, 0.259, side * 0.858, 0.116, 0.046, 0.19, cream)
    finish(words, 1.879)
for i in range(6):
    rod((-0.758, 0.143, i * 0.213), (0.763, 0.143, i * 0.213), 0.111, copper)
for x in (-0.527, 0.527):
    rod((x, 0.231, -0.104), (x, 0.231, 1.161), 0.053, cream)
finish('raft', 1.72)
for j in range(6):
    rod(
        (-0.573, 0.171, 0),
        (0.793 - j * 0.143, 1.253 - 0.206 * j, j * 0.039),
        0.146,
        white if j % 2 else sky,
        0.026,
    )
rod((-0.556, 0.093, 0), (-0.273, 0.749, 0), 0.134, gold, 0.043)
finish('wing')
for words, color in [('rocket', white), ('balloon-hot', coral), ('ufo', mint)]:
    if color == mint:
        oval(0, 0.381, 0, 0.811, 0.188, 0.811, iron)
        sphere(0, 0.539, 0, 0.369, mint)
    elif color == white:
        cone(0, 0, 0, 0.297, 0.293, 1.046, white)
        cone(0, 1.046, 0, 0.329, 0.001, 0.534, red)
        for side in (-1, 1):
            cone(side * 0.317, 0, 0, 0.155, 0.011, 0.439, red)
        sphere(0, 0.693, 0.259, 0.139, blue)
    else:
        block(0, 0.151, 0, 0.441, 0.316, 0.438, bark)
        for x in (-0.181, 0.181):
            cone(x, 0.261, 0, 0.024, 0.026, 0.531, bark)
        oval(0, 1.164, 0, 0.679, 0.766, 0.679, color)
        cone(0, 1.162, 0, 0.686, 0.679, 0.142, cream)
    finish(words, 1.793)
