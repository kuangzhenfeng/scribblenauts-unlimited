"""手工工具、农具、文具与乐器"""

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
    white,
)

for word in ('needle', 'nail', 'screw', 'pen', 'pencil', 'screwdriver', 'chisel', 'file'):
    if word in ('needle', 'nail', 'screw'):
        cone(0, 0, 0, 0.004, 0.061, 0.268, iron)
        cone(0, 0.237, 0, 0.061, 0.056, 0.967, iron)
        if word == 'nail':
            for i in range(4):
                cone(0, 0.973 + i * 0.048, 0, 0.068, 0.074, 0.026, deep, 12)
            cone(0, 1.254, 0, 0.114, 0.09, 0.026, iron, 12)
        if word == 'needle':
            arc(0, 1.279, 0, 0.076, 0.027, iron)
        else:
            cone(0, 1.166, 0, 0.116, 0.117, 0.097, deep, 8)
        if word == 'screw':
            stroke(
                [
                    (0.073 * math.cos(i * 0.698), 0.279 + i * 0.014, 0.073 * math.sin(i * 0.698))
                    for i in range(51)
                ],
                0.022,
                deep,
            )
            block(0, 1.263, 0, 0.156, 0.014, 0.028, ink)
    elif word in ('pen', 'pencil'):
        cone(0, 0, 0, 0.119, 0.117, 1.139, honey if word == 'pencil' else deep, 8)
        cone(0, 1.128, 0, 0.121, 0.041, 0.181, cream if word == 'pencil' else iron, 8)
        cone(0, 1.309, 0, 0.041, 0.004, 0.082, ink)
        cone(0, 0.071, 0, 0.129, 0.129, 0.082, iron)
        if word == 'pencil':
            cone(0, -0.082, 0, 0.109, 0.114, 0.164, pink)
        else:
            block(0.129, 0.289, 0, 0.041, 0.439, 0.068, gold)
    else:
        cone(0, 0, 0, 0.121, 0.129, 0.491, red if word == 'screwdriver' else copper)
        cone(0, 0.413, 0, 0.131, 0.127, 0.102, ink)
        if word == 'screwdriver':
            cone(0, 0.51, 0, 0.043, 0.043, 0.702, iron)
            block(0, 1.252, 0, 0.137, 0.129, 0.053, deep)
        else:
            block(0, 0.919, 0, 0.224, 0.844, 0.097, iron)
            if word == 'file':
                for i in range(10):
                    rod((-0.097, 0.57 + 0.067 * i, 0.054), (0.097, 0.664 + 0.067 * i, 0.054), 0.013, deep)
            else:
                block(0, 1.338, 0, 0.254, 0.111, 0.047, white)
    finish(word, 1.204)
