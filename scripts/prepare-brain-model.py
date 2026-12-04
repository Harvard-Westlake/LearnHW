"""Prepare the CC0 OpenNeuro-derived outer brain for the standalone viewer.
Usage: python3 scripts/prepare-brain-model.py INPUT.glb OUTPUT.glb
Source/provenance: brain-diagram/ASSET-LICENSE.txt. Gentle surface smoothing applied.
"""
import json, struct, sys
from collections import defaultdict
from pathlib import Path
raw = Path(sys.argv[1]).read_bytes()
n = struct.unpack_from('<I', raw, 12)[0]
src = json.loads(raw[20:20+n])
bin_data = raw[28+n:]

def read(ai):
    a = src['accessors'][ai]; v = src['bufferViews'][a['bufferView']]
    count = {'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    fmt = '<' + {5126:'f',5125:'I',5123:'H'}[a['componentType']] * count
    stride = v.get('byteStride', struct.calcsize(fmt))
    start = v.get('byteOffset',0) + a.get('byteOffset',0)
    return [struct.unpack_from(fmt, bin_data, start+i*stride) for i in range(a['count'])]

out = {'asset':{'version':'2.0','generator':'LearnHW outer-brain extraction'}, 'scene':0,
       'scenes':[{'nodes':[]}], 'nodes':[], 'meshes':[], 'accessors':[], 'bufferViews':[], 'buffers':[]}
blob = bytearray()
def add(values, typ, component=5126):
    while len(blob)%4: blob.append(0)
    offset = len(blob)
    fmt = '<' + ('I' if component==5125 else 'f')*len(values[0])
    for value in values: blob.extend(struct.pack(fmt,*value))
    vi=len(out['bufferViews']);out['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(blob)-offset})
    ai=len(out['accessors']);a={'bufferView':vi,'componentType':component,'count':len(values),'type':typ}
    if typ=='VEC3':
        a['min']=[min(v[k] for v in values) for k in range(3)]
        a['max']=[max(v[k] for v in values) for k in range(3)]
    out['accessors'].append(a);return ai

def soften(vertices, faces, passes):
    neighbors=[set() for _ in vertices]
    for a,b,c in faces:
        neighbors[a].update((b,c));neighbors[b].update((a,c));neighbors[c].update((a,b))
    for _ in range(passes):
        updated=[]
        for i,v in enumerate(vertices):
            adjacent=neighbors[i]
            if not adjacent: updated.append(v);continue
            average=tuple(sum(vertices[j][k] for j in adjacent)/len(adjacent) for k in range(3))
            updated.append(tuple(v[k]*0.78+average[k]*0.22 for k in range(3)))
        vertices=updated
    return vertices

for name in (sys.argv[3:] or ['unified-cortex','cerebellum','brain-stem']):
    mesh=next(m for m in src['meshes'] if m['name']==name);p=mesh['primitives'][0]
    pos=read(p['attributes']['POSITION']);norm=read(p['attributes']['NORMAL'])
    inds=[v[0] for v in read(p['indices'])]
    tris=[inds[i:i+3] for i in range(0,len(inds),3)]
    groups={name:tris}
    if name=='unified-cortex':
        parent=list(range(len(pos)))
        def root(a):
            while parent[a]!=a: parent[a]=parent[parent[a]];a=parent[a]
            return a
        for a,b,c in tris:
            parent[root(b)]=root(a);parent[root(c)]=root(a)
        components=defaultdict(list)
        for i in range(len(pos)): components[root(i)].append(i)
        sides={r:('left' if sum(pos[i][0] for i in vs)/len(vs)<0 else 'right') for r,vs in components.items()}
        print('Cortical components:',[(len(v),sides[r]) for r,v in components.items()])
        groups={side:[t for t in tris if sides[root(t[0])]==side] for side in ['left','right']}
    for group,faces in groups.items():
        used=sorted({i for t in faces for i in t}); remap={v:i for i,v in enumerate(used)}
        # Correct the source's reflected display axes: anatomical right is viewer-left in front view.
        vertices=[(-pos[i][0]*.02,pos[i][1]*.02,pos[i][2]*.02) for i in used]
        local_faces=[tuple(remap[i] for i in (a,c,b)) for a,b,c in faces]
        vertices=soften(vertices,local_faces,14 if name=='unified-cortex' else 4)
        normals=[[0.0,0.0,0.0] for _ in vertices]
        for a,b,c in local_faces:
            ab=[vertices[b][k]-vertices[a][k] for k in range(3)]
            ac=[vertices[c][k]-vertices[a][k] for k in range(3)]
            cross=(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])
            for i in (a,b,c):
                for k in range(3): normals[i][k]+=cross[k]
        normals=[tuple(v/(sum(n*n for n in normal)**.5 or 1) for v in normal) for normal in normals]
        attrs={'POSITION':add(vertices,'VEC3'),'NORMAL':add(normals,'VEC3')}
        indices=add([(i,) for face in local_faces for i in face],'SCALAR',5125)
        mi=len(out['meshes']);out['meshes'].append({'name':group,'primitives':[{'attributes':attrs,'indices':indices}]})
        out['scenes'][0]['nodes'].append(len(out['nodes']))
        out['nodes'].append({'name':group,'mesh':mi})
        print(group,len(faces),'triangles')
while len(blob)%4:blob.append(0)
out['buffers']=[{'byteLength':len(blob)}]
j=json.dumps(out,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
result=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob
Path(sys.argv[2]).write_bytes(result)
print('Output bytes:',len(result))
