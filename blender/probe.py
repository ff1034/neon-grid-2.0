import bpy, mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"C:\esp\neon-grid-tpc\blender\src\ual.glb")
for o in bpy.data.objects:
    print("OBJ", o.name, o.type, o.parent and o.parent.name, [round(v,2) for v in o.dimensions], len(o.data.polygons) if o.type=='MESH' else '', [m.name for m in o.data.materials] if o.type=='MESH' else '', o.scale[:], [u.name for u in o.data.uv_layers] if o.type=='MESH' else '')
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE')
for b in arm.data.bones: print("B", b.name, b.parent and b.parent.name, [round(v,3) for v in (arm.matrix_world@b.head_local)], [round(v,3) for v in (arm.matrix_world@b.tail_local)])
print("ACT", [a.name for a in bpy.data.actions])
m=[o for o in bpy.data.objects if o.type=='MESH' and len(o.data.polygons)>1000]
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE_NEXT'
except TypeError: sc.render.engine='BLENDER_EEVEE'
import math
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.location=(1.6,-3.4,1.4);cam.rotation_euler=((mathutils.Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y')).to_euler()
l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.8,.2,.5);sc.collection.objects.link(l)
w=bpy.data.worlds.new('w');sc.world=w;w.color=(.2,.2,.22)
arm.data.pose_position='REST'
sc.render.resolution_x=700;sc.render.resolution_y=800;sc.render.filepath=r"C:\esp\neon-grid-2\blender\out\probe.png";bpy.ops.render.render(write_still=True)
