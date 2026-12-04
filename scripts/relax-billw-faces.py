"""Apply character-specific neutral expressions and hair dyes to v243 modular meshes."""
import argparse
import base64
import json
import math
import struct
from pathlib import Path

# Triangle counts of the original modular export (body, separate head, separate hair).
# Geometry, weights and body styling are independent of these art edits.
PRESETS = {
    "aisha": (3402, 266, 462, 1.713, 1.595, .011, .003, (101, 60, 46), "brown"),
    "uma":   (3316, 272, 304, 1.726, 1.627, .014, .003, (75, 43, 33), "silver"),
    "yuna":  (2828, 242, 366, 1.715, 1.627, .011, .003, (110, 68, 49), "black"),
    "anouk": (2334, 280, 330, 1.722, 1.609, .014, .006, (84, 52, 36), "honey"),
    "lila":  (3734, 268, 422, 1.724, 1.605, .013, .002, (99, 56, 39), "copper"),
    "romy":  (3441, 252, 420, 1.719, 1.598, .018, .010, (128, 82, 60), "petrol"),
}
LOW_HIGH = {
    "brown": ((25, 15, 11), (63, 38, 25)),
    "black": ((12, 17, 21), (44, 52, 55)),
    "honey": ((85, 58, 28), (212, 166, 87)),
    "copper": ((57, 19, 15), (166, 66, 37)),
    "petrol": ((10, 27, 40), (38, 107, 144)),
    "silver": ((24, 21, 33), (63, 65, 91)),
}

def smooth(lo, hi, v):
    w = max(0, min(1, (v-lo)/(hi-lo)))
    return w*w*(3-2*w)

def window(v, a, b, c, d):
    return smooth(a,b,v)*(1-smooth(c,d,v))

def mix(a, b, t):
    return tuple(round(x+(y-x)*t) for x,y in zip(a,b))

def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])

def run(id, raw):
    body, head, hair, brow, mouth, relaxed, smile, skin, dye = PRESETS[id]
    n,count=struct.unpack_from('<HH',raw,4)
    off=176
    assert raw[:4]==b'NHBR' and (body+head+hair)*3==count
    ixs=struct.unpack_from(f'<{count}H',raw,off+n*15)
    body_ids=set(ixs[:body*3])
    face_ids=set(ixs[body*3:(body+head)*3])
    hair_ids=set(ixs[(body+head)*3:])
    assert not (body_ids & (face_ids|hair_ids) or face_ids&hair_ids)
    data=bytearray(raw)
    moved=0
    def sculpt(p):
        x,y,z=p
        side=abs(x)
        front=smooth(.059,.108,z)
        band=window(y,brow-.030,brow-.013,brow+.012,brow+.039)
        inner=1-smooth(.026,.079,side)
        brow_d=(relaxed*inner-.002*(1-inner))*band*front
        lip_y=window(y,mouth-.034,mouth-.013,mouth+.011,mouth+.028)
        lip_x=window(side,.007,.032,.043,.060)
        return x,y+brow_d+smile*lip_y*lip_x*smooth(.083,.127,z),z
    for j in face_ids:
        p=off+j*15
        a=struct.unpack_from('<3h3b6B',raw,p)
        xyz=tuple(t/8192 for t in a[:3])
        x,y,z=xyz
        dst=sculpt(xyz)
        if dst!=xyz:
            moved+=1
            eps=.0003
            basis=[tuple((v-w)/eps for v,w in zip(sculpt(tuple(v+(eps if k==i else 0) for k,v in enumerate(xyz))),dst)) for i in range(3)]
            co=[cross(basis[1],basis[2]),cross(basis[2],basis[0]),cross(basis[0],basis[1])]
            norm=[sum(col[i]*a[3+j] for j,col in enumerate(co)) for i in range(3)]
            mag=math.hypot(*norm)
            normal=[round(v*127/mag) for v in norm] if mag else a[3:6]
            struct.pack_into('<3h3b',data,p,*(round(t*8192) for t in dst),*normal)
        rgb=a[6:9]
        if z>.064 and .016<abs(x)<.115 and brow-.019<y<brow+.033 and rgb in {(31,21,16),(25,18,14),(74,42,33)}:
            factor=.47 if id!='romy' else .55
            rgb=mix(rgb,skin,factor)
            struct.pack_into('<3B',data,p+9,*rgb)
    for j in hair_ids:
        p=off+j*15
        a=struct.unpack_from('<3h3b6B',raw,p)
        x,y,z=(v/8192 for v in a[:3])
        ridge=(.5+.5*math.sin(x*30+y*19+z*21))**2
        glint=(.5+.5*math.sin(89*x+54*y+39*z))**2
        tone=min(1,.24+.38*smooth(1.52,1.88,y)+.27*ridge+.10*glint)
        col=mix(*LOW_HIGH[dye],tone)
        if dye=='silver':
            streak=smooth(.04,.14,x)*smooth(1.755,1.895,y)
            streak*=.55+.45*ridge
            col=mix(col,mix((113,127,147),(219,227,232),tone),streak)
        struct.pack_into('<3B',data,p+9,*col)
    assert moved>60 and raw[:off]==data[:off] and raw[off+n*15:]==data[off+n*15:]
    return data

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('originals',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    for id in PRESETS:
        file=f'costume-{id}-data.js'
        s=(args.originals/file).read_text()
        data=base64.b64decode(json.loads(s.split('=',1)[1].strip()[:-1]))
        output=base64.b64encode(run(id,data)).decode()
        (args.output/file).write_text('export const mesh64='+json.dumps(output)+';\n')
