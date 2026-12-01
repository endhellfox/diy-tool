import bpy
import math

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

for block in bpy.data.meshes:
    bpy.data.meshes.remove(block)

parts = []

def add_sphere(location, radius, name):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    parts.append(obj)
    return obj

def add_cylinder(location, radius, depth, rotation, name):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    parts.append(obj)
    return obj

segments = 8
base_y = 0.0
total_length = 2.4
seg_len = total_length / segments

for i in range(segments):
    t = i / (segments - 1.0)
    r = 0.18 * (1.0 - 0.7 * t)
    y = base_y + i * seg_len + seg_len * 0.5
    add_cylinder(
        location=(0.0, y, 0.0),
        radius=r,
        depth=seg_len * 1.05,
        rotation=(math.radians(90), 0, 0),
        name=f"TailSeg_{i}"
    )
    add_sphere(location=(0.0, y, 0.0), radius=r * 1.08, name=f"TailJoint_{i}")

tip_y = base_y + total_length
add_sphere(location=(0.0, tip_y, 0.0), radius=0.03, name="TailTip")

for p in parts:
    bpy.context.view_layer.objects.active = p
    p.select_set(True)

bpy.ops.object.select_all(action='DESELECT')
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]

bpy.ops.object.join()

tail = bpy.context.active_object
tail.name = "MechTail"
tail.data.name = "MechTail"

bpy.ops.object.select_all(action='DESELECT')
tail.select_set(True)
bpy.context.view_layer.objects.active = tail

bpy.ops.export_scene.gltf(
    filepath="C:/Users/25821/Desktop/diytool/nl-avatar-forge/assets/parts/tail.glb",
    export_format='GLB',
    use_selection=True
)