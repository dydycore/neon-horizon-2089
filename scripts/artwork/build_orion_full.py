"""Offline: blender -b -t 2 -P scripts/artwork/build_orion_full.py -- hm08-base.obj public/orion-full-data.js"""
import bpy, sys, math, struct, hashlib, base64
from collections import defaultdict
from mathutils import Vector

src,out=sys.argv[sys.argv.index('--')+1:]
assert hashlib.sha256(open(src,'rb').read()).hexdigest()=='8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'
verts=[];groups=defaultdict(list)
for line in open(src):
 s=line.split()
 if not s: continue
 if s[0]=='v': verts.append(Vector(tuple(map(float,s[1:4]))))
 if s[0]=='g': group=s[1]
 if s[0]=='f': groups[group].append(tuple(int(v.split('/')[0])-1 for v in s[1:]))
def center(g):
 ids=set(i for face in groups['joint-'+g] for i in face)
 return sum((verts[i] for i in ids),Vector())/len(ids)
def geom(g,ratio):
 ids={}; p=[]; f=[]
 for face in groups[g]:
  row=[]
  for j in face:
   if j not in ids: ids[j]=len(p);p.append(verts[j])
   row.append(ids[j])
  f.append(row)
 m=bpy.data.meshes.new(g);m.from_pydata(p,[],f);m.update()
 ob=bpy.data.objects.new(g,m);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
 d=ob.modifiers.new('Budgeted anatomical surface','DECIMATE');d.ratio=ratio
 if g=='body':
  mask=ob.vertex_groups.new(name='preserve portrait, fingers')
  for v in m.vertices:
   x,y,z=v.co
   face=.92 if 6.25<y<8.25 and z>.75 else .06
   fingers=.67 if abs(x)>3.94 else .06
   mask.add([v.index],max(face,fingers),'REPLACE')
  d.vertex_group=mask.name;d.vertex_group_factor=12
 bpy.ops.object.modifier_apply(modifier=d.name)
 ob.data.calc_loop_triangles()
 return ob.data
def clamp(x):return max(0,min(1,x))
def lerp(a,b,t):return tuple(u+(v-u)*t for u,v in zip(a,b))
def smooth(a,b,x):
 t=clamp((x-a)/(b-a));return t*t*(3-2*t)
def pos(v):
 x,y,z=v
 return Vector((x*.113,(y+8.17)*.113,z*.113))
def fit(v):
 x,y,z=v; q=v.copy()
 # Make room for layered flight gear, preserving HM08 anatomy and hands.
 if -7<y<5.6:
  sleeve=smooth(1.20,1.89,abs(x))
  warm=(1-smooth(3.78,4.10,abs(x)))*smooth(1.42,1.80,y)
  shell=(1-sleeve)*warm
  q.x+=math.copysign((.16+.065*math.sin(y*1.23))*shell,x)
  q.z+=math.copysign((.22+.07*math.cos(y*1.18))*shell,z-.09)
  q.z+=math.copysign(.10*sleeve*warm,z-.12)
 if y<-6.20:
  sole=smooth(-6.20,-8.08,y)
  q.z+=.23*sole
  q.x+=math.copysign(.10*sole,x)
  if y<-7.2:
   cen=math.copysign(2.13,x);q.x=cen+(q.x-cen)*(1+.16*sole)
   if z>1.65:q.y=max(q.y,-7.91-.12*smooth(1.65,3.16,z))
 if 6.3<y<8.4 and z>.8:
  # A fuller, shorter silhouette for Orion, not the generic pilot's pointed chin.
  q.x*=1+.12*smooth(6.31,6.68,y)*(1-smooth(7.05,7.42,y))
 return pos(q)
bones=[(center('pelvis'),center('neck')),(center('neck'),center('head-2'))]
for side in ('r','l'):
 a,b,c=[center(side+'-'+j) for j in ('shoulder','elbow','hand')]
 bones.extend([(a,b),(b,c),(c,c+(c-b)*.38)])
 a,b,c=[center(side+'-'+j) for j in ('upper-leg','knee','ankle')]
 bones.extend([(a,b),(b,c),(c,c+Vector((0,0,2)))])
def weights(v):
 x,y,z=v
 if y>6.28:return 1,0,1
 side=2 if x<0 else 8
 arm=smooth(1.12,2.03,abs(x))*smooth(1.38,2.02,y)
 if abs(x)>2.43 and y>.27:arm=1
 if arm>.01:
  shoulder,elbow,hand=bones[side][0],bones[side][1],bones[side+1][1]
  a=(v-shoulder).dot((elbow-shoulder).normalized())
  b=(v-elbow).dot((hand-elbow).normalized())
  upper=(elbow-shoulder).length
  wrist=(hand-elbow).length
  if arm<.995:return side,0,arm
  if a<upper+.36:return side,side+1,1-smooth(upper-.40,upper+.36,a)
  return side+1,side+2,1-smooth(wrist-.26,wrist+.25,b)
 if y<.97:
  if y>-.59:return side+3,0,1-smooth(-.59,.97,y)
  if y>-4.42:return side+3,side+4,smooth(-4.42,-3.0,y)
  return side+4,side+5,smooth(-7.78,-6.97,y)
 return (1,0,smooth(5.48,6.28,y)) if y>5.48 else (0,0,1)
