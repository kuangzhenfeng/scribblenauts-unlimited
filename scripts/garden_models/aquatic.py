"""鱼类、爬虫、两栖与海洋生物"""

import math

from .shapes import (
    arc,
    bark,
    block,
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
    pine,
    pink,
    red,
    rod,
    sky,
    sphere,
    stroke,
    studs,
    violet,
    white,
)

for words, body in [
    ('fish', coral),
    ('dolphin', sky),
    ('anglerfish', deep),
    ('pufferfish', gold),
    ('whale', deep),
    ('ray', iron),
]:
    oval(0.086, 0.461, 0, 0.59, 0.383, 0.336, body)
    oval(0.114, 0.301, 0, 0.538, 0.235, 0.322, cream)
    for sign in (-1, 1):
        sphere(0.372, 0.576, sign * 0.291, 0.068, ink)
        rod((0.115, 0.441, sign * 0.203), (-0.252, 0.349, sign * 0.476), 0.119, body, 0.031)
    cutout([(-0.31, 0.465), (-0.88, 0.812), (-0.829, 0.442), (-0.889, 0.102)], 0, 0.181, body)
    if words == 'whale':
        for side in (-1, 1):
            rod((0, 0.74, 0), (0.177 * side, 1.145, 0), 0.058, sky, 0.028)
            sphere(0.23 * side, 1.15, 0, 0.07, sky)
    elif words == 'ray':
        for side in (-1, 1):
            rod((0, 0.44, 0), (0, 0.61, side * 0.95), 0.31, body, 0.022, 4)
    elif words == 'anglerfish':
        rod((0.17, 0.74, 0), (0.37, 1.128, 0), 0.039, body)
        rod((0.37, 1.128, 0), (0.715, 0.943, 0), 0.034, body)
        sphere(0.715, 0.943, 0, 0.124, gold)
    elif words == 'pufferfish':
        for i in range(10):
            angle = math.tau * i / 10
            rod(
                (0.086, 0.461, 0),
                (0.086 + 0.694 * math.cos(angle), 0.461 + 0.522 * math.sin(angle), 0),
                0.172,
                honey,
                0.007,
            )
    else:
        cutout([(-0.27, 0.688), (-0.063, 1.041), (0.128, 0.706)], 0, 0.139, body)
        if words == 'dolphin':
            oval(0.628, 0.423, 0, 0.302, 0.124, 0.138, body)
    finish(words)

# 鲨鱼的背鳍、鳃裂、侧鳍和异尾鳍构成锐利的剪影。
rod((-0.972, 0.56, 0), (0.352, 0.53, 0), 0.093, deep, 0.375, 14)
oval(0.303, 0.522, 0, 0.601, 0.374, 0.363, deep, 16)
oval(0.355, 0.383, 0, 0.536, 0.235, 0.337, white)
cutout([(-0.87, 0.55), (-1.33, 1.128), (-1.196, 0.552), (-1.263, 0.166)], 0, 0.105, deep)
cutout([(-0.31, 0.732), (-0.29, 1.183), (0.072, 0.781)], 0, 0.145, deep)
for side in (-1, 1):
    rod((0.103, 0.463, 0.172 * side), (-0.39, 0.331, 0.82 * side), 0.151, deep, 0.008, 4)
    sphere(0.612, 0.584, 0.302 * side, 0.059, ink)
    sphere(0.627, 0.6, 0.35 * side, 0.015, white)
    for i in range(3):
        rod(
            (0.082 * i, 0.651, side * (0.289 + 0.017 * i)),
            (0.082 * i - 0.023, 0.474, side * (0.31 + 0.018 * i)),
            0.012,
            ink,
        )
    rod((0.595, 0.391, 0.304 * side), (0.892, 0.395, 0.082 * side), 0.032, ink)
    for i in range(4):
        cone(0.636 + i * 0.063, 0.337, side * (0.29 - 0.045 * i), 0.002, 0.032, 0.079, white, 4)
finish('shark', 1.85)

# 金鱼缎带状的双尾与头瘤。
oval(0.157, 0.525, 0, 0.496, 0.463, 0.389, honey, 16)
oval(0.279, 0.373, 0, 0.366, 0.293, 0.325, cream)
for side in (-1, 1):
    sphere(0.449, 0.614, 0.292 * side, 0.123, white)
    sphere(0.481, 0.628, 0.378 * side, 0.076, ink)
    sphere(0.406, 0.854, 0.116 * side, 0.155, coral)
    for i in range(5):
        tip = (-1.014 + 0.231 * math.sin(i * 0.86), 0.129 + i * 0.222, side * (0.296 + 0.062 * math.sin(i)))
        rod((-0.198, 0.533, 0), tip, 0.077, coral if i % 2 else honey, 0.128, 6)
        rod((0.201, 0.477, 0.317 * side), (-0.18, 0.32 + 0.067 * i, 0.572 * side), 0.065, coral, 0.02)
