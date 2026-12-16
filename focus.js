import {createIfcScene} from './ifc-render.js?v=focus10';
import {icon} from './gis.js';
import {roomDocuments} from './archive.js';

const esc=v=>String(v??'Saknas').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const unit=(v,u)=>v==null?null:v.toLocaleString('sv-SE',{maximumFractionDigits:2})+' '+u;
export function selectionParams({object,side,component},isolated=false){
  const q=new URLSearchParams({room:object.guid});
  if(side?.guid)q.set('yta',side.guid);
  if(component)q.set('del',component);
  if(isolated)q.set('isolera','1');
  return q;
}
export function resolveSelection(model,graph,q){
  const object=model&&[...model.spaces,...model.zones].find(o=>o.guid===q.get('room'));
  if(!object)return null;
  const side=object.surfaces?.find(s=>s.guid===q.get('yta'));
  const component=q.get('del');
  if(q.has('yta')&&!side||component&&(side||!graph.select(object,null,component).item))return null;
  return {object,side,component};
}

export function focusData(graph,face){
  const {object:o,side,component}=face;
  const {r,item,items,links,current}=graph.select(o,side,component);
  const plans=graph.refs.filter(d=>d.floorPlans?.includes(o.floor));
  const spec=l=>({...l.doc,description:l.doc.shortTitle+' · '+l.sheet.section+' · s. '+l.sheet.page});
  const field=key=>links.find(l=>l.doc.number==='A-H-001')?.sheet.fields.find(f=>f.label===key)?.value;
  const location=[o.floor,o.apartment];
  const info={location,items,provisional:r?.provisionalType};
  if(side)return {...info,title:item.virtual?'Virtuell gräns':'Väggyta',code:item.name,about:'Om ytan',guid:item.globalId,
    facts:[['Rum',o.label+' '+o.code.slice(-3)],['Yta',unit(item.areaM2,'m²')],['Längd',unit(item.lengthM,'m')],['Höjd',unit(item.heightMm,'mm')]],
    tech:[['Typ',item.virtual?'Virtuell gräns eller öppning':'Tolkad rumsgräns','IFC'],['Objektklass','IfcBuildingElementProxy','IFC'],
      ['Ytskikt',item.virtual?'Ingen fysisk vägg angiven':field('Väggar'),item.virtual?'Ej aktuellt':r.roomType]],
    docs:[graph.model,...(current?[spec(current)]:[])]};
  if(component)return {...info,title:item.name,code:item.number,about:item['@type']==='fima:AirFlow'?'Om luftflödet':'Om komponenten',
    facts:[['Rum',o.label+' '+o.code.slice(-3)],['Disciplin',item.discipline],['Typrum',r.roomType],['Underlag','Fiktivt exempel']],
    tech:[...(item.fixture?[['3D-modell','Schematisk placering enligt A306-13. Produktval och mått är exempel.','Demo']]:[]),['Beskrivning',item.description,current.doc.number],['Källavsnitt',current.doc.shortTitle,'Sida '+current.sheet.page]],
    docs:[spec(current)]};
  const docs=[graph.model,...plans,...links.map(spec)];
  if(o.zone)return {...info,title:'Lägenhet',code:o.code,about:'Om lägenheten',guid:o.guid,docs,
    facts:[['Plan',o.floor],['Typ',o.label],['Antal rum',o.spaces.length],['Ritningsarea',unit(o.props.DeclaredApartmentArea_m2,'m²')]],
    tech:[['Objektklass','IfcSpace · COMPLEX','IFC'],['Rum',o.spaces.map(s=>s.label).join(', '),'IFC']]};
  const installations=links.filter(l=>['El','VS','Ventilation'].includes(l.doc.discipline));
  return {...info,title:o.label,code:o.code,about:'Om rummet',guid:o.guid,docs,
    facts:[['Rumsnummer',o.code],['Rumsnamn',o.label],['Funktion',o.objectType],['Golvarea',unit(r.areaM2,'m²')],['Rumshöjd',unit(r.heightInModelMm,'mm')],['Typrum',r.roomType]],
    tech:[...installations.map(l=>[l.doc.discipline,l.sheet.fields[0].value,l.doc.number]),['Väggar',field('Väggar'),'A-H-001'],['Golv',field('Golv'),'A-H-001']]};
}

