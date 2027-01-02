"""昆虫、蛛形动物和小仙子"""

import math

from .shapes import (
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
    stroke,
    violet,
    white,
)

for word, coat in [
    ('spider', ink),
    ('ant', bark),
    ('bee', gold),
    ('wasp', honey),
    ('hornet', coral),
    ('mosquito', deep),
    ('beetle', pine),
    ('ladybug', red),
]:
    for sign in (-1, 1):
        pairs = 4 if word == 'spider' else 3
        for i in range(pairs):
            z = 0.173 * (i - (pairs - 1) / 2)
            stroke(
                [(0, 0.351, z), (sign * 0.451, 0.423, z * 1.651), (sign * 0.604, 0.026, z * 2.116)],
                0.043 if word == 'spider' else 0.028,
                ink,
            )
        if word != 'spider':
            rod((sign * 0.133, 0.575, 0.382), (sign * 0.217, 0.897, 0.53), 0.019, ink)
            sphere(sign * 0.217, 0.897, 0.53, 0.036, ink)
    oval(0, 0.416, -0.183, 0.361, 0.324, 0.463, coat)
    sphere(0, 0.479, 0.318, 0.249, deep if word in ('ladybug', 'spider') else coat)
    face(0, 0.543, 0.531, 0.114)
    if word == 'spider':
        for i in range(4):
            sphere((i - 1.5) * 0.092, 0.641, 0.469, 0.034, red)
    if word in ('wasp', 'bee', 'hornet', 'mosquito'):
        for side in (-1, 1):
            oval(side * 0.367, 0.78, -0.128, 0.341, 0.124, 0.219, sky if word != 'bee' else white)
        for i in range(2 if word == 'bee' else 3):
            oval(0, 0.43, -0.446 + i * 0.241, 0.367, 0.327, 0.056, ink)
        if word == 'mosquito':
            rod((0, 0.444, 0.522), (0, 0.337, 1.033), 0.036, ink, 0.004)
        if word == 'hornet':
            rod((0, 0.402, -0.484), (0, 0.252, -0.977), 0.103, ink, 0.003)
    if word == 'ladybug':
        block(0, 0.703, -0.166, 0.029, 0.104, 0.561, ink)
        for side in (-1, 1):
            for i in range(3):
                sphere(side * 0.194, 0.641, -0.42 + 0.214 * i, 0.069, ink)
    if word == 'beetle':
        rod((0, 0.547, 0.348), (0, 0.914, 0.752), 0.088, pine, 0.009)
    finish(word, 1.124)

for word, wing in [('butterfly', pink), ('moth', cream), ('dragonfly', sky), ('fairy', mint)]:
    for side in (-1, 1):
        if word == 'dragonfly':
            for z in (-0.142, 0.197):
                oval(0.506 * side, 0.581, z, 0.52, 0.067, 0.147, wing)
        elif word == 'moth':
            cutout(
                [
                    (0, 0.862),
                    (0.662 * side, 1.126),
                    (1.094 * side, 0.497),
                    (0.915 * side, 0.529),
                    (0.769 * side, 0.382),
                    (0.324 * side, 0.48),
                ],
                0,
                0.133,
                cream,
            )
            oval(side * 0.437, 0.436, -0.079, 0.381, 0.251, 0.121, copper)
            oval(side * 0.575, 0.746, 0.075, 0.165, 0.136, 0.032, honey)
            sphere(side * 0.589, 0.75, 0.095, 0.081, ink)
            for i in range(5):
                x, y = 0.065 + i * 0.038, 0.988 + i * 0.059
                rod((side * x, y, 0.159), (side * (x + 0.126), y + 0.037, 0.158), 0.017, bark, 0.008)
            oval(0.104 * side, 0.731, 0.186, 0.154, 0.141, 0.132, cream)
        else:
            oval(side * 0.449, 0.883, 0, 0.398, 0.433, 0.127, wing)
            if word == 'butterfly':
                for i in range(5):
                    a = i * 0.429 - 0.41
                    sphere(
                        side * (0.449 + 0.325 * math.cos(a)), 0.883 + 0.356 * math.sin(a), 0.065, 0.042, white
                    )
                rod((0.427 * side, 0.313, 0), (0.585 * side, -0.054, 0), 0.084, violet, 0.014)
            oval(side * 0.357, 0.353, 0.029, 0.29, 0.266, 0.099, violet if word == 'butterfly' else wing)
            oval(side * 0.493, 0.922, 0.123, 0.186, 0.194, 0.036, cream if word != 'moth' else copper)
            sphere(0.492 * side, 0.921, 0.15, 0.093, blue)
        rod((0, 0.886, 0.139), (side * 0.229, 1.241, 0.159), 0.021, ink)
    if word == 'fairy':
        cone(0, 0.21, 0.18, 0.276, 0.127, 0.469, pink)
        sphere(0, 0.852, 0.194, 0.261, 'ffbd95')
        star(0, 1.098, 0.367, 0.129, gold)
    else:
        oval(0, 0.532, 0.118, 0.124, 0.47, 0.163, deep)
        sphere(0, 0.882, 0.119, 0.194, gold)
    face(0, 0.891, 0.414 if word == 'fairy' else 0.272, 0.088, 0.812)
    finish(word, 1.413)
for i in range(7):
    sphere(-0.6 + i * 0.19, 0.273 + 0.104 * math.sin(i) + i * 0.033, 0, 0.203, lime if i % 2 else green)
sphere(0.672, 0.602, 0.093, 0.271, lime)
face(0.672, 0.688, 0.333, 0.093)
finish('caterpillar', 1.21)
