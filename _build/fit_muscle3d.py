#!/usr/bin/env python3
"""pleko Fit: makes fit/muscle3d.bin, the 3D body for the spinning muscle map.

Source: the two .glb files of the open project github.com/JohanBellander/BodyExplorer (public/anatomy.glb,
public/skeleton.glb), which are built from BodyParts3D (c) The Database Center for Life Science, CC BY-SA 2.1 Japan,
and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. The file made here is a changed copy (far fewer triangles, muscles
sorted into 14 groups) and stays under CC BY-SA 4.0: keep fit/muscle3d-LICENSE.txt next to it.

Needs: pip install trimesh fast-simplification numpy scipy
Run:   python3 _build/fit_muscle3d.py <anatomy.glb> <skeleton.glb> fit/muscle3d.bin
       python3 _build/fit_muscle3d.py <anatomy.glb> <skeleton.glb> fit/muscle3d-woman.bin woman

The woman: no complete open female muscle model exists (checked 26 Dec 2026), so hers is this same body
reshaped: narrower shoulders, chest and waist, wider hips, lighter arms, and a bob. A stand-in, not female anatomy.
"""
import re, struct, sys
import numpy as np, trimesh, fast_simplification

KEYS = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'obliques', 'upperback', 'lowerback',
        'glutes', 'quads', 'hamstrings', 'innerthighs', 'calves']
OTHER, BONE, HAIR = 14, 15, 16
HEAD = 215      # mm from the crown: parts wholly above this line are the head
SHEET = 80      # mm either side of the middle: the width of the abs
RULES = [
    ('chest', r'pectoralis major'),
    ('shoulders', r'deltoid'),
    ('triceps', r'triceps brachii|anconeus'),
    ('biceps', r'biceps brachii|brachialis|coracobrachialis'),
    ('forearms', r'brachioradialis|carpi|pronator|supinator|palmaris|flexor digitorum (superficialis|profundus)|extensor digitorum$|extensor digiti minimi|extensor indicis|extensor pollicis|abductor pollicis longus|flexor pollicis longus'),
    ('core', r'rectus abdominis'),
    ('obliques', r'external oblique|internal oblique'),
    ('upperback', r'trapezius|latissimus dorsi|rhomboid|teres|infraspinatus|supraspinatus'),
    ('lowerback', r'iliocostalis lumborum|longissimus thoracis|multifidus lumborum|quadratus lumborum|posterior layer of thoracolumbar fascia|spinalis'),
    ('glutes', r'gluteus'),
    ('quads', r'rectus femoris|vastus'),
    ('hamstrings', r'biceps femoris|semitendinosus|semimembranosus'),
    ('innerthighs', r'adductor (brevis|longus|magnus|minimus)|gracilis|pectineus'),
    ('calves', r'gastrocnemius|soleus|plantaris'),
]
# deep parts nobody sees from outside: left out to keep the file small
SKIP = r'arytenoid|cricothyroid|thyro|rectus$|superior oblique$|inferior oblique$|palpebrae|veli palatini|pterygoid|anal sphincter|coccygeus|puborectalis|levator ani|diaphragm|psoas|iliacus|transversus|innermost|internal intercostal|obturator|gemellus|piriformis|quadratus femoris|interosseous membrane|intertransvers|interspinal|rotatores|levatores|longus c|rectus capitis|geniohyoid|mylohyoid|subscapularis|multifidus (cervicis|thoracis)|semispinalis thoracis|anterior layer|middle layer'

def group(name):
    n = re.sub(r'\b(left|right)\b ?', '', name).strip()
    n = re.sub(r' \(\d\)$', '', n)
    if re.search(SKIP, n): return None
    for key, rx in RULES:
        if re.search(rx, n): return KEYS.index(key)
    return OTHER

def meshes(path):
    sc = trimesh.load(path, force='scene')
    for node in sc.graph.nodes_geometry:
        tf, gname = sc.graph[node]
        m = sc.geometry[gname].copy(); m.apply_transform(tf)
        m.merge_vertices(merge_tex=True, merge_norm=True)     # weld the seams first, or slimming and reshaping tear holes
        if m.volume < 0: m.invert()      # the mirrored (left) halves are stored inside out
        yield node, m

def slim(m, want):
    if len(m.faces) <= want: return m.vertices, m.faces
    v, f = fast_simplification.simplify(np.asarray(m.vertices, np.float32), np.asarray(m.faces, np.int32), target_count=int(want))
    return v, f

# the woman's shape: height (0 feet, 1 crown) against width and depth, 1 = the man
W_T = [0.00, 0.10, 0.20, 0.30, 0.42, 0.52, 0.63, 0.74, 0.82, 0.87, 0.91, 1.00]
W_X = [0.95, 0.92, 0.94, 0.96, 1.03, 1.07, 0.86, 0.88, 0.86, 0.84, 0.94, 0.94]
W_Y = [0.95, 0.92, 0.94, 0.96, 1.02, 1.05, 0.88, 0.90, 0.88, 0.86, 0.94, 0.94]

