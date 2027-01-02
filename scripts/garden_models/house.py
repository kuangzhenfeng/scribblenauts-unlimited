"""木器、家具、小家电、器皿与居家物件"""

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
    stroke,
    studs,
    violet,
    white,
)

# 木质容器，分别保留盖板、铰链和锁扣。
for word in ('box', 'crate', 'chest', 'mimic'):
    block(0, 0.414, 0, 1.083, 0.818, 0.812, honey if word == 'box' else copper)
    if word == 'box':
        for x in (-0.431, 0.431):
            block(x, 0.426, 0, 0.089, 0.86, 0.828, bark)
        block(0, 0.823, 0, 0.172, 0.021, 0.806, cream)
        star(0, 0.42, 0.423, 0.234, cream, 4)
    if word == 'crate':
        for side in (-1, 1):
            for j in range(4):
                block(0, 0.112 + j * 0.201, side * 0.412, 1.098, 0.177, 0.064, honey)
            for x in (-0.454, 0.454):
                block(x, 0.409, side * 0.457, 0.111, 0.891, 0.081, bark)
            rod((-0.436, 0.073, side * 0.463), (0.436, 0.734, side * 0.463), 0.071, cream, n=4)
    if word in ('chest', 'mimic'):
        block(0, 0.702, 0, 1.112, 0.174, 0.829, ink)
        rod((-0.539, 0.81, 0), (0.539, 0.81, 0), 0.399, bark, n=16)
        for x in (-0.384, 0.384):
            block(x, 0.435, 0, 0.095, 0.893, 0.853, honey)
            rod((x - 0.05, 0.81, 0), (x + 0.05, 0.81, 0), 0.428, honey, n=16)
        if word == 'chest':
            block(0, 0.633, 0.451, 0.277, 0.283, 0.104, gold)
            sphere(0, 0.658, 0.501, 0.064, ink)
        else:
            for x in (-0.161, 0.161):
                sphere(x, 0.986, 0.343, 0.12, cream)
                sphere(x, 0.996, 0.441, 0.056, ink)
            for i in range(7):
                cone(-0.423 + 0.141 * i, 0.499, 0.446, 0.009, 0.073, 0.265, white, 5)
            oval(0.113, 0.523, 0.548, 0.121, 0.074, 0.224, pink)
    finish(word)

for word in ('fridge', 'oven', 'microwave', 'toaster'):
    height = {'fridge': 1.542, 'oven': 1.052, 'microwave': 0.654, 'toaster': 0.569}[word]
    block(
        0,
        height / 2,
        0,
        1.086,
        height,
        0.757,
        mint if word == 'fridge' else coral if word == 'toaster' else iron,
    )
    if word == 'fridge':
        block(0, 1.006, 0.361, 1.067, 0.039, 0.095, deep)
        for y in (0.748, 1.229):
            block(0.363, y, 0.41, 0.067, 0.318, 0.114, cream)
        block(-0.173, 1.267, 0.389, 0.361, 0.258, 0.042, white)
        sphere(-0.181, 1.381, 0.412, 0.049, red)
    if word == 'oven':
        block(0, 0.432, 0.389, 0.911, 0.671, 0.081, ink)
        block(0, 0.409, 0.429, 0.772, 0.447, 0.036, deep)
        block(0, 0.753, 0.506, 0.882, 0.065, 0.083, cream)
        for i in range(4):
            sphere(-0.381 + i * 0.253, 0.918, 0.382, 0.065, deep)
        for x in (-0.266, 0.266):
            arc(x, 1.066, 0, 0.184, 0.033, ink, flat=True)
    if word == 'microwave':
        block(-0.107, 0.347, 0.359, 0.756, 0.513, 0.103, deep)
        for y in (0.223, 0.434):
            sphere(0.394, y, 0.421, 0.073, cream)
        for j in range(3):
            block(-0.321 + 0.166 * j, 0.659, 0, 0.061, 0.02, 0.393, ink)
    if word == 'toaster':
        for z in (-0.169, 0.169):
            block(0, 0.568, z, 0.883, 0.04, 0.166, ink)
            block(0, 0.685, z, 0.663, 0.232, 0.093, honey)
            oval(0, 0.789, z, 0.384, 0.102, 0.068, cream)
        block(0.573, 0.423, 0, 0.167, 0.068, 0.153, deep)
    finish(word, 1.691 if word == 'fridge' else 1.361)
