"""果树、花木与田间作物"""

import math

from .shapes import (
    bark,
    block,
    cone,
    copper,
    coral,
    cream,
    deep,
    face,
    finish,
    gold,
    green,
    honey,
    lathe,
    leaf,
    lime,
    mint,
    oval,
    pine,
    pink,
    red,
    rod,
    sphere,
    stroke,
    studs,
    violet,
    white,
)


def fruit(x, y, z, r, color):
    for sign in (-1, 1):
        oval(x + sign * r * 0.235, y, z, r * 0.798, r * 0.906, r * 0.855, color)
    rod((x, y + r * 0.63, z), (x - r * 0.145, y + r * 1.353, z), r * 0.088, bark)
    leaf(x, y + r * 1.052, z, 1, r * 0.816, lime)
    sphere(x - r * 0.375, y + r * 0.467, z + r * 0.714, r * 0.151, white, 6)


for words, palette in [
    ('tree', ('247640', '459f37', '86c936')),
    ('oak', ('146c53', '368c51', 'a5c842')),
    ('birch', ('588344', '8fae35', 'dbd963')),
    ('willow', ('286d52', '478c52', '78b857')),
    ('maple', ('c23123', 'f46325', 'ffa125')),
]:
    lathe(
        0,
        0,
        0,
        [(0, 0.328), (0.17, 0.233), (0.611, 0.139), (1.483, 0.187)],
        white if words == 'birch' else bark,
        9,
    )
    for i in range(5):
        a = i * math.tau / 5
        rod((0, 0.251, 0), (0.476 * math.cos(a), 0.042, 0.476 * math.sin(a)), 0.12, bark, 0.038)
        rod((0, 0.572, 0), (0.514 * math.cos(a), 1.128, 0.509 * math.sin(a)), 0.127, copper, 0.066)
    for i in range(7):
        a = i * math.tau / 7
        x, z = math.cos(a), math.sin(a)
        oval(0.447 * x, 1.218 + 0.044 * (i % 2), 0.426 * z, 0.46, 0.456, 0.415, palette[i % 2], 9)
        if words == 'tree':
            fruit(0.777 * x, 1.253 + 0.15 * (i % 3), 0.787 * z, 0.139, red if i % 2 else coral)
    for i in range(4):
        a = i * math.pi / 2 + 0.5
        sphere(0.317 * math.cos(a), 1.653, 0.306 * math.sin(a), 0.469, palette[1 + i % 2], 10)
    oval(0, 1.896, 0, 0.476, 0.41, 0.441, palette[2])
    if words == 'tree':
        for x, y, z in [
            (0.28, 1.906, 0.625),
            (-0.362, 1.814, 0.652),
            (-0.259, 2.118, 0.291),
            (0.2, 1.859, -0.634),
        ]:
            fruit(x, y, z, 0.153, 'ed3028')
    if words == 'willow':
        for j in range(18):
            a = math.tau * j / 18
            x, z = math.sin(a), math.cos(a)
            rod(
                (x * 0.717, 1.553, z * 0.717),
                (x * 0.929, 0.351 + 0.146 * (j % 4), z * 0.929),
                0.164,
                palette[1 + j % 2],
                0.013,
                6,
            )
    if words == 'birch':
        for j in range(4):
            oval((-1) ** j * 0.068, 0.224 + 0.166 * j, 0.142, 0.118, 0.023, 0.058, deep, 6)
    if words == 'oak':
        for j in range(6):
            a = j * math.tau / 6
            x, z = 0.774 * math.cos(a), 0.774 * math.sin(a)
            oval(x, 1.116, z, 0.099, 0.139, 0.099, honey)
            cone(x, 1.176, z, 0.111, 0.073, 0.073, bark)
    if words == 'tree':
        for a in (0.48, 1.24, 2.14, 2.93, 4.02, 4.96, 5.62):
            x, z = 0.576 * math.cos(a), 0.577 * math.sin(a)
            leaf(x, 1.755, z, 1 if x > 0 else -1, 0.213, lime)
            sphere(x, 1.749, z, 0.062, cream, 6)
        for i in range(4):
            a = i * math.pi / 2
            rod(
                (0.226 * math.sin(a), 0.162, 0.226 * math.cos(a)),
                (0.14 * math.sin(a), 0.56, 0.14 * math.cos(a)),
                0.024,
                copper,
                0.012,
            )
    finish(words, 1.824)