for word in ('hammer', 'hoe', 'sign', 'saw', 'chainsaw', 'scythe', 'trowel', 'mop', 'fork', 'trident'):
    if word in ('saw', 'chainsaw'):
        block(-0.441, 0.469, 0, 0.51, 0.371, 0.316, honey if word == 'chainsaw' else bark)
        block(0.309, 0.464, 0, 1.013, 0.233, 0.096, iron)
        for i in range(9):
            cone(-0.129 + i * 0.111, 0.24, 0, 0.003, 0.076, 0.127, deep, 4)
        if word == 'chainsaw':
            arc(-0.379, 0.621, 0, 0.238, 0.044, deep, 0, 180)
            rod((0.817, 0.468, -0.049), (0.817, 0.468, 0.049), 0.116, deep)
    else:
        cone(0, 0, 0, 0.065, 0.061, 1.211, iron if word == 'fork' else bark)
        cone(0, 0.927, 0, 0.086, 0.086, 0.102, honey)
        if word == 'hammer':
            block(0, 1.148, 0, 0.857, 0.371, 0.291, deep)
            block(0.35, 1.148, 0, 0.196, 0.405, 0.321, iron)
        if word == 'hoe':
            block(-0.146, 1.104, 0, 0.423, 0.116, 0.124, iron)
            block(-0.344, 0.954, 0, 0.129, 0.416, 0.433, deep)
        if word == 'sign':
            cutout(
                [(-0.579, 0.784), (0.348, 0.784), (0.624, 1.051), (0.348, 1.334), (-0.579, 1.334)],
                0.05,
                0.126,
                honey,
            )
            stroke([(0, 0.872, 0.13), (0.254, 1.066, 0.13), (0, 1.242, 0.13)], 0.044, white)
        if word == 'scythe':
            rod((0, 0.472, 0), (0.25, 0.543, 0.106), 0.044, copper, 0.058)
            cone(0, 1.057, 0, 0.108, 0.103, 0.211, deep)
            stroke([(-1.162, 0.736, 0.035), (-0.715, 1.014, 0.035), (-0.083, 1.07, 0.035)], 0.014, white)
            cutout(
                [
                    (0.088, 1.262),
                    (-0.337, 1.331),
                    (-0.769, 1.216),
                    (-1.179, 0.719),
                    (-0.715, 1.014),
                    (0.094, 1.08),
                ],
                0,
                0.063,
                iron,
            )
        if word == 'trowel':
            cutout([(-0.273, 0.759), (0.273, 0.759), (0, 1.525)], 0, 0.097, iron)
            rod((0, 0.681, 0.06), (0, 1.341, 0.06), 0.078, deep, 0.01)
            for i in range(4):
                cone(0, 0.038 + 0.119 * i, 0, 0.107, 0.101, 0.096, green)
        if word == 'mop':
            for j in range(9):
                rod(
                    (0, 1.081, 0),
                    ((j - 4) * 0.103, 1.579 - 0.054 * (j % 2), 0.079 * (-1) ** j),
                    0.057,
                    sky if j % 2 else cream,
                )
        if word in ('fork', 'trident'):
            w = 0.16 if word == 'fork' else 0.314
            block(0, 1.072, 0, 2 * w, 0.077, 0.088, iron if word == 'fork' else gold)
            for j in (-1, 0, 1):
                cone(w * j, 1.064, 0, 0.044, 0.021, 0.482, iron)
                if word == 'trident':
                    cone(w * j, 1.524, 0, 0.096, 0.002, 0.138 if j else 0.224, gold, 5)
    finish(word)
for words, head in [
    ('pickaxe', deep),
    ('axe', iron),
    ('shovel', blue),
    ('broom', honey),
    ('pitchfork', gold),
    ('rake', green),
    ('paintbrush', red),
    ('spoon', cream),
]:
    cone(0, 0, 0, 0.063, 0.061, 1.139, bark)
    if words in ('axe', 'pickaxe', 'shovel'):
        for i in range(6):
            cone(0, 0.036 + i * 0.062, 0, 0.081, 0.083, 0.057, copper if i % 2 else deep)
        block(0, 1.141, 0, 0.199, 0.218, 0.215, copper)
        sphere(0, 1.141, 0.106, 0.043, gold)
    cone(0, 0.909, 0, 0.088, 0.088, 0.142, iron)
    if head == deep:
        cutout(
            [(-0.598, 0.946), (-0.223, 1.233), (0.26, 1.233), (0.582, 0.946), (0.186, 1.061), (-0.18, 1.061)],
            0,
            0.186,
            deep,
        )
    elif head == iron:
        cutout([(-0.473, 0.876), (-0.5, 1.455), (0.026, 1.277), (0.129, 1.104)], 0, 0.176, iron)
        cutout([(-0.473, 0.876), (-0.5, 1.455), (-0.392, 1.414), (-0.371, 0.925)], 0, 0.184, white)
    elif head == blue:
        cutout([(-0.32, 1.037), (-0.293, 1.39), (0, 1.666), (0.293, 1.39), (0.32, 1.037)], 0, 0.134, iron)
        rod((0, 1, 0.061), (0, 1.413, 0.061), 0.073, deep, 0.019)
    elif head in (green, gold):
        block(0, 1.097, 0, 0.731, 0.124, 0.111, head)
        teeth = 6 if head == green else 3
        for i in range(teeth):
            cone(0.637 * (i / (teeth - 1) - 0.5), 1.109, 0, 0.051, 0.013, 0.407, head)
    elif head == honey:
        for i in range(-3, 4):
            rod((i * 0.023, 1.014, 0), (i * 0.128, 1.51, 0), 0.054, honey, 0.087)
        block(0, 1.061, 0, 0.338, 0.107, 0.206, coral)
    elif head == red:
        cone(0, 1.015, 0, 0.084, 0.202, 0.241, iron)
        cone(0, 1.242, 0, 0.213, 0.183, 0.214, cream)
        cone(0, 1.451, 0, 0.185, 0.016, 0.246, red)
    else:
        oval(0, 1.326, 0, 0.265, 0.368, 0.124, iron)
    finish(words)
