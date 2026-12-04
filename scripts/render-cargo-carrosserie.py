import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
root=Path(args[1])
items=json.loads(Path(args[0]).read_text())
def make_mat(id,color,k):
 m=bpy.data.materials.new(id);m.use_nodes=True
 n=m.node_tree.nodes; p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Roughness'].default_value=.34
 if k in(21,9):
  p.inputs['Metallic'].default_value=.7 if k==21 else .5
  p.inputs['Roughness'].default_value=.29 if k==21 else .42
  p.inputs['Coat Weight'].default_value=.23
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=94;tex.inputs['Detail'].default_value=2
  mul=n.new('ShaderNodeVectorMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=(1.4,13.5,19.0)
  coord=n.new('ShaderNodeTexCoord');bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.012
  links=m.node_tree.links
  links.new(coord.outputs['Object'],mul.inputs[0]);links.new(mul.outputs[0],tex.inputs['Vector'])
  links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
 elif k==4:
  p.inputs['Metallic'].default_value=.32;p.inputs['Coat Weight'].default_value=.65;p.inputs['Roughness'].default_value=.19
 elif 0<k<2 and k>1.25:
  p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=1.4
 return m
def look(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,location,size,energy,color):
 data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
 o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=location;look(o,(0,0,.5))
for name,rows in items.items():
 if len(args)>2 and name!=args[2]:continue
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=34;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.08
 scene.render.resolution_x=710;scene.render.resolution_y=440;scene.render.resolution_percentage=100
 scene.view_settings.view_transform='AgX'
 scene.world.use_nodes=True; bg=scene.world.node_tree.nodes.get('Background')
 bg.inputs['Color'].default_value=(.055,.085,.12,1);bg.inputs['Strength'].default_value=.38
 verts=[];faces=[];normals=[];matids=[];matdict={}
 for row in rows:
  indices=list(range(len(verts),len(verts)+3));faces.append(indices)
  verts.extend([(x,z,y+.58) for x,y,z in row['pts']])
  n=row['n']; ns=[n]*3 if isinstance(n[0],(int,float)) else n
  pts=[Vector(v) for v in verts[-3:]]
  relative=(pts[1]-pts[0]).cross(pts[2]-pts[0])
  mapped=[(a,c,b) for a,b,c in ns]
  order=[0,1,2] if relative.dot(sum((Vector(n) for n in mapped),Vector((0,0,0))))>=0 else [0,2,1]
  faces[-1]=[indices[i] for i in order]
  normals.extend(mapped[i] for i in order)
  key=(tuple(row['color']),row['mat'])
  if key not in matdict:matdict[key]=len(matdict)
  matids.append(matdict[key])
 me=bpy.data.meshes.new('Maillage du jeu');me.from_pydata(verts,[],faces);me.update()
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
 for i,(col,k) in enumerate(matdict):me.materials.append(make_mat(str(i),col,k))
 for p,i in zip(me.polygons,matids):
  p.material_index=i
  p.use_smooth=True
 me.normals_split_custom_set(normals)
 bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;floor.location.z=-.1
 floor.data.materials.append(make_mat('Studio Graphite',(.033,.044,.059),9))
 area('Softbox avant',(-3,-2,5),4.5,680,(.84,.94,1))
 area('Contour turquoise',(3,3,3.2),4,620,(.54,.86,1))
 area('Reflet chaud',(-1,3.5,4),3,430,(1,.77,.58))
 area('Toit studio',(0,-.4,6.5),5,360,(.85,.93,1))
 cam=bpy.data.objects.new('Caméra',bpy.data.cameras.new('Caméra'));scene.collection.objects.link(cam);scene.camera=cam
 cam.location=(4,4.7,2.9);look(cam,(0,.015,.50));cam.data.type='ORTHO';cam.data.ortho_scale=4.44
 scene.render.filepath=str(root/(name+'.png'))
 bpy.ops.render.render(write_still=True)