# 以花冠、花瓣层数、大小和倾角区分花种。
for word, petal, count, reach in [
    ('flower', pink, 5, 0.28),
    ('daisy', white, 12, 0.277),
    ('lily', cream, 6, 0.314),
    ('lotus', 'fc94ad', 9, 0.397),
    ('rose', 'd82651', 7, 0.243),
    ('poppy', red, 4, 0.249),
    ('tulip', coral, 5, 0.174),
    ('sunflower', gold, 14, 0.372),
    ('dandelion', white, 22, 0.34),
    ('orchid', violet, 5, 0.32),
]:
    height = 0.245 if word == 'lotus' else 1.076
    if word == 'lotus':
        oval(0, 0.069, 0, 0.571, 0.068, 0.522, green)
    else:
        cone(0, 0, 0, 0.049, 0.034, height, pine)
        for side in (-1, 1):
            leaf(0, 0.441 + 0.136 * side, 0, side, 0.394, green)
    for i in range(count):
        a = math.tau * i / count
        x, y = reach * math.cos(a), reach * math.sin(a)
        if word in ('tulip', 'lotus', 'rose'):
            oval(x, height + 0.148, y, 0.143, 0.276 if word != 'lotus' else 0.137, 0.14, petal)
            if word != 'tulip':
                oval(
                    0.54 * x, height + 0.233, y * 0.54, 0.101, 0.174, 0.117, white if word == 'lotus' else coral
                )
        elif word == 'dandelion':
            rod((0, height, 0), (x, height + y, 0.016), 0.013, cream)
            sphere(x, height + y, 0.016, 0.064, white, 6)
        else:
            r = 0.132 if count > 8 else 0.172
            rod((x * 0.296, height + y * 0.256, 0.011), (x * 1.31, height + y * 1.26, -0.134), r, petal, 0.061)
            sphere(x, height + y, -0.093, r, petal)
    if word == 'sunflower':
        studs(0, height, 0.132, 0.135, 9, 0.034, honey)
    if word not in ('tulip', 'rose'):
        oval(0, height, 0.037, 0.191, 0.185, 0.108, bark if word in ('sunflower', 'poppy') else gold)
    if word == 'lily':
        for j in range(3):
            rod((0, height, 0), (0.099 * (j - 1), 1.276, 0.312), 0.025, honey)
    finish(word, 1.497)

for j in range(3):
    rod((0, 0, 0), ((j - 1) * 0.29, 1.384 - j * 0.063, 0), 0.029, pine)
    for i in range(6):
        y = 0.658 + 0.116 * i
        oval((j - 1) * y * 0.226 + (-1) ** i * 0.036, y, 0, 0.092, 0.129, 0.092, violet if i % 2 else 'c29fec')
finish('lavender')
oval(0, 0.464, 0, 0.377, 0.428, 0.078, pink)
rod((0, 0.033, 0.041), (0, 0.754, 0.071), 0.046, cream, 0.009)
finish('petal', 0.91)

for word, count, rise, shade in [
    ('grass', 11, 0.517, lime),
    ('seaweed', 6, 1.085, mint),
    ('spinach', 7, 0.528, green),
    ('lettuce', 9, 0.396, lime),
    ('cabbage', 12, 0.372, green),
    ('reed', 5, 1.132, pine),
]:
    for j in range(count):
        a = math.tau * j / count
        x, z = math.cos(a), math.sin(a)
        height = rise + j % 3 * 0.132
        if word in ('spinach', 'lettuce', 'cabbage'):
            oval(
                x * 0.279, height * 0.522, z * 0.279, 0.217, height * 0.523, 0.203, shade if j % 2 else '93ca49'
            )
        elif word == 'reed':
            rod((x * 0.193, 0, z * 0.193), (x * 0.335, height, z * 0.335), 0.03, pine)
            oval(x * 0.335, height, z * 0.335, 0.074, 0.241, 0.074, bark)
        else:
            rod((0, 0, 0), (x * 0.501, height, z * 0.501), 0.152, shade if j % 2 else pine, 0.011, 6)
            if word == 'seaweed':
                leaf(x * 0.301, height * 0.57, z * 0.301, (-1) ** j, 0.331, shade)
    if word == 'cabbage':
        sphere(0, 0.438, 0, 0.344, 'd2ee8c')
    finish(word, 1.225)

for word in ('fern', 'thorn', 'vine', 'pumpkin-plant'):
    path = [(0.175 * math.sin(i), 0.152 * i, 0.092 * math.cos(i)) for i in range(10)]
    stroke(path, 0.045, bark if word == 'thorn' else pine)
    for i, (x, y, z) in enumerate(path[1:]):
        if word == 'thorn':
            rod((x, y, z), (x + 0.198 * (-1) ** i, y + 0.104, z), 0.065, red, 0.009)
        else:
            leaf(x, y, z, (-1) ** i, 0.408 - i * 0.025, lime if i % 2 else green)
            if word == 'fern':
                leaf(x, y, z, -((-1) ** i), 0.409 - i * 0.025, green)
        if word == 'pumpkin-plant' and i % 3 == 1:
            oval(x, y, z + 0.114, 0.197, 0.154, 0.196, honey)
    finish(word)
