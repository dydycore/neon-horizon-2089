"""Assemble Tao's game-only rig from the already integrated UNDERKING assets.

Suit06 (Rémy) contributes the body; Bergs08 (Hugo) contributes the head.
The apron and garment details are new meshes authored for Néon Horizon.
Only the compiled game format is written, never the original Fab assets.
"""
import base64
import gzip
from math import cos, sin, tau
from pathlib import Path
import re
import struct

ROOT = Path(__file__).resolve().parents[1]
FMT = '<3h3b6B'
OFFSET = 8 + 14 * 12


def load(name):
    code = (ROOT / f'public/costume-{name}-data.js').read_text()
    raw = gzip.decompress(base64.b64decode(re.search(r'meshGzip64="([^"]+)"', code)[1]))
    nv, ni = struct.unpack_from('<HH', raw, 4)
    vs = [list(v) for v in struct.iter_unpack(FMT, raw[OFFSET:OFFSET + nv * 15])]
    ix = struct.unpack_from(f'<{ni}H', raw, OFFSET + nv * 15)
    return raw[8:OFFSET], vs, [ix[i:i + 3] for i in range(0, ni, 3)]


bones, body, body_faces = load('remy')
head_bones, head, head_faces = load('hugo')
assert bones[12:24] == head_bones[12:24], 'Different head joint'
out_v, out_i = [], []
shell = []


def in_head(vs, tri):
    return all(vs[i][9] == 1 for i in tri) and min(vs[i][1] for i in tri) > 1.528 * 8192


def adjust(v, donor):
    x, y, z = [n / 8192 for n in v[:3]]
    r, g, b = v[6:9]
    if donor == 'body':
        jacket = y > .98 and v[9] in (0, 2, 3, 8, 9)
        if jacket:
            # A white chef jacket and trousers, with dark work shoes.
            ivory = 1.02 if abs(x) < .22 else .93
            luminance = max(-16, min(19, (max(r, g, b) - 105) * .38))
            v[6:9] = [round(c * ivory + luminance) for c in (218, 214, 200)]
        elif y <= 1.02 and v[9] not in (4, 10):
            lum = max(-18, min(18, (max(r, g, b) - 85) * .44))
            v[6:9] = [round(c + lum) for c in ((50, 45, 39) if y < .24 else (215, 214, 203))]
        elif y > 1.46 or v[9] in (4, 10):
            if r > g * 1.13:
                lum = max(-10, min(17, (r - 98) * .30))
                v[6:9] = [round(c + lum) for c in (119, 80, 58)]
    else:
        # Same collection, different silhouette: shorter, warmer pepper-and-salt.
        v[0] = round(v[0] * 1.025)
        if y > 1.735:
            v[1] = round((1.735 + (y - 1.735) * .87) * 8192)
        if abs(r-g) < 13 and b >= g - 9:  # gray head wrap / hair family
            tone = .65 if y > 1.751 else .79
            v[6:9] = [round(c * tone + bias) for c,bias in zip((r,g,b),(17,12,7))]
        elif r > 65 and r > g * 1.24:
            lum = max(-20, min(20, (r - 100) * .59))
            v[6:9] = [round(c + lum) for c in (123, 82, 60)]
    return v


def keep(vs, triangles, want_head, donor):
    refs = {}
    for tri in triangles:
        if in_head(vs, tri) != want_head:
            continue
        for i in tri:
            if i not in refs:
                refs[i] = len(out_v)
                out_v.append(adjust(vs[i][:], donor))
            out_i.append(refs[i])
        if not want_head:
            q = [[n/8192 for n in vs[i][:3]] for i in tri]
            if max(p[2] for p in q) > .025 and max(p[1] for p in q) > .78 and min(p[1] for p in q) < 1.48:
                shell.append(q)


keep(body, body_faces, False, 'body')
keep(head, head_faces, True, 'head')


