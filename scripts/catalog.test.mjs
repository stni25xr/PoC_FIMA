import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHusH,ifcUrl} from '../ifc-data.js';
import {indexGraph} from '../linked.js';
import {catalog, queryCatalog} from '../catalog.js';
const nodes = JSON.parse(readFileSync(new URL('../data/demo/rooms.jsonld',import.meta.url)))['@graph'];
nodes.push(...JSON.parse(readFileSync(new URL('../data/hus-h/graph.jsonld',import.meta.url)))['@graph']);
const model=parseHusH(readFileSync(new URL('../'+ifcUrl,import.meta.url),'utf8'));
const {graph,documents,catalogRooms:rooms}=indexGraph(nodes,model);
const rows=catalog(documents,rooms);
const search=filters=>queryCatalog(rows,filters,'name',true,1);
test('One row per shared document, with all source links',()=>{
  assert.equal(rows.length,23);
  assert.equal(search({format:'IFC',text:'hus h'}).items[0].name,'FIMA_Hus_H.ifc');
  assert.equal(Object.keys(rooms).length,34);
  assert.equal(search({room:'unlinked'}).total,15);
  assert.equal(search({text:'Solgläntan'}).total,0);
  assert.equal(search({text:'soder',project:'Kolla Parkstad 3:71',format:'PDF'}).total,1);
});
test('1,000 additional graph documents, sorting and pagination',()=>{
  const data=structuredClone(nodes);
  for(let n=1;n<=1000;n++){
    const id='demo:batch'+n;
    data.push({...rows[0],'@id':id,name:'Test-'+n+'.pdf',project:'Test',format:'PDF',discipline:n%2?'Bygg':'El'});
  }
  const graph=indexGraph(data,model);
  const sample='ifc-'+model.spaces[0].guid;
  for(const doc of graph.documents){
    if(doc.project==='Test'&&Number(doc.name.slice(5,-4))%4===0)doc.roomIds.push(sample);
  }
  const large=catalog(graph.documents,graph.catalogRooms);
  const q=(filter,page=1)=>queryCatalog(large,filter,'name',true,page);
  assert.equal(q({}).pages,21);
  assert.equal(q({},21).items.length,23);
  const filters={project:'Test',format:'PDF',room:sample,discipline:'El',text:'test-'};
  assert.equal(q(filters).total,250);
  assert.equal(q(filters).items.length,50);
  assert.equal(q(filters,5).items.at(-1).name,'Test-1000.pdf');
  assert.equal(queryCatalog(large,filters,'name',false,1).items[0].name,'Test-1000.pdf');
});

test('Floor selection limits room documents and separates the JPET example',()=>{
  assert.deepEqual(model.floors.map(f=>f.spaces.length),[16,18]);
  assert.equal(search({text:'byggbeskrivning JPET'}).items[0].pages,15);
  assert.equal(search({room:'ifc-'+model.spaces[0].guid,text:'JPET'}).total,0);
});

test('Hus H rooms have an IFC source and two floor plan references',()=>{
  for(const space of model.spaces){
    const hit=search({room:'ifc-'+space.guid,text:space.code});
    assert.equal(hit.total,8);
    assert.ok(hit.items.some(d=>d.file===ifcUrl));
    assert.deepEqual(hit.items.filter(d=>d.viaFloor&&d.floorPlans.includes(space.floor)).map(d=>d.name),['A303-06.pdf','A306-13.pdf']);
    assert.ok(hit.items.every(d=>d.roomIds.length===34));
  }
});

test('Lerhagen references, title block fields, scopes and search filters',()=>{
  const pdf={project:'Hus H',format:'PDF',text:'Relationshandling'};
  const refs=search(pdf).items;
  assert.equal(refs.length,13);
  assert.deepEqual(new Set(refs.map(d=>d['@id'])),new Set(rows.find(d=>d.file===ifcUrl).references));
  assert.equal(search({...pdf,discipline:'Arkitektur'}).total,5);
  assert.equal(search({...pdf,discipline:'Konstruktion'}).total,8);
  assert.equal(search({...pdf,text:'Lerhagen Taffeln'}).total,13);
  assert.equal(search({...pdf,text:'Relationshandling plan 2'}).total,3);
  assert.equal(search({...pdf,text:'fonsterdorrar'}).items[0].number,'A 355:11');
  assert.equal(search({...pdf,text:'pelarelevationer'}).items[0].revision,undefined);
  assert.equal(search({...pdf,room:'unlinked'}).total,11);
});

