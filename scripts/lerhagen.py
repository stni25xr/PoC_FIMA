"""Rebuild upright preview sheets and title block metadata from the 13 original PDFs."""
from pathlib import Path
from hashlib import sha256
import json

root = Path(__file__).resolve().parents[1]
if (root/'dist').is_dir(): root=root/'dist'
folder=root/'data/lerhagen'
# Filename stem, title block number, content, classification, drawing scope.
sheets=[
 ('A303-06','A303:06','Hus H · Planer, fasader och sektion','Översikt','Hus H'),
 ('A306-13','A306:13','Hus H · Plan 1 och 2','Planritning','Hus H'),
 ('A355-11','A 355:11','Utvändiga fönster och fönsterdörrar','Uppställning','Projekt'),
 ('A355-31','A 355:31','Utvändiga och invändiga dörrar','Uppställning','Projekt'),
 ('A377-01','A 377:01','Skåp och vitvaror','Uppställning','Projekt'),
 ('K30-00-000','','Allmänna föreskrifter','Föreskrifter','Projekt'),
 ('K33-01-003','','Bjälklag över plan 1 · Hus H','Bjälklagsplan','Hus H'),
 ('K33-01-013','','Tak över plan 2 · Hus H','Takplan','Hus H'),
 ('K33-04-004','','Detaljer hus F–H · Trappa T1','Detaljritning','Hus F–H'),
 ('K33-04-007','','Huvudsektion hus H','Sektion','Hus H'),
 ('K33-04-008','','Detaljer hus H','Detaljritning','Hus H'),
 ('K33-04-009G','K33-04-009','Pelarelevationer','Elevation','Projekt'),
 ('K33-04-031','','Takstolar typ 4–5','Takstolar','Projekt')
]
def drawings():
 for stem,number,title,kind,scope in sheets:
  a=stem.startswith('A')
  scale='1:100' if stem=='A303-06' else '1:50'
  doc={'@id':'https://example.org/fima/lerhagen/'+stem,'@type':'foaf:Document',
   'name':stem+'.pdf','number':number or stem,'format':'PDF','category':'Relationshandling',
   'project':'Hus H','projectTitle':'Lerhagen II','propertyName':'Del av Kortebo 3:1, Kv. Taffeln',
   'discipline':'Arkitektur' if a else 'Konstruktion','description':title,'drawingType':kind,'scope':scope,
   'date':'2006-04-18' if a else '2006-04-04','scaleA1':scale,'scaleA3':'1:200' if scale=='1:100' else '1:100',
   'authorOrg':'Atrio Arkitekter Jönköping AB' if a else 'Byggkonstruktioner AB',
   'jobNumber':'20032170' if a else '04-172','file':'./data/lerhagen/'+stem+'.pdf',
   'preview':'./data/lerhagen/'+stem+'.png','sha256':sha256((folder/(stem+'.pdf')).read_bytes()).hexdigest()}
  if stem in ['A303-06','A306-13']:doc['floorPlans']=['Plan 1','Plan 2']
  yield doc
def add_drawings(nodes,context):
 context['references']={'@id':'dc:references','@type':'@id'}
 docs=list(drawings())
 nodes[:]=[d for d in nodes if d['@id'] not in {doc['@id'] for doc in docs}]
 model=next(d for d in nodes if d['@id']=='https://example.org/fima/hus-h/ifc')
 model['references']=[d['@id'] for d in docs]
 nodes.extend(docs)

if __name__=='__main__':
 import fitz
 from PIL import Image
 for doc in drawings():
  with fitz.open(root/doc['file']) as pdf:
   assert len(pdf)==1
   page=pdf[0]; scale=5000/max(page.rect.width,page.rect.height)
   mat=fitz.Matrix(scale,scale)
   if page.rect.height>page.rect.width:mat.prerotate(-90)
   pix=page.get_pixmap(matrix=mat,colorspace=fitz.csGRAY)
   image=Image.frombytes('L',(pix.width,pix.height),pix.samples)
   image.save(root/doc['preview'],compress_level=6)
 path=root/'data/demo/rooms.jsonld'
 graph=json.loads(path.read_text())
 add_drawings(graph['@graph'],graph['@context'])
 path.write_text(json.dumps(graph,ensure_ascii=False,indent=2)+'\n')
