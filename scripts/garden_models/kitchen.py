"""水果、零食、烘焙和饮品"""

import math
from itertools import pairwise

from .garden import fruit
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

fruit(0, 0.585, 0, 0.56, red)
for i in range(6):
    sphere(-0.286 + i * 0.061, 0.658 + 0.242 * math.sin(i * 0.536), 0.439, 0.014, 'ffd6a4', 6)
leaf(-0.087, 1.137, 0, -1, 0.389, green)
finish('apple', 1.608)

for word, coat, wide, tall in [
    ('lime', lime, 0.477, 0.429),
    ('lemon', gold, 0.587, 0.363),
    ('kiwi-fruit', bark, 0.382, 0.473),
    ('tomato', red, 0.566, 0.423),
    ('pomegranate', 'b50f34', 0.494, 0.486),
    ('orange-fruit', honey, 0.528, 0.499),
    ('apricot', 'ef8732', 0.439, 0.416),
    ('mango', honey, 0.394, 0.582),
    ('peach', 'ff9481', 0.526, 0.484),
    ('plum', '7e3e90', 0.427, 0.535),
    ('watermelon', green, 0.635, 0.49),
    ('melon', 'b2ce63', 0.516, 0.528),
    ('blueberry', '355aa7', 0.374, 0.326),
    ('onion', 'a571ac', 0.455, 0.436),
    ('coconut', bark, 0.525, 0.548),
]:
    oval(0, tall, 0, wide, tall, wide * 0.947, coat, 16)
    if word in ('tomato', 'orange-fruit', 'apricot', 'mango', 'peach', 'plum'):
        rod((0, tall * 1.93, 0), (0.048, tall * 2 + 0.139, 0), 0.044, pine, 0.028)
        leaf(0, tall * 1.988, 0, 1, wide * 0.891, green)
        if word == 'tomato':
            for j in range(5):
                rod(
                    (0, 0.887, 0),
                    (math.cos(j * 1.257) * 0.352, 0.768, math.sin(j * 1.257) * 0.352),
                    0.098,
                    pine,
                    0.004,
                    5,
                )
        if word in ('peach', 'apricot'):
            oval(-0.132, tall, 0.072, wide * 0.776, tall, wide * 0.958, coat)
    if word in ('lime', 'lemon'):
        for side in (-1, 1):
            sphere(side * wide * 0.927, tall, 0, 0.096, coat)
        leaf(-wide * 0.72, tall + 0.183, 0, 1, 0.48, green)
    if word in ('watermelon', 'melon'):
        for i in range(8 if word == 'watermelon' else 14):
            a = 2 * math.pi * i / (8 if word == 'watermelon' else 14)
            points = [
                (
                    wide * math.sin(j * 0.39) * math.cos(a),
                    tall * (1 + math.cos(j * 0.39)),
                    wide * 0.947 * math.sin(j * 0.39) * math.sin(a),
                )
                for j in range(9)
            ]
            stroke(points, 0.037 if word == 'watermelon' else 0.013, pine if word == 'watermelon' else cream)
        rod((0, tall * 2, 0), (0.144, tall * 2 + 0.109, 0), 0.04, bark)
    if word == 'kiwi-fruit':
        cone(0, 0.782, 0, 0.347, 0.343, 0.041, lime, 16)
        studs(0, 0.822, 0, 0.214, 12, 0.024, ink, True)
        cone(0, 0.826, 0, 0.109, 0.109, 0.014, cream)
    if word == 'coconut':
        studs(0, 1.045, 0, 0.121, 3, 0.069, ink, True)
    if word == 'pomegranate':
        cone(0, 0.913, 0, 0.087, 0.143, 0.161, red, 6)
    if word == 'onion':
        cone(0, 0.72, 0, 0.294, 0.039, 0.423, coat)
        studs(0, 0.029, 0, 0.119, 6, 0.054, honey, True)
    if word == 'blueberry':
        studs(0, 0.624, 0, 0.081, 5, 0.039, deep, True)
    if word not in ('watermelon', 'melon', 'kiwi-fruit', 'coconut'):
        oval(-wide * 0.375, tall * 1.53, wide * 0.691, 0.041, 0.081, 0.031, cream)
    finish(word, 1.419 if word in ('watermelon', 'melon') else 1.221)
