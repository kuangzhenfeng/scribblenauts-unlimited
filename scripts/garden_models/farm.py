"""旅人、绵羊和坐骑"""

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
    lathe,
    leaf,
    lime,
    mint,
    oval,
    pine,
    pink,
    red,
    rod,
    sky,
    sphere,
    star,
    violet,
    white,
)

# 松果帽旅人，围巾与背包有独立的体积，转身时也可辨认。
for side in (-1, 1):
    x = side * 0.15
    block(x, 0.14, 0.04, 0.24, 0.26, 0.34, bark)
    cone(x, 0.24, 0, 0.11, 0.133, 0.33, deep)
    rod((side * 0.22, 0.79, 0), (side * 0.34, 0.53, 0.03), 0.125, honey, 0.092)
    sphere(side * 0.34, 0.47, 0.045, 0.096, 'ffc18c')
block(0, 0.71, -0.253, 0.59, 0.64, 0.31, bark)
block(0, 0.78, -0.41, 0.48, 0.26, 0.08, copper)
block(0, 0.73, -0.46, 0.1, 0.12, 0.035, gold)
lathe(0, 0, 0, [(0.4, 0.29), (0.48, 0.32), (0.87, 0.24)], 'f29527', 12, 0.84)
for y in (0.56, 0.71):
    sphere(0, y, 0.24, 0.036, deep)
cone(0, 0.84, 0, 0.316, 0.31, 0.142, red, 14)
cutout([(-0.13, 0.92), (-0.31, 0.89), (-0.54, 0.62), (-0.36, 0.63), (-0.29, 0.52)], 0.21, 0.09, coral)
oval(0, 1.21, -0.03, 0.47, 0.45, 0.44, '532d26', 14)
oval(0, 1.2, 0.084, 0.419, 0.383, 0.391, 'ffbf83', 16)
for i in range(5):
    oval((i - 2) * 0.145, 1.46 + 0.034 * math.sin(i), 0.31 - abs(2 - i) * 0.036, 0.13, 0.09, 0.116, '632e21')
for side in (-1, 1):
    oval(side * 0.265, 1.132, 0.369, 0.062, 0.035, 0.023, 'f98859')
face(0, 1.227, 0.444, 0.163, 1.18)
rod((-0.04, 1.087, 0.461), (0.041, 1.087, 0.461), 0.014, '9e4232')
lathe(0, 1.45, 0, [(0, 0.55), (0.048, 0.58), (0.1, 0.447), (0.25, 0.34), (0.37, 0.12)], '16847a', 16)
cone(0, 1.522, 0, 0.467, 0.429, 0.062, '124451', 16)
sphere(0, 1.851, 0, 0.085, honey)
star(0.21, 1.606, 0.391, 0.101, gold)
# 边线、种子徽章和肩带在俯视角下依旧可见。
arc(0, 1.495, 0, 0.554, 0.016, mint, flat=True, steps=32)
for side in (-1, 1):
    block(side * 0.149, 0.048, 0.046, 0.253, 0.064, 0.361, ink)
    rod((side * 0.203, 0.856, 0.144), (side * 0.235, 0.586, 0.153), 0.033, bark)
    sphere(side * 0.226, 0.626, 0.187, 0.028, gold)
    oval(side * 0.411, 1.19, 0.07, 0.068, 0.104, 0.077, 'ffb982')
for i in range(9):
    a = math.tau * i / 9
    rod(
        (0.353 * math.cos(a), 1.69, 0.353 * math.sin(a)),
        (0.118 * math.cos(a), 1.82, 0.118 * math.sin(a)),
        0.011,
        '31a18b',
    )
leaf(0, 1.864, 0, 1, 0.229, lime)
finish('hero', 1.84)


# 绵羊与家畜。腿部朝下，头略偏向观者，避免俯视只看到背部。
def legs(color, h=0.42, hoof=ink):
    for x in (-0.31, 0.31):
        for z in (-0.182, 0.182):
            cone(x, 0.074, z, 0.084, 0.115, h, color, 7)
            cone(x, 0, z, 0.094, 0.089, 0.121, hoof, 7)


