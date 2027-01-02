"""人物、机械人和神话角色"""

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
    star,
    studs,
    violet,
    white,
)


def wings(color):
    for side in (-1, 1):
        for j in range(4):
            rod((0, 0.611, -0.167), (side * (0.631 + 0.091 * j), 0.588 + 0.228 * j, -0.23), 0.112, color, 0.019)


# 不同种族各自使用躯干、肩部、头饰和手持物组合。
for word, coat, skin, hat in [
    ('human', blue, 'ffbb87', bark),
    ('doll', pink, 'ffd3af', honey),
    ('giant', bark, 'e1a577', copper),
    ('homunculus', violet, 'ffb092', mint),
    ('titan', deep, iron, gold),
    ('elf', pine, 'ffbe8d', lime),
    ('gnome', blue, 'ffbe8d', red),
    ('leprechaun', green, 'ffa773', pine),
    ('dwarf', copper, 'efad83', iron),
    ('nymph', mint, 'ffbc9f', green),
    ('robot', iron, sky, deep),
    ('android', white, iron, deep),
    ('cyborg', ink, 'df915e', iron),
    ('golem', iron, '768695', deep),
    ('zombie', violet, 'acc371', deep),
    ('orc', bark, green, ink),
    ('troll', copper, '839063', green),
    ('ogre', pine, 'b0ba5e', bark),
    ('goblin', violet, lime, deep),
    ('gremlin', gold, pine, coral),
    ('skeleton', cream, white, cream),
    ('mummy', cream, 'dac591', white),
    ('ghost', white, white, white),
    ('wraith', deep, ink, deep),
    ('banshee', sky, white, blue),
    ('lich', violet, cream, ink),
    ('mermaid', mint, 'ffc79b', red),
    ('selkie', iron, 'ffc39b', deep),
    ('fishman', blue, mint, pine),
    ('centaur', bark, 'f6b677', copper),
    ('minotaur', bark, copper, ink),
    ('satyr', copper, 'fdb26b', bark),
    ('yeti', white, sky, white),
    ('sasquatch', bark, 'c18350', copper),
    ('vampire', ink, 'e8d2d4', deep),
    ('demon', deep, red, ink),
    ('imp', violet, coral, red),
    ('angel', white, 'ffd7a6', gold),
    ('harpy', bark, 'fba565', red),
    ('alien', violet, lime, pine),
    ('insectoid', deep, mint, green),
    ('cyclops', copper, 'dca46d', bark),
]:
    specter = word in ('ghost', 'wraith', 'banshee', 'lich')
    aquatic = word in ('mermaid', 'fishman', 'selkie')
    large = word in ('giant', 'titan', 'golem', 'yeti', 'sasquatch', 'ogre', 'cyclops', 'troll')
    width = 0.762 if large else 0.536
    pants = deep if word != 'skeleton' else cream
    if word == 'human':
        coat, pants, skin = (coat, 1), (pants, 2), (skin, 3)
    if specter:
        cone(0, 0.117, 0, 0.461, 0.29, 0.773, coat)
        studs(0, 0.117, 0, 0.368, 10, 0.119, coat, True)
    elif aquatic:
        rod((0, 0.753, 0), (-0.273, 0.131, 0), 0.318, coat, 0.119)
        for side in (-1, 1):
            rod((-0.273, 0.131, 0), (-0.607, 0.231, side * 0.261), 0.153, hat, 0.015)
    else:
        for side in (-1, 1):
            block(0.163 * side, 0.211, 0, 0.214, 0.392, 0.264, pants)
            block(0.163 * side, 0.096, 0.049, 0.243, 0.181, 0.35, ink if word != 'yeti' else white)
    if word == 'centaur':
        oval(-0.308, 0.44, -0.219, 0.609, 0.219, 0.274, bark)
        for z in (-0.397, -0.081):
            cone(-0.692, 0, z, 0.078, 0.106, 0.393, bark)
    if word == 'skeleton':
        cone(0, 0.364, 0, 0.082, 0.068, 0.622, cream)
        for i in range(4):
            arc(0, 0.529 + i * 0.099, 0, 0.188 + i * 0.027, 0.038, white, flat=True)
    elif not specter:
        block(0, 0.625, 0, width, 0.589, 0.438, coat)
        block(0, 0.438, 0, width + 0.029, 0.103, 0.465, deep if coat != deep else bark)
        block(0, 0.44, 0.253, 0.126, 0.112, 0.046, gold)
    for side in (-1, 1):
        hand_y = 0.882 if word in ('zombie', 'ghost', 'titan') else 0.457
        hand_x = side * (width / 2 + 0.158)
        rod((side * width * 0.398, 0.807, 0), (hand_x, hand_y, 0.103), 0.152 if large else 0.102, coat)
        sphere(hand_x, hand_y, 0.104, 0.144 if large else 0.1, skin)
    if word in ('robot', 'golem', 'android'):
        block(0, 1.208, 0, 0.858, 0.658, 0.681, hat)
        block(0, 1.227, 0.358, 0.672, 0.362, 0.094, skin)
        for side in (-1, 1):
            block(side * 0.451, 1.177, 0, 0.12, 0.272, 0.278, coat)
            block(side * 0.157, 1.247, 0.412, 0.108, 0.17, 0.039, ink)
        if word == 'robot':
            cone(0, 1.492, 0, 0.037, 0.025, 0.225, ink)
            sphere(0, 1.716, 0, 0.089, red)
            for i in range(3):
                block(-0.126 + i * 0.126, 0.711, 0.23, 0.077, 0.114, 0.034, (mint, honey, red)[i])
        if word == 'android':
            arc(0, 1.357, 0, 0.506, 0.041, sky, flat=True)
        if word == 'golem':
            for side in (-1, 1):
                block(side * 0.439, 0.818, 0.074, 0.411, 0.362, 0.571, iron)
            star(0, 0.715, 0.236, 0.199, mint, 4)
    else:
        sphere(0, 1.184, 0, 0.429, skin, 14)
        if word not in ('alien', 'ghost', 'skeleton', 'cyclops', 'mummy'):
            lathe(0, 1.317, 0, [(0, 0.439), (0.069, 0.448), (0.294, 0.149)], hat)
        if word == 'cyclops':
            sphere(0, 1.204, 0.342, 0.207, cream)
            sphere(0, 1.204, 0.508, 0.104, deep)
            cone(0, 1.521, 0, 0.12, 0.002, 0.286, cream)
        elif word == 'alien':
            for side in (-1, 1):
                oval(side * 0.181, 1.241, 0.368, 0.102, 0.163, 0.054, ink)
        else:
            face(0, 1.217, 0.397, 0.16, 1.22)
    if word in ('elf', 'goblin', 'gremlin', 'imp', 'orc', 'troll', 'fishman'):
        for side in (-1, 1):
            rod(
                (0.331 * side, 1.174, 0),
                ((0.769 if word == 'goblin' else 0.621) * side, 1.419, 0),
                0.133,
                skin,
                0.008,
            )
    if word in ('minotaur', 'satyr', 'demon', 'imp', 'ogre', 'orc'):
        for side in (-1, 1):
            rod(
                (0.272 * side, 1.417, 0),
                ((0.711 if word == 'minotaur' else 0.477) * side, 1.768, 0),
                0.122,
                cream,
                0.005,
            )
            if word in ('ogre', 'orc'):
                cone(0.147 * side, 0.943, 0.334, 0.067, 0.007, 0.189, white)
        if word == 'minotaur':
            oval(0, 1.016, 0.387, 0.229, 0.116, 0.118, 'ed9873')
    if word in ('gnome', 'dwarf', 'leprechaun', 'troll', 'giant'):
        cone(0, 0.627, 0.28, 0.037, 0.267, 0.429, white if word != 'leprechaun' else copper)
        sphere(0, 1.13, 0.427, 0.098, 'fa9364')
    if word in ('gnome', 'elf', 'homunculus'):
        cone(0, 1.388, 0, 0.436, 0.017, 0.674, hat)
    if word == 'leprechaun':
        cone(0, 1.423, 0, 0.573, 0.579, 0.053, pine)
        cone(0, 1.46, 0, 0.332, 0.353, 0.411, green)
        block(0, 1.54, 0.351, 0.176, 0.126, 0.053, gold)
    if word in ('yeti', 'sasquatch', 'banshee', 'mermaid', 'nymph', 'selkie'):
        for i in range(9):
            a = 0.235 + i * 0.332
            oval(0.387 * math.cos(a), 1.134, -0.361 * math.sin(a), 0.153, 0.441, 0.176, hat)
        if word == 'nymph':
            studs(0, 1.461, 0, 0.326, 9, 0.086, pink, True)
    if word == 'mermaid':
        for side in (-1, 1):
            for i in range(4):
                sphere(side * (0.042 + 0.073 * i), 0.864 + 0.028 * i, 0.227 - i * 0.024, 0.046, cream)
        star(0.301, 1.458, 0.297, 0.178, gold)
        for i in range(4):
            oval(
                -0.044 - i * 0.068,
                0.632 - i * 0.124,
                0.266 - i * 0.044,
                0.166 - i * 0.015,
                0.08,
                0.034,
                sky if i % 2 else mint,
            )
    if word == 'selkie':
        oval(0, 1.447, 0, 0.485, 0.311, 0.437, iron)
        oval(0, 1.452, 0.339, 0.184, 0.094, 0.125, cream)
        sphere(0, 1.49, 0.452, 0.055, ink)
        for side in (-1, 1):
            sphere(0.226 * side, 1.581, 0.329, 0.053, ink)
            rod((0.246 * side, 0.874, -0.082), (0.694 * side, 0.341, -0.171), 0.16, iron, 0.036)
    if word == 'yeti':
        for side in (-1, 1):
            rod((side * 0.21, 1.427, 0), (side * 0.52, 1.617, 0), 0.134, sky, 0.084)
            rod((side * 0.52, 1.617, 0), (side * 0.479, 1.863, 0), 0.089, sky, 0.007)
            for i in range(3):
                cone(side * (0.226 + i * 0.117), 0.543 + i * 0.046, 0.178, 0.001, 0.151, 0.329, white, 6)
    if word == 'sasquatch':
        oval(0, 1.072, 0.371, 0.21, 0.116, 0.092, 'df9456')
        oval(0, 1.13, 0.432, 0.088, 0.06, 0.044, ink)
        for side in (-1, 1):
            oval(0.221 * side, 0.106, 0.093, 0.205, 0.12, 0.299, bark)
            for i in range(4):
                sphere((0.095 + 0.082 * i) * side, 0.088, 0.372 - 0.024 * i, 0.061, skin)
    if word in ('harpy', 'angel', 'demon', 'insectoid'):
        wings(hat if word != 'angel' else white)
    if word == 'angel':
        arc(0, 1.775, 0, 0.297, 0.033, gold, flat=True)
    if word == 'insectoid':
        for side in (-1, 1):
            rod((side * 0.137, 1.41, 0), (side * 0.303, 1.845, 0), 0.023, ink)
    if word == 'mummy':
        for i in range(8):
            radius = 0.337 if i < 4 else 0.418
            cone(0, 0.421 + 0.137 * i, 0, radius, radius - 0.013, 0.099, white if i % 2 else cream)
        block(0, 1.219, 0.431, 0.489, 0.131, 0.043, ink)
        sphere(-0.109, 1.23, 0.463, 0.042, gold)
    if word in ('ghost', 'wraith', 'skeleton', 'lich'):
        for side in (-1, 1):
            sphere(side * 0.153, 1.227, 0.361, 0.1, red if word == 'wraith' else ink)
        oval(0, 1.024, 0.374, 0.061, 0.077, 0.042, ink)
    if word in ('lich', 'titan'):
        for i in range(5):
            cone((i - 2) * 0.132, 1.482, 0.12, 0.097, 0.014, 0.267, gold, 5)
    if word == 'cyborg':
        block(0.198, 1.22, 0.337, 0.366, 0.337, 0.196, deep)
        sphere(0.155, 1.242, 0.438, 0.075, red)
    if word == 'vampire':
        for side in (-1, 1):
            rod((0, 0.429, -0.199), (side * 0.63, 1.208, -0.177), 0.247, red, 0.029, 4)
            cone(0.079 * side, 0.934, 0.374, 0.003, 0.04, 0.132, white)
    if word == 'doll':
        for side in (-1, 1):
            sphere(0.392 * side, 1.345, 0, 0.184, honey)
        cone(0, 0.237, 0, 0.418, 0.185, 0.452, pink)
    if word == 'human':
        for y in (0.584, 0.722):
            sphere(0, y, 0.231, 0.031, white)
        block(0, 1.372, 0.335, 0.647, 0.063, 0.493, red)
    finish(
        word, 1.97 if large else 1.33 if word in ('imp', 'gnome', 'doll', 'homunculus', 'gremlin') else 1.669
    )