for word, coat, count in [('raspberry', red, 6), ('blackberry', '573869', 8)]:
    for i in range(4):
        studs(0, 0.147 + i * 0.191, 0, 0.172 + i * 0.043, count, 0.162, coat, True)
    for side in (-1, 1):
        leaf(0, 0.861, 0, side, 0.337, lime)
    finish(word, 1.123)
for side in (-1, 1):
    sphere(0.291 * side, 0.288, 0, 0.302, red)
    rod((0.291 * side, 0.516, 0), (0, 1.076, 0), 0.031, pine)
leaf(0, 1.045, 0, 1, 0.378, lime)
finish('cherry', 1.203)
for word, coat in [
    ('garlic', cream),
    ('fig', violet),
    ('nut', copper),
    ('peanut', honey),
    ('raisin', '642b4b'),
    ('date', bark),
    ('potato', 'ca9359'),
    ('bean', red),
    ('pea', lime),
    ('root', 'bb783d'),
]:
    if word == 'garlic':
        for j in range(7):
            oval(0.214 * math.cos(j * 0.897), 0.296, 0.214 * math.sin(j * 0.897), 0.194, 0.316, 0.193, cream)
        cone(0, 0.435, 0, 0.239, 0.062, 0.48, white)
    if word == 'fig':
        lathe(0, 0, 0, [(0, 0.219), (0.262, 0.401), (0.52, 0.336), (0.872, 0.081)], violet)
        oval(0, 0.361, 0.294, 0.214, 0.252, 0.099, pink)
    if word == 'root':
        for j in range(4):
            rod((0, 0.66, 0), ((j - 1.5) * 0.226, 0, (-1) ** j * 0.111), 0.138, coat, 0.014)
        leaf(0, 0.641, 0, 1, 0.388, green)
    if word == 'pea':
        oval(0, 0.143, 0, 0.763, 0.149, 0.253, pine)
        for j in range(4):
            sphere((j - 1.5) * 0.329, 0.317, 0, 0.177, lime)
    if word in ('nut', 'peanut', 'bean'):
        for side in (-1, 1):
            oval(
                side * (0.123 if word == 'nut' else 0.228),
                0.304,
                0,
                0.303,
                0.411 if word == 'nut' else 0.269,
                0.282,
                coat,
            )
        if word == 'bean':
            oval(0, 0.291, 0.21, 0.117, 0.089, 0.063, cream)
        if word == 'peanut':
            for i in range(6):
                block((i - 2.5) * 0.132, 0.356, 0.261, 0.019, 0.166, 0.025, copper)
    if word in ('raisin', 'date', 'potato'):
        oval(0, 0.329, 0, 0.547, 0.329, 0.347, coat)
        for i in range(4):
            oval(
                (i - 1.5) * 0.163,
                0.405,
                0.276,
                0.05,
                0.039 if word == 'potato' else 0.115,
                0.04,
                bark if word != 'date' else ink,
                6,
            )
        if word == 'date':
            cone(0, 0.594, 0, 0.125, 0.121, 0.062, honey, 6)
    finish(word, 1.098)