for word in ('sheep', 'lamb'):
    legs('694334')
    oval(-0.06, 0.554, 0, 0.668, 0.48, 0.41, 'fff3ce')
    for row in (-1, 1):
        for i in range(10):
            a = i * math.pi / 5
            sphere(
                -0.076 + 0.464 * math.cos(a),
                0.601 + 0.253 * math.sin(a),
                row * 0.2,
                0.224,
                white if i < 6 else 'ffe9bd',
            )
    sphere(-0.692, 0.619, 0, 0.168, white)
    for side in (-1, 1):
        oval(0.408 + side * 0.289, 0.827, 0.312, 0.159, 0.085, 0.139, '6d4331')
        oval(0.408 + side * 0.289, 0.837, 0.417, 0.108, 0.046, 0.052, 'f99a88')
    oval(0.408, 0.712, 0.382, 0.318, 0.344, 0.317, '9e5b3a', 12)
    oval(0.408, 0.596, 0.652, 0.209, 0.158, 0.097, cream)
    face(0.408, 0.787, 0.667, 0.132, 1.22)
    oval(0.408, 0.647, 0.748, 0.069, 0.044, 0.032, ink)
    for i in range(4):
        sphere(0.17 + i * 0.152, 1.006 + 0.064 * math.sin(i * 1.04), 0.478, 0.144, white)
    cone(0.35, 0.292, 0.338, 0.113, 0.076, 0.152, gold)
    for i in range(6):
        sphere(-0.51 + i * 0.157, 0.921 + 0.098 * math.sin(i * 0.62), 0, 0.147, white)
    if word == 'lamb':
        for side in (-1, 1):
            oval(0.41 + side * 0.111, 0.488, 0.634, 0.121, 0.082, 0.059, pink)
        sphere(0.41, 0.482, 0.659, 0.079, red)
    else:
        for side in (-1, 1):
            arc(0.405 + side * 0.277, 0.97, 0.392, 0.116, 0.047, honey, -34, 255, steps=12)
        arc(0.401, 0.475, 0.34, 0.263, 0.04, 'cc4935', flat=True)
        sphere(0.392, 0.366, 0.609, 0.09, gold)
    finish(word, 1.26 if word == 'lamb' else 1.67)