finish('goldfish', 1.32)

for i in range(17):
    a = i * math.pi / 8
    sphere(
        i * 0.089 - 0.712,
        0.144 + 0.366 * math.sin(a / 2) ** 4,
        0.075 * math.sin(a),
        0.122 if i != 11 else 0.145,
        pink if i != 11 else coral,
        10,
    )
sphere(0.767, 0.218, 0.045, 0.184, pink)
face(0.799, 0.258, 0.207, 0.075, 0.66)
arc(0.809, 0.211, 0.23, 0.044, 0.011, bark, 197, 337)
finish('worm', 1.12)

# 蛇身盘成螺旋，蜥蜴与鳄鱼保留四肢和长尾。
for words, coat in [('snake', green), ('naga', mint), ('slug', honey), ('eel', deep), ('seahorse', honey)]:
    for i in range(13):
        angle = 0.628 * i
        radius = 0.514 - 0.024 * i
        x = radius * math.cos(angle)
        z = radius * math.sin(angle)
        y = 0.143 + 0.021 * i + 0.124 * max(0, i - 8)
        sphere(x, y, z, 0.093 + 0.007 * i, coat if i % 3 else cream)
    oval(x, y + 0.17, z, 0.275, 0.236, 0.261, coat)
    face(x, y + 0.207, z + 0.217, 0.104, 0.92)
    if words == 'naga':
        for sign in (-1, 1):
            oval(x + 0.21 * sign, y + 0.13, z - 0.079, 0.194, 0.376, 0.09, pine)
        cone(x, y + 0.34, z, 0.164, 0.038, 0.232, gold, 5)
    if words == 'slug':
        for sign in (-1, 1):
            rod((x, y + 0.252, z), (x + sign * 0.214, y + 0.577, z), 0.026, coat)
            sphere(x + sign * 0.214, y + 0.577, z, 0.046, ink)
    if words == 'eel':
        for i in range(4):
            cone(-0.361 + i * 0.135, 0.268, 0.106, 0.091, 0.003, 0.209, sky, 5)
    if words == 'seahorse':
        rod((x, y + 0.104, z), (x, y + 0.105, z + 0.466), 0.069, coat, 0.112)
    else:
        rod((x, y + 0.088, z + 0.183), (x, y + 0.069, z + 0.365), 0.023, red)
    finish(words)
for words, coat in [
    ('newt', coral),
    ('salamander', ink),
    ('lizard', lime),
    ('gecko', sky),
    ('iguana', green),
    ('chameleon', mint),
    ('crocodile', pine),
    ('alligator', deep),
]:
    oval(0, 0.27, 0, 0.59, 0.251, 0.307, coat)
    rod((-0.36, 0.27, 0), (-1.189, 0.119, -0.182), 0.214, coat, 0.008)
    oval(0.478, 0.374, 0, 0.358, 0.264, 0.332, coat)
    for side in (-1, 1):
        sphere(0.611, 0.531, side * 0.215, 0.106, cream)
        sphere(0.638, 0.559, side * 0.288, 0.053, ink)
        for x in (-0.337, 0.253):
            rod((x, 0.227, 0), (x, 0.093, side * 0.421), 0.117, coat, 0.069)
            oval(x + 0.051, 0.077, side * 0.418, 0.134, 0.067, 0.086, coat)
    if words == 'newt':
        cutout(
            [(-1.182, 0.124), (-0.627, 0.468), (-0.212, 0.643), (0.18, 0.61), (0.349, 0.394), (-0.48, 0.188)],
            -0.065,
            0.083,
            honey,
        )
        for side in (-1, 1):
            for i in range(3):
                rod(
                    (0.312, 0.415, side * 0.211),
                    (0.154 - i * 0.041, 0.289 + i * 0.164, side * 0.521),
                    0.041,
                    red,
                    0.068,
                )
                sphere(-0.333 + i * 0.206, 0.376, side * 0.222, 0.072, cream)
    if words == 'salamander':
        for i in range(5):
            sphere(-0.451 + 0.178 * i, 0.49, 0.104 * (-1) ** i, 0.071, gold)
    if words == 'gecko':
        for x in (-0.286, 0.304):
            for side in (-1, 1):
                for i in range(3):
                    sphere(x + 0.081 * (i - 1), 0.052, side * 0.515, 0.045, mint)
    if words == 'iguana':
        for i in range(8):
            cone(-0.671 + i * 0.137, 0.344, 0, 0.112, 0.009, 0.228 + i * 0.021, lime, 5)
    if words == 'chameleon':
        arc(-0.772, 0.37, -0.15, 0.255, 0.061, green, 75, 381)
        cone(0.356, 0.448, 0, 0.216, 0.005, 0.351, green, 6)
    if words in ('alligator', 'crocodile'):
        block(0.828, 0.281, 0, 0.466 if words == 'alligator' else 0.681, 0.212, 0.456, coat)
        block(0.81, 0.174, 0, 0.64, 0.085, 0.445, cream)
        for i in range(6):
            cone(-0.627 + 0.148 * i, 0.394, 0, 0.09, 0.004, 0.203, lime, 4)
    finish(words)

