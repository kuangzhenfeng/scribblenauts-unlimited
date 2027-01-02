"""草原、森林与幻想生物"""

import math
from itertools import pairwise

from .farm import legs
from .shapes import (
    arc,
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
    honey,
    ink,
    iron,
    mint,
    oval,
    pine,
    pink,
    red,
    rings,
    rod,
    sky,
    sphere,
    star,
    stroke,
    studs,
    violet,
    white,
)

# 小动物使用不同的头型、耳朵、角、斑纹和尾巴。
families = [
    ('dog puppy', 'c77833', cream, 'dog'),
    ('wolf werewolf hyena', '777e93', white, 'fox'),
    ('cat kitten', honey, white, 'cat'),
    ('fox', 'e45420', cream, 'fox'),
    ('lion manticore chimera', honey, 'ae4521', 'lion'),
    ('tiger', 'ea841d', ink, 'stripe'),
    ('leopard cheetah jaguar', 'f3b138', ink, 'spots'),
    ('pig piglet', pink, 'ff5d79', 'pig'),
    ('rabbit', white, pink, 'rabbit'),
    ('cow donkey-calf', white, '623327', 'cow'),
    ('goat yak bison', 'd59c6a', bark, 'cow'),
    ('rhino', '9a96a6', cream, 'rhino'),
    ('hippo', 'a785a1', pink, 'hippo'),
    ('elephant', '92adbb', pink, 'elephant'),
    ('boar', bark, cream, 'pig'),
    ('bear grizzly cub teddy', 'a35b37', cream, 'bear'),
    ('polar-bear', white, iron, 'bear'),
    ('panda badger raccoon', white, ink, 'panda'),
    ('koala sloth', 'a6a8ad', cream, 'bear'),
    ('mouse chinchilla mole opossum', 'a697a3', pink, 'mouse'),
    ('hamster gerbil guineapig', 'd68f4c', white, 'mouse'),
    ('squirrel beaver otter', 'ae5526', honey, 'tail'),
    ('monkey monkey-small baboon lemur', '974c2a', cream, 'mouse'),
    ('porcupine hedgehog echidna armadillo', bark, cream, 'spikes'),
    ('kangaroo', copper, cream, 'rabbit'),
    ('bat mothman', deep, violet, 'wing'),
    ('dragon', '329759', gold, 'dragon'),
    ('wyvern', '6554be', mint, 'dragon'),
    ('gargoyle', '787a94', iron, 'dragon'),
    ('dinosaur', '83c045', pine, 'spikes'),
    ('griffin hippogriff', 'd8862d', white, 'wing'),
]


def folded_wings(word, color, lining):
    # 翼指之间单独折出薄膜，展开角随物种变化。
    reach, height = {
        'bat': (1.12, 1.08),
        'mothman': (0.91, 1.42),
        'dragon': (0.83, 1.47),
        'wyvern': (1.24, 1.64),
        'gargoyle': (0.674, 1.38),
    }[word]
    for side in (-1, 1):
        shoulder = (-0.093, 0.692, 0.181 * side)
        wrist = (-0.201, height, reach * 0.663 * side)
        rod(shoulder, wrist, 0.086, color, 0.061)
        sphere(*wrist, 0.073, color)
        fingers = [
            shoulder,
            (-0.593, 0.597, reach * 0.561 * side),
            (-0.92, height * 0.581, reach * 0.826 * side),
            (-1.037, height * 0.932, reach * side),
        ]
        for start, end in pairwise(fingers):
            fold = tuple((a + b) * 0.41 + c * 0.18 for a, b, c in zip(start, end, wrist))
            rings(
                [[(x, y, z + depth) for x, y, z in (wrist, start, fold, end)] for depth in (-0.019, 0.019)],
                lining,
            )
            rod(wrist, end, 0.046, color, 0.017)
        if word in ('dragon', 'wyvern'):
            rod(wrist, (-0.173, height + 0.139, reach * side * 0.679), 0.064, cream, 0.002)