for words, coat in [
    ('ruler', gold),
    ('comb', pink),
    ('toothbrush', sky),
    ('flute-instrument', bark),
    ('trumpet', honey),
]:
    if coat == gold:
        block(0, 0.783, 0, 0.378, 1.566, 0.161, gold)
        for i in range(10):
            block(0.097, 0.141 + i * 0.141, 0.082, 0.135 if i % 2 else 0.202, 0.023, 0.033, bark)
    elif coat == pink:
        block(-0.221, 0.69, 0, 0.177, 1.372, 0.119, coat)
        for i in range(8):
            block(0, 0.12 + i * 0.157, 0, 0.567, 0.077, 0.099, coat)
    elif coat == sky:
        block(0, 0.68, 0, 0.14, 1.358, 0.154, coat)
        block(0.133, 1.194, 0, 0.204, 0.293, 0.142, white)
    else:
        cone(0, 0, 0, 0.109, 0.118, 1.342, coat)
        for i in range(5):
            sphere(0, 0.312 + i * 0.195, 0.105, 0.044, ink)
        if coat == honey:
            cone(0, 1.161, 0, 0.113, 0.416, 0.455, gold)
    finish(words)
for words, coat in [('guitar', honey), ('violin', copper)]:
    oval(0, 0.379, 0, 0.388, 0.382, 0.164, coat)
    oval(0, 0.734, 0, 0.284, 0.273, 0.136, coat)
    sphere(0, 0.563, 0.1, 0.113, bark)
    block(0, 1.142, 0.03, 0.154, 0.834, 0.135, bark)
    block(0, 1.587, 0, 0.217, 0.311, 0.109, coat)
    for side in (-1, 1):
        for y in (1.528, 1.641):
            sphere(side * 0.127, y, 0, 0.038, white)
        rod((side * 0.039, 0.245, 0.171), (side * 0.039, 1.577, 0.127), 0.011, white)
    if words == 'violin':
        block(0, 0.379, 0.186, 0.226, 0.052, 0.057, cream)
        rod((0.469, 0.01, 0), (0.572, 1.566, 0), 0.021, bark)
        rod((0.39, 0.01, 0), (0.49, 1.566, 0), 0.009, white)
    else:
        arc(0, 0.559, 0.179, 0.141, 0.017, gold)
    finish(words)
cone(0, 0, 0, 0.037, 0.038, 1.592, bark)
sphere(0, 1.593, 0, 0.077, gold)
for y in (0.889, 1.433):
    cone(0, y, 0, 0.061, 0.061, 0.056, honey)
stroke(
    [
        (0.053, 1.417, 0.044),
        (0.888, 1.338, 0.044),
        (0.536, 1.087, 0.044),
        (0.903, 0.823, 0.044),
        (0.04, 0.915, 0.044),
    ],
    0.012,
    honey,
)
cutout([(0, 1.471), (0.987, 1.378), (0.62, 1.093), (1.015, 0.775), (0, 0.874)], 0, 0.086, red)
star(0.287, 1.182, 0.061, 0.193, gold)
finish('flag')
for x in (-0.585, 0.585):
    for side in (-1, 1):
        sphere(x, 0.233 + 0.147 * side, 0, 0.181, white)