# 海兽用前鳍和扁尾取代四足。
for word, coat in [
    ('manatee', iron),
    ('seal', '92b2ce'),
    ('walrus', bark),
    ('platypus', copper),
    ('nessie', mint),
    ('basilisk', pine),
]:
    length = 0.65 if word == 'nessie' else 0.33 if word == 'basilisk' else 0
    oval(-0.123, 0.362, 0, 0.702, 0.357, 0.411, coat)
    if length:
        rod((0.248, 0.462, 0), (0.422, 0.699 + length, 0.118), 0.233, coat, 0.152)
    sphere(0.423, 0.675 + length, 0.127, 0.327, coat)
    face(0.423, 0.752 + length, 0.409, 0.123)
    oval(
        0.423,
        0.599 + length,
        0.414,
        0.229,
        0.105,
        0.284 if word == 'platypus' else 0.119,
        honey if word == 'platypus' else cream,
    )
    for side in (-1, 1):
        rod((0.117, 0.251, 0.212 * side), (0.029, 0.096, 0.708 * side), 0.148, coat, 0.045, 5)
        oval(-0.801, 0.213, side * 0.106, 0.311, 0.089, 0.163, bark if word == 'platypus' else coat)
        if word == 'walrus':
            cone(0.42 + side * 0.116, 0.248, 0.474, 0.008, 0.062, 0.357, white)
        if word == 'seal':
            for i in range(3):
                rod((0.411, 0.588, 0.518), (0.434 + side * 0.341, 0.501 + i * 0.059, 0.507), 0.011, white)
        if word == 'basilisk':
            oval(0.422 + side * 0.208, 1.004, 0, 0.254, 0.412, 0.113, lime)
    if word == 'nessie':
        for i in range(5):
            cone(-0.619 + 0.184 * i, 0.514, 0, 0.112, 0.012, 0.379, pine, 5)
    finish(word, 1.66)

for word, coat, arms in [
    ('octopus', violet, 8),
    ('octopus-giant', 'a5498b', 8),
    ('squid', pink, 10),
    ('jellyfish', sky, 9),
    ('kraken-creature', pine, 8),
]:
    long = word in ('octopus-giant', 'kraken-creature')
    for i in range(arms):
        angle = math.tau * i / arms
        x, z = math.cos(angle), math.sin(angle)
        if word == 'jellyfish':
            stroke(
                [
                    (x * 0.38, 0.781, z * 0.38),
                    (x * 0.273, 0.359, z * 0.302),
                    (x * 0.428, 0.103 * (i % 3), z * 0.427),
                ],
                0.029,
                white if i % 2 else mint,
            )
        else:
            end = 0.431 + 0.245 * (i % 3) if long else 0.099 * (i % 2) + 0.066
            rod((0, 0.49, 0), (x * 0.548, 0.109, z * 0.548), 0.169, coat, 0.098)
            rod((x * 0.548, 0.109, z * 0.548), (x * 0.762, end, z * 0.762), 0.101, coat, 0.031)
            sphere(x * 0.467, 0.207, z * 0.467, 0.047, cream, 6)
    if word == 'jellyfish':
        lathe(0, 0.762, 0, [(0, 0.633), (0.223, 0.536), (0.437, 0.341), (0.49, 0.112)], sky, 16)
        studs(0, 0.76, 0, 0.533, 13, 0.098, mint, True)
    else:
        oval(0, 0.645, 0, 0.431, 0.469, 0.428, coat)
        if word == 'squid':
            cone(0, 0.799, 0, 0.45, 0.014, 0.751, coral)
        if word == 'kraken-creature':
            for i in range(3):
                cone((i - 1) * 0.19, 0.9, 0, 0.152, 0.004, 0.477, gold, 6)
        face(0, 0.701, 0.386, 0.175, 1.37)
    finish(word, 1.864 if long else 1.355)