for words, coat in [('pear', lime), ('strawberry', red), ('pineapple', honey)]:
    if words == 'pear':
        lathe(0, 0, 0, [(0, 0.201), (0.18, 0.444), (0.437, 0.49), (0.854, 0.244), (1.04, 0.177)], coat)
        rod((0, 1, 0), (0.072, 1.24, 0), 0.039, bark)
        leaf(0, 1.118, 0, -1, 0.398, green)
    else:
        base = 0.06 if words == 'strawberry' else 0.383
        lathe(0, 0, 0, [(0, base), (0.513, 0.43), (0.863, 0.476), (1, 0.31)], coat)
        for i in range(8):
            a = i * math.pi / 4
            x, z = math.cos(a), math.sin(a)
            rod(
                (0, 0.97, 0),
                (x * 0.37, 1.082 if coat == red else 1.637, z * 0.37),
                0.146,
                green if i % 2 else lime,
                0.014,
                5,
            )
            for y, r in [(0.54, 0.431), (0.78, 0.461)]:
                sphere(x * r, y, z * r, 0.037, gold, 5)
    finish(words, 1.32)

for side in (-1, 0, 1):
    points = [
        (-0.68, 0.77, 0),
        (-0.44, 0.32, side * 0.14),
        (-0.06, 0.19, side * 0.252),
        (0.364, 0.23, side * 0.245),
        (0.75, 0.471, side * 0.219),
    ]
    for i, (start, end) in enumerate(pairwise(points)):
        rod(start, end, 0.074 if i == 0 else 0.16, gold if side else honey, 0.05 if i == 3 else 0.167)
    sphere(*points[-1], 0.055, bark)
rod(points[0], (-0.725, 0.906, 0), 0.087, bark)
finish('banana', 1.393)

for words, coat in [('pumpkin', honey), ('grape', violet)]:
    if words == 'pumpkin':
        for i in range(8):
            oval(0.31 * math.cos(i * 0.785), 0.447, 0.31 * math.sin(i * 0.785), 0.336, 0.452, 0.336, coat)
    else:
        for row in range(3):
            for i in range(1 + row * 2):
                a = math.tau * i / (1 + row * 2)
                sphere(row * 0.151 * math.cos(a), 0.192 + row * 0.321, row * 0.151 * math.sin(a), 0.211, coat)
    cone(0, 0.746, 0, 0.102, 0.064, 0.465, pine)
    leaf(0, 1.067, 0, 1, 0.449, green)
    finish(words, 1.351)
oval(0, 0.271, 0, 0.387, 0.274, 0.364, bark)
rod((0, 0.47, 0), (0, 0.938, 0), 0.033, pine)
for side in (-1, 1):
    leaf(0, 0.663, 0, side, 0.529, green if side == 1 else lime)
finish('seed', 1.09)
oval(0, 0.441, 0, 0.418, 0.531, 0.418, honey)
cone(0, 0.686, 0, 0.478, 0.303, 0.269, bark)
cone(0, 0.937, 0, 0.058, 0.031, 0.226, bark)
finish('acorn', 1.13)
for row in range(5):
    studs(0, 0.175 + row * 0.166, 0, 0.297 - 0.042 * abs(row - 2), 7, 0.139, bark if row % 2 else copper, True)
cone(0, 0.771, 0, 0.197, 0.032, 0.342, bark)
finish('pinecone', 1.156)

# 烘焙时用分层的切面让配料从斜上方可见。
oval(0, 0.346, 0, 0.688, 0.359, 0.447, honey)
for x in (-0.349, 0, 0.349):
    oval(x, 0.626 - abs(x) * 0.252, 0, 0.065, 0.081, 0.259, cream)