skin=(.43,.252,.179);jacket=(.145,.245,.282);leg=(.135,.161,.174);shoe=(.114,.13,.142);hair=(.103,.091,.076)
def shading(v,g):
 x,y,z=v;a=abs(x)
 if g!='body':
  center=Vector((math.copysign(.308,x),7.284,1.247))
  rad=math.hypot(x-center.x,y-center.y)
  col=(.115,.075,.038) if z>1.372 and rad<.095 else (.66,.62,.57)
  return col,22
 if y>6.04:
  edge=(7.69-.57*(1-smooth(.25,1.15,z)))+.085*math.sin(x*6.3)
  if y>edge:
   grain=.87+.15*(.5+.5*math.sin(x*49+y*65+z*41))
   silver=.14+.22*smooth(.30,.94,a)
   return tuple(v*grain for v in lerp(hair,(.41,.39,.34),silver)),22
  front=smooth(.84,1.15,z)
  lip=math.exp(-((y-6.64)/.065)**2-(a/.206)**4)*front
  brow=math.exp(-((y-7.46)/.060)**2-((a-.32)/.23)**2)*front
  stubble=smooth(0,.18,a)*math.exp(-((y-6.40)/.27)**2)*front
  return lerp(lerp(lerp(skin,(.30,.115,.096),.65*lip),(.098,.069,.054),.79*brow),(.22,.166,.131),.34*stubble),22
 if a>3.91 and y>.27:return skin,22
 if y<-6.84:
  return lerp(shoe,(.074,.082,.085),smooth(-7.70,-8.08,y)*.8),6
 if y<1.44:
  return lerp(leg,(.19,.22,.23),.27*smooth(.12,.78,z)),6
 cuff=smooth(3.45,3.90,a)
 collar=smooth(4.88,5.77,y)*(1-smooth(.71,1.32,a))
 panel=(1-smooth(.82,1.42,a))*smooth(3.85,4.78,y)*smooth(.28,.70,z)
 base=lerp(jacket,(.126,.172,.186),max(cuff,collar)*.74)
 base=lerp(base,(.205,.321,.358),panel*.45)
 if z>.64:
  zip=(1-smooth(.05,.13,a))*smooth(1.65,2.03,y)*(1-smooth(5.72,6.02,y))
  base=lerp(base,(.068,.098,.109),zip*.9)
  yoke=math.exp(-((y-(4.76-a*.10))/.15)**2)
  base=lerp(base,(.55,.383,.151),.78*yoke*smooth(.38,.86,a))
  pocket=math.exp(-((y-3.8)/.11)**2)*smooth(.29,.41,a)*(1-smooth(.87,1.14,a))
  base=lerp(base,(.07,.115,.135),.85*pocket)
 return base,6
rows=[]; tris=[]
for g,r in [('body',.082),('helper-l-eye',.52),('helper-r-eye',.52)]:
 m=geom(g,r);co=[fit(v.co) for v in m.vertices]
 # Area-weighted true fitted normals, not the original disconnected part normals.
 normal=[Vector() for _ in co]
 for t in m.loop_triangles:
  a,b,c=t.vertices; n=(co[b]-co[a]).cross(co[c]-co[a])
  for i in (a,b,c):normal[i]+=n
 base=len(rows)
 for v,p,n in zip(m.vertices,co,normal):
  i,j,w=weights(v.co) if g=='body' else (1,0,1);rgb,mat=shading(v.co,g)
  if n.length<1e-10:n=Vector((0,1,0))
  rows.append((*[round(x*10000) for x in p],*[round(x*127) for x in n.normalized()],*[round(c*255) for c in rgb],mat,i,j,round(w*255)))
 for t in m.loop_triangles:tris.extend(base+i for i in t.vertices)
data=struct.pack('<HH',len(rows),len(tris)//3)+b''.join(struct.pack('<3h3b7B',*row) for row in rows)+struct.pack('<%sH'%len(tris),*tris)
with open(out,'w') as f:
 f.write('// Generated by scripts/artwork/build_orion_full.py. MakeHuman hm08 CC0-1.0.\n')
 f.write('export const orionMeshBase64='+repr(base64.b64encode(data).decode())+';\n')
 f.write('export const orionBind='+repr([[list(pos(a)),list(pos(b))] for a,b in bones])+';\n')
print('ORION',len(rows),len(tris)//3,len(data),[list(pos(bones[i][0])) for i in [0,1,2,8]])
