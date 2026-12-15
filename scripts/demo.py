"""Generate fictional source documents and their linked data for the Solgläntan demo."""
from pathlib import Path
import json
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from docx import Document
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

root = Path(__file__).resolve().parents[1]
if (root / 'dist').is_dir():
    root = root / 'dist'
folder = root / 'data/demo'
folder.mkdir(exist_ok=True)
rooms = [
 ('bedroom','1.01','Sovrum','Boenderum',21.5,'Tilluft och frånluft','Radiator','Brandinformation'),
 ('living','1.02','Vardagsrum','Gemensam vistelse',38.2,'Tilluft och frånluft','Radiatorer','Ytskikt'),
 ('staff','1.03','Personalrum','Personalutrymme',16.8,'Frånluft','Radiator','Elinstallationer')
]
docs = [
 ('plan','Planritning.pdf','PDF','Arkitektur','Planritning med rumsindelning','2015-03-12','B','Plan 1'),
 ('vent','Ventilation.dxf','CAD','Ventilation','Ventilationsprincip i sovrum 1.01','2014-11-18','A','Principritning'),
 ('maintenance','Underhåll.docx','Word','Bygg','Underhåll av vardagsrum 1.02','2019-05-06','1','Drift och underhåll'),
 ('register','Rumsförteckning.xlsx','Excel','Förvaltning','Rumsfunktion, area och installationer','2020-02-20','1','Rumsregister')
]
upper=[
 ('suite','2.01','Boenderum','Boende',24.0,'Tilluft och frånluft','Radiator','Ytskikt'),
 ('lounge','2.02','Allrum','Gemensam vistelse',34.5,'Tilluft och frånluft','Radiatorer','Belysning'),
 ('meeting','2.03','Mötesrum','Möte',18.0,'Tilluft och frånluft','Radiator','Ljudklass')
]
def plan(level,layout,filename):
 c=Canvas(str(folder/filename),pagesize=(840,540),invariant=True)
 c.setTitle('Solgläntan | Fiktiv planritning')
 def label(x,y,t,size=13,font='Helvetica',col='#163c3b'):
  c.setFillColor(HexColor(col));c.setFont(font,size);c.drawString(x,y,t)
 label(40,485,'FIMA    /    SOLGLÄNTANS ÄLDREBOENDE',12,'Helvetica-Bold','#087968')
 label(40,444,f'Plan {level}   /   Rumsindelning',26,'Helvetica-Bold')
 label(620,487,'FIKTIV EXEMPELRITNING',12,'Helvetica-Bold')
 c.setStrokeColor(HexColor('#24433f'));c.setLineWidth(4)
 x=40
 for i,r in enumerate(layout):
  w=r[4]/76.5*760
  c.setFillColor(HexColor(['#dbefe7','#f2f5ee','#e5eff3'][i]));c.rect(x,175,w,210,fill=1)
  label(x+20,295,r[1],14);label(x+20,268,r[2],18,'Helvetica-Bold');label(x+20,244,str(r[4]).replace('.',',')+' m²')
  c.setFillColor(HexColor('#ffffff'));c.rect(x+15,171,45,8,stroke=0,fill=1)
  c.setLineWidth(1);c.line(x+15,175,x+15,220);c.arc(x-30,130,x+60,220,0,90);c.setLineWidth(4)
  x+=w
 c.lines([(40,175,40,107),(40,107,800,107),(800,107,800,175)])
 label(376,135,'Korridor',12)
 label(40,60,'Schematisk plan. Ej skalenlig.',13)
 label(40,39,'Rummen tillhör en fiktiv byggnad.',12)
 label(583,57,f'A-DEMO-0{level}    /    REV B',15,'Helvetica-Bold')
 label(583,37,'2015-03-12    /    Arkitektur',12)
 c.save()
plan(1,rooms,docs[0][1])
plan(2,upper,'Planritning-02.pdf')
book=Workbook();ws=book.active;ws.title='Plan 1'
ws.append(['Solgläntans äldreboende   /   Fiktiva exempeldata   /   2020-02-20   /   Rev 1']);ws.merge_cells('A1:F1')
ws.append(['Rum','Namn','Funktion','Area (m²)','Ventilation','Uppvärmning'])
for r in rooms:ws.append(r[1:7])
for key,width in zip('ABCDEF',[14,22,28,15,32,20]):ws.column_dimensions[key].width=width
for row in ws:
 ws.row_dimensions[row[0].row].height=24
 for cell in row:
  i=cell.row
  cell.fill=PatternFill('solid',fgColor='15554E' if i<=2 else ('EBF4F1' if i%2 else 'FFFFFF'))
  cell.font=Font(name='Calibri',size=12,color='FFFFFF' if i<=2 else '163C3B',bold=i<=2)
ws.freeze_panes='B3'
ws2=book.copy_worksheet(ws)
ws2.title='Plan 2'
ws2.freeze_panes='B3'
for j,r in enumerate(upper,3):
 for col,value in enumerate(r[1:7],1):
  ws2.cell(j,col).value=value
