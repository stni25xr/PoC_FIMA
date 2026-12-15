// Orthographic city model. Coordinates are transformed from WGS84 into local drawing units.
// Only the building polygons and their attributes are survey data.
import {createGIS as arcScene} from './arcgis.js';
const paths={
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 files:'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6m-6 4h4',
 users:'M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8m1 3a5 5 0 0 1 5 5v1',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
 house:'M3 21h18M5 21V3h10v18m0-14h4v14M8 7h3m-3 4h3m-3 4h3',
 cross:'M5 5l14 14m0-14L5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 center:'M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0M12 1v5m0 12v5M1 12h5m12 0h5',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
};
export const icon=(id,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
const tracks=[
 'M485 616 Q572 618 623 623 T712 641 Q744 650 762 676 T830 713',
 'M565 814 Q655 771 673 754 Q712 723 735 711 Q773 692 808 646',
 'M642 755 Q655 707 676 675 Q684 660 681 632 Q673 602 681 546',
 'M589 560 Q604 603 608 631 T598 681 L580 738',
 'M715 542 Q698 606 722 626 L761 656 Q782 669 811 639',
 'M580 694 Q633 702 658 723 L688 744 L725 815',
 'M615 579 L627 582 Q700 589 717 600 L798 666'
];
const paths2=[
 'M605 657 Q628 662 648 674 T700 711 L726 741 L750 795',
 'M685 647 L700 653 L720 661 Q726 662 734 671 L747 684 L765 697',
 'M677 671 Q691 651 704 638 L713 612',
 'M667 691 Q671 697 686 700 L737 735 L800 739',
 'M694 699 L680 720 M704 702 L700 709 M711 706 L716 717 M729 695 L722 705',
 'M646 600 L628 661 L612 709 M597 683 L654 705 M725 662 L741 637',
 'M620 648 Q673 644 685 659 L692 674 M700 712 Q720 690 758 676',
 'M735 712 Q730 716 744 738 L758 794 M703 659 L700 668 M694 684 L707 692 L718 679',
 'M686 676 L681 689 L708 705 Q712 707 721 695 L731 687 Q739 679 728 675 L711 661 L693 659Z',
 'M644 732 L654 708 M615 775 L677 796 M718 737 Q738 720 768 703',
];
const greens=['M514 534 L653 563 Q612 589 618 622 L589 644Z','M695 539 L811 533 L828 624 Q754 585 716 598Z','M729 769 Q756 760 776 715 Q798 684 837 663 L854 829 L746 811Z','M607 629 Q630 625 674 637 Q683 655 657 682 L626 663Z','M690 642 Q704 640 724 654 L717 675 L693 661Z'];
const coord=([x,y])=>[(x-14.248)*35000,(57.784-y)*65000];
const name=b=>b.p.byggnadsnamn1||b.p.objekttyp+' '+b.id;
let active=173, camera;
function geometry(feature){
 const p=feature.properties, ring=feature.geometry.coordinates[0].map(coord);
 const xs=ring.map(v=>v[0]),ys=ring.map(v=>v[1]);
 const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
 const poly=new Path2D();ring.forEach(([a,b],i)=>i?poly.lineTo(a,b):poly.moveTo(a,b));poly.closePath();
 return {x,y,id:p.OBJECTID,h:(+p.b_Hight_m||4)*.585,ring,poly,p};
}
// Roads and landscaping are schematic. Keep the areas around the footprints clear.
function ground(buildings){
 const img=document.createElement('canvas'), s=6, g=img.getContext('2d');
 img.width=360*s;img.height=340*s;g.scale(s,s);g.translate(-515,-515);
 g.fillStyle='#e3eddd';g.fillRect(515,515,360,340);
 for(const d of greens){g.fillStyle='#c9e3c3';g.fill(new Path2D(d))}
 const mask=document.createElement('canvas');mask.width=img.width;mask.height=img.height;
 const m=mask.getContext('2d');m.scale(s,s);m.translate(-515,-515);
 g.lineCap=m.lineCap=g.lineJoin=m.lineJoin='round';
 for(const b of buildings){
  if(Math.abs(b.x-690)>215||Math.abs(b.y-685)>205)continue;
  g.lineWidth=7;g.strokeStyle='#edeee6';g.stroke(b.poly);g.fillStyle='#edeee6';g.fill(b.poly);
  m.lineWidth=6;m.stroke(b.poly);m.fill(b.poly);
 }
 for(const [lines,w] of [[paths2,1.35],[tracks,4.8]]){
  for(const [width,col] of [[w+.6,'#d1d8ce'],[w,'#fffefa']]){
   g.lineWidth=width;g.strokeStyle=col;
   for(const d of lines){let path=new Path2D(d);g.stroke(path);m.lineWidth=w+3;m.stroke(path)}
  }
 }
 const pixels=m.getImageData(0,0,img.width,img.height).data;
 let seed=427;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const trees=[];
 for(let i=0;i<1700;i++){
  const cx=520+rand()*350,cy=520+rand()*330;
  for(let n=0;n<6;n++){
   const x=cx+rand()*13,y=cy+rand()*13;
   if(pixels[4*(Math.floor((y-515)*s)*img.width+Math.floor((x-515)*s))+3])continue;
   if(n>1&&rand()>.42)continue;
   const r=.7+rand()*1.25;
   trees.push({x,y,r,palette:Math.floor(rand()*4)});
   g.fillStyle='#59826836';g.beginPath();g.ellipse(x+r*.75,y+r*.65,r*1.35,r*.98,.62,0,Math.PI*2);g.fill();
  }
 }
 return {img,trees};
}
export function createGIS(main){
 const $=s=>main.querySelector(s);
 const control=(id,label,pic)=>`<button id="${id}" title="${label}" aria-label="${label}">${icon(pic)}</button>`;
 main.innerHTML=`<section class="atlas" aria-label="Fastighetskarta över Öxnehaga">
  <canvas id="city" aria-label="Byggnader i Öxnehaga. Använd sökfältet för att välja med tangentbord."></canvas>
  <div class="arc" hidden><div class="gis-view"></div><p class="gis-status">Laddar ArcGIS …</p></div>
  <button class="locator" hidden></button><div class="hover" hidden></div>
  <div class="float-panel">
   <div class="find shadow">${icon('search',21)}<input type="search" aria-label="Sök byggnad" placeholder="Sök byggnad eller ID" autocomplete="off"><kbd>/</kbd><div class="suggest" hidden></div></div>
   <article class="property shadow" aria-live="polite" hidden></article>
  </div>
  <div class="tools">
   <div class="shadow compass"><button id="north" title="Rikta mot norr" aria-label="Rikta mot norr"><b>N</b><svg width="20" height="24" viewBox="0 0 20 24"><path fill="#183d3c" d="M10 1 18 22 10 17 2 22Z"/><path fill="#88a8a0" d="M10 1V17L2 22Z"/></svg></button></div>
   <div class="shadow">${control('zin','Zooma in','plus')}${control('zout','Zooma ut','minus')}</div>
   <div class="shadow">${control('focus','Centrera på byggnad','center')}</div>
  </div>
  <div class="base shadow"><button class="on" id="local">${icon('layers',17)} 3D-karta</button><button id="arcgis">ArcGIS</button></div>
  <div class="credits"><span class="scale"></span><span>Öxnehaga · Illustrativ markkarta</span></div>
  <div class="load" role="status">Läser byggnader …</div>
 </section>`;
 const canvas=$('#city'), ctx=canvas.getContext('2d'),card=$('.property'),tip=$('.locator'),hover=$('.hover'),input=$('.find input'),list=$('.suggest');
 let buildings=[],hits=[],geo,sel,w,h,S,frame,drag,arc,closed=false;
 let cam=camera||{x:706.7,y:685.5,k:1,angle:-.27};
 const narrow=()=>w<=740;
 const base=()=>[narrow()?w*.5:w*.5+157,narrow()?Math.max(145,(h-205)*.5):h*.52];
 const coeff=()=>[Math.cos(cam.angle),Math.sin(cam.angle)];
 const tilt=.71;
 function project(x,y,z=0){
  const [a,b]=coeff(),[u,v]=base(),dx=x-cam.x,dy=y-cam.y;
  return [u+S*(a*dx-b*dy),v+S*(tilt*(b*dx+a*dy)-.71*z)];
 }
 function shift(dx,dy){
  const [a,b]=coeff();cam.x-=(a*dx+b*dy/tilt)/S;cam.y-=(a*dy/tilt-b*dx)/S;
 }
 function redraw(){if(!frame&&!closed)frame=requestAnimationFrame(draw)}
 function draw(){
  frame=null;if(!geo||arc||closed)return;
  w=canvas.clientWidth;h=canvas.clientHeight;
  const dpr=Math.min(2,devicePixelRatio||1);canvas.width=w*dpr;canvas.height=h*dpr;
  S=Math.max(2.6,Math.min(w/(narrow()?87:219),h/(narrow()?140:108)))*cam.k;
  const [u,v]=base(),[a,b]=coeff();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#e3eddd';ctx.fillRect(0,0,w,h);
  function plane(dz=0){
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.translate(u,v-dz*.71*S);
   ctx.scale(S,S*tilt);ctx.rotate(cam.angle);ctx.translate(-cam.x,-cam.y);
  }
  plane();ctx.drawImage(geo.img,515,515,360,340);
  const things=[];
  for(const obj of [...buildings,...geo.trees]){
   const [x,y]=project(obj.x,obj.y),pad=(obj.r?6:38)*S;
   if(x<-pad||x>w+pad||y<-pad||y>h+pad)continue;
   things.push({obj,x,y});
   if(!obj.r){
    ctx.save();ctx.translate(obj.h*.54,obj.h*.56);ctx.fillStyle='#46605c38';
    ctx.shadowColor='#384d5140';ctx.shadowBlur=S*1.4;ctx.fill(obj.poly);ctx.restore();
   }
  }
  things.sort((a,b)=>a.y-b.y);hits=[];
  const foliage=[['#c4de9f','#8bb889'],['#b1d49b','#75a988'],['#d2e8b3','#9ec490'],['#a8caa2','#74a487']];
  for(const {obj:o,x,y} of things){
   ctx.setTransform(dpr,0,0,dpr,0,0);
   if(o.r){
    const r=o.r*S,cy=y-r*1.11;
    ctx.fillStyle='#809885';ctx.fillRect(x-r*.1,cy,r*.2,r*1.16);
    const grad=ctx.createRadialGradient(x-.35*r,cy-r*.5,.1*r,x,cy,1.12*r);
    grad.addColorStop(0,foliage[o.palette][0]);grad.addColorStop(1,foliage[o.palette][1]);
    ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(x,cy,r*.86,r,0,0,Math.PI*2);ctx.fill();continue;
   }
   const highlight=o===sel;
   const hit=new Path2D(),roof=new Path2D();
   const pts=o.ring.map(([x,y])=>project(x,y)),lift=o.h*S*.71;
   const walls=[];
   const clockwise=pts.slice(1).reduce((sum,[x,y],i)=>sum+pts[i][0]*y-pts[i][1]*x,0)>0;
   for(let i=1;i<pts.length;i++){
    const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
    roof.lineTo(x0,y0-lift);
    if(clockwise?x1>=x0:x1<=x0)continue;
    const wall=new Path2D();wall.moveTo(x0,y0);wall.lineTo(x1,y1);wall.lineTo(x1,y1-lift);wall.lineTo(x0,y0-lift);wall.closePath();
    walls.push({x0,x1,y0,y1,wall});
   }
   for(const {x0,y0,x1,y1,wall} of walls.sort((a,b)=>a.y0+a.y1-b.y0-b.y1)){
    ctx.fillStyle=highlight?(y1<y0?'#00695e':'#088878'):(y1<y0?'#abbcbf':'#c3d0d1');
    ctx.fill(wall);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.6;ctx.stroke(wall);
    hit.addPath(wall);
    if(highlight){
     const n=Math.max(1,Math.floor(o.h/1.76));
     for(let j=1;j<n;j++){ctx.beginPath();ctx.moveTo(x0,y0-j*lift/n);ctx.lineTo(x1,y1-j*lift/n);ctx.strokeStyle='#ffffff4d';ctx.lineWidth=1;ctx.stroke()}
    }
   }
   roof.closePath();ctx.fillStyle=highlight?'#24b39c':'#fdfdfb';ctx.fill(roof);
   ctx.strokeStyle=highlight?'#006f64':'#bfcacb';ctx.lineWidth=highlight?1.8:.95;ctx.stroke(roof);
   hit.addPath(roof);hits.push({o,hit});
  }
  ctx.resetTransform();
  tip.hidden=!sel;
  if(sel){
   let [px,py]=project(sel.x,sel.y,sel.h);
   py-=Math.min(96,12*S);
   tip.hidden=px<30||px>w-30||py<60||py>h+5;
   tip.style.left=px+'px';tip.style.top=py+'px';
  }
  $('#north').style.transform='rotate('+cam.angle+'rad)';
  const meter=S*.586,dist=[5,10,20,50,100,200].find(n=>meter*n>54)||200;
  $('.scale').style.width=meter*dist+'px';$('.scale').textContent=dist+' m';
 }
 function center(){if(sel){cam.x=sel.x;cam.y=sel.y}cam.k=1;redraw()}
 function choose(obj,move=true){
  sel=obj;active=obj?.id;card.hidden=!obj;tip.hidden=!obj||!!arc;list.hidden=true;
  if(!obj){redraw();return}
  const p=obj.p;
  tip.innerHTML=icon('house',18)+'<span></span>';tip.lastChild.textContent=name(obj);
  card.innerHTML=`<div class="property-top"><span class="mini">${icon('house',22)}</span><strong>Vald byggnad</strong>${control('dismiss','Stäng byggnadsinformation','cross')}</div>
   <h1></h1><p class="place">${icon('pin',16)} Öxnehaga, Jönköping</p>
   <dl><div><dt>Byggnads-ID</dt><dd>${obj.id}</dd></div><div><dt>Byggnadshöjd</dt><dd>${p.b_Hight_m?Number(p.b_Hight_m).toLocaleString('sv')+' m':'Saknas'}</dd></div>
   <div><dt>Markarea</dt><dd>${Math.round(p.geom_Area).toLocaleString('sv')} m²</dd></div></dl>
   <a class="primary" href="#byggnad" target="_blank" rel="noopener">${icon('cube')} Öppna 3D-modell</a>
   <small>Öppnar Hus H som separat IFC-exempel i en ny flik.</small>`;
  card.querySelector('h1').textContent=name(obj);
  $('#dismiss').onclick=()=>choose(null);
  if(move)center();else redraw();
 }
 function zoom(f,x=base()[0],y=base()[1]){
  const old=cam.k;cam.k=Math.min(4,Math.max(.26,old*f));
  shift((x-base()[0])*(1-old/cam.k),(y-base()[1])*(1-old/cam.k));redraw()
 }
 const hit=e=>hits.findLast(({hit})=>ctx.isPointInPath(hit,e.offsetX,e.offsetY))?.o;
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);hover.hidden=true;list.hidden=true};
 canvas.onpointermove=e=>{
  if(drag){
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<4)return;
   drag={x:e.clientX,y:e.clientY,moved:true};if(e.shiftKey||e.buttons===2)cam.angle+=dx*.008;else shift(dx,dy);redraw();return
  }
  const b=hit(e);canvas.style.cursor=b?'pointer':'grab';hover.hidden=!b||b===sel;
  if(!hover.hidden){hover.textContent=name(b);hover.style.left=Math.min(e.offsetX+12,w-215)+'px';hover.style.top=e.offsetY+14+'px'}
 };
 canvas.onpointerleave=canvas.onpointercancel=()=>{hover.hidden=true};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerup=e=>{if(drag&&!drag.moved){const b=hit(e);if(b===sel&&b)card.querySelector('a').click();else if(b)choose(b);else choose(null)}drag=null};
 canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.89:1.1236,e.offsetX,e.offsetY)};
 $('#zin').onclick=()=>zoom(1.25);$('#zout').onclick=()=>zoom(.8);$('#north').onclick=()=>{cam.angle=0;redraw()};
 $('#focus').onclick=()=>sel?center():choose(buildings.find(b=>b.id===173));
 tip.onclick=()=>card.querySelector('a')?.click();
 function suggest(){
  const q=input.value.toLocaleLowerCase('sv').trim();list.replaceChildren();
  const matches=buildings.filter(o=>q?(name(o)+' '+o.id).toLocaleLowerCase('sv').includes(q):o.p.byggnadsnamn1).sort((a,b)=>(b.id==q)-(a.id==q)||Number(!!b.p.byggnadsnamn1)-Number(!!a.p.byggnadsnamn1));
  for(const o of matches.slice(0,10)){const option=document.createElement('button');option.textContent=name(o)+' · ID '+o.id;option.onclick=()=>{setLocal();choose(o);input.value='';input.blur()};list.append(option)}
  if(!matches.length)list.textContent='Inga träffar i Öxnehaga';list.hidden=false;
 }
 input.oninput=input.onfocus=suggest;input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
 $('.find').onfocusout=e=>{if(!$('.find').contains(e.relatedTarget))list.hidden=true};
 const key=e=>{if(e.key==='Escape'){list.hidden=true;input.blur()}else if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus()}};
 window.addEventListener('keydown',key);
 function setLocal(){
  arc?.destroy();arc=null;$('.arc').hidden=true;$('.tools').hidden=false;$('.credits').hidden=false;
  $('#arcgis').classList.remove('on');$('#local').classList.add('on');redraw()
 }
 $('#local').onclick=setLocal;
 $('#arcgis').onclick=()=>{
  if(arc)return;$('.arc').hidden=false;$('.tools').hidden=tip.hidden=$('.credits').hidden=true;
  $('#arcgis').classList.add('on');$('#local').classList.remove('on');
  arc=arcScene($('.arc'),{onSelect:p=>choose(buildings.find(b=>b.id===p.OBJECTID||b.p.objektidentitet===p.objektidentitet),false),onError:()=>{
   setLocal();$('.load').textContent='ArcGIS är inte tillgängligt. Den lokala kartan visas.';$('.load').hidden=false;setTimeout(()=>{if(!closed)$('.load').hidden=true},4200)
  }})
 };
 const resize=new ResizeObserver(redraw);resize.observe(canvas);
 fetch('./data/Main_byggnad.geojson').then(r=>r.json()).then(data=>{
  if(closed)return;
  buildings=data.features.map(geometry);geo=ground(buildings);$('.load').hidden=true;
  choose(buildings.find(b=>b.id===(active||173)),false);if(document.activeElement===input)suggest()
 }).catch(e=>{if(!closed){$('.load').innerHTML='Kartan saknas. <a href="#byggnad">Öppna exempelmodellen</a>';console.error(e)}});
 return {destroy(){closed=true;camera=cam;resize.disconnect();arc?.destroy();cancelAnimationFrame(frame);window.removeEventListener('keydown',key)}}
}
