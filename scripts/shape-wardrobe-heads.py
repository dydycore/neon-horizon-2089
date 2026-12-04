"""Offline editorial fitting for the first three previously compiled costumes."""
from pathlib import Path
import argparse, base64, gzip, math, struct

def smooth(lo,hi,p):
 t=max(0,min(1,(p-lo)/(hi-lo)))
 return t*t*(3-2*t)

def edited(id,p,hair):
 x,y,z=p
 h=smooth(1.515,1.64,y)
 cheek=smooth(1.55,1.62,y)*(1-smooth(1.686,1.76,y))
 if id=='zara':
  # Soft oval, broad brow, fuller swept bob lifted toward the right.
  x=x*(1+.125*cheek+.045*h)
  z=z-.013*cheek
  if hair:
   v=smooth(1.536,1.705,y)
   x=x*(1+.24*v)+.025*v*v
   y=y+.027*v
   z=z-.020*v
 elif id=='iris':
  # Compact curly silhouette, shorter at the nape; squared cheeks.
  x=x*(1+.18*cheek-.045*h)
  z=z-.019*cheek
  if hair:
   amount=smooth(1.53,1.72,y)
   x=x*(1+.10*amount)-.008*amount
   y=y+.035*smooth(.0,.13,-z)*(1-amount)+.012*amount
   z=z+.045*smooth(0,.19,-z)*amount
 else:
  # Long asymmetrical sweep, more tapered jaw and forward cheek plane.
  x=x*(1-.18*cheek-.047*h)
  y=y-.012*cheek
  z=z+.009*cheek
  if hair:
   side=smooth(-.099,.012,-x)
   nape=smooth(1.57,1.73,y)*(1-smooth(1.74,1.82,y))*(1-smooth(.025,.105,z))
   y=y-.081*side*nape
   x=x-.025*side*nape
   z=z-.028*nape
 return x,y,z

def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def revise_cloth(id,rgb,p):
 x,y,z=p
 r,g,b=rgb
 if id=='nova' and y>1.77 and r>120 and r>g*1.3:return 39,27,20
 # Material colors were identified in the earlier export. Do not alter skin,
 # eyes or hair, and keep the garment geometry and vertex weights unchanged.
 if id=='zara' and .08<y<1.52 and r>105 and r>g*1.36 and b>g*1.10 and b<r*1.12:
  details=((.96<y<1.07 and abs(x)>.255) or (1.18<y<1.24 and abs(x)>.225) or .91<y<.96)
  t=min(1,max(.25,r/218))
  return (round(128*t),round(54*t),round(94*t)) if details else (round(34*t),round(65*t),round(78*t))
 if id=='nova' and .16<y<1.60 and r>145 and 78<g<181 and g*.67<b<g*1.035 and r>g*1.23:
  t=min(1,max(.42,r/230))
  # Turn warm pink-orange cloth into aged amber and bronze.
  return round(168*t),round(114*t),round(52*t)
 return rgb

def run(id,data):
 b=bytearray(gzip.decompress(data))
 assert b[:4]==b'NHBR'
 n,ic=struct.unpack_from('<2H',b,4)
 assert len(b)==176+n*15+ic*2
 moved=hair_count=0
 for i in range(n):
  off=176+i*15
  a=struct.unpack_from('<3h3b6B',b,off)
  p=tuple(v/8192 for v in a[:3]);x,y,z=p
  rgb=a[6:9]
  cloth=revise_cloth(id,rgb,p)
  if cloth!=rgb:struct.pack_into('<3B',b,off+9,*cloth)
  if y<=1.515:continue
  hair=max(rgb)<(37 if id=='zara' else 26) and (y>1.725 or z<.062 or abs(x)>.079)
  out=edited(id,p,hair)
  if out==p:continue
  if hair:hair_count+=1
  # Cofactors of the deformation Jacobian preserve lighting on the sculpt.
  d=.0003
  basis=[]
  for j in range(3):
   diff=edited(id,tuple(v+(d if k==j else 0) for k,v in enumerate(p)),hair)
   basis.append(tuple((v-w)/d for v,w in zip(diff,out)))
  js=[cross(basis[1],basis[2]),cross(basis[2],basis[0]),cross(basis[0],basis[1])]
  norm=tuple(sum(v[j]*a[3+k] for k,v in enumerate(js)) for j in range(3))
  l=math.hypot(*norm)
  normals=a[3:6] if l<1e-6 else tuple(max(-127,min(127,round(y*127/l))) for y in norm)
  assert all(abs(a-b)<.15 for a,b in zip(out,p))
  struct.pack_into('<3h3b',b,off,*(round(v*8192) for v in out),*normals)
  moved+=1
 assert moved>1700 and hair_count>1200,(id,moved,hair_count)
 print(id,moved,hair_count)
 return b

def main():
 p=argparse.ArgumentParser()
 p.add_argument('source',type=Path)
 p.add_argument('output',type=Path)
 args=p.parse_args()
 for id in ['zara','iris','nova']:
  b=run(id,(args.source/(id+'-runtime.bin.gz')).read_bytes())
  (args.output/('costume-'+id+'-data.js')).write_text('// Compiled private game geometry; editorial face and hair adjustments, no original rig or animation.\nexport const mesh64="'+base64.b64encode(b).decode()+'";\n')
if __name__=='__main__':main()
