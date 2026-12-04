"""Run: blender -b -t 2 -P build_head.py -- base.obj OUTPUT_DIRECTORY"""
import sys,bpy,bmesh,os,math,struct,base64
from mathutils import Vector
from collections import defaultdict
source,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
verts=[];faces=defaultdict(list);g=''
for l in open(source):
 s=l.split()
 if not s: continue
 if s[0]=='v':verts.append(tuple(map(float,s[1:4])))
 elif s[0]=='g':g=s[1]
 elif s[0]=='f' and g in ('body','helper-l-eye','helper-r-eye'):faces[g].append(tuple(int(t.split('/')[0])-1 for t in s[1:]))
def make(g,ylo=None):
 v=[]; remap={}; f=[]
 for face in faces[g]:
  if ylo is not None and min(verts[i][1] for i in face)<ylo: continue
  row=[]
  for i in face:
   if i not in remap:remap[i]=len(v);v.append(verts[i])
   row.append(remap[i])
  f.append(row)
 mesh=bpy.data.meshes.new(g);mesh.from_pydata(v,[],f);mesh.update()
 ob=bpy.data.objects.new(g,mesh);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
 for q in mesh.polygons:q.use_smooth=True
 if g=='body':
  vg=ob.vertex_groups.new(name='Preserve facial anatomy')
  for v in ob.data.vertices:
   x,y,z=v.co
   weight=max(.02,min(1,(z-.81)*1.75))*max(.02,min(1,(y-6.23)*2.5,(7.73-y)*2.8))
   vg.add([v.index],weight,'REPLACE')
  d=ob.modifiers.new('Low-poly near model','DECIMATE');d.ratio=.037;d.vertex_group=vg.name;d.vertex_group_factor=12
  bpy.ops.object.modifier_apply(modifier=d.name)
  bm=bmesh.new();bm.from_mesh(ob.data)
  bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=(0,5.94,0),plane_no=(0,1,0),clear_inner=True)
  bm.to_mesh(ob.data);bm.free();ob.data.update()
 else:
  d=ob.modifiers.new('Simplified eyes','DECIMATE');d.ratio=.36;bpy.ops.object.modifier_apply(modifier=d.name)
 return ob
def loc(x,y,z):
 t=clamp((6.41-y)/.47)
 return (x*.159*(1-.40*t),1.484+(y-5.94)*.171,(z-.51)*.146+.036*t)
def clamp(v):return max(0,min(1,v))
def shade(g,x,y,z):
 if g=='body':
  # Vertex-baked original makeup/skin variation; all colors use game skin tint.
  def b(cx,cy,tx,ty):return math.exp(-(((abs(x)-cx)/tx)**2+((y-cy)/ty)**2))
  front=clamp((z-1.10)*4.0)
  lip=b(.078,6.646,.168,.055)*front
  cheek=b(.485,7.018,.198,.165)*front
  absorb=b(.311,7.288,.21,.151)*front
  brow=b(.315,7.492,.21,.042)*front
  rough=.014*math.sin(x*61+y*57+z*67)
  return tuple(clamp(t*(1+rough)-a*lip-c*cheek-d*absorb-e*brow) for t,a,c,d,e in zip((.985,.97,.96),(.05,.32,.28),(.005,.08,.065),(.085,.06,.041),(.33,.31,.28)))
 radial=math.hypot(abs(x)-.308,y-7.284)
 return (.76,.72,.67)
vertices=[]; tris=[]; previews=[]
for g in ('body','helper-l-eye','helper-r-eye'):
 ob=make(g,5.65 if g=='body' else None);m=ob.data;m.calc_loop_triangles();base=len(vertices);rows=[];polys=[]
 for v in m.vertices:
  x,y,z=v.co; nx,ny,nz=v.normal; n=Vector((nx/.159,ny/.171,nz/.146)).normalized(); pos=loc(x,y,z); color=shade(g,x,y,z)
  vertices.append((*pos,*n,*(round(t*255) for t in color),0 if g=='body' else 1))
  rows.append((pos,color))
 for t in m.loop_triangles:
  polys.append(tuple(t.vertices));tris.extend(base+i for i in t.vertices)
 previews.append((ob,rows,polys))
# Original two eye disks; front normals and explicit CCW winding.
for sign in (-1,1):
 cx,cy,cz=loc(sign*.308,7.284,1.392)
 for radius,depth,c in [(.0086,cz+.0005,(49,67,49)),(.0041,cz+.0009,(18,23,18))]:
  start=len(vertices)
  vertices.append((cx,cy,depth,0.,0.,1.,*c,1))
  for j in range(7):
   a=j*math.tau/7
   vertices.append((cx+radius*math.cos(a),cy+radius*math.sin(a),depth,0.,0.,1.,*c,1))
  for j in range(7):tris.extend((start,start+1+j,start+1+(j+1)%7))
