import {graphPanel} from './knowledge.js';
import {icon} from './gis.js';
import {loadHusH,ifcUrl} from './ifc-data.js';
import {createIfcScene} from './ifc-render.js';

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const unit=(v,u)=>v==null?'Saknas':v.toLocaleString('sv-SE',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+u;
const rows=entries=>'<dl>'+entries.map(([key,val])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl>';

function tree(model){
  return `<div class="ifc-level">${icon('layers',19)} ${esc(model.floor)} <span>${model.spaces.length} rum</span></div>
    <p class="ifc-help">Klicka på ett rum eller en sidoyta i modellen för att se egenskaper.</p>
    ${model.zones.map((zone,i)=>`<details class="ifc-group" ${i===0?'open':''}>
      <summary><i></i>${esc(zone.code)}<span>${esc(zone.label)}</span></summary>
      <button data-object="${zone.id}" class="ifc-apt">Visa lägenhetens egenskaper</button>
      ${zone.spaces.map(o=>`<button data-object="${o.id}"><b>${esc(o.code.slice(-3))}</b>${esc(o.label)}<small>${unit(o.props['gross floor area'],'m²')}</small></button>`).join('')}
    </details>`).join('')}
    <div class="model-files">
      <a href="${ifcUrl}" download>${icon('cube',17)} Ladda ner IFC · Hus H</a>
      <a href="#ritningar">${icon('files',17)} Dokument och Ritningar</a>
      <a href="#byggnad/demo">${icon('house',17)} Solgläntan · demo</a>
    </div>`;
}
function inspector({object:o,side,component},isolate,graph){
  const summary=o.zone?[['Antal rum',o.spaces.length]]:[['Lägenhet',o.apartment],['Modellarea',unit(o.props['gross floor area'],'m²')],['Rumshöjd',unit(o.height,'m')]];
  return `<button class="ifc-back">‹ &nbsp; Till rumslistan</button>
    <div class="ifc-code">${esc(o.code)}</div><h2>${esc(o.label)}</h2>
    <button class="ifc-focus">${icon(isolate?'layers':'center',17)} ${isolate?'Visa hela planet':o.zone?'Isolera lägenhet':'Isolera rum'}</button>
    ${side?`<section class="ifc-face"><strong>Sidoyta ${side.index+1} · ${o.zone?'Zongräns':'Rumsgräns'}</strong>
      ${rows([['Längd',unit(side.length,'m')],['Höjd',unit(o.height,'m')],['Yta',unit(side.area,'m²')]])}
      <small>Beräknat från boxen. IFC-filen saknar separata väggobjekt.</small></section>`:''}
    ${graphPanel(graph,o,side,component)}
    <h3>Objektdata</h3>
    ${rows([...summary,['Ritningsarea',unit(o.props.DrawingArea_m2,'m²')],['IFC-klass',o.ifcClass],['STEP-ID',o.id],['GlobalId',o.guid]])}

    <p class="ifc-caution">Preliminär geometri från rasterunderlag. Kontrollera måtten mot originalritningen.</p>
    <h3>IFC-egenskaper</h3>
    ${Object.entries(o.sets).map(([name,props])=>`<details class="ifc-set"><summary>${esc(name)}</summary>${rows(Object.entries(props))}</details>`).join('')}`;
}
export function husViewer(main,initialRoom,graph,showDoc){
  const {refs,specs,model:source}=graph;
  const plan=refs.find(d=>d.drawingType==='Planritning');
  main.innerHTML=`<div class="model-work ifc-work">
    <aside class="navigator"><h1>Utforska byggnaden</h1>
      <a href="#ritningar/hus-h" class="ifc-refs">${icon('files',17)} Dokument och Ritningar <span>${refs.length}</span></a>
      <div id="kg-start"><a class="ifc-refs" href="#ritningar/beskrivningar">Fiktiva beskrivningar <span>${specs.length}</span></a></div>
      <div id="ifc-tree">Läser IFC …</div><div id="ifc-info" hidden aria-live="polite"></div>
    </aside>
    <section class="view-window" aria-label="IFC-modell">
      <div class="view-bar"><div class="view-label">${icon('cube',18)} <strong>Hus H</strong> · Plan 1</div>
      <div class="view-mode"><button aria-pressed="true" data-mode="3d">3D</button><button aria-pressed="false" data-mode="2d">2D</button><button class="ifc-sheet" title="Visa ritningsuppgifter A306-13">${icon('map',16)} Ritningsinfo</button></div></div>
      <canvas id="ifc-canvas" aria-label="Modell av Hus H. Välj ett rum i modellen eller i rumslistan."></canvas>
      <div class="ifc-tip" hidden></div>
      <div class="zoom-tools">${[['plus','Zooma in'],['minus','Zooma ut'],['center','Centrera modellen']].map(([id,label])=>`<button title="${label}" aria-label="${label}" data-zoom="${id}">${icon(id)}</button>`).join('')}</div>
      <div class="view-footer"><span id="ifc-gesture">Dra för att rotera · Skift + dra för att panorera</span><span class="ifc-status">Preliminär geometri</span></div>
    </section>
  </div>`;
  const $=s=>main.querySelector(s),nav=$('.navigator'),list=$('#ifc-tree'),info=$('#ifc-info'),tip=$('.ifc-tip'),canvas=$('canvas');
  $('.ifc-sheet').hidden=!plan;
  $('.ifc-sheet').onclick=()=>showDoc({...plan,showFloor:true});
  let scene,disposed=false,selection=null,isolate=null,scroll=0;
  function pick(face){
    if(!selection&&face)scroll=nav.scrollTop;
    selection=face;
    scene.select(face);
    tip.hidden=true;
    list.hidden=!!face;info.hidden=!face;
    if(!face&&isolate){isolate=null;scene.isolate(null)}
    $('#kg-start').hidden=!!face;
    info.innerHTML=face?inspector(face,isolate,graph):'';
    nav.scrollTop=face?0:scroll;
    if(!face)return;
    info.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn.dataset.file){
        const d=[...refs,...specs,source].find(d=>d.name===btn.dataset.file);
        showDoc({...d,selectedRoom:face.object.zone?null:'ifc-'+face.object.guid});
      }
      if(btn.dataset.item)pick({object:face.object,component:btn.dataset.item===face.component?null:btn.dataset.item});
    };
    $('.ifc-back').onclick=()=>pick(null);
    $('.ifc-focus').onclick=()=>{
      isolate=isolate?null:face.object;
      scene.isolate(isolate);
      pick(face);
    };
  }
  function hover(face,e){
    tip.hidden=!face||e.pointerType==='touch';
    if(tip.hidden)return;
    tip.textContent=face.object.code+' · '+face.object.label+(face.side?' · Sidoyta '+(face.side.index+1):'');
    tip.style.left=Math.max(2,Math.min(e.offsetX+12,canvas.clientWidth-tip.offsetWidth-5))+'px';
    tip.style.top=Math.max(4,e.offsetY-tip.offsetHeight-10)+'px';
  }
  function keyboard(e){if(e.key==='Escape'&&selection&&!document.querySelector('dialog[open]'))pick(null)}
  async function mount(){
    const model=await loadHusH();
    if(disposed)return;
    list.innerHTML=tree(model);
    scene=createIfcScene(canvas,model,pick,hover);
    const initial=model.spaces.find(s=>s.guid===initialRoom);
    if(initial)pick({object:initial});
    list.onclick=e=>{
      const id=e.target.closest('[data-object]')?.dataset.object;
      if(id)pick({object:[...model.spaces,...model.zones].find(o=>o.id===id)});
    };
    for(const button of main.querySelectorAll('[data-mode]'))button.onclick=()=>{
      const mode=button.dataset.mode;
      for(const b of main.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b===button));
      scene.mode(mode);
      if(mode==='2d'&&selection?.side)pick({object:selection.object});
      $('#ifc-gesture').textContent=mode==='2d'?'Dra för att panorera':'Dra för att rotera · Skift + dra för att panorera';
    };
    $('[data-zoom=plus]').onclick=()=>scene.zoom(1.25);
    $('[data-zoom=minus]').onclick=()=>scene.zoom(.8);
    $('[data-zoom=center]').onclick=scene.reset;
    window.addEventListener('keydown',keyboard);
  }
  mount().catch(err=>{if(!disposed){console.error(err);list.innerHTML='Kunde inte läsa modellen. <a href="'+ifcUrl+'" download>Ladda ner IFC</a>'}});
  return {destroy(){disposed=true;scene?.destroy();window.removeEventListener('keydown',keyboard)}};
}