def reshape(m, z0, tall, yc):
    """Bend one part towards the woman's shape. Arms move in with the shoulders and get lighter; the rest scales by height."""
    v = np.asarray(m.vertices).copy(); c = m.centroid; t = (v[:, 2] - z0) / tall
    arm = abs(c[0]) > 150 and 0.38 < (c[2] - z0) / tall < 0.84
    if arm:
        v[:, 0] -= np.sign(c[0]) * 26
        v -= m.vertex_normals * 2.6
    else:
        v[:, 0] *= np.interp(t, W_T, W_X)
        v[:, 1] = yc + (v[:, 1] - yc) * np.interp(t, W_T, W_Y)
        if (c[2] - z0) / tall > 0.62: v -= m.vertex_normals * 1.2
    m.vertices = v

def bob(hull):
    """A bob for the woman: the head shape a little bigger, open at the face."""
    h = hull.copy(); c = h.centroid; v = np.asarray(h.vertices) - c
    v[:, 0] *= 1.13; v[:, 1] *= 1.10; v[:, 2] *= 1.08; v[:, 1] += 6; h.vertices = v + c
    lo, hi = h.bounds; fc = h.triangles_center
    face = (fc[:, 1] < c[1] - 28) & (fc[:, 2] < hi[2] - (hi[2] - lo[2]) * 0.30)      # front, below the fringe
    h.update_faces(~face); h.remove_unreferenced_vertices()
    return h

def main(anat, skel, out, who='man', budget=64000, bones=10000):
    parts, head = [], []
    woman = who == 'woman'
    for path, total, fixed in ((anat, budget, None), (skel, bones, BONE)):
        ms = [(n, m, fixed if fixed is not None else group(n)) for n, m in meshes(path)]
        ms = [x for x in ms if x[2] is not None]
        top = max(m.bounds[1][2] for _, m, _ in ms)
        if woman:
            z0 = min(m.bounds[0][2] for _, m, _ in ms); yc = float(np.median(np.vstack([m.vertices for _, m, _ in ms])[:, 1]))
            for _, m, _ in ms: reshape(m, z0, top - z0, yc)
        # the head: a skull with face muscles looks eerie at this size, so it becomes one smooth shape (see below)
        for x in ms:
            if x[1].bounds[0][2] > top - HEAD: head.append(np.asarray(x[1].vertices))
        ms = [x for x in ms if x[1].bounds[0][2] <= top - HEAD]
        weight = lambda m, g: m.area * (0.45 if g == OTHER else 1.0 if g == BONE else 1.6)
        area = sum(weight(m, g) for _, m, g in ms)
        for n, m, g in ms:
            if g == KEYS.index('obliques'):
                # the flat tendon sheet of the side muscles lies over the abs: cut it open so the abs show
                c = m.triangles_center; keep = ~((np.abs(c[:, 0]) < SHEET) & (c[:, 1] < m.centroid[1] + 40))
                m.update_faces(keep); m.remove_unreferenced_vertices()
            v, f = slim(m, max(24, total * weight(m, g) / area))
            parts.append((np.asarray(v, np.float64), np.asarray(f, np.int64), g))
    if head:
        hull = trimesh.convex.convex_hull(np.vstack(head))
        hull = hull.subdivide().subdivide()
        trimesh.smoothing.filter_taubin(hull, iterations=12)
        v, f = slim(hull, 1400)
        parts.append((np.asarray(v, np.float64), np.asarray(f, np.int64), BONE))
        if woman:
            hair = bob(hull); v, f = slim(hair, 1400)
            parts.append((np.asarray(v, np.float64), np.asarray(f, np.int64), HAIR))
    V, N, G, F, base = [], [], [], [], 0
    for v, f, g in parts:
        tm = trimesh.Trimesh(v, f, process=False)
        V.append(v); N.append(tm.vertex_normals); G.append(np.full(len(v), g, np.uint8)); F.append(f + base); base += len(v)
    V = np.vstack(V); N = np.vstack(N); G = np.concatenate(G); F = np.vstack(F).astype(np.uint32)
    lo, hi = V.min(0), V.max(0); scale = (hi - lo).max() / 65535.0
    q = np.round((V - lo) / scale).astype(np.uint16)
    n8 = np.clip(np.round(N * 127), -127, 127).astype(np.int8)
    rec = np.zeros(len(V), dtype=[('p', '<u2', 3), ('n', 'i1', 3), ('g', 'u1')])
    rec['p'] = q; rec['n'] = n8; rec['g'] = G
    with open(out, 'wb') as fh:
        fh.write(struct.pack('<4sII4f', b'PKM1', len(V), F.size, lo[0], lo[1], lo[2], scale))
        fh.write(rec.tobytes()); fh.write(F.tobytes())
    print(len(V), 'points', len(F), 'triangles', 'groups', np.bincount(G, minlength=17).tolist())

if __name__ == '__main__':
    main(*sys.argv[1:5])
