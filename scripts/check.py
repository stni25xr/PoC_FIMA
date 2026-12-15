"""Integrity checks for the static map and room demo. Standard library only."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
if (root / 'dist').is_dir():
    root = root / 'dist'
def load(path):
    return json.loads((root / path).read_text(encoding="utf-8"))

shapes=load('data/Main_byggnad.geojson')['features']
assert all(x['geometry']['type']=='Polygon' for x in shapes)
by_id={x['properties']['OBJECTID']:x['properties'] for x in shapes}
assert len(by_id)==len(shapes)
assert by_id[173]['byggnadsnamn1']=='Öxnebacka äldreboende'
graph=load('data/demo/rooms.jsonld')['@graph']
nodes={n['@id']:n for n in graph}
assert len(nodes)==len(graph)
assert all(n['@type']=='foaf:Document' and (root/n['file']).is_file() for n in graph)
hus=load('data/hus-h/graph.jsonld')['@graph']
assert [n['name'] for n in hus if n['@type']=='bot:Building']==['Hus H']
originals=list((root/'data/ritningar').glob('*.pdf'))
assert len(originals)==3
from hashlib import sha256
jpet=root/nodes['https://example.org/fima/jpet/7.1']['file']
assert sha256(jpet.read_bytes()).hexdigest()=='d7ad0f6137eea5d461404d610ef9b8c53f575cb1750ed8d6f8fe6aee8340c637'
for file in originals:
    assert file.read_bytes().startswith(b'%PDF')
refs=nodes['https://example.org/fima/hus-h/ifc']['references']
assert len(set(refs))==13
for ref in refs:
    doc=nodes[ref]
    pdf=root/doc['file']
    assert pdf.name==doc['name'] and pdf.read_bytes().startswith(b'%PDF')
    assert sha256(pdf.read_bytes()).hexdigest()==doc['sha256']
    preview=(root/doc['preview']).read_bytes()
    assert preview.startswith(b'\x89PNG') and int.from_bytes(preview[16:20],'big')>int.from_bytes(preview[20:24],'big')
print('13 Lerhagen reference PDFs and upright previews verified')
