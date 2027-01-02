"""自由造物的悬浮徽饰。每件按自己的底边在游戏里定位。"""

import math

from .shapes import (
    arc,
    blue,
    cone,
    coral,
    cream,
    cutout,
    finish,
    gold,
    green,
    honey,
    leaf,
    lime,
    mint,
    oval,
    pink,
    red,
    rod,
    sky,
    sphere,
    star,
    violet,
    white,
)

for side in (-1, 1):
    leaf(0, 0.08, 0, side, 0.43, green if side == 1 else lime)
    rod((0, 0.112, 0), (side * 0.072, 0.483, 0), 0.032, green)
    oval(side * 0.084, 0.514, 0, 0.097, 0.132, 0.108, pink)
sphere(0, 0.416, 0.086, 0.073, honey)
finish('crest-grow', 1)

for side in (-1, 1):
    for j in range(4):
        rod(
            (0, 0.08, 0),
            (side * (0.617 - 0.101 * j), 0.321 + 0.103 * j, -0.083),
            0.119,
            cream if j % 2 else white,
            0.011,
        )
star(0, 0.125, 0.097, 0.187, gold, 4)
finish('crest-wing', 1)

for i in range(6):
    a = math.tau * i / 6
    tip = (0.508 * math.cos(a), 0.508 * math.sin(a), 0)
    rod((0, 0, 0), tip, 0.049, sky, 0.026)
    for sign in (-1, 1):
        rod(
            (tip[0] * 0.564, tip[1] * 0.564, 0),
            (tip[0] * 0.786 + sign * tip[1] * 0.24, tip[1] * 0.786 - sign * tip[0] * 0.24, 0),
            0.034,
            white,
        )
star(0, 0, 0.039, 0.203, blue, 6)
finish('crest-ice', 1)

for j in (-1, 0, 1):
    x = j * 0.261
    y = 0.2 if j else 0.364
    sphere(x, y, 0, 0.126 if j else 0.193, blue if j else sky)
    cone(x, y, 0, 0.126 if j else 0.193, 0.006, 0.281 if j else 0.414, sky)
    sphere(x - 0.042, y + 0.067, 0.118 if j else 0.177, 0.031, white)
finish('crest-rain', 1)

for side in (-1, 1):
    cutout(
        [
            (0.06 * side, 0.091),
            (0.419 * side, 0.502),
            (0.284 * side, 0.502),
            (0.433 * side, 0.816),
            (0.228 * side, 0.816),
            (0.098 * side, 0.38),
            (0.213 * side, 0.38),
        ],
        0,
        0.082,
        honey,
    )
    sphere(side * 0.438, 0.879, 0, 0.065, white)
star(0, 0.175, 0.064, 0.187, gold, 4)
finish('crest-power', 1)

for j in (-1, 0, 1):
    x = j * 0.227
    rod(
        (x, 0.147, 0),
        (x * 1.58 + 0.083, 0.575 if j else 0.92, 0),
        0.251 if not j else 0.161,
        red if j else coral,
        0.008,
    )
    sphere(x, 0.156, 0, 0.169, coral)
cone(0, 0.026, 0.179, 0.181, 0.019, 0.52, gold)
sphere(0, 0.086, 0.188, 0.129, honey)
finish('crest-burn', 1)

arc(0, 0.453, 0, 0.406, 0.041, honey, 45, 313)
star(0.041, 0.467, 0.012, 0.299, violet)
star(0.376, 0.707, 0.04, 0.149, gold, 4)
star(0.423, 0.241, 0.04, 0.094, mint, 4)
finish('crest-copy', 1)

arc(0, 0.482, 0, 0.397, 0.076, gold, 69, 284)
star(0.238, 0.476, 0.017, 0.245, honey, 4)
sphere(0.518, 0.74, 0, 0.06, cream)
finish('crest-moon', 1)
