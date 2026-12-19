"""Link supplied revision 00 PDFs to the two-storey IFC. Requires PyMuPDF and Node."""
import csv,json,subprocess
from pathlib import Path
import fitz,hashlib
root=Path(__file__).resolve().parents[1]
out=root/'data/hus-h'
out.mkdir(exist_ok=True)
m=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {parseHusH,ifcUrl,sides} from './ifc-data.js';
import fs from 'node:fs';
const m=parseHusH(fs.readFileSync(ifcUrl,'utf8'));
for(const o of m.spaces)o.sides=sides(o);
console.log(JSON.stringify(m));
"""],cwd=root))
original=json.loads((root/'data/demo/rooms.jsonld').read_text())
context=original['@context']
base='https://example.org/fima/hus-h/'
context['fima']=context['@vocab']
for k,p in dict(elements='bot:hasElement',zones='bot:containsZone',boundaries='fima:hasBoundary',sheets='fima:hasSheet',document='dc:isPartOf',describedBy='fima:describedBy').items():
 context[k]={'@id':p,'@type':'@id'}
nodes=[n for n in original['@graph'] if n.get('project')=='Hus H']
src=next(n for n in nodes if n['format']=='IFC')
def add(id,kind,**props):
 nodes.append({'@id':base+id,'@type':kind,**props})
 return base+id
docs=[
 ('A-H-001','Typrumsbeskrivning Bygg','Arkitektur','Typrumsbeskrivning'),
 ('E-H-001','Rambeskrivning El- och telesystem','El','El och tele'),
 ('VS-H-001','Rambeskrivning Rörsystem VS','VS','Rörsystem VS'),
 ('V-H-001','Rambeskrivning Luftbehandlingssystem','Ventilation','Luftbehandling'),
 ('A-H-002','Rambeskrivning Bygg','Bygg','Rambeskrivning Bygg')]
types={'Sovrum':'TR-01','Vardagsrum':'TR-02','Kök':'TR-03','Badrum':'TR-04','Hall':'TR-05','Klädkammare':'TR-06'}
# Labels represent examples from the applicable register row, not surveyed equipment.
items={
 'E-H-001':['Takuttag','Datauttag','Bänkuttag','Spegelbelysning','Takarmatur','Takarmatur'],
 'VS-H-001':['Radiator','Radiator','Diskho','Tvättställ',None,None],
 'V-H-001':['Tilluft','Tilluft','Spiskåpa','Frånluft','Överluft','Överluft']}
rooms=m['spaces']
def register(name):
 with (root/'data/ifc'/name).open(encoding='utf-8-sig') as file:
  rows=list(csv.DictReader(file,delimiter=';'))
  by_guid={row['IFCGUID']:row for row in rows}
  assert len(rows)==len(by_guid)
  return by_guid
rr=register('FIMAX_Rum.csv')
ss=register('FIMAX_Vaggytor.csv')
assert len(rr)==len(rooms)==34 and len(ss)==sum(len(r['sides']) for r in rooms)==258
for r in rooms:
 row=rr[r['guid']]
 assert (row['RoomID'],row['RoomName'],row['ApartmentID'],'Plan '+row['Plan'])==(r['code'],r['label'],r['apartment'],r['floor'])
 assert float(row['GeometryArea_m2'])==r['props']['GeometryArea_m2'] and int(row['Height_mm'])==round(r['height']*1000)
 assert (float(row['DeclaredArea_m2']) if row['DeclaredArea_m2'] else None)==r['props'].get('DeclaredArea_m2')
 for side in r['sides']:
  v=ss[side['guid']]
  assert (v['SurfaceID'],v['RoomGUID'],v['RoomID'],v['Plan'],v['Height_mm'])==(side['code'],r['guid'],r['code'],row['Plan'],row['Height_mm'])
  assert float(v['Length_mm'])/1000==side['length'] and float(v['Area_m2'])==side['area']
  assert (v['Type']=='Virtual')==side['virtual']
src['sha256']=hashlib.sha256((root/src['file']).read_bytes()).hexdigest()
links={r['code']:dict(sheets=[],elements=[],boundaries=[]) for r in rooms}
def field(k,v):return dict(label=k,value=v)
def section(page,t):
 rows=page.splitlines()
 pos=next(i for i,s in enumerate(rows) if s.startswith(t+' '))
 return rows[pos:]
for tag,title,discipline,short in docs:
 path=out/(tag+'.pdf')
 with fitz.open(path) as pdf:
  pages=[p.get_text() for p in pdf]
 assert all(tag in p and 'Rev 00' in p and 'FIKTIV DEMOHANDLING' in p for p in pages)
 house=tag=='A-H-002'
 doc=add('doc/'+tag,'foaf:Document',name=path.name,format='PDF',category='Fiktiv beskrivning',fictional=True,project='Hus H',discipline=discipline,description=title,shortTitle=short,number=tag,pages=len(pages),date='2026-12-15',revision='00',file='./data/hus-h/'+path.name,scope='Hela huset' if house else 'Typrum',sha256=hashlib.sha256(path.read_bytes()).hexdigest())
 if house:
  lines=pages[1].split('Sida 2')[-1].strip().splitlines()
  labels=lines[1:lines.index('Informationskoppling och verifiering')]
  body=lines[lines.index('Informationskoppling och verifiering')+1:];fields=[]
  for line in body:
   if line in labels:fields.append(field(line,''))
   else:fields[-1]['value']=(fields[-1]['value']+' '+line).strip()
  assert len(fields)==7
  common=add('sheet/'+tag,'fima:Sheet',document=doc,page=2,section='0–Y',fictional=True,fields=fields)
  continue
 for label,t in types.items():
  n=int(t[-1])-1
  number=3+n//2 if tag=='A-H-001' else 3
  rows=section(pages[number-1],t)
  assert ('Förråd' if label=='Klädkammare' else label) in rows[0]
  if tag=='A-H-001':
   assert rows[7]=='V – Vägg' and rows[11]=='Rumshöjd (mm)'
   fields=[field(key,rows[4+2*i]) for i,key in enumerate(['Golv','Sockel','Väggar','Tak','Rumshöjd (mm)','Anmärkning'])]
  else:fields=[field('Installation',rows[1])]
  sheet=add('sheet/'+tag+'/'+t,'fima:Sheet',document=doc,page=number,section=t,fictional=True,fields=fields)
  for r in [r for r in rooms if r['label']==label]:
   code=r['code'];links[code]['sheets'].append(sheet)
   if tag=='A-H-001':
    links[code]['heightInSpecMm']=int(rows[12]);links[code]['heightInModelMm']=round(1000*r['height'])
    for side in r['sides']:
     num=side['index']+1
     links[code]['boundaries'].append(add('side/'+side['guid'],'fima:RoomBoundary',number=str(num),name=side['code'],globalId=side['guid'],virtual=side['virtual'],lengthM=side['length'],heightMm=round(1000*r['height']),areaM2=side['area'],source=[src['@id']],describedBy=[] if side['virtual'] else [sheet]))
   elif items[tag][n]:
    if label=='Badrum' and tag=='VS-H-001':
     # A306-13 shows the basin nearest the entrance, then WC and shower.
     for index,(fixture,name) in enumerate([('basin','Tvättställ'),('wc','WC · Ifö Sign'),('shower','Duscharmatur')],1):
      ident=code+'-VS0'+str(index)
      resource=add('item/'+ident,'fima:Component',number=ident,name=name,fixture=fixture,
       discipline=discipline,fictional=True,describedBy=[sheet],description=rows[1])
      links[code]['elements'].append(resource)
     continue
    ident=code+'-'+tag.split('-')[0]+'01'
    name=items[tag][n]
    kind='fima:AirFlow' if name in ['Tilluft','Frånluft','Överluft','Överluft'] else 'fima:Component'
    resource=add('item/'+ident,kind,number=ident,name=name,discipline=discipline,fictional=True,describedBy=[sheet],description=rows[1])
    if kind=='fima:AirFlow':
     context['airFlow']={'@id':'fima:airFlow','@type':'@id'}
     links[code]['airFlow']=resource
    else:links[code]['elements'].append(resource)
ids={r['code']:add('room/'+r['guid'],'bot:Space',name=r['label'],number=r['code'],globalId=r['guid'],roomType=types[r['label']],provisionalType=r['label']=='Klädkammare',areaM2=r['props']['GeometryArea_m2'],source=[src['@id']],**links[r['code']]) for r in rooms}
floors=[]
for f in m['floors']:
 zones=[add('apt/'+a['code'],'bot:Zone',number=a['code'],name=a['label'],globalId=a['guid'],spaces=[ids[r['code']] for r in a['spaces']]) for a in f['zones']]
 floors.append(add('plan-'+f['floor'][-1],'bot:Storey',name=f['floor'],globalId=f['guid'],elevationM=f['elevation'],zones=zones,spaces=[ids[r['code']] for r in f['spaces']],references=[n['@id'] for n in nodes if f['floor'] in n.get('floorPlans',[])]))
add('building','bot:Building',name='Hus H',globalId=m['guid'],floor=floors,sheets=[common],source=[src['@id']])
(out/'graph.jsonld').write_text(json.dumps({'@context':context,'@graph':nodes},indent=2,ensure_ascii=False)+'\n')
print(len(nodes),'resources',len(rooms),'rooms')
