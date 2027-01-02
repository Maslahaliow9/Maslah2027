"""Builds public/bodies.js from the MakeHuman community's free (CC0) human model.
Run: python3 tools/bodies.py <path to mpfb2/src/mpfb/data> public/bodies.js"""
import sys, json, gzip, base64, heapq
import numpy as np
D, OUT = sys.argv[1], sys.argv[2]
V, groups, cur = [], {}, None
for line in open(D + '/3dobjs/base.obj'):
    if line.startswith('v '): V.append([float(a) for a in line.split()[1:4]])
    elif line.startswith('g '): cur = line.split()[1]
    elif line.startswith('f '): groups.setdefault(cur, []).append([int(a.split('/')[0]) - 1 for a in line.split()[1:]])
V = np.array(V)
def morph(names):
    P = V.copy()
    for n in names:
        for line in gzip.open(f'{D}/targets/macrodetails/{n}.target.gz', 'rt'):
            p = line.split()
            if len(p) == 4 and p[0].isdigit(): P[int(p[0])] += [float(a) for a in p[1:]]
    return P
VARIANTS = {  # name: targets, height in metres
    'man': (['african-male-young', 'universal-male-young-averagemuscle-averageweight'], 1.76),
    'elder': (['african-male-old', 'universal-male-old-averagemuscle-averageweight'], 1.70),
    'big': (['caucasian-male-young', 'universal-male-young-averagemuscle-maxweight'], 1.79),
    'asian': (['asian-male-young', 'universal-male-young-averagemuscle-averageweight'], 1.72),
    'woman': (['african-female-young', 'universal-female-young-averagemuscle-averageweight'], 1.65),
    'lady': (['caucasian-female-young', 'universal-female-young-averagemuscle-averageweight'], 1.64),
}
JOINT = lambda P, n: P[sorted({i for f in groups[n] for i in f})].mean(0)
W = json.load(open(D + '/rigs/standard/weights.game_engine.json'))['weights']
BONES = ['pelvis', 'chest', 'head', 'thighL', 'kneeL', 'armL', 'elbowL', 'thighR', 'kneeR', 'armR', 'elbowR']
def bone_of(n):
    side = 'L' if n.endswith('_r') else 'R'  # the game's "L" is the side with negative x
    if n in ('Root', 'pelvis'): return 'pelvis'
    if n.startswith(('spine', 'clavicle')): return 'chest'
    if n in ('head', 'neck_01'): return 'head'
    if n.startswith('thigh'): return 'thigh' + side
    if n.startswith(('calf', 'foot', 'ball')): return 'knee' + side
    if n.startswith('upperarm'): return 'arm' + side
    return 'elbow' + side
weights = np.zeros((len(V), len(BONES)))
for name, pairs in W.items():
    for i, w in pairs: weights[i, BONES.index(bone_of(name))] += w
weights /= np.maximum(weights.sum(1, keepdims=True), 1e-9)
def align(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)
def posed(name):
    targets, height = VARIANTS[name]; P = morph(targets)
    body = sorted({i for f in groups['body'] for i in f})
    lo, hi = P[body, 1].min(), P[body, 1].max(); k = height / (hi - lo)
    P = (P - [0, lo, 0]) * k
    J = {}
    for s, t in (('L', 'r'), ('R', 'l')):
        for key, cube in (('thigh', 'upper-leg'), ('knee', 'knee'), ('arm', 'shoulder'), ('elbow', 'elbow'), ('hand', 'hand')): J[key + s] = JOINT(P, f'joint-{t}-{cube}')
    J['pelvis'] = JOINT(P, 'joint-pelvis'); J['chest'] = JOINT(P, 'joint-spine-3')
    eyes = [JOINT(P, 'helper-l-eye'), JOINT(P, 'helper-r-eye')]
    J['head'] = np.array([0, (eyes[0][1] + eyes[1][1]) / 2 - .012, JOINT(P, 'joint-head')[2] + .015])
    # let the arms hang down, so the game's walking and punching turn them from rest
    for s, sign in (('L', -1), ('R', 1)):
        down = np.array([sign * .11, -1, 0.0])
        for joint, child, moved in (('arm', 'elbow', ('arm', 'elbow')), ('elbow', 'hand', ('elbow',))):
            R = align(J[child + s] - J[joint + s], down); o = J[joint + s]
            w = sum(weights[:, BONES.index(m + s)] for m in moved)[:, None]
            P = P + w * (((P - o) @ R.T + o) - P)
            for c in ('elbow', 'hand') if joint == 'arm' else ('hand',): J[c + s] = (J[c + s] - o) @ R.T + o
    return P, J, eyes