def front(x,y):
    z = .076
    for a,b,c in shell:
        det = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1])
        if abs(det)<1e-8:
            continue
        u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det
        v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det
        w=1-u-v
        if min(u,v,w)>-1e-5:
            z=max(z,u*a[2]+v*b[2]+w*c[2])
    return z


def canvas(rows, colors, thickness):
    base = len(out_v)
    for j,(y, left, right) in enumerate(rows):
        for i in range(9):
            x=left+(right-left)*i/8
            z=max(front(x,y)+thickness, .215 - 1.03 * (y - .847)) if y<1 else front(x,y)+thickness
            accent=3*int(i in (0,8))-j%2
            color=[c+accent for c in (colors[0] if 0<i<8 else colors[1])]
            # Upper work apron stays with the clothing, not the arms.
            out_v.append([round(x*8192),round(y*8192),round(z*8192),round(x*96),0,120,*color,0,0,255])
    for j in range(len(rows)-1):
        for i in range(8):
            v=base+j*9+i
            out_i.extend((v,v+1,v+9,v+1,v+10,v+9))


canvas([(.847,-.173,.173),(.88,-.179,.179),(.94,-.182,.182),(1.005,-.179,.179),(1.06,-.183,.182),(1.13,-.173,.173),(1.20,-.148,.150),
        (1.26,-.10,.102),(1.33,-.105,.106),(1.385,-.103,.103)],[(120,65,49),(154,91,68)],.024)
canvas([(1.065,-.13,-.021),(1.102,-.131,-.021),(1.14,-.130,-.022)],[(153,84,61),(174,103,75)],.037)
for x in [-.101,.101]:
    canvas([(1.373,x-.008,x+.008),(1.405,x-.014,x+.002),(1.443,x-.019,x-.004)],
           [(102,73,49),(158,113,68)],.026)
# Short chef's skullcap, with a cloth band and a gently rounded pleated top.
# The entire accessory follows the same joint as the head.
base = len(out_v)
folds = 24
for y, rx, rz, color, up, pleat in [
    (1.765,.111,.147,(216,213,201),0,0),
    (1.782,.111,.145,(235,232,221),0,0),
    (1.811,.110,.142,(239,237,228),0,.0015),
    (1.830,.118,.146,(242,239,229),.15,.006),
    (1.863,.112,.134,(241,239,231),.30,.005),
    (1.881,.079,.102,(247,245,237),.75,.003),
    (1.888,.028,.039,(247,245,237),1,0),
]:
    for j in range(folds):
        a=tau*j/folds
        ripple=pleat*cos(12*a)
        x=(rx+ripple)*cos(a)
        z=(rz+ripple)*sin(a)+.005
        grain=0 if pleat<.003 else (1 if j%2==0 else -5)
        out_v.append([round(x*8192),round(y*8192),round(z*8192),
                      round(116*cos(a)),round(126*up),round(116*sin(a)),
                      *(v+grain for v in color),1,1,255])
for j in range(6):
    for k in range(folds):
        a=base+j*folds+k
        b=base+j*folds+(k+1)%folds
        out_i.extend((a,a+folds,b, b,a+folds,b+folds))
top=len(out_v)
out_v.append([0,round(1.889*8192),round(.005*8192),0,127,0,247,245,237,1,1,255])
for k in range(folds):
    out_i.extend((base+6*folds+k,top,base+6*folds+(k+1)%folds))
data = b'NHBR' + struct.pack('<HH',len(out_v),len(out_i)) + bones
data += b''.join(struct.pack(FMT,*v) for v in out_v) + struct.pack(f'<{len(out_i)}H',*out_i)
assert len(out_i)<30000
encoded=base64.b64encode(gzip.compress(data,compresslevel=9,mtime=0)).decode('ascii')
(ROOT / 'public/costume-tao-data.js').write_text(f'export const meshGzip64="{encoded}";\n')
print(f'{len(out_v)} vertices, {len(out_i)//3} triangles; Suit06 + Bergs08.')
