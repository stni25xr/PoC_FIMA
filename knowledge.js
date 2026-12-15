import {icon} from './gis.js';
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function knowledge(nodes,documents){
  const node=id=>nodes.get(id);
  const house=node('https://example.org/fima/hus-h/building');
  if(!house)return null;
  const levels=house.floor.map(node),model=documents.get(house.source[0]);
  const refs=model.references.map(id=>documents.get(id));
  const specs=[...documents.values()].filter(d=>d.fictional&&d.project===house.name);
  const spaces=new Map(levels.flatMap(level=>level.spaces).map(node).map(r=>[r.globalId,r]));
  const pages=ids=>ids.map(node).map(sheet=>({sheet,doc:documents.get(sheet.document)}));
  for(const d of specs)d.byRoom={};
  for(const [guid,room] of spaces){
    const key='ifc-'+guid;
    for(const {sheet,doc} of pages([...room.sheets,...house.sheets])){
      doc.byRoom[key]=sheet;
      doc.roomIds.push(key);
    }
  }
  for(const doc of specs)doc.entries=Object.entries(doc.byRoom).map(([key,sheet])=>({key,sheet}));
  function select(o,side,component){
    const r=spaces.get(o.guid);
    const items=r?[...r.elements,...(r.airFlow?[r.airFlow]:[])].map(node):[];
    const item=side&&r?node(r.boundaries[side.index]):items.find(e=>e.number===component);
    const links=pages([...(r?.sheets||[]),...house.sheets]);
    const focus=item?.describedBy[0];
    const current=links.find(l=>l.sheet['@id']===focus);
    return {r,items,item,links,current};
  }
  return {select,model,refs,specs,levels,house,spaces};
}
export function graphPanel(graph,o,side,component){
  const {items,item,links,current,r}=graph.select(o,side,component);
  const target=current?.doc;
  const row=(d,label,note)=>`<button class="kg-row ${d===target?'match':''}" data-file="${esc(d.name)}" title="${esc(d.name)}">
    <strong>${esc(label)}</strong><span>${esc(note)}</span></button>`;
  const path=item?(side?'Rumsgräns '+item.number:item.name):'Rum';
  const detail=current?(side?current.sheet.fields.find(f=>f.label==='Väggar').value:item.description):'';
  const refs=[...graph.refs].sort((a,b)=>Number(!!b.viaFloor)-Number(!!a.viaFloor));
  const specRows=graph.specs.map(d=>{
    const sheet=links.find(l=>l.doc===d)?.sheet;
    return row(d,d.number+' · '+d.shortTitle,d.scope==='Hela huset'?'Hela huset · s. 2':sheet?sheet.section+' · s. '+sheet.page:d.roomIds.length+' rum');
  }).join('');
  return `<section class="kg">
   ${r?`<div class="kg-path">Hus H <i>›</i> ${esc(o.floor)} <i>›</i> ${esc(o.apartment)} <i>›</i> ${esc(o.code.slice(-3))} · ${esc(r.roomType)}</div>
    ${r.provisionalType?'<div class="kg-warning">Klädkammare saknar eget typrum. TR-06 Förråd är ett förslag som behöver verifieras.</div>':''}
    ${item?.virtual?'<p>Virtuell gräns eller öppning. Inget väggmaterial är kopplat till ytan.</p>':''}
    ${r.heightInModelMm!==r.heightInSpecMm?`<div class="kg-warning"><b>Kontrollera rumshöjden</b><br>IFC ${r.heightInModelMm} mm · Typrum ${r.heightInSpecMm} mm</div>`:''}
    <div class="kg-title">Komponenter och luftflöden <small>Fiktiva exempel</small></div>
    <div class="kg-items">${items.map(e=>`<button aria-pressed="${item===e}" data-item="${esc(e.number)}">${esc(e.name)}</button>`).join('')}</div>
    ${current?`<div class="kg-focus"><b>${esc(path)} · ${esc(target.description)} · s. ${current.sheet.page}</b>
    <p>${esc(detail)}</p><small>${side?'Fiktivt ytskikt för rummet':item['@type']==='fima:AirFlow'?'Fiktivt luftflöde':esc(item.number)+' · Fiktiv komponent'}</small></div>`:''}
    <details class="kg-rel"><summary>Visa kopplingar i kunskapsgrafen</summary>
     <p>Hus H → ${esc(o.floor)} → ${esc(o.apartment)} → ${esc(o.label)} (${esc(o.code)})</p>
     <p>bot:Space · ${esc(o.guid)}</p>
     ${current?`<p>${side?'fima:hasBoundary':item['@type']==='fima:AirFlow'?'fima:airFlow':'bot:hasElement'} → ${esc(path)} → fima:describedBy → ${esc(target.name)} · s. ${current.sheet.page}</p>`:''}
     <p>Rummet är kopplat till fyra typrumsavsnitt. Byggbeskrivningen gäller via Hus H. De två planritningarna gäller via ${esc(o.floor)}.</p>
     <a download href="./data/hus-h/graph.jsonld">Graf · JSON-LD</a> · <a download href="./data/hus-h/ontology.ttl">Ontologi · TTL</a>
    </details>`:''}
   <details class="kg-docs" data-group="specs">
    <summary>Beskrivningar <small>${graph.specs.length} fiktiva PDF</small></summary>
    ${specRows}
   </details>
   <details class="kg-docs" data-group="plans">
   <summary>Modell och planritningar <small>${esc(o.floor)}</small></summary>
   ${row(graph.model,'Hus H · Rumsmodell','IFC')}
   ${refs.filter(d=>d.viaFloor).map(d=>row(d,d.name,d.drawingType)).join('')}
   ${r?`<a class="ifc-sources" href="#ritningar/ifc-${esc(o.guid)}">${icon('files',16)} Visa rumsurval i arkivet</a>`:''}
   </details>
   <details class="kg-docs" data-group="refs">
   <summary>Övriga referenser <small>${refs.filter(d=>!d.viaFloor).length} via modellen</small></summary>
   ${refs.filter(d=>!d.viaFloor).map(d=>row(d,d.name,d.description)).join('')}
   </details>
   </section>`;
}
export function showSpec(modal,d,rooms){
  const content=modal.querySelector('#preview-content');
  content.innerHTML='<div class="spec-top"><b>Fiktivt exempel</b><select aria-label="Välj rum"></select></div><div class="spec-body"></div><a class="primary" data-read-pdf>Öppna PDF</a>';
  const list=content.querySelector('select'),body=content.querySelector('.spec-body'),a=content.querySelector('a');
  for(const {key,sheet} of d.entries)list.add(new Option(d.scope==='Hela huset'?'Hela huset':rooms[key].number+' · '+rooms[key].name,key));
  list.hidden=d.scope==='Hela huset';
  if(d.selectedRoom&&d.byRoom[d.selectedRoom]&&d.scope!=='Hela huset')list.value=d.selectedRoom;
  function refresh(){
    const sheet=d.byRoom[list.value];
    body.innerHTML=(rooms[list.value].name==='Klädkammare'&&sheet.section==='TR-06'?'<div class="kg-warning">Förslag för klädkammare · TR-06 Förråd</div>':'')+`<h3>${esc(d.number)} · Rev. 00 · ${esc(sheet.section)} · s. ${sheet.page} av ${d.pages}</h3>${sheet.fields.map(f=>`<div><b>${esc(f.label)}</b><span>${esc(f.value)}</span></div>`).join('')}`;
    a.href=d.file+'#page='+sheet.page;
    a.textContent='Öppna PDF · sida '+sheet.page;
  }
  list.onchange=refresh;refresh();modal.showModal();
}
