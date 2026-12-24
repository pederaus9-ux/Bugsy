"""Bake the barn hardware offline with Blender's bevel modifier.
Local coordinates are already in the game's Y-up space, in metres.
"""
import bpy
import json
import math
from pathlib import Path

parts = {}
def add(group, mat, center, size, angle=0, bevel=.008):
    key = (group, mat, bevel)
    verts, faces = parts.setdefault(key, ([], []))
    offset = len(verts)
    cs, sn = math.cos(angle), math.sin(angle)
    for i in range(8):
        x, y, z = [(1 if i & (1 << j) else -1) * size[j] / 2 for j in range(3)]
        verts.append((center[0]+cs*x-sn*y, center[1]+sn*x+cs*y, center[2]+z))
    for ring in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]:
        faces.append([offset+i for i in ring])

for s in (-1, 1):
    # Strap hinges, bolt heads, foot plates and offset hand pulls.
    leaf = 'left' if s < 0 else 'right'
    for y in (.34, 2.74):
        add(leaf,'iron',(-s*.356,y,.124),(.78,.086,.032))
        add(leaf,'iron',(0,y,.136),(.066,.213,.067))
        add(leaf,'iron',(-s*.724,y,.128),(.103,.103,.031),math.pi/4)
        for x in (.1,.23,.54,.724):
            add(leaf,'bronze',(-s*x,y,.148),(.028,.028,.018),math.pi/4,.004)
    for y in (1.15,1.48):
        add(leaf,'iron',(-s*1.705,y,.123),(.086,.08,.121))
    add(leaf,'bronze',(-s*1.705,1.315,.18),(.036,.366,.04))
    # Barn-front windows with lipped sills and a six-light sash.
    x=s*2.92
    add('barn','iron',(x,2.38,5.565),(1.17,1.37,.075))
    add('barn','glass',(x,2.38,5.612),(1.03,1.18,.042))
    for dx in (-.555,0,.555):
        add('barn','trim',(x+dx,2.38,5.66),(.074 if dx else .04,1.33,.078))
    for dy in (-.64,-.21,.21,.64):
        add('barn','trim',(x,2.38+dy,5.658),(1.16,.082 if abs(dy)>.5 else .04,.08))
    add('barn','trim',(x,1.7,5.69),(1.32,.093,.21))
    add('barn','iron',(x,3.11,5.685),(1.34,.052,.237))
    # Eave-end return and a timber knee brace.
    for z in (-5.593,5.593):
        add('barn','trim',(s*3.69,3.834,z),(.932,.121,.148),s*-.82)
    for z in (-5.22,-3.8,-1.48,0,1.48,3.8,5.22):
        add('barn','trim',(s*4.135,3.831,z),(.493,.103,.147),s*.81)
    # Louvered cupola
    for level in range(5):
        add('barn','trim',(0,7.816+level*.102,s*.59),(.88,.047,.118))
        add('barn','trim',(s*.59,7.816+level*.102,0),(.118,.047,.88))
    for z in (-.54,.54):
        add('barn','trim',(s*.54,7.955,z),(.126,.792,.126))
    # Sheave bracket over the loft and ridge finials.
    add('barn','iron',(s*.18,6.655,5.891),(.05,.074,.81))
    add('barn','iron',(s*.18,6.45,5.89),(.055,.61,.052),0)
    add('barn','bronze',(s*4.36,3.783,0),(.142,.142,11.94))
    for z in (-5.24,5.24):
        add('barn','bronze',(s*4.20,2.06,z),(.099,3.43,.099))

out=[]
for (group,mat,width),(vertices,faces) in parts.items():
    mesh=bpy.data.meshes.new(mat)
    mesh.from_pydata(vertices,[],faces)
    obj=bpy.data.objects.new(group,mesh)
    bpy.context.collection.objects.link(obj)
    bevel=obj.modifiers.new('Rounded stock edges','BEVEL')
    bevel.width=width
    bevel.segments=3
    bevel.limit_method='ANGLE'
    bpy.context.view_layer.update()
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data=evaluated.to_mesh()
    data.calc_loop_triangles()
    out.append([group,mat,[round(c,5) for v in data.vertices for c in v.co],
                [i for tri in data.loop_triangles for i in tri.vertices]])
    evaluated.to_mesh_clear()
Path('hardware.json').write_text(json.dumps(out,separators=(',',':')))