for word, height, rows in [
    ('cupboard', 1.382, 2),
    ('drawer', 0.927, 3),
    ('wardrobe', 1.727, 1),
    ('shelf', 1.376, 3),
]:
    block(0, height / 2, -0.254, 1.158, height, 0.092, bark)
    for x in (-0.538, 0.538):
        block(x, height / 2, 0, 0.101, height, 0.602, copper)
    for i in range(rows + 1):
        block(0, i * height / rows, 0, 1.169, 0.078, 0.624, honey)
    if word == 'shelf':
        for j in range(3):
            for i, col in enumerate((red, blue, green, gold, white, violet)):
                h = 0.196 + 0.062 * ((i + j) % 3)
                block(-0.388 + i * 0.15, 0.047 + j * 0.459 + h / 2, 0, 0.129, h, 0.41, col)
    elif word == 'drawer':
        for j in range(3):
            block(0, 0.155 + 0.309 * j, 0.259, 0.961, 0.247, 0.136, copper)
            sphere(0, 0.155 + j * 0.309, 0.338, 0.069, gold)
    else:
        for side in (-1, 1):
            block(side * 0.252, height / 2, 0.283, 0.491, height - 0.078, 0.103, copper)
            block(side * 0.26, height * 0.679, 0.341, 0.364, 0.498, 0.034, sky if rows == 2 else bark)
            sphere(side * 0.089, height * 0.457, 0.362, 0.057, gold)
    finish(word, 1.654)

for word in ('wood', 'log', 'branch'):
    if word == 'branch':
        stroke([(-0.694, 0.091, 0), (0, 0.401, 0), (0.283, 0.946, 0)], 0.098, bark)
        rod((-0.166, 0.334, 0), (-0.418, 0.764, 0), 0.066, copper, 0.022)
        leaf(0.209, 0.831, 0, 1, 0.358, lime)
        leaf(-0.373, 0.722, 0, -1, 0.22, green)
    else:
        for x, y in [(-0.209, 0.199), (0.211, 0.199), (0, 0.541)] if word == 'wood' else [(0, 0.241)]:
            r = 0.202 if word == 'wood' else 0.311
            rod((x, y, -0.502), (x, y, 0.493), r, bark)
            rod((x, y, 0.49), (x, y, 0.505), r * 0.864, cream)
            arc(x, y, 0.51, r * 0.611, 0.016, honey)
            arc(x, y, 0.51, r * 0.263, 0.013, copper)
        if word == 'log':
            rod((0, 0.438, 0), (-0.385, 0.82, 0), 0.113, bark, 0.071)
    finish(word, 1.351)
for word, color in [
    ('barrel', copper),
    ('drum', red),
    ('spool', honey),
    ('bucket', sky),
    ('bin', green),
    ('paint', blue),
    ('basket', honey),
]:
    waist = 0.251 if word == 'spool' else 0.468
    lathe(0, 0, 0, [(0, 0.394), (0.102, waist), (0.676, waist), (0.822, 0.426)], color, 14)
    for y in (0.096, 0.701):
        cone(0, y, 0, 0.48, 0.48, 0.081, deep if word != 'basket' else copper, 14)
    cone(0, 0.82, 0, 0.374, 0.374, 0.019, cream if word == 'drum' else coral if word == 'paint' else ink)
    if word == 'barrel':
        for i in range(12):
            a = i * math.pi / 6
            cone(0.46 * math.cos(a), 0.151, 0.46 * math.sin(a), 0.016, 0.016, 0.552, bark, 5)
        cone(0, 0.839, 0, 0.361, 0.362, 0.015, honey)
    if word == 'drum':
        for s in (-1, 1):
            rod((-0.421, 0.861, s * 0.287), (0.4, 0.894, -s * 0.269), 0.032, honey)
    if word == 'spool':
        for i in range(6):
            cone(0, 0.181 + i * 0.086, 0, 0.303, 0.307, 0.078, pink)
    if word in ('basket', 'bucket'):
        arc(0, 0.655, 0, 0.483, 0.046, bark if word == 'basket' else iron, 0, 180)
    if word == 'basket':
        for i in range(5):
            arc(0, 0.182 + i * 0.113, 0, 0.462, 0.027, cream, flat=True)
    if word == 'bin':
        cone(0, 0.841, 0, 0.488, 0.359, 0.117, pine)
        block(0, 1, 0, 0.318, 0.135, 0.079, ink)
    if word == 'paint':
        for j in range(3):
            oval((j - 1) * 0.176, 0.709, 0.448, 0.074, 0.162 + 0.083 * j, 0.043, coral)
    finish(word, 1.329)