for word, body in [('crab', red), ('lobster', coral), ('shrimp', pink), ('scorpion', ink)]:
    oval(0, 0.331, 0, 0.47 if word == 'crab' else 0.286, 0.257, 0.389, body)
    for side in (-1, 1):
        for i in range(3):
            z = (i - 1) * 0.151
            stroke(
                [(0, 0.287, z), (side * 0.484, 0.221, z * 1.6), (side * 0.572, 0.038, z * 2.174)], 0.042, body
            )
        if word != 'shrimp':
            rod((side * 0.236, 0.36, 0.221), (side * 0.572, 0.615, 0.42), 0.071, body)
            sphere(side * 0.59, 0.67, 0.421, 0.165, body)
            for j in (-1, 1):
                cone(side * 0.59 + j * 0.084, 0.742, 0.421, 0.081, 0.003, 0.219, body)
        else:
            rod((side * 0.123, 0.412, 0.32), (side * 0.417, 0.976, 0.644), 0.019, red)
        sphere(0.133 * side, 0.553, 0.254, 0.087, white)
        sphere(0.133 * side, 0.577, 0.313, 0.051, ink)
    if word != 'crab':
        for j in range(6):
            angle = j * 0.419
            sphere(
                0,
                0.293 + (1 - math.cos(angle)) * (0.48 if word == 'scorpion' else 0.199),
                -0.216 - math.sin(angle) * 0.573,
                0.181 - j * 0.011,
                body if j % 2 else copper,
            )
        if word == 'scorpion':
            rod((0, 1.014, -0.72), (0, 0.911, -0.35), 0.108, coral, 0.009)
    finish(word, 1.343)

for word in ('turtle', 'turtle-sea', 'frog', 'toad'):
    turtle = word.startswith('turtle')
    body = {'turtle': green, 'turtle-sea': mint, 'frog': lime, 'toad': 'a78448'}[word]
    oval(0, 0.338, 0, 0.467, 0.292, 0.474, body)
    for side in (-1, 1):
        for z in (-0.216, 0.216):
            if word == 'turtle-sea':
                rod((0, 0.275, z), (0.826 * side, 0.139, z * 1.769), 0.196, mint, 0.043, 5)
            else:
                oval(0.372 * side, 0.131, z, 0.141, 0.146, 0.219, body)
    if turtle:
        oval(0, 0.516, 0, 0.531, 0.316, 0.491, pine)
        studs(0, 0.706, 0, 0.299, 6, 0.133, green, True)
        sphere(0, 0.733, 0, 0.167, body)
        sphere(0, 0.409, 0.481, 0.261, body)
        face(0, 0.458, 0.702, 0.112)
    else:
        oval(0, 0.556, 0.209, 0.484, 0.274, 0.36, body)
        for side in (-1, 1):
            sphere(0.227 * side, 0.789, 0.29, 0.151, white)
        face(0, 0.827, 0.421, 0.227, 1.32)
        arc(0, 0.615, 0.551, 0.146, 0.016, bark, 201, 337)
        if word == 'toad':
            studs(0, 0.598, -0.23, 0.203, 6, 0.056, honey, True)
    finish(word, 1.304)

for word in ('clam', 'oyster'):
    shell = pink if word == 'clam' else iron
    oval(0, 0.143, 0, 0.61, 0.151, 0.554, shell)
    oval(0, 0.24, 0, 0.506, 0.067, 0.47, cream)
    for i in range(9):
        a = 0.098 + i * 0.366
        rod(
            (0, 0.177, -0.406),
            (0.548 * math.cos(a), 0.514 + 0.48 * math.sin(a), -0.488),
            0.049,
            shell if i % 2 else white,
            0.097,
        )
    if word == 'oyster':
        sphere(0, 0.462, 0, 0.199, white)
    finish(word, 1.202)

oval(0, 0.146, 0, 0.611, 0.164, 0.214, honey)
sphere(-0.081, 0.522, 0, 0.422, copper)
arc(-0.081, 0.524, 0.318, 0.231, 0.043, cream, 0, 308)
for side in (-1, 1):
    rod((0.418, 0.181, 0), (0.58, 0.657, side * 0.173), 0.036, lime)
    sphere(0.58, 0.657, side * 0.173, 0.066, ink)
finish('snail', 1.179)
for i in range(30):
    y = i / 15 - 0.96
    r = math.sqrt(1 - y * y)
    rod(
        (0, 0.602, 0),
        (0.613 * r * math.cos(2.4 * i), 0.602 + y * 0.604, 0.613 * r * math.sin(2.4 * i)),
        0.127,
        deep if i % 2 else violet,
        0.011,
        5,
    )
sphere(0, 0.601, 0, 0.368, ink)
finish('urchin', 1.117)