rod((-0.6, 0.233, 0), (0.6, 0.233, 0), 0.113, cream)
finish('bone', 1.17)
for words, coat in [('magnet', red), ('lock', honey), ('key', gold), ('wrench', iron)]:
    for i in range(12):
        if words == 'wrench' and i in (2, 3):
            continue
        a, b = [math.tau * j / 12 for j in (i, i + 1)]
        if words == 'magnet' and i < 6:
            continue
        rod(
            (0.331 * math.cos(a), 0.562 + 0.331 * math.sin(a), 0),
            (0.331 * math.cos(b), 0.562 + 0.331 * math.sin(b), 0),
            0.103,
            iron if words == 'lock' else coat,
        )
    if words == 'lock':
        block(0, 0.301, 0, 0.947, 0.612, 0.425, honey)
        sphere(0, 0.342, 0.199, 0.103, ink)
        block(0, 0.251, 0.204, 0.101, 0.177, 0.089, ink)
    elif words == 'magnet':
        for side in (-1, 1):
            cone(side * 0.331, 0.526, 0, 0.107, 0.107, 0.441, red)
            cone(side * 0.331, 0.955, 0, 0.112, 0.112, 0.223, white)
    else:
        cone(0, -0.763, 0, 0.089, 0.086, 1.012, coat)
        if words == 'key':
            for y in (-0.647, -0.407):
                block(0.123, y, 0, 0.316, 0.112, 0.151, gold)
    finish(words)
for words, coat in [('scissors', red), ('pliers', blue), ('gloves-garden', green)]:
    for side in (-1, 1):
        rod((side * 0.338, 0.122, 0), (-side * 0.349, 1.33, 0), 0.079, iron, 0.026)
        rod((side * 0.338, 0.122, 0), (side * 0.148, 0.447, 0), 0.111, coat)
    if words == 'scissors':
        for side in (-1, 1):
            arc(side * 0.33, 0.167, 0, 0.16, 0.041, red)
    if words == 'gloves-garden':
        arc(0.163, 0.819, 0.021, 0.357, 0.052, iron, 11, 123)
    sphere(0, 0.715, 0, 0.109, gold)
    finish(words)
rod((-0.463, 0.053, 0), (0.19, 1.568, 0), 0.053, bark, 0.023)
rod((0.19, 1.568, 0), (0.32, 0.327, 0), 0.013, cream)
sphere(0.32, 0.327, 0, 0.103, red)
finish('fishingrod')