test('Hus H resolves room, component, side and building pages through JSON-LD',()=>{
  assert.equal(graph.specs.length,5);
  assert.equal(graph.refs.length,13);
  assert.equal(search({project:'Hus H',text:'Fiktiv beskrivning'}).total,5);
  assert.equal(search({project:'Hus H',text:'TR-03'}).total,4);
  assert.equal([...graph.spaces.values()].filter(r=>r.heightInModelMm!==r.heightInSpecMm).length,0);
  for(const o of model.spaces){
    const {items,links}=graph.select(o);
    assert.equal(items.length,o.label==='Badrum'?5:['Hall','Klädkammare'].includes(o.label)?2:3);
    assert.deepEqual(links.map(l=>l.sheet.page),[{Vardagsrum:3,Sovrum:3,Kök:4,Badrum:4,Hall:5,Klädkammare:5}[o.label],3,3,3,2]);
    for(const e of items){
      const chosen=graph.select(o,null,e.number);
      assert.equal(chosen.current.doc.discipline,e.discipline);
      assert.equal(chosen.current.sheet.page,3);
    }
    for(let i=0;i<o.points.length;i++){
      const side=graph.select(o,{index:i});
      assert.equal(side.item.globalId,o.surfaces[i].guid);
      assert.equal(side.current?.doc.number,o.surfaces[i].virtual?undefined:'A-H-001');
      assert.equal(side.item.number,String(i+1));
    }
  }
});

test('Panels resolve all real and virtual sides on the selected floor',async()=>{
  const {graphPanel}=await import('../knowledge.js');
  for(const o of model.spaces){
    assert.equal(rooms['ifc-'+o.guid].floor,o.floor);
    for(const s of o.surfaces){
      const html=graphPanel(graph,o,s);
      assert.ok(html.includes(o.floor)&&!html.includes('undefined'));
      assert.equal(html.includes('Fiktivt ytskikt'),!s.virtual);
    }
  }
});

test('Room document groups start collapsed and retain all document links on both floors',async()=>{
  const {graphPanel}=await import('../knowledge.js');
  for(const o of model.spaces){
    const html=graphPanel(graph,o);
    const groups=[...html.matchAll(/<details class="kg-docs" data-group="(\w+)">([\s\S]*?)<\/details>/g)];
    assert.deepEqual(groups.map(m=>m[1]),['specs','plans','refs']);
    assert.deepEqual(groups.map(m=>m[2].split('data-file=').length-1),[5,3,11]);
    assert.ok(groups.every(m=>m[2].includes('<summary>')));
    assert.ok(groups[1][2].includes(o.floor));
  }
});

test('Focus links preserve object identity and restrict evidence to the selected node',async()=>{
  const {focusData,selectionParams,resolveSelection}=await import('../focus.js');
  for(const object of [...model.zones,...model.spaces]){
    const read=pick=>{
      const q=selectionParams({object,...pick},true);
      const face=resolveSelection(model,graph,new URLSearchParams(q.toString()));
      assert.equal(face.object,object);
      assert.equal(face.side,pick.side);
      assert.equal(face.component,pick.component??null);
      const d=focusData(graph,face);
      assert.ok(d.tech.every(([k,v])=>v));
      assert.equal(d.docs.length,new Set(d.docs.map(x=>x.name)).size);
      return d;
    };
    const d=read({});
    assert.equal(d.docs.length,object.zone?4:8);
    for(const item of d.items){
      const f=read({component:item.number});
      assert.equal(f.docs.length,1);
      assert.equal(f.docs[0].discipline,item.discipline);
    }
    for(const side of object.surfaces||[]){
      const f=read({side});
      assert.equal(f.guid,side.guid);
      assert.equal(f.docs.length,side.virtual?1:2);
    }
  }
});

test('All six bathrooms mirror three distinct VS fixtures from the entrance',async()=>{
  const {layout}=await import('../bathroom.js');
  const rooms=model.spaces.filter(o=>o.label==='Badrum');
  assert.equal(rooms.length,6);
  const ids=new Set();
  for(const room of rooms){
    const fixtures=layout(room,graph.select(room).items);
    assert.deepEqual(fixtures.map(f=>f.item.name),['Tvättställ','WC · Ifö Sign','Duscharmatur']);
    const xs=room.points.map(p=>p[0]);
    for(const {item,x} of fixtures){
      ids.add(item.number);
      assert.ok(x>Math.min(...xs)+.3&&x<Math.max(...xs)-.3);
      assert.equal(graph.select(room,null,item.number).current.doc.number,'VS-H-001');
    }
    const sign=room.apartment.endsWith('L01')?1:-1;
    assert.ok((fixtures[2].x-fixtures[1].x)*sign>.7);
    assert.ok((fixtures[1].x-fixtures[0].x)*sign>.6);
  }
  assert.equal(ids.size,18);
});