# 颈长、蹄色、鬃毛和鞍具共同决定坐骑的侧面轮廓。
for word, hide, mane, neck in [
    ('horse', 'b46033', '552638', 0.63),
    ('foal', 'de9765', cream, 0.52),
    ('donkey', '9a8777', ink, 0.54),
    ('mule', '896052', deep, 0.61),
    ('zebra', white, ink, 0.65),
    ('unicorn', white, 'e16fba', 0.69),
    ('unicorn-dark', deep, violet, 0.74),
    ('pegasus', white, sky, 0.66),
    ('kelpie', pine, mint, 0.71),
    ('giraffe', gold, copper, 1.43),
    ('camel', 'd99643', bark, 0.81),
    ('llama', 'f3d3a8', white, 0.87),
    ('deer', 'c88045', bark, 0.69),
    ('elk', '995634', ink, 0.72),
    ('antelope', honey, bark, 0.66),
    ('gazelle', 'd9a763', ink, 0.57),
    ('moose', '7c4630', 'cc9354', 0.71),
    ('ibex', 'b49674', deep, 0.58),
]:
    legs(hide, 0.67)
    oval(0, 0.753, 0, 0.633, 0.344, 0.298, hide)
    h = 0.766 + neck
    rod((0.351, 0.767, 0), (0.52, h, 0), 0.236, hide, 0.174)
    for j in range(5):
        sphere(0.196 + j * 0.049, h - (4 - j) * neck / 5, -0.055, 0.141, mane)
    oval(0.6, h, 0.058, 0.297, 0.263, 0.248, hide)
    oval(0.789, h - 0.154, 0.18, 0.24 if word == 'moose' else 0.21, 0.156, 0.196, cream)
    for side in (-1, 1):
        ear = 0.422 if word in ('donkey', 'mule', 'llama') else 0.213
        rod((0.47, h + 0.118, side * 0.117), (0.41, h + ear, side * 0.231), 0.089, hide, 0.019)
        sphere(0.674, h + 0.033, 0.052 + side * 0.229, 0.052, ink)
        sphere(0.693, h + 0.054, 0.051 + side * 0.271, 0.015, white)
        sphere(0.948, h - 0.128, 0.196 + side * 0.079, 0.021, bark)
    rod((-0.526, 0.856, 0), (-0.84, 0.453, -0.138), 0.121, mane, 0.069)
    if word in ('horse', 'mule', 'donkey'):
        cloth = {'horse': red, 'mule': green, 'donkey': blue}[word]
        block(-0.055, 0.969, 0, 0.52, 0.212, 0.647, cloth)
        block(-0.066, 1.091, 0, 0.425, 0.094, 0.484, bark)
        for side in (-1, 1):
            rod((0.439, h + 0.079, side * 0.202), (0.792, h - 0.142, 0.122 + side * 0.249), 0.02, bark)
            rod((0.692, h - 0.147, 0.154 + side * 0.205), (0.083, 1.126, side * 0.302), 0.016, bark)
            sphere(0.763, h - 0.153, 0.128 + side * 0.249, 0.048, gold)
            for i in range(5):
                sphere(-0.251 + 0.096 * i, 0.912, side * 0.324, 0.013, cream, 6)
            arc(-0.032, 0.743, side * 0.335, 0.086, 0.022, gold, steps=12)
            block(-0.032, 0.894, side * 0.335, 0.054, 0.176, 0.026, bark)
            if word == 'donkey':
                block(-0.32, 0.814, side * 0.354, 0.29, 0.43, 0.226, honey)
    if word.startswith('unicorn'):
        for i in range(5):
            x, y = 0.706 + 0.04 * i, h + 0.137 + i * 0.076
            rod((x, y, 0.107), (x + 0.019, y + 0.036, 0.108), 0.094 - i * 0.015, cream, 0.089 - i * 0.015)
        for side in (-1, 1):
            for i in range(3):
                rod(
                    (-0.446, 0.885, 0),
                    (-0.887 + i * 0.043, 0.341, side * (0.046 + 0.049 * i)),
                    0.117,
                    mane if i != 1 else sky,
                    0.034,
                )
        rod((0.702, h + 0.127, 0.105), (0.923, h + 0.547, 0.13), 0.091, gold, 0.009)
        star(-0.212, 0.817, 0.292, 0.143, mane)
    if word == 'pegasus':
        for side in (-1, 1):
            for i in range(4):
                rod(
                    (0.143, 0.888, side * 0.192),
                    (-0.837 + 0.124 * i, 1.12 + i * 0.147, side * 0.569),
                    0.168,
                    sky if i == 0 else white,
                    0.013,
                )
    if word == 'kelpie':
        for i in range(4):
            rod((-0.53, 0.83, 0), (-1.16, 0.71 + i * 0.181, 0), 0.108, mint, 0.009)
    if word in ('deer', 'elk', 'moose', 'giraffe', 'antelope', 'gazelle', 'ibex'):
        length = {
            'deer': 0.46,
            'elk': 0.66,
            'moose': 0.51,
            'giraffe': 0.23,
            'antelope': 0.68,
            'gazelle': 0.51,
            'ibex': 0.62,
        }[word]
        for side in (-1, 1):
            if word == 'ibex':
                arc(0.214, h + 0.193, side * 0.2, 0.31, 0.062, cream, 0, 181)
                continue
            end = (0.49 - length * 0.46, h + length + 0.13, side * (length * 0.64 + 0.124))
            rod((0.51, h + 0.123, side * 0.08), end, 0.065, mane, 0.017)
            if word == 'giraffe':
                sphere(*end, 0.077, mane)
            if word in ('deer', 'elk', 'moose'):
                if word == 'moose':
                    oval(0.229, h + 0.539, side * 0.344, 0.278, 0.164, 0.092, mane)
                for j in range(3 if word != 'deer' else 2):
                    rod(
                        (0.414 - j * 0.073, h + 0.27 + j * 0.122, side * (0.167 + j * 0.092)),
                        (0.619 - j * 0.123, h + 0.459 + j * 0.144, side * (0.213 + j * 0.104)),
                        0.037,
                        mane,
                        0.01,
                    )
    if word in ('giraffe', 'deer', 'foal'):
        for i in range(7):
            oval(
                -0.421 + i * 0.124,
                0.738 + 0.082 * (-1) ** i,
                0,
                0.104 if word == 'giraffe' else 0.053,
                0.088,
                0.307,
                mane if word == 'giraffe' else cream,
            )
    if word == 'giraffe':
        for i in range(5):
            oval(0.352 + i * 0.037, 1.124 + i * 0.18, 0, 0.114, 0.086, 0.206, copper, 6)
    if word == 'camel':
        for x in (-0.292, 0.087):
            oval(x, 1.027, 0, 0.205, 0.298, 0.237, hide)
    if word == 'llama':
        for x in (-0.392, -0.108, 0.159):
            sphere(x, 0.875, 0, 0.35, white)
        for i in range(3):
            cone(0.44, 1.138 + i * 0.059, 0, 0.214, 0.21, 0.061, (red, honey, mint)[i])
    if word == 'zebra':
        for j in range(4):
            oval(-0.39 + 0.191 * j, 0.78, 0, 0.05, 0.332, 0.301, ink)
    finish(word, 2.16 if word == 'giraffe' else 1.39 if word == 'foal' else 1.86)