for word in ('moss', 'bush', 'ent'):
    h = {'moss': 0.087, 'bush': 0.371, 'ent': 0.919}[word]
    for j in range(8):
        x, z = 0.337 * math.cos(j * 0.785), 0.349 * math.sin(j * 0.785)
        oval(x, h, z, 0.304, 0.112 if word == 'moss' else 0.322, 0.296, green if j % 2 else lime)
        if word == 'bush':
            sphere(x * 1.36, h + 0.256, z * 1.36, 0.074, red)
    oval(0, h * 1.28, 0, 0.419, h * 0.599, 0.417, green)
    if word == 'ent':
        cone(0, 0, 0, 0.392, 0.223, 1.166, bark)
        for side in (-1, 1):
            rod((0, 0.292, 0), (0.744 * side, 0.814, 0), 0.119, copper, 0.044)
        face(0, 0.506, 0.313, 0.133)
    finish(word, 1.07 if word == 'moss' else 1.506)
cone(0, 0, 0, 0.138, 0.099, 0.846, bark)
for i, color in enumerate((pine, green, lime)):
    cone(0, 0.324 + 0.38 * i, 0, 0.659 - 0.124 * i, 0.011, 0.878, color)
finish('pine', 1.91)
for word in ('palm', 'cactus', 'bamboo', 'coral'):
    if word == 'palm':
        for i in range(7):
            cone(0, 0.192 * i, 0, 0.144, 0.119, 0.199, bark if i % 2 else copper)
        for i in range(9):
            x, z = math.cos(i * 0.698), math.sin(i * 0.698)
            rod(
                (0, 1.34, 0),
                (0.803 * x, 1.104 + 0.17 * (i % 3), 0.803 * z),
                0.201,
                green if i % 2 else lime,
                0.009,
            )
        studs(0, 1.195, 0, 0.21, 4, 0.136, bark, True)
    if word == 'bamboo':
        for i in range(3):
            for j in range(3 + i):
                cone((i - 1) * 0.288, j * 0.338, 0, 0.086, 0.093, 0.332, green)
                cone((i - 1) * 0.288, j * 0.338, 0, 0.096, 0.096, 0.039, lime)
                leaf((i - 1) * 0.288, j * 0.338, 0, (-1) ** j, 0.258, pine)
    if word == 'cactus':
        oval(0, 0.712, 0, 0.245, 0.733, 0.225, green)
        for side in (-1, 1):
            stroke(
                [(0, 0.56, 0), (0.417 * side, 0.56, 0), (0.417 * side, 0.994 + side * 0.114, 0)],
                0.103,
                green,
                10,
            )
            sphere(0.417 * side, 1 + side * 0.114, 0, 0.123, pink)
        for i in range(5):
            sphere(0, 0.298 + i * 0.214, 0.215, 0.022, cream)
    if word == 'coral':
        for i in range(-2, 3):
            x = i * 0.314
            rod((0, 0, 0), (x, 1.244 - abs(x), 0), 0.134, coral, 0.069)
            rod((x * 0.59, 0.49, 0), (x + 0.219, 0.899, 0.192), 0.077, pink, 0.033)
    finish(word, 1.711)

for word, coat in [('carrot', coral), ('pepper', red), ('cucumber', green), ('corn', gold), ('wheat', honey)]:
    if word == 'wheat':
        for j in range(-1, 2):
            rod((0, 0, 0), (j * 0.349, 1.342, 0), 0.031, honey)
            for i in range(6):
                oval(
                    j * (0.194 + i * 0.031) + (-1) ** i * 0.047, 0.754 + 0.107 * i, 0, 0.091, 0.128, 0.073, gold
                )
    elif word == 'corn':
        oval(0, 0.627, 0, 0.264, 0.606, 0.264, honey)
        for i in range(6):
            studs(0, 0.28 + i * 0.142, 0, 0.222, 8, 0.092, gold, True)
        for side in (-1, 1):
            rod((0, 0.088, 0), (side * 0.352, 0.856, 0), 0.233, green, 0.016)
    else:
        cone(0, 0, 0, 0.026 if word != 'cucumber' else 0.161, 0.261, 1.039, coat)
        if word == 'carrot':
            for side in (-1, 1):
                leaf(0, 1, 0, side, 0.389, green)
            for i in range(4):
                block((-1) ** i * 0.042, 0.422 + 0.15 * i, 0.121 + 0.035 * i, 0.124, 0.022, 0.025, honey)
        if word == 'pepper':
            oval(0, 0.811, 0, 0.321, 0.312, 0.302, red)
            rod((0, 1, 0), (0.157, 1.298, 0), 0.079, pine, 0.042)
        if word == 'cucumber':
            for i in range(5):
                studs(0, 0.234 + i * 0.161, 0, 0.188 + i * 0.014, 5, 0.032, lime, True)
    finish(word, 1.28)
cone(0, 0, 0, 0.26, 0.138, 0.645, cream)
lathe(0, 0.438, 0, [(0, 0.406), (0.05, 0.575), (0.207, 0.503), (0.463, 0.16)], red)
for i in range(6):
    sphere(0.373 * math.cos(i * 1.047), 0.759, 0.373 * math.sin(i * 1.047), 0.082, white)
finish('mushroom')
