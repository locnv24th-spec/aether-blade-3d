import bpy
import math
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, base_rgba, metallic=0.0, roughness=0.72):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = base_rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return m

# Deep blue-black anime hair matching VRoid jet_black_hair exactly!
mat_hair = make_mat("MegumiHairMat", (0.042, 0.050, 0.078, 1.0), 0.0, 0.65)
mat_navy = make_mat("MegumiCollarNavy", (0.11, 0.13, 0.24, 1.0), 0.0, 0.80)
mat_gold = make_mat("MegumiGoldBtn", (0.90, 0.74, 0.24, 1.0), 0.82, 0.22)

def make_flat_anime_blade(name, root_gltf, tip_gltf, mid_curve_offset, base_width, thickness, mat):
    """Create a razor-sharp, flat curved anime hair-strand blade (like real VRoid hair cards — NEVER fat tubes!)."""
    # Convert glTF (x, y, z) -> Blender (x, -z, y)
    p0 = Vector((root_gltf[0], -root_gltf[2], root_gltf[1]))
    p3 = Vector((tip_gltf[0], -tip_gltf[2], tip_gltf[1]))
    off = Vector((mid_curve_offset[0], -mid_curve_offset[2], mid_curve_offset[1]))
    p1 = p0.lerp(p3, 0.35) + off * 0.85
    p2 = p0.lerp(p3, 0.70) + off * 0.65

    # Build 5-segment diamond-section tapered flat anime hair blade
    pts = [p0, p1, p2, p0.lerp(p3, 0.88) + off * 0.25, p3]
    widths = [base_width, base_width * 0.82, base_width * 0.54, base_width * 0.24, 0.0015]
    thicks = [thickness, thickness * 0.80, thickness * 0.52, thickness * 0.22, 0.001]

    verts = []
    faces = []
    for i, c in enumerate(pts):
        if i < len(pts) - 1:
            tangent = (pts[i + 1] - c).normalized()
        else:
            tangent = (c - pts[i - 1]).normalized()
        # Keep flat face facing camera (+Y/-Y in Blender -> -Z/+Z in glTF!)
        fwd = Vector((0.0, 1.0, 0.0))
        side = tangent.cross(fwd)
        if side.length < 0.05:
            side = tangent.cross(Vector((1.0, 0.0, 0.0)))
        side.normalize()
        normal = side.cross(tangent).normalized()

        w = widths[i] * 0.5
        t = thicks[i] * 0.5
        # 4-vertex flat diamond ring: left, front-ridge, right, back-ridge
        verts.append(c - side * w)
        verts.append(c + normal * t)
        verts.append(c + side * w)
        verts.append(c - normal * t)

    for s in range(len(pts) - 1):
        b0 = s * 4
        b1 = (s + 1) * 4
        for k in range(4):
            kn = (k + 1) % 4
            faces.append((b0 + k, b0 + kn, b1 + kn, b1 + k))
    # Cap base
    faces.append((0, 3, 2, 1))

    mesh = bpy.data.meshes.new(name + "_m")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj

