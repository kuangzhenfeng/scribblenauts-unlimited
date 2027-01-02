"""飞鸟与禽类"""

import math

from .shapes import (
    arc,
    bark,
    blue,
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
    white,
)

# 鸟喙、头冠、尾羽和腿长按种类绘制。
for word, body, wing, beak, crest in [
    ('bird', blue, sky, 0.21, 0),
    ('sparrow', copper, bark, 0.173, 0),
    ('robin', bark, coral, 0.19, 0),
    ('quail', 'b38a62', cream, 0.169, 1),
    ('pheasant', green, red, 0.201, 2),
    ('grouse', deep, copper, 0.143, 3),
    ('finch', honey, ink, 0.148, 0),
    ('kiwi-bird', bark, copper, 0.576, 0),
    ('chicken', white, red, 0.226, 3),
    ('turkey', bark, red, 0.266, 1),
    ('rooster', coral, green, 0.235, 4),
    ('chick', gold, honey, 0.166, 1),
    ('peep', iron, white, 0.456, 0),
    ('canary', gold, cream, 0.121, 2),
    ('duck', pine, bark, 0.315, 0),
    ('goose', white, iron, 0.324, 0),
    ('swan', white, white, 0.336, 0),
    ('seagull', white, iron, 0.249, 0),
    ('stork', white, ink, 0.61, 0),
    ('crane', white, deep, 0.517, 1),
    ('heron', iron, deep, 0.648, 2),
    ('flamingo', pink, red, 0.382, 0),
    ('penguin', deep, ink, 0.211, 0),
    ('owl', bark, cream, 0.181, 0),
    ('eagle', bark, white, 0.297, 0),
    ('vulture', deep, pink, 0.349, 0),
    ('parrot', red, blue, 0.249, 1),
    ('macaw', blue, gold, 0.288, 3),
    ('cardinal', red, ink, 0.216, 2),
    ('phoenix', coral, gold, 0.275, 5),
    ('woodpecker', ink, white, 0.424, 3),
    ('cockatrice', pine, red, 0.258, 4),
    ('parakeet', green, lime, 0.183, 1),
    ('hummingbird', mint, green, 0.801, 0),
    ('peacock', blue, mint, 0.217, 3),
    ('crow', ink, deep, 0.285, 0),
    ('magpie', deep, white, 0.305, 0),
    ('ostrich', ink, cream, 0.27, 0),
    ('cassowary', deep, blue, 0.376, 1),
    ('pigeon', iron, deep, 0.184, 0),
    ('jay', blue, ink, 0.234, 2),
    ('cockatoo', white, gold, 0.219, 4),
]:
    leg = 0.393 if word in ('stork', 'crane', 'heron', 'flamingo', 'ostrich', 'peep', 'cassowary') else 0
    neck = 0.458 if word in ('goose', 'swan', 'ostrich', 'flamingo', 'crane', 'heron') else 0
    round_body = word in ('chick', 'sparrow', 'robin', 'kiwi-bird', 'quail', 'pigeon', 'owl')
    waterfowl = word in ('swan', 'goose', 'duck')
    head = (0.804 if round_body else 0.935) + neck + leg
    head_radius = 0.266 if leg else 0.388 if round_body else 0.353
    for sign in (-1, 1):
        oval(sign * 0.178, 0.061, 0.082, 0.14, 0.063, 0.194, honey)
        if leg:
            cone(sign * 0.178, 0.087, 0, 0.035, 0.059, leg + 0.233, coral)
        oval(sign * 0.338, 0.513 + leg, 0, 0.144, 0.317, 0.235, wing)
        if word in ('penguin', 'ostrich'):
            rod((sign * 0.296, 0.739 + leg, 0), (sign * 0.627, 0.268 + leg, 0.104), 0.133, wing, 0.042)
        else:
            for i in range(3):
                rod(
                    (sign * 0.384, 0.584 + leg, 0.149 - i * 0.112),
                    (sign * (0.418 + i * 0.012), 0.317 + leg, -0.051 - i * 0.102),
                    0.071,
                    wing if i != 1 else body,
                    0.032,
                )
        if word in ('seagull', 'phoenix', 'eagle', 'swan', 'hummingbird', 'macaw'):
            for j in range(4):
                rod(
                    (sign * 0.276, 0.462, 0),
                    (sign * (1.092 - 0.124 * j), 0.91 + 0.119 * j, -0.292),
                    0.125,
                    wing if j % 2 else body,
                    0.029,
                )
    oval(
        0,
        0.479 + leg,
        -0.107 if waterfowl else 0,
        0.409 if round_body else 0.382,
        0.383 if waterfowl else 0.453,
        0.553 if waterfowl else 0.353,
        body,
    )
    oval(0, 0.452 + leg, 0.158, 0.262, 0.319, 0.246, coral if word == 'robin' else cream)
    if neck:
        cone(0, 0.696 + leg, 0, 0.172, 0.124, neck + 0.214, body)
    sphere(0, head, 0.052, head_radius, wing if word in ('eagle', 'cassowary', 'vulture') else body, 14)
    if waterfowl:
        for i in (-1, 0, 1):
            rod((0, 0.494, -0.352), (0.156 * i, 0.831 - 0.079 * abs(i), -0.817), 0.132, body, 0.033)
        if word == 'duck':
            arc(0, 0.691, 0.051, 0.283, 0.031, white, flat=True)
    if word in (
        'sparrow',
        'quail',
        'robin',
        'finch',
        'cardinal',
        'jay',
        'pigeon',
        'canary',
        'bird',
        'woodpecker',
        'crow',
        'parakeet',
    ):
        tail = {'jay': 0.905, 'parakeet': 1.123, 'woodpecker': 0.817, 'crow': 0.888, 'finch': 0.705}.get(
            word, 0.562
        )
        for i in (-1, 0, 1):
            rod((0, 0.399, -0.241), (i * 0.118, 0.552 + 0.082 * i, -tail), 0.066, body if i else wing, 0.076, 5)
        if word == 'sparrow':
            for s in (-1, 1):
                oval(s * 0.241, head + 0.047, 0.318, 0.143, 0.08, 0.05, bark)
        if word == 'pigeon':
            arc(0, 0.649, 0.048, 0.331, 0.042, pine, flat=True)
        if word == 'finch':
            for s in (-1, 1):
                oval(s * 0.255, 0.89, 0.26, 0.119, 0.092, 0.048, coral)
        if word == 'cardinal':
            oval(0, 0.901, 0.316, 0.228, 0.165, 0.065, ink)
    if word == 'flamingo':
        rod((0, head - 0.133, 0.627), (0, head - 0.269, 0.659), 0.064, ink, 0.019)
    if word in ('macaw', 'parrot', 'cockatoo', 'eagle'):
        oval(0, head - 0.073, 0.437, 0.126, 0.116, 0.124, ink if word == 'macaw' else honey)
        rod((0, head - 0.072, 0.523), (0, head - 0.21, 0.494), 0.077, ink if word == 'macaw' else honey, 0.009)
    if word == 'owl':
        for side in (-1, 1):
            sphere(side * 0.162, head + 0.035, 0.326, 0.164, cream)
            cone(side * 0.24, head + 0.213, 0, 0.133, 0.003, 0.235, bark)
    face(
        0,
        head + 0.03,
        0.469 if word == 'owl' else head_radius + 0.018,
        head_radius * 0.426,
        1.67 if word == 'owl' else 1.11,
    )
    if waterfowl:
        oval(0, head - 0.081, 0.433, 0.167, 0.073, beak * 0.697, honey)
        for side in (-1, 1):
            sphere(0.052 * side, head - 0.016, 0.492, 0.012, bark)
    elif word not in ('macaw', 'parrot', 'cockatoo', 'eagle'):
        rod(
            (0, head - 0.051, head_radius),
            (0, head - 0.14, head_radius + beak),
            0.071 if leg else 0.126,
            ink if word in ('crow', 'flamingo') else honey,
            0.017,
            6,
        )
    for i in range(crest):
        x = (i - (crest - 1) / 2) * 0.088
        rod(
            (x, head + 0.272, 0.028),
            (x * 1.64, head + 0.491 + 0.033 * i, -0.113),
            0.062,
            red if word in ('crane', 'chicken', 'rooster', 'woodpecker') else wing,
            0.027,
        )
    if word in ('peacock', 'turkey', 'phoenix'):
        for i in range(13):
            a = 0.17 + 2.8 * i / 12
            x, y = math.cos(a), 0.461 + math.sin(a)
            rod((0, 0.416, -0.261), (x, y, -0.519), 0.048, green if word == 'peacock' else body, 0.156)
            sphere(x, y, -0.451, 0.114, wing)
            sphere(x, y, -0.35, 0.066, deep if word == 'peacock' else honey)
    if word in ('parrot', 'pheasant', 'magpie', 'cockatrice', 'rooster'):
        for i in range(3):
            rod(
                (0, 0.415, -0.236),
                (-0.512 + i * 0.405, 0.765 + 0.199 * i, -1.093),
                0.109,
                wing if i != 1 else body,
                0.011,
            )
    if word in ('chicken', 'turkey', 'cassowary', 'rooster'):
        oval(0, head - 0.225, 0.401, 0.073, 0.156, 0.058, red)
    finish(word, 1.173 if word in ('finch', 'chick', 'sparrow', 'canary') else 1.41 + 0.31 * (leg + neck))

oval(0, 0.466, 0, 0.397, 0.397, 0.524, honey)
sphere(0, 0.939, 0.133, 0.386, white)
face(0, 0.986, 0.49, 0.147, 1.15)
rod((0, 0.913, 0.473), (0, 0.796, 0.76), 0.142, gold, 0.084)
rod((0, 0.798, 0.748), (0, 0.665, 0.665), 0.088, honey, 0.005)
for side in (-1, 1):
    rod((side * 0.189, 1.105, 0.069), (side * 0.378, 1.472, -0.069), 0.123, copper, 0.013)
    oval(0.179 * side, 0.098, 0.11, 0.133, 0.109, 0.201, honey)
    for i in range(6):
        rod(
            (0.223 * side, 0.541, 0),
            (side * (1.369 - 0.121 * i), 1.181 - 0.119 * i, -0.249),
            0.168,
            cream if i % 2 else copper,
            0.018,
        )
finish('griffin-bird', 1.76)
