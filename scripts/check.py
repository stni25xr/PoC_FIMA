"""Integrity checks for the static map and room demo. Standard library only."""
import json
from pathlib import Path
from zipfile import ZipFile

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
floors=[nodes[k] for k in nodes['demo:building']['floor']]
rooms=[nodes[k] for floor in floors for k in floor['spaces']]
assert [r['number'] for r in rooms]==['1.01','1.02','1.03','2.01','2.02','2.03']
assert [len(r['source']) for r in rooms]==[3,3,2,2,2,2]
files=set()
for room in rooms:
    assert room['@type']=='bot:Space' and room['areaM2']>0
    assert {'demo:register','demo:plan' if room['number'].startswith('1.') else 'demo:plan2'}<=set(room['source'])
    for ref in room['source']:
        doc=nodes[ref]
        assert doc['@type']=='foaf:Document'
        path=(root/doc['file']).resolve()
        assert path.parent==root/'data/demo' and path.name==doc['name']
        assert path.stat().st_size>100
        files.add(path)
assert len(files)==5
for file in files:
    if file.suffix in ('.xlsx','.docx'):
        with ZipFile(file) as z:
            assert not z.testzip()
            assert ('xl/workbook.xml' if file.suffix=='.xlsx' else 'word/document.xml') in z.namelist()
    if file.suffix=='.dxf':
        assert file.read_text().strip().endswith('EOF')
originals=list((root/'data/ritningar').glob('*.pdf'))
assert len(originals)==3
from hashlib import sha256
jpet=root/nodes['https://example.org/fima/jpet/7.1']['file']
assert sha256(jpet.read_bytes()).hexdigest()=='d7ad0f6137eea5d461404d610ef9b8c53f575cb1750ed8d6f8fe6aee8340c637'
assert (root/'data/demo/Planritning-02.pdf').read_bytes().startswith(b'%PDF')
for file in [*originals,root/'data/demo/Planritning.pdf']:
    assert file.read_bytes().startswith(b'%PDF')
print(f'{len(shapes)} buildings, {len(rooms)} rooms, {sum(len(r["source"]) for r in rooms)} room links, {len(files)} sample files, {len(originals)} separate PDFs verified')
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
