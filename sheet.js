import {icon} from './gis.js';

// Fractions of the upright sheet. These are viewing windows, not surveyed positions.
const views={
  'A306-13.pdf':[[.075,.497,.72,.462],[.075,.037,.72,.46]],
  'A303-06.pdf':[[.097,.59,.36,.295],[.473,.59,.36,.295]]
};

export function showSheet(modal,doc,initialPlan){
  const area=modal.querySelector('#preview-content');
  const plans=views[doc.name];
  area.innerHTML=`
    <div class="sheet-meta"></div>
    <div class="sheet-tools">
      <div class="sheet-views"><button>Hela bladet</button>${plans?'<button>Plan 1</button><button>Plan 2</button>':''}</div>
      <div class="sheet-zoom"><button aria-label="Zooma ut">${icon('minus',17)}</button><button aria-label="Zooma in">${icon('plus',17)}</button></div>
      <a target="_blank" rel="noopener">Öppna PDF</a>
    </div>
    <div class="sheet-area" tabindex="0" aria-label="Förhandsvisning. Dra eller använd piltangenter för att panorera."><span role="status">Läser ritningen …</span><img draggable="false"></div>
    <div class="sheet-details"></div>`;
  const $=s=>area.querySelector(s);
  $('.sheet-meta').textContent=[doc.description,doc.discipline,doc.category,doc.date].join(' · ');
  $('.sheet-details').textContent=[doc.projectTitle,doc.propertyName,doc.authorOrg,'Nr '+doc.number,'A1 '+doc.scaleA1,'A3 '+doc.scaleA3,'Uppdrag '+doc.jobNumber,'Referens för Hus H'].join(' · ');
  $('a').href=doc.file;
  const frame=$('.sheet-area'),img=$('img'),buttons=[...area.querySelectorAll('.sheet-views button')];
  let view=plans&&initialPlan?(initialPlan==='Plan 2'?2:1):0,scale=1,x=0,y=0,drag=null;
  function box(){return view?plans[view-1]:[0,0,1,1]}
  function minimum(){
    const [,,w,h]=box();
    return Math.min(frame.clientWidth/(img.naturalWidth*w),frame.clientHeight/(img.naturalHeight*h));
  }
  function paint(){
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    const [l,t,cw,ch]=box();
    const clamp=(n,max)=>Math.max(-max,Math.min(max,n));
    x=clamp(x,Math.max(0,(cw*w-frame.clientWidth)/2));y=clamp(y,Math.max(0,(ch*h-frame.clientHeight)/2));
    img.style.width=w+'px';
    img.style.left=frame.clientWidth/2-(l+cw/2)*w+x+'px';
    img.style.top=frame.clientHeight/2-(t+ch/2)*h+y+'px';
    img.style.clipPath='inset('+[t,1-l-cw,1-t-ch,l].map(n=>n*100+'%').join(' ')+')';
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===view)));
  }
  function fit(i){
    view=i;
    if(!img.naturalWidth||!frame.clientWidth)return;
    scale=minimum();x=y=0;paint();
  }
  function zoom(k,u=0,v=0){
    if(!img.naturalWidth)return;
    const next=Math.max(minimum(),Math.min(3,scale*k));
    x=u+(x-u)*next/scale;y=v+(y-v)*next/scale;scale=next;paint();
  }
  buttons.forEach((b,i)=>b.onclick=()=>fit(i));
  $('.sheet-zoom button:first-child').onclick=()=>zoom(.75);
  $('.sheet-zoom button:last-child').onclick=()=>zoom(4/3);
  frame.onwheel=e=>{
    e.preventDefault();const r=frame.getBoundingClientRect();
    zoom(e.deltaY>0?.85:1/.85,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  };
  frame.onpointerdown=e=>{drag=[e.clientX-x,e.clientY-y];frame.setPointerCapture(e.pointerId)};
  frame.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];paint()}};
  frame.onlostpointercapture=()=>drag=null;
  frame.onkeydown=e=>{
    const d={ArrowUp:[0,55],ArrowDown:[0,-55],ArrowLeft:[55,0],ArrowRight:[-55,0]}[e.key];
    if(d){e.preventDefault();x+=d[0];y+=d[1];paint()}
  };
  const observer=new ResizeObserver(()=>fit(view));
  observer.observe(frame);
  modal.addEventListener('close',()=>observer.disconnect(),{once:true});
  img.alt=doc.description;
  img.onload=()=>{frame.querySelector('span')?.remove();fit(view)};
  img.onerror=()=>{frame.textContent='Förhandsvisningen saknas. Öppna PDF-filen ovan.'};
  img.src=doc.preview;
  modal.showModal();
}