export function renderFocus(main,graph,face,rooms,showDoc,q,model){
  const d=focusData(graph,face),o=face.object;
  const fixture=face.component&&d.items.find(i=>i.number===face.component)?.fixture;
  const modelHref='#byggnad?'+q;
  const roomLink=object=>'#fokus?'+selectionParams({object});
  const options=o.zone?o.spaces.map(s=>[roomLink(s),s.label+' · '+s.code.slice(-3)]):
    [[roomLink(o),'Hela rummet'],...d.items.map(i=>['#fokus?'+selectionParams({object:o,component:i.number}),i.name]),
    ...o.surfaces.map(s=>['#fokus?'+selectionParams({object:o,side:s}),s.code.slice(-3)+' · '+(s.virtual?'Virtuell gräns':'Väggyta')])];
  const selected='#fokus?'+selectionParams(face);
  main.innerHTML=`<article class="focus-page">
    <div class="heading"><div><span class="eyebrow">Hus H · ${esc(d.location.join(' · '))}</span>
    <h1>${esc(d.title)} <span>${esc(d.code)}</span></h1>
    <p class="sub">Preliminär IFC-modell · Fiktiva beskrivningar</p></div>
    <div class="focus-actions"><a class="secondary" href="${esc(modelHref)}">Visa i modellen</a>
    <a class="secondary" href="#byggnad?plan=${o.props.Level}">Välj annat rum</a></div></div>
    <div class="content-grid">
    <section class="focus-model card" aria-label="Isolerad 3D-vy">
      <header><span class="eyebrow">${icon('cube',16)} ${o.zone?'Lägenhet':esc(o.label)} · 3D</span>
      ${fixture?'<button class="focus-alone" aria-pressed="false">Isolera komponent</button>':''}</header>
      <canvas aria-label="Isolerad 3D-vy av ${esc(o.label)}. Välj objekt i listan Visa i fokus."></canvas>
      <footer><small>Dra för att rotera</small><div>
      ${[['minus','Zooma ut'],['plus','Zooma in'],['center','Återställ vy']].map(([key,title])=>`<button data-camera="${key}" aria-label="${title}" title="${title}">${icon(key,17)}</button>`).join('')}
      </div></footer>
    </section>
    <section class="card"><span class="eyebrow">Objektinformation</span><h2>${esc(d.about)}</h2>
      <div class="details">${d.facts.map(([k,v])=>`<div class="detail"><label>${esc(k)}</label><strong>${esc(v)}</strong></div>`).join('')}</div>
      ${d.guid?`<details class="focus-id"><summary>IFC GlobalId</summary><code>${esc(d.guid)}</code></details>`:''}
      <label class="focus-select">${o.zone?'Välj rum':'Visa i fokus'}<select>
      ${o.zone?'<option value="">Hela lägenheten</option>':''}
      ${options.map(([href,label])=>`<option value="${esc(href)}" ${href===selected?'selected':''}>${esc(label)}</option>`).join('')}</select></label>
    </section>
    <section class="card"><span class="eyebrow">Informationsläge</span><h2>Teknisk information</h2>
      ${d.provisional?'<p class="kg-warning">TR-06 Förråd är ett förslag för klädkammare. Kopplingen behöver verifieras.</p>':''}
      ${d.tech.map(([k,v,src])=>`<div class="status-row"><span>${esc(k)}<br><small>${esc(v)}</small></span><span class="status ${v?'':'missing'}">${v?esc(src):'Saknas'}</span></div>`).join('')}
    </section></div>
    <section class="room-documents"></section></article>`;
  main.querySelector('.focus-select select').onchange=e=>{if(e.target.value)location.hash=e.target.value+(q.has("isolera")?"&isolera=1":"")};
  roomDocuments(main.querySelector('.room-documents'),d.docs,rooms,doc=>showDoc({...doc,showFloor:o.floor,selectedRoom:o.zone?null:'ifc-'+o.guid}));
  const panel=main.querySelector('.focus-model');
  const canvas=panel.querySelector('canvas');
  const floor=model.floors.find(f=>f.floor===o.floor);
  function choose(hit){
    if(!hit||hit.object.zone)return;
    const dest='#fokus?'+selectionParams(hit);
    if(dest!==selected)location.hash=dest+(q.has('isolera')?'&isolera=1':'');
  }
  const viewer=createIfcScene(canvas,floor,choose,hit=>{
    canvas.title=hit?.name||hit?.side?.code||hit?.object.label||'';
  },graph,{compact:true});
  viewer.isolate(o);
  viewer.select(face);
  const toggle=panel.querySelector('.focus-alone');
  if(toggle)toggle.onclick=()=>{
    const alone=toggle.getAttribute('aria-pressed')!=='true';
    toggle.setAttribute('aria-pressed',String(alone));
    toggle.textContent=alone?'Visa i rummet':'Isolera komponent';
    viewer.onlyFixture(alone);
  };
  panel.querySelector('[data-camera=plus]').onclick=()=>viewer.zoom(1.25);
  panel.querySelector('[data-camera=minus]').onclick=()=>viewer.zoom(.8);
  panel.querySelector('[data-camera=center]').onclick=viewer.reset;
  return {title:d.title+' · '+d.code,destroy:viewer.destroy};
}