for words, size, height in [
    ('table', 1.395, 0.846),
    ('chair', 0.961, 0.638),
    ('couch', 1.77, 0.414),
    ('bed', 1.682, 0.397),
]:
    for x in (-1, 1):
        for z in (-1, 1):
            block(x * size * 0.408, height / 2, z * 0.321, 0.12, height, 0.123, bark)
    block(0, height, 0, size, 0.179, 0.972, honey)
    if height < 0.8:
        block(0, height + 0.295, -0.411, size, 0.645, 0.144, bark)
    if height < 0.5:
        block(0, height + 0.141, 0.063, size, 0.242, 0.912, mint)
    if words == 'bed':
        block(-0.511, 0.756, 0, 0.411, 0.166, 0.779, white)
        block(0.263, 0.744, 0, 1.085, 0.14, 0.914, blue)
    if words == 'couch':
        for side in (-1, 1):
            block(side * 0.816, 0.725, 0, 0.252, 0.404, 0.949, mint)
            block(side * 0.381, 0.858, -0.259, 0.667, 0.523, 0.258, green)
    if words == 'chair':
        block(0, 0.694, 0, 0.788, 0.204, 0.789, coral)
    if words == 'table':
        for j in range(5):
            block(0, 0.936, 0.191 * (j - 2), 1.396, 0.023, 0.175, copper)
    finish(words)

for word in ('tv', 'computer', 'phone', 'radio', 'camera', 'printer'):
    if word in ('tv', 'computer', 'phone'):
        width, height = (0.655, 1.141) if word == 'phone' else (1.386, 0.827)
        block(0, 0.691, 0, width, height, 0.221, ink)
        block(0, 0.696, 0.114, width - 0.122, height - 0.168, 0.031, deep)
        rod((-width * 0.324, 0.51, 0.134), (-width * 0.051, 0.918, 0.134), 0.023, sky)
        if word == 'tv':
            for side in (-1, 1):
                rod((0, 1.067, 0), (side * 0.342, 1.408, 0), 0.022, iron)
                block(side * 0.463, 0.204, 0, 0.141, 0.165, 0.351, deep)
        if word == 'computer':
            block(0, 0.211, 0, 0.174, 0.343, 0.156, iron)
            block(0, 0.054, 0, 0.724, 0.101, 0.342, ink)
            block(0, 0.071, 0.429, 1.163, 0.124, 0.41, iron)
            for j in range(8):
                block((j - 3.5) * 0.127, 0.148, 0.431, 0.11, 0.034, 0.211, deep)
        if word == 'phone':
            sphere(0, 0.177, 0.111, 0.039, cream)
            for j, col in enumerate((mint, red, gold)):
                block((j - 1) * 0.152, 0.371, 0.141, 0.112, 0.134, 0.027, col)
    else:
        block(0, 0.389, 0, 1.179, 0.77, 0.532, deep if word != 'printer' else iron)
        if word == 'printer':
            block(0, 0.328, 0.266, 0.935, 0.154, 0.091, ink)
            block(0, 0.29, 0.548, 0.859, 0.029, 0.591, white)
            block(0, 0.872, -0.139, 0.856, 0.543, 0.041, white)
        if word == 'camera':
            for j, col in enumerate((ink, iron, deep, sky)):
                rod((0.022, 0.395, 0.241), (0.022, 0.395, 0.439 + j * 0.041), 0.354 - 0.057 * j, col, n=20)
            block(0.267, 0.809, 0, 0.251, 0.129, 0.176, red)
            block(-0.387, 0.633, 0.273, 0.209, 0.098, 0.039, cream)
        if word == 'radio':
            for j in range(7):
                block(-0.219, 0.154 + j * 0.076, 0.288, 0.551, 0.036, 0.049, iron)
            for y in (0.229, 0.541):
                sphere(0.319, y, 0.271, 0.108, honey)
            rod((0.386, 0.695, 0), (-0.254, 1.337, 0), 0.021, iron)
    finish(word, 1.43)
