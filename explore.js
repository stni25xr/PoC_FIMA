import {icon} from './gis.js';
import {createScene} from './model.js';

function floorPlan(rooms) {
  const shape=Object.entries(rooms).map(([id,r])=>`
    <a class="plan-space" href="#rum/${id}" data-zone="${id}" style="flex:${r.areaM2}" aria-label="${r.number} ${r.name}">
      <span class="window-line"></span>
      <strong>${r.number}</strong><span>${r.name}</span><small>${r.area}</small>
      <svg viewBox="0 0 42 42" class="door" aria-hidden="true"><path d="M1 42V2A40 40 0 0 1 41 42" stroke="#516a67" stroke-width="1.3" fill="none"/></svg>
    </a>`).join('');
  return `<div class="plan-drawing" hidden><div class="line-plan"><div class="plan-spaces">${shape}</div><div class="hall">Korridor</div></div></div>`;
}

export function explore(main,levels,id,documents,showDoc){
  const level=levels.find(l=>l.id===id);
  const reference=documents.find(d=>d['@id']==='https://example.org/fima/jpet/7.1');
  const scenes=[];
  const switchers=levels.map(l=>`
    <a href="#byggnad/${l.id}" class="level-option" ${level===l?'aria-current="page"':''}>
      ${icon('layers',18)} ${l.name}
    </a>`).join('');
  const floors=[...levels].reverse().map(l=>`
    <a class="floor-preview" href="#byggnad/${l.id}" data-level="${l.id}">
      <span>${icon('layers',17)} ${l.name}</span>
      <canvas aria-hidden="true"></canvas>
    </a>`).join('');
  const list=level?Object.entries(level.rooms).map(([key,r])=>`
    <a href="#rum/${key}" class="room-entry" data-key="${key}">
      <span class="num">${r.number}</span><span>${r.name}</span><small>${r.area}</small>
    </a>`).join(''):'';
  main.innerHTML=`
    <div class="model-work">
      <aside class="navigator">
        <h1>Utforska byggnaden</h1>
        <div class="step-name">Välj plan</div>
        <div class="level-options">${switchers}</div>
        ${level?`<div class="step-name">Välj rum</div>
          <div class="room-links">${list}</div>
          <a class="overview-link" href="#byggnad/demo">Visa alla plan</a>`:
          '<p class="model-note">Välj ett plan i listan eller i modellen för att se rummen.</p>'}
        <div class="model-files">
          <div class="step-name">Dokument</div>
          ${level?`<button id="open-plan">${icon('map',18)} Planritning · ${level.name}</button>`:''}
          <button id="open-af">${icon('files',18)} Byggbeskrivning <small>Exempel</small></button>
          <a href="#byggnad">${icon('cube',18)} Hus H · IFC</a>
          <a href="#ritningar">${icon('layers',18)} Dokument och Ritningar</a>
        </div>
      </aside>
      <section class="view-window" aria-label="Byggnadsmodell">
        <div class="view-bar"><div class="view-label">${icon('cube',20)} <strong>${level?level.name:'Alla plan'}</strong></div>
        ${level?`<div class="view-mode"><button aria-pressed="true" data-mode="3d">3D</button><button aria-pressed="false" data-mode="2d">2D</button></div>`:''}</div>
        ${level?`<canvas id="scene" aria-label="Välj rum i 3D-modellen"></canvas>${floorPlan(level.rooms)}
          <div class="zoom-tools">
            <button id="zoom-in" aria-label="Zooma in">${icon('plus')}</button>
            <button id="zoom-out" aria-label="Zooma ut">${icon('minus')}</button>
            <button id="restore" aria-label="Återställ vy" title="Återställ vy">${icon('center')}</button>
          </div>`:`<div class="floor-stack">${floors}</div>`}
        <div class="view-footer"><span>${level?'Dra för att rotera · Skrolla för att zooma':'Välj plan i modellen'}</span><span>Fiktiv modell</span></div>
      </section>
    </div>`;
  const $=s=>main.querySelector(s);
  $('#open-af').onclick=()=>showDoc(reference);
  if(!level){
    for(const l of levels){
      const canvas=main.querySelector('[data-level="'+l.id+'"] canvas');
      scenes.push(createScene(l.rooms,null,canvas,true));
    }
  }else{
    const scene=createScene(level.rooms,null);
    scenes.push(scene);
    const plan=Object.values(level.rooms)[0].docs.find(d=>d.format==='PDF'&&d.category===level.name);
    $('#open-plan').onclick=()=>showDoc(plan);
    $('#restore').onclick=()=>scene.reset();
    const modeButtons=main.querySelectorAll('[data-mode]');
    for(const btn of modeButtons)btn.onclick=()=>{
      const flat=btn.dataset.mode==='2d';
      for(const b of modeButtons)b.setAttribute('aria-pressed',String(b===btn));
      $('#scene').hidden=flat;$('.zoom-tools').hidden=flat;$('.plan-drawing').hidden=!flat;
      $('.view-footer span').textContent=flat?'Välj rum på ritningen · Ej skalenlig':'Dra för att rotera · Skrolla för att zooma';
    };
    for(const row of main.querySelectorAll('[data-key]')){
      const zone=main.querySelector('[data-zone="'+row.dataset.key+'"]');
      function emphasize(value){
        scene.highlight(value?row.dataset.key:null);
        zone.classList.toggle('highlight',value);
      }
      row.onfocus=row.onmouseenter=()=>emphasize(true);
      row.onblur=row.onmouseleave=()=>emphasize(false);
    }
  }
  return {destroy(){for(const scene of scenes)scene.destroy()}};
}