# 幼兽缩短躯干并突出面部。花纹和尾巴从侧上方都可辨认。
for word, coat, accent, shape in [
    (key, base, mark, form) for group, base, mark, form in families for key in group.split()
]:
    young = word in ('puppy', 'kitten', 'cub', 'piglet', 'donkey-calf', 'monkey-small')
    compact = word in (
        'rabbit',
        'chinchilla',
        'hamster',
        'guineapig',
        'mouse',
        'gerbil',
        'hedgehog',
        'koala',
        'mole',
    )
    if compact or young:
        for x in (-0.286, 0.258):
            for side in (-1, 1):
                oval(x, 0.191, side * 0.174, 0.143, 0.184, 0.126, coat)
    elif word in ('bat', 'mothman', 'wyvern'):
        for side in (-1, 1):
            rod((-0.216, 0.492, side * 0.17), (-0.312, 0.114, side * 0.236), 0.113, coat, 0.064)
            for toe in range(3):
                rod(
                    (-0.312, 0.094, side * 0.236),
                    (-0.106, 0.062, side * (0.158 + 0.064 * toe)),
                    0.046,
                    cream,
                    0.013,
                )
    else:
        legs(coat, 0.36, accent if shape in ('cow', 'panda') else coat)
    oval(
        -0.09,
        0.541,
        0,
        0.414 if compact else 0.458 if young else 0.568,
        0.413 if compact else 0.369,
        0.34,
        coat,
    )
    if shape == 'lion':
        sphere(0.275, 0.788, 0.143, 0.49, accent)
    oval(0.32, 0.804, 0.235, 0.425 if young else 0.389, 0.378, 0.341, coat, 12)
    for sign in (-1, 1):
        x = 0.32 + sign * 0.264
        if shape in ('cat', 'fox', 'stripe', 'spots', 'dragon', 'wing'):
            cone(x, 1.013, 0.24, 0.146, 0.006, 0.244, accent if shape == 'dragon' else coat, 5)
            cone(x, 1.043, 0.298, 0.09, 0.01, 0.144, pink, 5)
        elif shape == 'rabbit':
            oval(x, 1.267, 0.246, 0.121, 0.409, 0.099, coat)
            oval(x, 1.286, 0.302, 0.073, 0.331, 0.06, accent)
        elif shape == 'dog':
            oval(x + sign * 0.079, 0.803, 0.234, 0.13, 0.287, 0.173, bark)
        elif shape == 'elephant':
            oval(x + sign * 0.096, 0.784, 0.211, 0.261, 0.348, 0.118, coat)
            oval(x + sign * 0.106, 0.787, 0.272, 0.216, 0.256, 0.093, pink)
        else:
            sphere(x, 1.036, 0.235, 0.158, accent if shape in ('cow', 'panda') else coat)
            sphere(x, 1.053, 0.323, 0.079, pink)
        if shape == 'cow':
            cone(x, 1.069, 0.234, 0.082, 0.01, 0.231, cream)
        if shape == 'panda':
            oval(0.32 + sign * 0.156, 0.883, 0.535, 0.106, 0.125, 0.05, ink)
        if word in ('cat', 'kitten'):
            oval(0.32 + sign * 0.208, 0.773, 0.527, 0.058, 0.028, 0.015, pink)
            for i in range(2):
                rod(
                    (0.32 + sign * 0.311, 0.953 - i * 0.123, 0.42),
                    (0.32 + sign * 0.221, 0.931 - i * 0.123, 0.51),
                    0.047,
                    copper,
                    0.009,
                )
        if word in ('dog', 'puppy'):
            oval(0.511, 0.946, 0.472, 0.139, 0.153, 0.081, bark)
            if sign == 1:
                oval(-0.256, 0.737, 0.199, 0.208, 0.158, 0.144, cream)
    if shape in ('spots', 'stripe', 'cow'):
        for i in range(3):
            width = 0.051 if shape == 'stripe' else 0.14
            oval(-0.396 + 0.226 * i, 0.602 + 0.071 * (i % 2), 0, width, 0.301, 0.331, accent)
    if shape == 'dragon':
        for side in (-1, 1):
            rod((0.32 + 0.21 * side, 0.991, 0.255), (0.32 + 0.36 * side, 1.41, 0.082), 0.098, cream, 0.005)
        for i in range(4):
            cone(-0.55 + 0.13 * i, 0.759, 0, 0.084, 0.003, 0.156, gold, 5)
    if shape == 'spikes':
        for i in range(5):
            cone(-0.592 + 0.156 * i, 0.754, 0, 0.124, 0.001, 0.241, accent, 5)
    if word in ('cat', 'kitten', 'leopard', 'jaguar', 'cheetah', 'lion', 'tiger'):
        arc(-0.66, 0.761, 0.034, 0.258, 0.061, coat, 42, 286)
    elif word == 'beaver':
        for i in range(4):
            rod((-1.024 + 0.116 * i, 0.512, 0.109), (-0.921 + 0.116 * i, 0.512, 0.287), 0.017, copper)
    elif word in ('otter', 'kangaroo', 'dinosaur'):
        rod((-0.46, 0.502, 0), (-1.066, 0.113, -0.114), 0.229, coat, 0.049)
    elif shape == 'fox' or word == 'squirrel':
        rod((-0.421, 0.507, 0), (-0.843, 1.065, -0.17), 0.132, coat, 0.261)
        sphere(-0.851, 1.11, -0.17, 0.23, accent)
    elif word in ('dog', 'puppy', 'cow', 'donkey-calf', 'goat', 'yak', 'bison', 'elephant', 'rhino', 'hippo'):
        rod((-0.472, 0.581, 0), (-0.793, 0.858, 0), 0.092, coat, 0.046)
    elif word in ('pig', 'piglet', 'boar'):
        arc(-0.694, 0.639, 0, 0.112, 0.031, coat, -60, 234)
    elif word == 'rabbit':
        sphere(-0.517, 0.512, 0, 0.139, white)
    face(0.32, 0.881, 0.561, 0.146, 1.22 if young else 1.12)
    if shape == 'elephant':
        rod((0.32, 0.784, 0.581), (0.401, 0.258, 0.766), 0.119, coat, 0.088)
    elif shape == 'dragon':
        oval(0.32, 0.715, 0.562, 0.227, 0.138, 0.191, coat)
        oval(0.32, 0.624, 0.566, 0.196, 0.093, 0.158, accent)
        for side in (-1, 1):
            sphere(0.32 + 0.089 * side, 0.781, 0.719, 0.026, ink)
            cone(0.32 + 0.144 * side, 0.572, 0.692, 0.003, 0.04, 0.128, white, 7)
    elif shape == 'pig':
        oval(0.321, 0.742, 0.561, 0.18, 0.096, 0.067, accent)
        for x in (0.265, 0.377):
            sphere(x, 0.75, 0.62, 0.024, bark)
    elif word not in ('griffin', 'hippogriff'):
        oval(0.32, 0.728, 0.532, 0.183, 0.121, 0.113, cream if shape != 'cow' else pink)
        sphere(0.32, 0.781, 0.644, 0.057, ink)
        if shape == 'rhino':
            cone(0.32, 0.774, 0.613, 0.083, 0.008, 0.209, cream)
    if word in ('dog', 'puppy', 'cat', 'kitten', 'cow', 'donkey-calf', 'teddy'):
        collar = {
            'dog': red,
            'puppy': sky,
            'cat': pine,
            'kitten': pink,
            'cow': honey,
            'donkey-calf': mint,
            'teddy': coral,
        }[word]
        arc(0.305, 0.548, 0.249, 0.299, 0.047, collar, flat=True)
        sphere(0.312, 0.485, 0.548, 0.087, gold)
    if word in ('cat', 'kitten', 'tiger', 'fox', 'mouse', 'chinchilla', 'rabbit'):
        for side in (-1, 1):
            for i in range(2):
                rod(
                    (0.32 + side * 0.131, 0.731, 0.606),
                    (0.32 + side * 0.414, 0.686 + i * 0.087, 0.615),
                    0.012,
                    cream,
                    0.005,
                )
    if word in ('lion', 'manticore', 'chimera'):
        studs(0.31, 0.81, 0.224, 0.415, 12, 0.129, accent)
    if word == 'manticore':
        arc(-0.643, 0.92, 0, 0.35, 0.078, red, 44, 273)
        cone(-0.363, 1.017, 0, 0.013, 0.097, 0.21, ink)
    if word == 'chimera':
        for side in (-1, 1):
            sphere(-0.229, 0.976, side * 0.27, 0.244, cream)
            cone(-0.28, 1.155, side * 0.27, 0.087, 0.003, 0.259, bark)
            face(-0.229, 1.018, side * 0.27 + 0.216, 0.083, 0.81)
    if word in ('boar', 'elephant', 'hippo'):
        if word == 'hippo':
            oval(0.32, 0.641, 0.565, 0.342, 0.205, 0.191, accent)
        for side in (-1, 1):
            cone(0.32 + side * 0.169, 0.561, 0.626, 0.049, 0.001, 0.189, cream)
            if word == 'hippo':
                sphere(0.32 + 0.133 * side, 0.751, 0.703, 0.036, ink)
    if word in ('yak', 'bison', 'goat'):
        for side in (-1, 1):
            arc(0.32 + side * 0.37, 1.098, 0.21, 0.164, 0.053, cream, 181, 359, steps=10)
        cone(0.32, 0.33, 0.522, 0.012, 0.152, 0.341, cream if word == 'goat' else bark)
        if word == 'yak':
            for j in range(7):
                cone(-0.505 + j * 0.133, 0.138, 0.274, 0.013, 0.112, 0.502, '713831')
        if word == 'bison':
            sphere(0, 0.827, 0, 0.427, bark)
    if word in ('grizzly', 'bear', 'polar-bear', 'cub', 'teddy', 'badger', 'koala', 'sloth'):
        oval(0.32, 0.776, 0.603, 0.091, 0.068, 0.036, ink)
        if word == 'grizzly':
            sphere(-0.172, 0.794, 0, 0.342, '714338')
        if word == 'polar-bear':
            oval(0.261, 0.652, 0.492, 0.311, 0.213, 0.12, 'd6eeff')
        if word == 'teddy':
            for side in (-1, 1):
                oval(0.32 + side * 0.104, 0.505, 0.54, 0.123, 0.09, 0.067, red)
            for i in range(4):
                block(-0.483 + 0.108 * i, 0.55, 0.34, 0.056, 0.021, 0.018, cream)
        if word == 'badger':
            oval(0.32, 1.007, 0.388, 0.068, 0.193, 0.161, ink)
        if word == 'koala':
            for side in (-1, 1):
                sphere(0.32 + side * 0.353, 1.073, 0.226, 0.187, cream)
        if word == 'sloth':
            rod((-0.68, 1.191, -0.105), (0.59, 1.396, -0.104), 0.065, bark)
            for x in (-0.419, 0.049):
                rod((x, 0.561, 0), (x, 1.289, -0.152), 0.087, coat)
    if word in ('leopard', 'cheetah', 'jaguar', 'hyena'):
        count = {'leopard': 6, 'cheetah': 11, 'jaguar': 4, 'hyena': 8}[word]
        for i in range(count):
            x = -0.545 + i * 0.72 / count
            oval(x, 0.765 - 0.176 * (i % 2), 0, 0.088 if count < 6 else 0.044, 0.057, 0.312, ink, 7)
        if word == 'cheetah':
            for side in (-1, 1):
                rod((0.32 + side * 0.154, 0.855, 0.55), (0.32 + side * 0.191, 0.711, 0.546), 0.021, ink)
    if word in ('werewolf', 'wolf', 'hyena'):
        for i in range(5):
            cone(-0.4 + i * 0.124, 0.79, 0, 0.098, 0.005, 0.133 + 0.042 * i, deep)
        if word == 'werewolf':
            for side in (-1, 1):
                cone(0.32 + side * 0.094, 0.572, 0.621, 0.002, 0.045, 0.154, white)
        if word == 'wolf':
            oval(0.323, 0.601, 0.418, 0.256, 0.221, 0.106, white)
    if word in ('mouse', 'gerbil', 'opossum'):
        arc(-0.597, 0.736, 0, 0.307 if word == 'mouse' else 0.415, 0.027, pink, 99, 269)
        if word == 'opossum':
            oval(0.32, 0.759, 0.591, 0.176, 0.134, 0.121, white)
    if word in ('hamster', 'chinchilla', 'guineapig'):
        for side in (-1, 1):
            sphere(0.32 + side * 0.192, 0.711, 0.487, 0.133, white)
        if word == 'hamster':
            sphere(0.336, 0.538, 0.627, 0.097, honey)
        if word == 'guineapig':
            oval(-0.294, 0.597, 0, 0.226, 0.342, 0.366, white)
    if word == 'mole':
        rod((0.32, 0.74, 0.524), (0.32, 0.719, 0.819), 0.169, pink, 0.054)
        for side in (-1, 1):
            oval(0.32 + side * 0.236, 0.224, 0.292, 0.145, 0.068, 0.224, pink)
    if word in ('raccoon', 'lemur', 'monkey', 'monkey-small', 'baboon'):
        for i in range(7):
            a = i * 0.4
            color = white if word in ('raccoon', 'lemur') and i % 2 else (ink if word == 'raccoon' else coat)
            sphere(
                -0.606 - 0.287 * math.sin(a), 0.523 + 0.111 * i, 0, 0.122 if word != 'lemur' else 0.091, color
            )
        if word == 'baboon':
            oval(0.32, 0.746, 0.601, 0.098, 0.176, 0.095, red)
    if word == 'beaver':
        oval(-0.69, 0.41, 0.193, 0.466, 0.11, 0.223, bark)
        for x in (0.27, 0.37):
            block(x, 0.618, 0.623, 0.091, 0.128, 0.062, white)
    if word == 'otter':
        oval(0.22, 0.444, 0.428, 0.246, 0.12, 0.112, sky)
    if word == 'kangaroo':
        oval(0.051, 0.503, 0.316, 0.24, 0.168, 0.112, cream)
    if word in ('porcupine', 'hedgehog', 'echidna'):
        for i in range(10):
            a = math.tau * i / 10
            rod(
                (-0.235, 0.626, 0),
                (-0.371 + 0.513 * math.cos(a), 1.264 if word == 'porcupine' else 0.907, 0.5 * math.sin(a)),
                0.126,
                cream if i % 2 else bark,
                0.004,
            )
        if word == 'echidna':
            rod((0.32, 0.794, 0.621), (0.32, 0.683, 0.91), 0.071, ink, 0.029)
    if word == 'armadillo':
        for i in range(4):
            oval(-0.44 + i * 0.16, 0.648, 0, 0.171, 0.336, 0.382, copper)
    if word in ('dragon', 'wyvern', 'gargoyle', 'bat', 'mothman', 'griffin', 'hippogriff'):
        feather = {
            'dragon': pine,
            'wyvern': violet,
            'gargoyle': iron,
            'bat': deep,
            'mothman': pink,
            'griffin': cream,
            'hippogriff': copper,
        }[word]
        if word in ('griffin', 'hippogriff'):
            for side in (-1, 1):
                for i in range(5):
                    rod(
                        (-0.134, 0.663, 0.287 * side),
                        (-0.958 + i * 0.184, 1.131 + i * 0.088, (0.644 + 0.079 * i) * side),
                        0.177,
                        feather,
                        0.031,
                        7,
                    )
        else:
            folded_wings(word, feather, accent)
        if word in ('griffin', 'hippogriff'):
            rod((0.32, 0.817, 0.562), (0.32, 0.657, 0.821), 0.123, honey, 0.014)
        if word == 'hippogriff':
            for j in range(5):
                rod(
                    (-0.475, 0.716, 0),
                    (-0.986 + j * 0.047, 0.102, 0.042 * j),
                    0.113,
                    bark if j % 2 else copper,
                    0.033,
                )
            for side in (-1, 1):
                cone(-0.33, 0, 0.206 * side, 0.127, 0.098, 0.156, ink)
                rod((0.274, 1.046, 0.132 * side), (-0.046, 1.415, side * 0.25), 0.096, cream, 0.003)
        if word == 'griffin':
            for j in range(7):
                angle = math.pi * j / 6
                rod(
                    (0.297, 0.726, 0.218),
                    (0.321 + 0.477 * math.cos(angle), 0.487, 0.207 + 0.343 * math.sin(angle)),
                    0.149,
                    white,
                    0.023,
                    6,
                )
            arc(-0.766, 0.722, 0, 0.244, 0.038, honey, 55, 320)
            oval(-0.625, 0.947, 0, 0.101, 0.135, 0.09, bark)
        if word == 'mothman':
            for side in (-1, 1):
                sphere(0.32 + side * 0.153, 0.881, 0.561, 0.099, red)
        if word == 'gargoyle':
            block(0, -0.082, 0, 1.459, 0.165, 0.857, iron)
        if word == 'dragon':
            stroke([(-0.52, 0.558, 0), (-0.936, 0.875, 0), (-1.021, 1.181, 0)], 0.082, pine)
            star(-1.021, 1.184, 0, 0.167, gold, 4)
    finish(word, 1.136 if young else 1.69 if shape in ('cow', 'dragon', 'elephant', 'lion') else 1.43)
