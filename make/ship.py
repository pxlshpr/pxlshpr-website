#!/usr/bin/env python3
"""The pxlshpr ship. The grid below is the only drawing of it: every file comes from here.
Half of it is written, with the middle column; the other half is its mirror."""
import os, sys
C = {'p': '#C084FC', 'P': '#8B4FD9', 'l': '#E9D5FF', 'i': '#F472B6', 'I': '#C93F86', 'g': '#FBBF24', 'o': '#FB923C', 'k': '#1F1235'}
HALF = """
.......l
......pl
.....ppl
....pppp
....pggg
i..ppgkg
i..ppgkg
i..ppggg
ip.ppppp
ipppPPpp
ipppPPPp
IppP.PPP
IPP.IIII
I...gg.g
....og.o
.....o..
""".strip().split('\n')
ROWS = [r + r[:7][::-1] for r in HALF]

def rects(rows, fill=None, dx=0, dy=0):
    out = []
    for y, r in enumerate(rows):
        x = 0
        while x < len(r):
            n = x
            while n < len(r) and r[n] == r[x]: n += 1
            if r[x] in C and not (fill and r[x] == 'g' and y < 12):   # one colour: the pilot is a hole with eyes
                out.append(f'<path fill="{fill or C[r[x]]}" d="M{x+dx} {y+dy}h{n-x}v1h{x-n}z"/>')
            x = n
    return ''.join(out)

def svg(body, box): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" shape-rendering="crispEdges">{body}</svg>\n'

if __name__ == '__main__':
    to = sys.argv[1]; os.makedirs(to, exist_ok=True)
    w = lambda n, s: open(os.path.join(to, n), 'w').write(s)
    w('ship.svg', svg(rects(ROWS), '0 0 15 16'))
    w('ship-ink.svg', svg(rects(ROWS, '#1F1235'), '0 0 15 16'))
    w('ship-white.svg', svg(rects(ROWS, '#FFFFFF'), '0 0 15 16'))
    w('icon.svg', svg(rects(ROWS, dx=.5), '0 0 16 16'))
    stars = ''.join(f'<path fill="{c}" d="M{x} {y}h1v1h-1z"/>' for x, y, c in [(3, 5, '#C084FC'), (20, 3, '#FBBF24'), (22, 14, '#F472B6'), (2, 17, '#2DD4BF'), (5, 21, '#6F6390'), (19, 21, '#6F6390'), (12, 1, '#6F6390')])
    w('tile.svg', svg('<path fill="#170C2B" d="M0 0h25v25H0z"/>' + stars + rects(ROWS, dx=5, dy=4), '0 0 25 25'))