def join_and_bake(objs, final_name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = final_name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.shade_smooth()
    return res

# =========================================================================
# 1. MEGUMI OUTER ANIME SEA-URCHIN SPIKY HAIR BLADES
#    Designed to blend SEAMLESSLY over raijin.vrm's authentic 114-lock VRoid anime hair!
#    NO dome covering forehead/eyes — only crisp flat curved outer anime spikes!
# =========================================================================
hair_objs = []

# Top crown curved anime spikes (sweeping gracefully like Megumi's exact photo!)
hair_objs.append(make_flat_anime_blade("Top1", (-0.014, 0.145, 0.010), (-0.028, 0.275, 0.018), (-0.018, 0.010, 0.005), 0.044, 0.016, mat_hair))
hair_objs.append(make_flat_anime_blade("Top2", ( 0.020, 0.145, 0.012), ( 0.042, 0.262, 0.020), ( 0.016, 0.010, 0.005), 0.042, 0.016, mat_hair))
hair_objs.append(make_flat_anime_blade("TopL", (-0.052, 0.132, 0.012), (-0.118, 0.238, 0.022), (-0.018, 0.018, 0.005), 0.042, 0.015, mat_hair))
hair_objs.append(make_flat_anime_blade("TopR", ( 0.052, 0.132, 0.012), ( 0.122, 0.232, 0.022), ( 0.018, 0.018, 0.005), 0.042, 0.015, mat_hair))

# Wide sweeping lateral sea-urchin anime hair tips (3 crisp layered blades each side!)
hair_objs.append(make_flat_anime_blade("Side1L", (-0.072, 0.112, 0.016), (-0.172, 0.178, 0.024), (-0.012, 0.016, 0.004), 0.038, 0.014, mat_hair))
hair_objs.append(make_flat_anime_blade("Side1R", ( 0.072, 0.112, 0.016), ( 0.175, 0.180, 0.024), ( 0.012, 0.016, 0.004), 0.038, 0.014, mat_hair))
hair_objs.append(make_flat_anime_blade("Side2L", (-0.080, 0.086, 0.022), (-0.184, 0.120, 0.026), (-0.010, 0.012, 0.004), 0.036, 0.013, mat_hair))
hair_objs.append(make_flat_anime_blade("Side2R", ( 0.080, 0.086, 0.022), ( 0.186, 0.122, 0.026), ( 0.010, 0.012, 0.004), 0.036, 0.013, mat_hair))
hair_objs.append(make_flat_anime_blade("Side3L", (-0.076, 0.060, 0.028), (-0.160, 0.072, 0.032), (-0.008, 0.008, 0.004), 0.032, 0.012, mat_hair))
hair_objs.append(make_flat_anime_blade("Side3R", ( 0.076, 0.060, 0.028), ( 0.162, 0.074, 0.032), ( 0.008, 0.008, 0.004), 0.032, 0.012, mat_hair))

# Rear sweeping spikes (for crisp 3rd-person back silhouette in combat!)
hair_objs.append(make_flat_anime_blade("Back1", ( 0.000, 0.132, 0.060), ( 0.000, 0.215, 0.165), ( 0.000, 0.022, 0.012), 0.044, 0.016, mat_hair))
hair_objs.append(make_flat_anime_blade("BackL", (-0.048, 0.118, 0.062), (-0.128, 0.175, 0.148), (-0.012, 0.018, 0.010), 0.040, 0.015, mat_hair))
hair_objs.append(make_flat_anime_blade("BackR", ( 0.048, 0.118, 0.062), ( 0.128, 0.175, 0.148), ( 0.012, 0.018, 0.010), 0.040, 0.015, mat_hair))
hair_objs.append(make_flat_anime_blade("BackMid", (0.000, 0.090, 0.078), ( 0.000, 0.124, 0.184), ( 0.000, 0.014, 0.010), 0.038, 0.014, mat_hair))
hair_objs.append(make_flat_anime_blade("BackLowL", (-0.046, 0.062, 0.074), (-0.108, 0.056, 0.154), (-0.008, 0.008, 0.008), 0.034, 0.013, mat_hair))
hair_objs.append(make_flat_anime_blade("BackLowR", ( 0.046, 0.062, 0.074), ( 0.108, 0.056, 0.154), ( 0.008, 0.008, 0.008), 0.034, 0.013, mat_hair))

megumi_hair = join_and_bake(hair_objs, "MegumiHair")

# =========================================================================
# 2. SLEEK FITTED JUJUTSU HIGH STANDING GAKURAN COLLAR + 2 GOLD BUTTONS
#    (Clean, slim, masculine fit around neck — ZERO bulky chest cube!)
# =========================================================================
collar_objs = []
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.076, depth=0.082, end_fill_type='NOTHING', location=(0.0, 0.004, 0.148))
col_outer = bpy.context.active_object
for v in col_outer.data.vertices:
    if v.co.z > 0.0:
        v.co.x *= 1.08
        v.co.y *= 1.08
bpy.ops.object.modifier_add(type='SOLIDIFY')
col_outer.modifiers["Solidify"].thickness = 0.009
bpy.ops.object.modifier_apply(modifier="Solidify")
col_outer.data.materials.append(mat_navy)
collar_objs.append(col_outer)

# 2 Crisp Flat Metallic Gold Jujutsu High Buttons (1 on right side of standing collar, 1 on upper-left chest!)
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0095, depth=0.006, location=(-0.032, 0.083, 0.160))
btn1 = bpy.context.active_object
btn1.rotation_euler = Euler((math.pi * 0.5, 0.0, -0.35), 'XYZ')
btn1.data.materials.append(mat_gold)
collar_objs.append(btn1)

bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0115, depth=0.006, location=(-0.060, 0.114, 0.082))
btn2 = bpy.context.active_object
btn2.rotation_euler = Euler((math.pi * 0.5, 0.0, -0.22), 'XYZ')
btn2.data.materials.append(mat_gold)
collar_objs.append(btn2)

megumi_collar = join_and_bake(collar_objs, "MegumiCollar")

out_path = r"C:\Users\Admin\.gemini\antigravity\scratch\aether-blade-3d\public\models\megumi_parts.glb"
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
    export_apply=True,
    export_materials='EXPORT',
    export_normals=True
)
print("EXPORTED:", out_path)
