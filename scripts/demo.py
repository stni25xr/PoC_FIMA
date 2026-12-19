"""Rebuild the local document catalog."""
import json
from pathlib import Path
"""Rebuild the local document catalog."""
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
if (root / 'dist').is_dir():
    root = root / 'dist'
folder = root / 'data/demo'
folder.mkdir(exist_ok=True)
context={'@vocab':'https://example.org/fima/terms/','demo':'https://example.org/fima/demo/',
 'bot':'https://w3id.org/bot#','dc':'http://purl.org/dc/terms/','foaf':'http://xmlns.com/foaf/0.1/',
 'name':'dc:title','date':'dc:issued','number':'dc:identifier','format':'dc:format','description':'dc:description',
 'source':{'@id':'dc:source','@type':'@id'},'spaces':{'@id':'bot:hasSpace','@type':'@id'},
 'floor':{'@id':'bot:hasStorey','@type':'@id'}}
nodes=[]
for code,title in [('A-40-1-100','Plan 10 · Entréplan'),('A-40-1-110','Plan 11 · Normalplan'),('A-40-3-101','Fasad mot söder')]:
 file=code+'.pdf'
 nodes.append({'@id':'https://example.org/fima/kolla/'+code,'@type':'foaf:Document',
   'project':'Kolla Parkstad 3:71','name':file,'format':'PDF','discipline':'Arkitektur',
   'description':'Hus 1 · '+title,'date':'2021-01-25','category':'Relationshandling',
   'file':'./data/ritningar/'+file,'origin':'web-gis/data/'+file})
jpet='7_1_JPET_AF_20260113_CONSULTANT_BIM.pdf'
nodes.append({'@id':'https://example.org/fima/jpet/7.1','@type':'foaf:Document',
 'project':'JPET · TC26_00X','name':jpet,'format':'PDF','discipline':'BIM',
 'description':'Byggbeskrivning (exempel) · AF','date':'2026-01-13','category':'Administrativa föreskrifter · BIM-konsultation',
 'number':'7.1','originalTitle':'Förfrågningsunderlag – Administrativa föreskrifter, BIM konsultation',
 'projectTitle':'Transshipment Center – JPET logistic HOME','pages':15,'file':'./data/jpet/'+jpet})
nodes.append({'@id': 'https://example.org/fima/hus-h/ifc', '@type': 'foaf:Document', 'project': 'Hus H', 'name': 'FIMAX_Hus_H.ifc', 'format': 'IFC', 'discipline': 'BIM', 'description': 'Plan 1 och 2 · 34 rum och 6 lägenheter', 'date': '2026-12-14', 'category': 'Rumsmodell · IFC4', 'file': './data/ifc/FIMAX_Hus_H.ifc'})
from lerhagen import add_drawings
add_drawings(nodes,context)
for node in nodes:
 for ref in node.get('source',[]):assert any(n['@id']==ref and n.get('file') for n in nodes)
 if 'file' in node:assert (root/node['file']).is_file()
(folder/'rooms.jsonld').write_text(json.dumps({'@context':context,'@graph':nodes},indent=2,ensure_ascii=False)+'\n')