for word in ('clamp', 'compass-tool', 'level', 'anvil', 'bellows', 'sprinkler', 'fan', 'piano'):
    if word == 'clamp':
        stroke([(0.416, 0.133, 0), (-0.322, 0.133, 0), (-0.322, 1.177, 0), (0.443, 1.177, 0)], 0.123, red, 4)
        cone(0.314, -0.174, 0, 0.047, 0.047, 0.811, iron)
        cone(0.314, 0.599, 0, 0.119, 0.119, 0.066, ink)
        rod((0.127, -0.164, 0), (0.497, -0.164, 0), 0.032, deep)
    if word == 'compass-tool':
        for side in (-1, 1):
            rod((0, 1.149, 0), (0.519 * side, 0, 0), 0.081, iron, 0.017)
        block(0, 0.551, 0, 0.752, 0.043, 0.065, deep)
        sphere(0, 1.193, 0, 0.157, red)
    if word == 'level':
        block(0, 0.28, 0, 1.534, 0.466, 0.288, honey)
        block(0, 0.292, 0.148, 0.718, 0.211, 0.028, ink)
        rod((-0.286, 0.289, 0.173), (0.286, 0.289, 0.173), 0.081, lime)
        sphere(0, 0.293, 0.216, 0.057, white)
    if word == 'anvil':
        block(0, 0.091, 0, 0.814, 0.183, 0.574, ink)
        block(0, 0.344, 0, 0.46, 0.443, 0.428, deep)
        block(0, 0.61, 0, 1.093, 0.231, 0.512, ink)
        rod((0.528, 0.632, 0), (0.914, 0.721, 0), 0.119, deep, 0.013)
    if word == 'bellows':
        for i in range(5):
            oval(0, 0.113 + i * 0.128, 0, 0.523, 0.113, 0.399, bark if i % 2 else copper)
        rod((0.392, 0.367, 0), (0.922, 0.344, 0), 0.161, iron, 0.044)
    if word in ('fan', 'sprinkler'):
        cone(0, 0, 0, 0.413, 0.298, 0.127, deep)
        cone(0, 0.108, 0, 0.088, 0.071, 0.583, iron)
        if word == 'fan':
            arc(0, 0.89, 0, 0.583, 0.036, pine)
            for i in range(4):
                rod(
                    (0, 0.89, 0),
                    (math.cos(i * 1.571) * 0.431, 0.89 + math.sin(i * 1.571) * 0.431, 0),
                    0.057,
                    mint,
                    0.132,
                )
            sphere(0, 0.89, 0.053, 0.111, gold)
        else:
            rod((-0.339, 0.664, 0), (0.339, 0.664, 0), 0.087, green)
            for side in (-1, 1):
                for j in range(4):
                    sphere(side * (0.412 + 0.092 * j), 0.831 + 0.109 * j - 0.041 * j * j, 0, 0.049, sky)
    if word == 'piano':
        block(0, 0.364, 0, 1.276, 0.706, 0.516, ink)
        block(0, 0.893, -0.189, 1.239, 0.549, 0.181, deep)
        for i in range(10):
            block(-0.535 + 0.119 * i, 0.726, 0.274, 0.109, 0.094, 0.351, white)
            if i % 3 != 2:
                block(-0.464 + 0.117 * i, 0.782, 0.181, 0.064, 0.078, 0.224, ink)
    finish(word)

for word, coat, loops in [
    ('rope', honey, 3),
    ('wire', iron, 5),
    ('hose', green, 2),
    ('thread', pink, 6),
    ('tape', cream, 1),
]:
    for i in range(loops):
        arc(0, 0.479, 0.081 * i, 0.422, 0.047 if word != 'tape' else 0.128, coat)
    if word == 'hose':
        rod((0, 0.049, 0), (0.789, 0.036, 0), 0.063, green)
        rod((0.718, 0.036, 0), (0.963, 0.036, 0), 0.088, iron, 0.047)
    if word == 'thread':
        rod((-0.69, 0.079, 0.396), (0.161, 1.152, 0.396), 0.023, iron)
    if word == 'rope':
        block(0, 0.88, 0.077, 0.159, 0.157, 0.331, red)
    if word == 'tape':
        block(0.383, 0.028, 0, 0.749, 0.047, 0.244, cream)
    finish(word, 1.29)
for j in range(6):
    arc(-0.628 + j * 0.252, 0.261, 0, 0.172, 0.037, iron if j % 2 else deep, flat=j % 2 == 0, steps=12)
finish('chain')
for i in range(6):
    block(0, 0.072 + i * 0.209, 0, 1.092, 0.024, 0.028, bark)
    block(-0.522 + i * 0.209, 0.59, 0, 0.026, 1.067, 0.027, bark)
finish('net')
rod((-0.753, 0.921, 0), (-0.322, 0.051, 0), 0.077, bark)
arc(0.071, 0.509, 0, 0.554, 0.031, copper, -132, 166)
finish('whip')
rod((-0.331, 0.282, 0), (0.384, 0.282, 0), 0.131, deep)
cone(0.389, 0.282, 0, 0.131, 0.131, 0.646, iron)
cone(0.389, 0.879, 0, 0.172, 0.173, 0.116, deep)
cone(0.389, 0.993, 0, 0.117, 0.117, 0.011, ink)
finish('pipe')