base, J0, eyes0 = posed('man')
tris = []
for f in groups['body']:
    tris += [(f[0], f[1], f[2])] + ([(f[0], f[2], f[3])] if len(f) == 4 else [])
used = sorted({i for t in tris for i in t})
def normals(P, T):
    n = np.zeros_like(P); T = np.array(T); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for c in range(3): np.add.at(n, T[:, c], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
# what each part of the body wears or is
SKIN, TOP, FORE, LEG, SHOE, HAIR, LIP, BROW, BEARD, SHIN = range(10)
ey = (eyes0[0][1] + eyes0[1][1]) / 2
def lines(J, eyes):  # heights where one thing stops and another starts
    e = (eyes[0][1] + eyes[1][1]) / 2
    return {'neck': e - .172, 'elbow': J['elbowL'][1] + .01, 'wrist': J['handL'][1] + .02, 'waist': J['pelvis'][1] + .09, 'ankle': J['kneeL'][1] * .17}
Y = lines(J0, eyes0)
headz = J0['head'][2]
label = {}
for i in used:
    x, y, z = base[i]; b = BONES[int(weights[i].argmax())]
    l = SKIN
    if b in ('head', 'chest') and y > Y['neck'] - (.012 if z > headz and abs(x) < .05 else 0):
        front = z > headz + .03
        if y > ey + .058 or (z < headz + .022 and y > ey - .02 and abs(x) > .052) or (z < headz - .012 and y > ey - .06): l = HAIR
        elif front and ey - .083 < y < ey - .062 and abs(x) < .027: l = LIP
        elif front and ey + .017 < y < ey + .031 and .012 < abs(x) < .055: l = BROW
        elif front and ey - .14 < y < ey - .045: l = BEARD
    elif b in ('head', 'chest'): l = TOP
    elif b.startswith(('arm', 'elbow')): l = TOP if y > Y['elbow'] else SKIN if y < Y['wrist'] else FORE
    elif b == 'pelvis' and y > Y['waist']: l = TOP
    elif b == 'pelvis' or b.startswith('thigh'): l = LEG
    else: l = SHOE if y < Y['ankle'] else SHIN
    label[i] = l
# ---- simplify: fold one end of an edge onto the other, cheapest first, keeping the shape and the face
N0 = normals(base, tris)
Q = {i: np.zeros((4, 4)) for i in used}; around = {i: set() for i in used}; faces = [list(t) for t in tris]
for fi, (a, b, c) in enumerate(faces):
    n = np.cross(base[b] - base[a], base[c] - base[a]); area = np.linalg.norm(n)
    if area:
        n = n / area; p = np.append(n, -n @ base[a]); q = np.outer(p, p) * area
        for i in (a, b, c): Q[i] += q
    for i in (a, b, c): around[i].add(fi)
def importance(i):
    b = BONES[int(weights[i].argmax())]; x, y, z = base[i]
    if b == 'head': return 30 if z > headz + .02 and abs(x) < .075 and ey - .11 < y < ey + .04 else 4
    if b.startswith('elbow') and label[i] == SKIN: return 1.5
    return 1
imp = {i: importance(i) for i in used}
alive = set(used); stamp = {i: 0 for i in used}
def cost(a, b):  # a moves onto b
    p = np.append(base[b], 1); c = float(p @ (Q[a] + Q[b]) @ p) + 2e-9 * np.sum((base[a] - base[b]) ** 2) / 1e-4
    if label[a] != label[b]: c += 4e-5
    return c * imp[a]
heap = []
def push(a):
    nb = {i for f in around[a] for i in faces[f]} - {a}
    for b in nb: heapq.heappush(heap, (cost(a, b), a, b, stamp[a], stamp[b]))
for i in used: push(i)
TARGET = 2300
while len(alive) > TARGET and heap:
    c, a, b, sa, sb = heapq.heappop(heap)
    if a not in alive or b not in alive or stamp[a] != sa or stamp[b] != sb: continue
    shared = around[a] & around[b]
    if not shared: continue
    na = {i for f in around[a] for i in faces[f]} - {a}; nb = {i for f in around[b] for i in faces[f]} - {b}
    if len(na & nb) > 2: continue
    flip = False
    for f in around[a] - shared:
        t = faces[f]; u = [b if i == a else i for i in t]
        n1 = np.cross(base[t[1]] - base[t[0]], base[t[2]] - base[t[0]]); n2 = np.cross(base[u[1]] - base[u[0]], base[u[2]] - base[u[0]])
        if n1 @ n2 <= .2 * np.linalg.norm(n1) * np.linalg.norm(n2): flip = True; break
    if flip: continue
    for f in shared:
        for i in faces[f]: around[i].discard(f)
        faces[f] = None
    for f in list(around[a]):
        faces[f] = [b if i == a else i for i in faces[f]]; around[b].add(f)
    Q[b] = Q[b] + Q[a]; alive.discard(a); around[a] = set(); stamp[b] += 1
    push(b)
    for i in {i for f in around[b] for i in faces[f]} - {b}:
        heapq.heappush(heap, (cost(i, b), i, b, stamp[i], stamp[b]))
faces = [f for f in faces if f]
# eyeballs stay whole
eye_faces = []
for g in ('helper-l-eye', 'helper-r-eye'):
    for f in groups[g]: eye_faces += [(f[0], f[1], f[2])] + ([(f[0], f[2], f[3])] if len(f) == 4 else [])
EYE, IRIS = 10, 11
def face_label(f):
    ls = [label[i] for i in f]
    return max(set(ls), key=lambda l: (ls.count(l), l in (LIP, BROW)))
pairs, index, out = [], {}, []
def vid(i, l):
    if (i, l) not in index: index[(i, l)] = len(pairs); pairs.append((i, l))
    return index[(i, l)]
for f in faces: l = face_label(f); out += [vid(i, l) for i in f]
for f in eye_faces:
    c = base[list(f)].mean(0); e = eyes0[0] if abs(c[0] - eyes0[0][0]) < abs(c[0] - eyes0[1][0]) else eyes0[1]
    d = (c - e) / np.linalg.norm(c - e); l = IRIS if d[2] > .9 else EYE
    for i in f: label[i] = l; weights[i] = 0; weights[i, BONES.index('head')] = 1
    out += [vid(i, l) for i in f]
src = np.array([p[0] for p in pairs])
top = np.argsort(-weights[src], axis=1)[:, :4]
sw = np.take_along_axis(weights[src], top, 1); sw = np.round(sw / sw.sum(1, keepdims=True) * 255).astype(np.uint8)
sw[:, 0] += (255 - sw.sum(1, dtype=int)).astype(np.uint8)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
result = {'bones': BONES, 'index': b64(np.array(out, dtype='<u2')), 'label': b64(np.array([p[1] for p in pairs], dtype=np.uint8)), 'skin': b64(top.astype(np.uint8)), 'weight': b64(sw), 'people': {}}
PUFF = {TOP: .007, FORE: .005, LEG: .008, SHIN: .007, SHOE: .016, HAIR: .012}
for name in VARIANTS:
    P, J, eyes = posed(name)
    # clothes hang smoother than skin
    near = {}
    for t in tris:
        for i in t: near.setdefault(i, set()).update(t)
    soft = [i for i in used if label[i] in (TOP, LEG, SHIN, FORE)]
    for _ in range(6): P[soft] = [P[list(near[i])].mean(0) * .7 + P[i] * .3 for i in soft]
    N = normals(P, tris)
    pos = np.array([P[i] + N[i] * PUFF.get(l, 0) for i, l in pairs])
    # pull the shared points of two areas onto one level line
    has = {}
    for i, l in pairs: has.setdefault(i, set()).add(l)
    y = lines(J, eyes)
    for n, (i, l) in enumerate(pairs):
        ls = has[i]
        for one, two, key in ((TOP, SKIN, 'neck'), (TOP, FORE, 'elbow'), (TOP, SKIN, 'elbow'), (FORE, SKIN, 'wrist'), (TOP, LEG, 'waist'), (SHIN, SHOE, 'ankle')):
            if one in ls and two in ls and abs(pos[n, 1] - y[key]) < (.14 if key == 'waist' else .07): pos[n, 1] = y[key]; break
    result['people'][name] = {'pos': b64(np.round(pos * 10000).astype('<i2')), 'joints': {b: [round(float(v), 4) for v in J[b]] for b in BONES},
        'eyes': [[round(float(v), 4) for v in e] for e in eyes]}
open(OUT, 'w').write('// People made from the MakeHuman community model, released as CC0 (public domain). Built by tools/bodies.py.\nconst BODIES = ' + json.dumps(result, separators=(',', ':')) + ';\n')
print('vertices', len(pairs), 'triangles', len(out) // 3)