finish('bread', 1.31)
for word in ('pancake', 'pie', 'pizza', 'cookie', 'donut'):
    if word == 'donut':
        arc(0, 0.174, 0, 0.344, 0.177, honey, flat=True)
        arc(0, 0.23, 0, 0.346, 0.149, pink, flat=True)
        studs(0, 0.373, 0, 0.344, 11, 0.033, white, True)
    else:
        for i in range(3 if word == 'pancake' else 1):
            cone(0, 0.136 * i, 0, 0.566, 0.581, 0.139, honey, 18)
    if word == 'pancake':
        oval(0, 0.413, 0, 0.419, 0.044, 0.437, copper)
        block(0.041, 0.489, 0, 0.282, 0.088, 0.233, gold)
    if word == 'pizza':
        cone(0, 0.133, 0, 0.536, 0.531, 0.042, gold, 20)
        for i in range(7):
            cone(0.351 * math.cos(i * 0.897), 0.166, 0.351 * math.sin(i * 0.897), 0.103, 0.099, 0.037, red)
        studs(0, 0.181, 0, 0.166, 5, 0.051, pine, True)
    if word == 'pie':
        cone(0, 0.123, 0, 0.502, 0.514, 0.092, red)
        arc(0, 0.197, 0, 0.526, 0.075, honey, flat=True)
        for j in range(-2, 3):
            length = 1.038 - 0.073 * j * j
            block(j * 0.198, 0.217, 0, 0.076, 0.053, length, cream)
            block(0, 0.237, j * 0.198, length, 0.051, 0.073, cream)
    if word == 'cookie':
        studs(0, 0.147, 0, 0.351, 7, 0.064, bark, True)
        studs(0, 0.147, 0, 0.126, 3, 0.051, bark, True)
    finish(word, 1.268)
for word in ('sandwich', 'bacon', 'hotdog', 'meat', 'sausage', 'butter', 'cheese', 'chocolate'):
    if word == 'sandwich':
        for i, color in enumerate((cream, green, red, gold, cream)):
            block(0, 0.082 + i * 0.129, 0, 1.016, 0.132, 0.802 + 0.086 * (i % 2), color)
        cone(0, 0.653, 0, 0.018, 0.016, 0.268, bark)
        sphere(0, 0.906, 0, 0.081, green)
    if word == 'bacon':
        for i in range(5):
            block(0, 0.086, 0.113 * (i - 2), 1.188, 0.143, 0.123, coral if i % 2 == 0 else cream)
    if word in ('hotdog', 'sausage', 'meat'):
        oval(0, 0.311, 0, 0.653, 0.227, 0.205, coral if word == 'hotdog' else 'bb4328')
        if word == 'hotdog':
            for z in (-0.211, 0.211):
                oval(0, 0.203, z, 0.593, 0.206, 0.177, honey)
            stroke([(i * 0.119, 0.546 - 0.006 * i * i, 0.081 * (-1) ** i) for i in range(-4, 5)], 0.028, gold)
        if word == 'meat':
            sphere(0, 0.372, 0, 0.397, red)
            rod((-0.899, 0.36, 0), (0.923, 0.36, 0), 0.084, cream)
            for side in (-1, 1):
                for y in (0.304, 0.435):
                    sphere(side * 0.876, y, 0, 0.103, white)
        if word == 'sausage':
            for x in (-0.283, 0, 0.283):
                oval(x, 0.491, 0, 0.041, 0.042, 0.133, honey)
    if word == 'cheese':
        cutout([(-0.522, 0), (0.609, 0), (-0.522, 0.739)], 0, 0.704, gold)
        for x, y in [(-0.311, 0.424), (-0.162, 0.138), (0.11, 0.163)]:
            sphere(x, y, 0.348, 0.082, honey)
    if word == 'butter':
        block(0, 0.073, 0, 1.241, 0.131, 0.793, white)
        block(0, 0.267, 0, 0.989, 0.323, 0.556, gold)
    if word == 'chocolate':
        block(0, 0.073, 0, 1.257, 0.129, 0.919, bark)
        for x in range(4):
            for z in range(3):
                block((x - 1.5) * 0.311, 0.166, (z - 1) * 0.311, 0.292, 0.106, 0.292, '77321e')
    finish(word, 1.293)
for word in ('chips', 'popcorn'):
    cone(0, 0, 0, 0.324, 0.435, 0.749, red if word == 'popcorn' else gold, 12)
    for i in range(8):
        a = i * math.pi / 4
        x, z = math.sin(a), math.cos(a)
        rod((0.321 * x, 0.012, 0.321 * z), (0.43 * x, 0.727, 0.43 * z), 0.036, cream)
        if word == 'chips':
            oval(x * 0.272, 0.921, z * 0.271, 0.118, 0.31 + 0.081 * (i % 2), 0.05, honey)
        else:
            sphere(0.255 * x, 0.793, 0.255 * z, 0.163, cream)
    if word == 'popcorn':
        sphere(0, 0.877, 0, 0.199, white)
    finish(word)