pack=struct.pack('<HH',len(vertices),len(tris)//3)+b''.join(struct.pack('<6f4B',*v) for v in vertices)+struct.pack('<%sH'%len(tris),*tris)
with open(os.path.join(out,'makehuman-head-cc0.js'),'w') as f:
 f.write('// MakeHuman hm08 base mesh derivative, CC0-1.0; see PROVENANCE.md.\n')
 f.write("const encoded='"+base64.b64encode(pack).decode()+"';\n")
 f.write('''// Position / normal / RGB / emission vertices expected by public/visuals.js.
let payload;
export function appendMakeHumanHead(target,skin,{width=1,depth=1,jaw=1,height=1}={}){
 const raw=payload??=(new DataView(Uint8Array.from(atob(encoded),v=>v.charCodeAt(0)).buffer));
 const vertexCount=raw.getUint16(0,true),faceCount=raw.getUint16(2,true),start=4+vertexCount*28;
 const pt=i=>{
  const o=4+raw.getUint16(start+i*2,true)*28;
  const x=raw.getFloat32(o,true),y=raw.getFloat32(o+4,true),z=raw.getFloat32(o+8,true);
  const influence=Math.max(0,1-Math.abs(y-1.61)/.16);
  const lean=1+(jaw-1)*influence;
  const dy=(jaw-1)*(influence>0?(y<=1.61?1:-1)/.16:0);
  const nx=raw.getFloat32(o+12,true)/(width*lean);
  const ny=(raw.getFloat32(o+16,true)-nx*x*width*dy)/height,nz=raw.getFloat32(o+20,true)/depth;
  const unit=Math.hypot(nx,ny,nz)||1;
  const tint=raw.getUint8(o+27)===0?skin:[1,1,1];
  return [x*width*lean,1.484+(y-1.484)*height,z*depth,nx/unit,ny/unit,nz/unit,
   tint[0]*raw.getUint8(o+24)/255,tint[1]*raw.getUint8(o+25)/255,tint[2]*raw.getUint8(o+26)/255,0];
 };
 for(let i=0;i<faceCount*3;i+=3){
  const a=pt(i),b=pt(i+1),c=pt(i+2),u=b.slice(0,3).map((t,j)=>t-a[j]),v=c.slice(0,3).map((t,j)=>t-a[j]);
  const f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...f);
  if(len<1e-10)continue;
  for(const t of [a,b,c]){
   if(f.reduce((s,x,j)=>s+x*t[3+j],0)<0)for(let j=0;j<3;j++)t[3+j]=f[j]/len;
   target.push(...t);
  }
 }
}
''')
print('NEON PILOT COUNTS',len(vertices),len(tris)//3,len(pack))
for ob,rows,polys in previews:
 g=ob.name
 for i,(co,c) in enumerate(rows):
  x,y,z=co;ob.data.vertices[i].co=(x,-z,y-1.48)
 ca=ob.data.color_attributes.new(name='Tone',type='FLOAT_COLOR',domain='POINT')
 for v,(_,c) in zip(ca.data,rows):v.color=(*([c[i]*(.58,.36,.26)[i] for i in range(3)] if g=='body' else c),1)
 mat=bpy.data.materials.new(g);mat.use_nodes=True;nt=mat.node_tree;attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tone';bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.71;nt.links.new(attr.outputs['Color'],bs.inputs['Base Color']);ob.data.materials.append(mat)
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(.31,-.96,.30));cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.025,.23))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=.51;scene.camera=cam
for xyz,energy,col,size in [((-.45,-.63,.79),20,(1,.82,.65),.4),((.5,-.43,.45),12,(.61,.83,1),.45),((.2,.3,.6),13,(.45,.95,.78),.3)]:
 bpy.ops.object.light_add(type='AREA',location=xyz);li=bpy.context.object;li.data.energy=energy;li.data.color=col;li.data.shape='DISK';li.data.size=size;li.rotation_euler=(Vector((0,0,.24))-li.location).to_track_quat('-Z','Y').to_euler()
scene.world.color=(.055,.055,.055);scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.render.resolution_x=500;scene.render.resolution_y=500;scene.render.resolution_percentage=100;scene.render.filepath=os.path.join(out,'head-preview.png');bpy.ops.render.render(write_still=True)