for word in (
    'window',
    'mirror',
    'painting',
    'poster',
    'frame',
    'map',
    'stamp',
    'paper',
    'envelope',
    'towel',
    'pillow',
    'soap',
    'eraser',
    'rug',
    'curtain',
):
    if word in ('window', 'painting', 'frame'):
        for sign in (-1, 1):
            block(0, 0.58 + sign * 0.469, 0, 1.238, 0.094, 0.162, bark)
            block(0.586 * sign, 0.579, 0, 0.096, 0.951, 0.148, copper)
        if word != 'frame':
            block(0, 0.571, 0, 1.113, 0.891, 0.046, sky)
        if word == 'window':
            block(0, 0.587, 0.052, 0.052, 0.917, 0.081, cream)
            block(0, 0.587, 0.052, 1.122, 0.057, 0.081, cream)
        if word == 'painting':
            sphere(0.321, 0.786, 0.039, 0.111, gold)
            cutout(
                [(-0.535, 0.168), (-0.137, 0.774), (0.118, 0.351), (0.284, 0.516), (0.537, 0.168)],
                0.054,
                0.049,
                green,
            )
    if word == 'mirror':
        oval(0, 0.683, 0, 0.458, 0.661, 0.081, gold)
        oval(0, 0.683, 0.044, 0.388, 0.588, 0.067, sky)
        rod((-0.231, 0.613, 0.106), (0.059, 1.104, 0.108), 0.034, white)
    if word in ('poster', 'paper', 'envelope', 'map', 'stamp'):
        block(0, 0.51, 0, 1.225, 0.963, 0.059, cream if word != 'poster' else coral)
        if word == 'envelope':
            cutout([(-0.605, 0.973), (0, 0.341), (0.605, 0.973)], 0.041, 0.038, white)
            sphere(0, 0.419, 0.061, 0.098, red)
        if word == 'paper':
            for j in range(4):
                block(-0.054, 0.274 + j * 0.143, 0.039, 0.84 - j % 2 * 0.24, 0.022, 0.02, iron)
        if word == 'map':
            stroke(
                [(-0.51, 0.247, 0.06), (-0.182, 0.588, 0.06), (0.082, 0.438, 0.06), (0.383, 0.761, 0.06)],
                0.028,
                pine,
            )
            star(0.387, 0.762, 0.073, 0.117, red, 4)
        if word in ('stamp', 'poster'):
            if word == 'poster':
                for y in (0.062, 0.963):
                    rod((-0.67, y, 0), (0.67, y, 0), 0.051, copper)
                for x in (-0.461, 0.461):
                    sphere(x, 0.951, 0.05, 0.048, cream)
                    star(x, 0.609, 0.036, 0.094, cream, 4)
                for i in range(3):
                    block(0, 0.167 + i * 0.063, 0.035, 0.6 - i * 0.114, 0.021, 0.021, cream)
            star(0, 0.542, 0.068, 0.34, blue if word == 'stamp' else gold)
            if word == 'stamp':
                for i in range(9):
                    for y in (0.056, 0.968):
                        sphere(-0.536 + i * 0.134, y, 0.024, 0.061, red, 6)
    if word in ('towel', 'pillow', 'soap', 'eraser', 'rug'):
        if word == 'pillow':
            oval(0, 0.286, 0, 0.657, 0.277, 0.48, white)
        if word == 'soap':
            block(0, 0.194, 0, 1.032, 0.378, 0.692, pink)
            for i in range(3):
                sphere(-0.192 + 0.167 * i, 0.451 + 0.094 * (i % 2), 0.109 * i, 0.104, white)
        if word == 'eraser':
            block(0, 0.168, 0, 1.09, 0.317, 0.512, white)
            block(-0.361, 0.168, 0, 0.414, 0.332, 0.522, red)
        if word == 'towel':
            for j in range(3):
                block(0, 0.089 + j * 0.168, 0, 1.119, 0.174, 0.626, sky if j % 2 else white)
        if word == 'rug':
            block(0, 0.051, 0, 1.409, 0.101, 0.969, red)
            for j in range(7):
                block((j - 3) * 0.193, 0.106, 0, 0.062, 0.014, 0.904, gold if j % 2 else copper)
    if word == 'curtain':
        rod((-0.751, 1.311, 0), (0.751, 1.311, 0), 0.043, honey)
        for j in range(8):
            cone((j - 3.5) * 0.171, 0, 0, 0.139, 0.098, 1.317, red if j % 2 else coral)
    finish(word, 1.31)