for word in ('egg', 'dumpling', 'sushi', 'rice', 'flour', 'sugar', 'icecream', 'lollipop', 'candy', 'cream'):
    if word == 'egg':
        lathe(
            0,
            0,
            0,
            [(0, 0.13), (0.129, 0.331), (0.405, 0.41), (0.723, 0.331), (0.961, 0.167), (1, 0.044)],
            white,
            18,
        )
    if word == 'dumpling':
        oval(0, 0.26, 0, 0.574, 0.289, 0.248, cream)
        for i in range(9):
            oval((i - 4) * 0.121, 0.555 - (i - 4) ** 2 * 0.014, 0, 0.103, 0.123, 0.072, white)
    if word in ('sushi', 'rice'):
        oval(0, 0.322, 0, 0.518, 0.228, 0.352, white)
        if word == 'sushi':
            oval(0, 0.515, 0, 0.581, 0.126, 0.318, coral)
            block(0, 0.374, 0, 0.177, 0.571, 0.726, pine)
        else:
            cone(0, 0, 0, 0.274, 0.557, 0.395, blue, 16)
            studs(0, 0.491, 0, 0.276, 9, 0.092, white, True)
    if word == 'flour':
        lathe(0, 0, 0, [(0, 0.333), (0.462, 0.44), (0.829, 0.192), (0.993, 0.307)], cream)
        cone(0, 0.781, 0, 0.244, 0.216, 0.092, red)
        leaf(0, 0.338, 0.429, 1, 0.223, honey)
    if word == 'sugar':
        for x, y in [(-0.238, 0.211), (0.232, 0.211), (0, 0.656)]:
            block(x, y, 0, 0.451, 0.449, 0.449, white)
    if word == 'icecream':
        cone(0, 0, 0, 0.019, 0.292, 0.831, honey, 12)
        for i, col in enumerate((pink, white, mint)):
            sphere(0, 0.861 + i * 0.24, 0, 0.353 - 0.057 * i, col)
    if word == 'lollipop':
        cone(0, 0, 0, 0.039, 0.039, 0.993, cream)
        for i, col in enumerate((coral, white, pink, white)):
            rod((0, 1, 0), (0, 1, 0.081 + i * 0.017), 0.441 - i * 0.098, col, n=20)
    if word == 'candy':
        sphere(0, 0.298, 0, 0.319, pink)
        for side in (-1, 1):
            rod((side * 0.211, 0.298, 0), (side * 0.602, 0.298, 0), 0.057, coral, 0.207, 5)
    if word == 'cream':
        for i in range(6):
            oval(0.045 * math.sin(i), 0.146 + i * 0.112, 0, 0.447 - i * 0.073, 0.136, 0.447 - i * 0.073, white)
        sphere(0.057, 0.879, 0, 0.094, red)
    finish(word, 1.226)
for words, color in [('cake', pink), ('hamburger', '9d4c28')]:
    for i, filling in enumerate(
        (honey, green if color != pink else white, color, cream, honey if color != pink else pink)
    ):
        cone(0, 0.146 * i, 0, 0.589, 0.574, 0.155, filling, 14)
    oval(0, 0.716, 0, 0.57, 0.219, 0.57, color if color == pink else honey)
    if color == pink:
        sphere(0, 1.023, 0, 0.108, red)
    studs(0, 0.887, 0, 0.391, 9, 0.067, cream, True)
    finish(words, 1.39)
oval(0, 0.268, 0, 0.627, 0.282, 0.329, coral)
for x in (-0.281, -0.094, 0.093, 0.28):
    rod((x, 0.421, -0.209), (x + 0.128, 0.432, 0.219), 0.029, cream)
finish('fish-food', 1.167)
