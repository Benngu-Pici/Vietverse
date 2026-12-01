"""Author the two rigid-part characters in Blender. Coordinates below use game Y-up."""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / 'frontend/public/game/models'
OUT.mkdir(parents=True, exist_ok=True)
TAU = math.tau
parts = {}
nodes = {}
materials = {}
prefix = ''


def xyz(v):
    return (v[0], -v[2], v[1])


def joint(name, pos=(0, 0, 0), parent=None):
    ob = bpy.data.objects.new(prefix + name, None)
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = nodes[parent]
    ob.location = xyz(pos)
    ob.empty_display_size = .045
    ob['socket'] = name
    nodes[name] = ob
    return name


def srgb(c):
    n = int(c, 16) / 255
    return n / 12.92 if n <= .04045 else ((n + .055) / 1.055) ** 2.4


def material(name):
    if name not in materials:
        m = bpy.data.materials.get('VV_' + name) or bpy.data.materials.new('VV_' + name)
        m.use_nodes = True
        p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        color = next((n for n in m.node_tree.nodes if n.type == 'VERTEX_COLOR'), None) or m.node_tree.nodes.new('ShaderNodeVertexColor')
        color.layer_name = 'Pigment'
        m.node_tree.links.new(color.outputs['Color'], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = .89
        materials[name] = m
    return materials[name]


def bands(j, rings, color, mat='pigment', smooth=False):
    """Join polygon rings, cap the ends, store one mesh per moving part/material."""
    verts, faces, colors = parts.setdefault((j, mat, smooth), ([], [], []))
    start = len(verts)
    n = len(rings[0])
    rgba = tuple(srgb(color[k:k+2]) for k in (0, 2, 4)) + (1,)
    for ring in rings:
        verts.extend(xyz(v) for v in ring)
        colors.extend([rgba] * n)
    for r in range(len(rings)-1):
        for i in range(n):
            a = start + r*n + i
            b = start + r*n + (i+1)%n
            faces.append((a, b, b+n, a+n))
    for r in (0, len(rings)-1):
        cap = len(verts)
        verts.append(tuple(sum(x[k] for x in verts[start+r*n:start+(r+1)*n])/n for k in range(3)))
        colors.append(rgba)
        for i in range(n):
            faces.append((cap, start+r*n+i, start+r*n+(i+1)%n))


def loft(j, pos, profile, color, n=14, mat='pigment', smooth=False):
    x,y,z = pos
    rings = [[(x+rx*math.cos(TAU*i/n), y+h, z+offset+rz*math.sin(TAU*i/n))
              for i in range(n)] for h,rx,rz,offset in profile]
    bands(j,rings,color,mat,smooth)


def oval(j,pos,size,color,n=12,smooth=True):
    w,h,d = size
    profile=[]
    steps = 6 if prefix.startswith('traveler') else 5
    extent = .49 if steps == 6 else .48
    for i in range(steps+1):
        a = math.pi*extent*(2*i/steps-1)
        profile.append((h*.5*math.sin(a),w*.5*math.cos(a),d*.5*math.cos(a),0))
    loft(j,pos,profile,color,n,smooth=smooth)


def stroke(j,points,radii,color,n=7):
    """Tapered swept mesh for whiskers, silk, curling horn branches and hat ribs."""
    path = [Vector(p) for p in points]
    rings = []
    for i,p in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        ref=Vector((0,0,1)) if abs(t.z)<.90 else Vector((0,1,0))
        u=t.cross(ref).normalized()
        v=t.cross(u).normalized()
        rings.append([p+radii[i]*(u*math.cos(TAU*k/n)+v*math.sin(TAU*k/n)) for k in range(n)])
    bands(j,rings,color,smooth=True)


def ao_dai(torso, female, color):
    # Side openings start at the hip. Front and back panels have separate
    # pivots so they can follow the stride and drape across the lap when seated.
    width = 1.0 if female else 1.09
    waist = .263 if female else .288
    loft(torso, (0,0,0), [(-.025,.313*width,.222,0),(.13,waist,.199,0),
        (.39,.282*width,.211,0),(.54,.296*width,.199,0),(.635,.159,.147,0)], color, 18, 'silk')
    for side, name in [(1,'panelFront'),(-1,'panelBack')]:
        panel = joint(name, (0,0,side*.169), torso)
        hem = -.41 if female else -.37
        loft(panel, (0,0,0), [(hem,.274*width,.025,side*.141),
            (hem+.046,.303*width,.033,side*.133),(-.24,.309*width,.038,side*.095),
            (-.095,.302*width,.044,side*.046),(.024,.286*width,.057,-side*.016)],
            color, 16, 'silk')
    # Same-fabric stand collar.
    loft(torso, (0,.61,0), [(0,.169,.149,0),(.085,.160,.143,0)], color, 18, 'silk')


def hair_cap(head, female):
    # Follow the full scalp with a higher hairline over the forehead and a
    # lower edge at the temples and nape. Keep the braids on their own sockets.
    rings = []
    count = 24
    width = .354 if female else .373
    hairline_base = -.37 if female else -.15
    for row in range(8):
        ring = []
        for col in range(count):
            angle = TAU * col / count
            front = max(0, math.sin(angle))
            hairline = hairline_base + (.56 - hairline_base) * front**2
            latitude = hairline + (1.55 - hairline) * row / 7
            ring.append((width*math.cos(latitude)*math.cos(angle),
                .17+.354*math.sin(latitude), .346*math.cos(latitude)*math.sin(angle)))
        rings.append(ring)
    bands(head, rings, '352a2c', smooth=True)


def figure(female=False):
    hips=joint('hips')
    torso=joint('torso',(0,.58,0),hips)
    coat='ffffff'
    ao_dai(torso, female, coat)
    for s,side in [(-1,'L'),(1,'R')]:
        leg=joint('leg'+side,(s*.152,.58,0),hips)
        loft(leg,(0,0,0),[(-.47,.142,.125,0),(-.39,.144,.132,0),(-.14,.139,.139,0),(.05,.123,.114,0)],'f5ead8' if female else '30343c')
        oval(leg,(0,-.485,.055),(.245,.188,.361),'5c3f36')
        arm=joint('arm'+side,(s*(.278 if female else .30),.54,0),torso)
        loft(arm,(0,0,0),[(-.35,.095,.103,0),(-.32,.119,.121,0),(-.13,.128,.131,0),(.055,.097,.10,0)],coat,12,'silk')
        oval(arm,(0,-.382,.021),(.165,.18,.157),'e8b390')
    head=joint('head',(0,.74,.02),torso)
    oval(head,(0,.17,0),(.661 if female else .704,.656,.654),'f0be96',18)
    hair_cap(head, female)
    for s in [-1,1]:
        oval(head,(s*.19,.13,.256),(.13,.057,.049),'dc9787',10)
        stroke(head,[(s*.302,.30,.05),(s*.313,.22,.135),(s*.29,.12,.14)],[.064,.064,.017],'392d30')
    eyes=joint('eyes',(0,.218,.302),head)
    for s in [-1,1]:
        oval(eyes,(s*.132,0,-.015),(.077,.10,.039),'30232a')
        oval(eyes,(s*.132-.011,.022,.005),(.028,.029,.014),'fff7e1',8)
    if female:
        # Locks fall forward over both shoulders and stay visible beneath a wide brim.
        for side in (-1,1):
            hair=joint('plaitL' if side<0 else 'plaitR',(side*.249,.19,.027),head)
            stroke(hair,[(0,.06,0),(side*.045,-.045,.06),(side*.057,-.14,.123)],[.117,.114,.084],'392a30')
            for i in range(5):
                oval(hair,(side*(.045+.022*math.sin(i*2)), -.15-.066*i,.132+.021*i),(.16-.012*i,.16,.149-.009*i),'413038',11)
            oval(hair,(side*.048,-.409,.218),(.119,.061,.117),'b64b52')
            oval(hair,(side*.047,-.458,.223),(.09,.112,.091),'392a30')
    else:
        hair=joint('braid',(-.22,.15,-.21),head)
        for i in range(5):oval(hair,(-.025*math.sin(i),-.063*i,0),(.134-i*.008,.15,.14),'34282b',10)
        oval(hair,(0,-.29,0),(.09,.051,.086),'ad474a')
    hat=joint('hat',(0,.44,-.03),head)
    loft(hat,(0,0,0),[(-.108,.684,.669,0),(-.089,.716,.688,0),(-.06,.702,.67,0),(.07,.506,.484,0),(.218,.273,.262,0),(.356,.039,.038,0)],'e1c68a',32)
    for i in range(16):
        a=TAU*i/16
        stroke(hat,[(k*math.cos(a),h,k*.958*math.sin(a)) for k,h in [(.05,.349),(.274,.222),(.51,.074),(.704,-.059)]],[.005,.006,.007,.006],'c1a16a',5)
    oval(hat,(0,.354,0),(.078,.055,.074),'9c413b')
    kerchief=joint('khan',(0,.396,-.026),head)
    loft(kerchief,(0,0,0),[(-.06,.345,.289,0),(-.012,.367,.312,0),(.08,.343,.304,0),(.16,.305,.265,0)],coat,18,'silk')
    lantern=joint('lanternPivot',(-.355,.24,.135),torso)
    stroke(lantern,[(0,0,0),(0,-.11,0)],[.013,.013],'62472e')
    loft(lantern,(0,-.215,0),[(-.14,.045,.045,0),(-.09,.105,.101,0),(0,.128,.122,0),(.105,.084,.08,0),(.13,.045,.044,0)],'f4ce8f',12,'lamp')
    for y in [-.35,-.095]:oval(lantern,(0,y,0),(.139,.049,.136),'967643')


def mascot():
    pink='ed9fa9'
    cream='ffe1c0'
    body=joint('body')
    oval(body,(0,0,0),(.819,.842,.80),pink,18)
    oval(body,(0,-.073,.225),(.62,.63,.443),cream,14)
    loft(body,(0,.217,0),[(0,.342,.336,0),(.105,.329,.31,0)],'587b9d')
    scarf=joint('scarfEnd',(.13,.22,-.265),body)
    stroke(scarf,[(0,0,0),(.03,-.09,-.07),(.06,-.22,-.11),(.04,-.32,-.15)],[.064,.066,.05,.009],'607fa4')
    head=joint('head',(0,.49,.085),body)
    oval(head,(0,0,0),(.955,.799,.836),'f5afb6',18)
    oval(head,(0,-.102,.33),(.57,.328,.41),'ffd3c3',14)
    oval(head,(0,-.006,.528),(.167,.094,.064),'9e4b55')
    eyes=joint('eyes',(0,.065,.365),head)
    for s,side in [(-1,'L'),(1,'R')]:
        oval(eyes,(s*.209,0,0),(.115,.155,.068),'422937',14)
        oval(eyes,(s*.209-.022,.033,.035),(.04,.047,.018),'fff9e9',8)
        oval(head,(s*.306,-.073,.307),(.146,.076,.068),'e98495')
        horn=[(s*.25,.29,-.04),(s*.28,.41,-.07),(s*.362,.51,-.106),(s*.407,.627,-.15),(s*.388,.70,-.169)]
        stroke(head,horn,[.10,.091,.067,.036,.006],'82c4c8',10)
        stroke(head,[horn[2],(s*.299,.592,-.07),(s*.30,.65,-.05)],[.043,.028,.005],'99d3cc')
        stroke(head,[(s*.187,-.067,.457),(s*.34,-.08,.478),(s*.475,-.105,.427),(s*.59,-.05,.386),(s*.624,.037,.365)],[.019,.017,.014,.011,.004],'ca7581')
        ear=joint('ear'+side,(s*.39,.05,0),head)
        stroke(ear,[(0,0,0),(s*.095,.026,0),(s*.17,.093,-.045)],[.085,.069,.007],'dd899a')
        paw=joint('paw'+side,(s*.318,.043,.221),body)
        oval(paw,(0,-.055,.06),(.218,.181,.259),pink)
        oval(body,(s*.235,-.334,.10),(.254,.21,.313),pink)
        wing=joint('wing'+side,(s*.30,.17,-.139),body)
        tip=joint('wingTip'+side,(s*.354,.095,-.036),wing)
        for j,(parent,length) in enumerate([(wing,.39),(tip,.29)]):
            for k in range(3):
                stroke(parent,[(s*(.017*k-.031),-.019*k,-.032*k),(s*length*.5,.05-k*.042,-.022*k),(s*length*(1-.18*k),.135-k*.13,-.037*k)],[.077,.096-.013*k,.006],['f3a5b1','ed95a5','e68c9b'][k])
    for i in range(5):
        x=(i-2)*.073
        stroke(head,[(x,.305,.065),(x+.025,.413,.035),(x+.08,.50+.062*math.cos(i-2),-.032),(x+.098,.54+.064*math.cos(i-2),-.095)],[.084,.097,.048,.006],['efa366','f2ae6e','f6bb70','ed9f64','e79763'][i])
    anchor=joint('tailBase',(0,-.16,-.29),body)
    for i in range(6):
        seg=joint('tail'+str(i),(0,0,-i*.151),anchor)
        width=.374-i*.039
        oval(seg,(0,0,0),(width,width*.95,width*1.26),pink,12)
        stroke(seg,[(0,width*.35,0),(0,width*.61,-.025),(0,width*.79,-.071)],[.048,.039,.004],'eea267')
        if i==5:
            for j in range(3):
                stroke(seg,[((j-1)*.017,.016*j,-.041-.019*j),((j-1)*.057,.01,-.134),((j-1)*.085,.081,-.257),((j-1)*.074,.135,-.298)],[.056,.068,.035,.006],['ed9f76','83bebc','dc8795'][j])


def build(name, designer):
    global prefix
    prefix=name+'_'
    nodes.clear()
    parts.clear()
    designer()
    for (socket,mat,smoothed),(verts,faces,colors) in parts.items():
        mesh=bpy.data.meshes.new(prefix+socket+'_'+mat)
        mesh.from_pydata(verts,[],faces)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bmesh.ops.triangulate(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        attr=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',[c for rgba in colors for c in rgba])
        for f in mesh.polygons:f.use_smooth=smoothed
        obj=bpy.data.objects.new(mesh.name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent=nodes[socket]
        mesh.materials.append(material(mat))
    bpy.context.view_layer.update()
    objects=[o for o in bpy.context.scene.objects if o.name.startswith(prefix)]
    for ob in bpy.context.selected_objects:ob.select_set(False)
    for ob in objects:ob.select_set(True)
    result = bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')), export_format='GLB',
        use_selection=True, use_active_scene=True, export_extras=True, export_animations=False)
    if result != {'FINISHED'}:
        raise RuntimeError(f'GLB export failed for {name}: {result}')
    print(name, len(objects), sum(len(o.data.polygons) for o in objects if o.type=='MESH'), (OUT/(name+'.glb')).stat().st_size)


def build_studio():
    original=bpy.context.window.scene
    scene=bpy.data.scenes.new('Ben Van Sac - Character Studio')
    bpy.context.window.scene=scene
    try:
        build('traveler',figure)
        traveler_root=nodes['hips']
        build('vietverse',mascot)
        # Stage the editable source figures side by side after their origin-based exports.
        traveler_root.location.x=-1.1
        nodes['body'].location=(1,0,.8)
        source=OUT.parents[3]/'art'/'ben-van-sac'
        source.mkdir(parents=True,exist_ok=True)
        bpy.data.libraries.write(str(source/'travelers.blend'),{scene},fake_user=True,compress=True)
    finally:
        bpy.context.window.scene=original


def build_female():
    original=bpy.context.window.scene
    scene=bpy.data.scenes.new('Ben Van Sac - Nu hanh gia')
    bpy.context.window.scene=scene
    try:
        build('traveler-female',lambda: figure(female=True))
        nodes['khan'].hide_viewport=True
        nodes['khan'].hide_render=True
        source=OUT.parents[3]/'art'/'ben-van-sac'
        source.mkdir(parents=True,exist_ok=True)
        bpy.data.libraries.write(str(source/'traveler-female.blend'),{scene},fake_user=True,compress=True)
    finally:
        bpy.context.window.scene=original
    return scene


if __name__ == '__main__':
    build_studio()
    build_female()
