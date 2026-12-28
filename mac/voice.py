# Makes the voice small: voice.py <downloaded folder> <where it goes>. Needs the onnx and numpy packages.
# Weights are kept at half size (16 bit) and widened again when loaded, one voice is kept out of 54, and English out of about 100 languages.
import glob, os, shutil, sys
import numpy as np, onnx
from onnx import helper, numpy_helper, TensorProto

src, out = sys.argv[1:3]
m = onnx.load(src + '/model.onnx')
g, new, casts = m.graph, [], []
for t in g.initializer:
    a = numpy_helper.to_array(t) if t.data_type == TensorProto.FLOAT else None
    if a is None or a.size < 512 or np.abs(a).max() > 60000:
        new.append(t); continue
    new.append(numpy_helper.from_array(a.astype(np.float16), t.name + '_half'))
    casts.append(helper.make_node('Cast', [t.name + '_half'], [t.name], to=TensorProto.FLOAT))
nodes = casts + list(g.node)
del g.initializer[:], g.node[:]
g.initializer.extend(new); g.node.extend(nodes)
for p in m.metadata_props:
    if p.key == 'n_speakers': p.value = '1'
onnx.save(m, out + '/model.onnx')

# a British man (George, 26) softened with a little of a British woman (Emma, 21)
v = np.fromfile(src + '/voices.bin', '<f4').reshape(-1, 510 * 256)
(.85 * v[26] + .15 * v[21]).astype('<f4').tofile(out + '/voices.bin')

for f in ('tokens.txt', 'lexicon-gb-en.txt'): shutil.copy(f'{src}/{f}', out)
e = out + '/espeak-ng-data'
os.makedirs(e + '/lang/gmw', exist_ok=True)
for f in ('en_dict', 'intonations', 'phondata', 'phonindex', 'phontab'): shutil.copy(f'{src}/espeak-ng-data/{f}', e)
for f in glob.glob(src + '/espeak-ng-data/lang/gmw/en*'): shutil.copy(f, e + '/lang/gmw')