for word, coat in [
    ('potion', violet),
    ('vase', mint),
    ('bottle', sky),
    ('milk', white),
    ('wine', pine),
    ('glue', honey),
]:
    waist = {'potion': 0.461, 'vase': 0.428, 'wine': 0.263, 'glue': 0.306, 'milk': 0.367, 'bottle': 0.285}[word]
    lathe(
        0,
        0,
        0,
        [(0, 0.263), (0.299, waist), (0.564, waist * 0.921), (0.772, 0.142), (1, 0.12), (1.084, 0.173)],
        coat,
        14,
    )
    if word == 'glue':
        cone(0, 1.062, 0, 0.143, 0.022, 0.259, red)
    elif word == 'vase':
        cone(0, 1.078, 0, 0.129, 0.121, 0.012, deep)
        studs(0, 0.389, 0, 0.418, 12, 0.052, white, True)
    else:
        cone(0, 0.992, 0, 0.164, 0.174, 0.14, red if word == 'milk' else bark)
        if word == 'potion':
            star(0, 0.366, 0.451, 0.174, cream, 4)
        if word in ('milk', 'wine'):
            block(0, 0.412, waist, 0.361, 0.217, 0.039, blue if word == 'milk' else cream)
    finish(word, 1.239)
for word, color in [
    ('yogurt', white),
    ('juice', honey),
    ('tea', green),
    ('coffee', bark),
    ('beer', gold),
    ('jam', red),
    ('honey', 'f49918'),
]:
    h = {
        'coffee': 0.545,
        'tea': 0.414,
        'yogurt': 0.596,
        'juice': 0.972,
        'beer': 0.824,
        'jam': 0.682,
        'honey': 0.748,
    }[word]
    cone(0, 0, 0, 0.301, 0.422, h, sky if word == 'tea' else cream if word == 'coffee' else color, 16)
    cone(0, h, 0, 0.379, 0.378, 0.018, color, 16)
    if word in ('tea', 'coffee', 'beer'):
        arc(0.405, h * 0.531, 0, 0.187, 0.057, cream, -108, 106)
    if word == 'juice':
        rod((0, h, 0), (0.337, 1.266, 0), 0.038, red)
    if word == 'coffee':
        arc(0, h + 0.021, 0, 0.198, 0.03, white, flat=True)
    if word == 'tea':
        leaf(-0.119, h + 0.044, 0, 1, 0.226, lime)
    if word == 'beer':
        studs(0, h, 0, 0.301, 9, 0.116, white, True)
    if word in ('jam', 'honey', 'yogurt'):
        cone(0, h, 0, 0.433, 0.431, 0.092, red if word == 'jam' else blue if word == 'yogurt' else bark, 14)
        block(0, h * 0.456, 0.361, 0.392, 0.212, 0.05, cream)
        if word == 'honey':
            star(0, 0.349, 0.398, 0.097, honey, 6)
    finish(word, 1.237)
for word in ('plate', 'bowl', 'noodle', 'soup'):
    h = 0.116 if word == 'plate' else 0.463
    lathe(0, 0, 0, [(0, 0.236), (h * 0.416, 0.411), (h, 0.601)], white, 18)
    arc(0, h, 0, 0.568, 0.026, blue, flat=True)
    if word in ('noodle', 'soup'):
        cone(0, h, 0, 0.537, 0.539, 0.018, honey, 16)
        if word == 'noodle':
            for i in range(3):
                arc(0, h + 0.046, 0, 0.129 + i * 0.137, 0.031, cream, flat=True)
            for side in (-1, 1):
                rod((0.078, h, side * 0.049), (0.578, 1.179, side * 0.134), 0.033, bark)
        else:
            for j in range(6):
                block(
                    math.sin(j) * 0.292,
                    h + 0.022,
                    math.cos(j) * 0.282,
                    0.125,
                    0.084,
                    0.152,
                    green if j % 2 else coral,
                )
    finish(word, 1.259)