book.save(folder/docs[3][1])
word=Document();word.add_heading('Solgläntans äldreboende',0)
word.add_paragraph('Fiktivt exempel   /   2019-05-06   /   Rev 1')
word.add_heading('Underhåll av vardagsrum 1.02',1)
word.add_paragraph('Rummet används för gemensam vistelse. Vid den årliga genomgången dokumenterar förvaltaren slitage på golv och väggar samt behov av åtgärder.')
word.add_paragraph('Rummet har radiatorer samt tilluft och frånluft. Material för golv och väggar framgår inte av denna handling.')
word.save(folder/docs[2][1])
items=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','0','ENDSEC','0','SECTION','2','ENTITIES']
def line(a,b,x,y):
 items.extend(['0','LINE','8','0','10',a,'20',b,'30',0,'11',x,'21',y,'31',0])
for x,y,X,Y in [(0,0,4300,0),(4300,0,4300,5000),(4300,5000,0,5000),(0,5000,0,0),(1100,5000,1100,3700),(3300,0,3300,1100)]:line(x,y,X,Y)
for x,y,t in [(200,5400,'FIMA / SOLGLANTAN / FIKTIV PRINCIP / REV A / 2014-11-18'),(300,2300,'1.01 SOVRUM'),(640,3400,'TILLUFT'),(2700,1300,'FRANLUFT')]:
 items.extend(['0','TEXT','8','0','10',x,'20',y,'30',0,'40',140,'1',t])
(folder/docs[1][1]).write_text('\n'.join(map(str,items))+'\n0\nENDSEC\n0\nEOF\n')
# JSON-LD uses explicit resource IDs. The municipal map and imported Kolla drawings are separate.
context={'@vocab':'https://example.org/fima/terms/','demo':'https://example.org/fima/demo/',
 'bot':'https://w3id.org/bot#','dc':'http://purl.org/dc/terms/','foaf':'http://xmlns.com/foaf/0.1/',
 'name':'dc:title','date':'dc:issued','number':'dc:identifier','format':'dc:format','description':'dc:description',
 'source':{'@id':'dc:source','@type':'@id'},'spaces':{'@id':'bot:hasSpace','@type':'@id'},
 'floor':{'@id':'bot:hasStorey','@type':'@id'}}
nodes=[{'@id':'demo:building','@type':'bot:Building','name':'Solgläntans äldreboende','floor':['demo:floor1','demo:floor2']},
       {'@id':'demo:floor1','@type':'bot:Storey','name':'Plan 1','spaces':['demo:'+r[0] for r in rooms]}]
for i,(key,num,name,role,area,vent,heat,gap) in enumerate(rooms):
 nodes.append({'@id':'demo:'+key,'@type':'bot:Space','number':num,'name':name,'function':role,'areaM2':area,
  'ventilation':vent,'heating':heat,'missing':gap,'source':['demo:plan','demo:register']+[['demo:vent'],['demo:maintenance'],[]][i]})
nodes.append({'@id':'demo:floor2','@type':'bot:Storey','name':'Plan 2','spaces':['demo:'+r[0] for r in upper]})
for i,(key,num,name,role,area,vent,heat,gap) in enumerate(upper):
 nodes.append({'@id':'demo:'+key,'@type':'bot:Space','number':num,'name':name,'function':role,'areaM2':area,
  'ventilation':vent,'heating':heat,'missing':gap,'source':['demo:plan2','demo:register']})
docs.append(('plan2','Planritning-02.pdf','PDF','Arkitektur','Plan 2 · Rumsindelning','2015-03-12','B','Plan 2'))
for key,name,fmt,discipline,desc,date,rev,source in docs:
 nodes.append({'@id':'demo:'+key,'@type':'foaf:Document','name':name,'format':fmt,'discipline':discipline,
               'description':desc,'date':date,'revision':rev,'category':source,'file':'./data/demo/'+name})
for node in nodes:
 if node['@type']=='foaf:Document':
  node['project']='Solgläntan (demo)'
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
nodes.append({'@id': 'https://example.org/fima/hus-h/ifc', '@type': 'foaf:Document', 'project': 'Hus H', 'name': 'Hus_H_Spatial_Draft.ifc', 'format': 'IFC', 'discipline': 'BIM', 'description': 'Plan 1 · 15 rum och 3 lägenheter', 'date': '2026-11-23', 'category': 'Rumsmodell · Utkast', 'file': './data/ifc/Hus_H_Spatial_Draft.ifc'})
from lerhagen import add_drawings
add_drawings(nodes,context)
for node in nodes:
 for ref in node.get('source',[]):assert any(n['@id']==ref and n.get('file') for n in nodes)
 if 'file' in node:assert (root/node['file']).is_file()
(folder/'rooms.jsonld').write_text(json.dumps({'@context':context,'@graph':nodes},indent=2,ensure_ascii=False)+'\n')
