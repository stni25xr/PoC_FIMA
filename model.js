// Orthographic cutaway in metres. Interior details are illustrative.
export function createScene(rooms,selected,canvas=document.querySelector('#scene'),overview=false){
 const ctx=canvas.getContext('2d');
 let angle=overview?.19:.38,scale=1,drag,faces=[],hot=null,w,h,u;
 let x=-7.65;
 const parts=Object.entries(rooms).map(([id,r])=>{
   const width=r.areaM2/5;
   const obj={x,width,id,...r};x+=width;return obj;
 });
 const ink='#526e6b';
 function paint(){
  const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;
  const ratio=Math.min(2,devicePixelRatio||1);
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);
  const a=Math.cos(angle),b=Math.sin(angle);
  u=Math.min(w/(Math.abs(a)*15.8+Math.abs(b)*7.3+2),h/(Math.abs(b)*11+Math.abs(a)*5.5+5))*scale;
  const p=([x,z,y])=>[w/2+u*(a*x-b*z),h*.52+u*(.65*(x*b+z*a)-.76*y)];
  const path=(pts,fill,stroke='#48676355',lw=.7)=>{
   const shape=new Path2D();for(const v of pts)shape.lineTo(...p(v));shape.closePath();
   ctx.fillStyle=fill;ctx.fill(shape);ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke(shape);return shape
  };
  const top=(x,z,y,l,d)=>[[x,z,y],[x+l,z,y],[x+l,z+d,y],[x,z+d,y]];
  const box=(x,z,y,l,d,t,color='#fcfdf8',side='#cedad7',end='#a8bbb8')=>{
   let roof=top(x,z,y+t,l,d),base=top(x,z,y,l,d);
   for(const i of [a>0?2:0,b>0?1:3]){
    const j=(i+1)%4;path([base[i],base[j],roof[j],roof[i]],i%2?end:side)
   }
   path(roof,color);
  };
  faces=[];
  ctx.shadowColor='#23463e36';ctx.shadowBlur=u*.45;ctx.shadowOffsetY=u*.4;
  path(top(-7.88,-3.45,-.28,15.76,6.9),'#849b92');ctx.shadowColor='transparent';
  box(-7.88,-3.45,-.27,15.76,6.9,.26,'#eef2ee','#c4d2cc','#9aafa7');
  const items=[];
  function item(x,z,l,d,render){items.push({depth:(x+l*.5)*b+(z+d*.5)*a,render})}
  function chair(x,z){item(x,z,.55,.55,()=>box(x,z,.04,.55,.55,.46,'#82ada9','#618e89','#507c78'))}
  for(const r of parts){
   const {x,width:l,id}=r,active=(hot||selected)===id;
   const panel=path(top(x,-3.25,0,l,5),active?'#a7e1d3':'#e5e0d1',active?'#0c8b73':ink,1.5);
   faces.push({id,panel});
   for(let j=1;j<10;j++)path(top(x,-3.25+.5*j,.01,l,.008),'#64786822','transparent');
   const wall=(X,Z,L,D,H)=>item(X,Z,L,D,()=>box(X,Z,0,L,D,H));
   wall(x,-3.36,.63,.16,1.36);wall(x+l-.63,-3.36,.63,.16,1.36);
   wall(x+.63,-3.36,l-1.26,.16,.46);
   item(x+.63,-3.36,l-1.26,.16,()=>box(x+.63,-3.31,.46,l-1.26,.07,.87,'#e3eff4','#acd3df','#86b0c1'));
   wall(x,1.65,.42,.13,.42);wall(x+1.48,1.65,l-1.48,.13,.42);
   wall(x-.06,-3.25,.12,5,.76);
   if(r===parts.at(-1))wall(7.59,-3.25,.12,5,.76);
   if(id==='bedroom'||id==='suite'){
    item(x+.5,-2.87,1.53,2.4,()=>{
     box(x+.5,-2.87,0,1.53,2.4,.48);box(x+.61,-2.73,.49,1.3,.52,.14);
     box(x+.48,-2.01,.5,1.57,1.54,.12,'#72b3a5','#529287');
    });
    item(x+2.29,-2.86,.59,.56,()=>box(x+2.29,-2.86,0,.59,.56,.58,'#d7ad80','#ae865b'));
    chair(x+3.1,-.28);
   }else if(id==='living'||id==='lounge'){
    path(top(x+1.15,-2.34,.04,4.76,2.87),'#b2c7bd');
    item(x+1,-2.85,3.8,1,()=>{
     box(x+1,-2.85,0,3.8,1,.48,'#79a69d','#6d988b');
     box(x+1,-2.85,.48,3.8,.22,.52,'#93b7ad','#739b92');
     for(let i=0;i<3;i++)box(x+1.13+1.18*i,-2.6,.48,1.15,.74,.1,'#abcbbd');
    });
    item(x+2.1,-1.23,1.75,.85,()=>box(x+2.1,-1.23,.06,1.75,.85,.36,'#fffcf1','#c4a682'));
    chair(x+5.42,-.57);chair(x+5.42,-1.68);
   }else{
    item(x+.7,-2.35,1.95,1.04,()=>box(x+.7,-2.35,.12,1.95,1.04,.61,'#efd2aa','#d1b084'));
    for(const z of [-2.99,-1.17])for(const dx of [.87,1.9])chair(x+dx,z);
   }
  }
  items.sort((a,b)=>a.depth-b.depth).forEach(i=>i.render());
  if(overview){ctx.resetTransform();return}
  for(const r of parts){
   const [cx,cy]=p([r.x+r.width/2,.67,.55]);
   const active=(hot||selected)===r.id;
   const label=w<610?r.number:r.number+'  '+r.name;
   ctx.font='600 '+(w<610?12:14)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   const length=ctx.measureText(label).width+18;
   // At edge-on orientations use only the room list when labels collide.
   if(Math.abs(a)<.46&&w<610)continue;
   const badge=new Path2D();badge.roundRect(cx-length/2,cy-14,length,28,7);
   ctx.fillStyle=active?'#006d60':'#ffffff';ctx.fill(badge);ctx.strokeStyle='#315d5033';ctx.stroke(badge);
   ctx.fillStyle=active?'#fff':ink;ctx.fillText(label,cx,cy+1);
   faces.push({id:r.id,panel:badge})
  }
  ctx.resetTransform()
 }
 const resize=new ResizeObserver(paint);resize.observe(canvas);paint();
 if(overview)return {destroy(){resize.disconnect()}};
 const hit=e=>faces.findLast(f=>ctx.isPointInPath(f.panel,e.offsetX,e.offsetY))?.id;
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,angle};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(drag){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
   if(drag.moved){angle=drag.angle+(e.clientX-drag.x)*.008;hot=null;paint()}
  }else{
   const next=hit(e);if(next!==hot){hot=next;canvas.style.cursor=hot?'pointer':'grab';paint()}
  }
 };
 canvas.onpointerup=e=>{const id=hit(e);if(drag&&!drag.moved&&id)location.hash='rum/'+id;drag=null};
 canvas.onpointercancel=()=>drag=null;canvas.onpointerleave=()=>{hot=null;paint()};
 const zoom=f=>{scale=Math.min(2,Math.max(.7,scale*f));paint()};
 canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.9:1.1)};
 document.querySelector('#zoom-in').onclick=()=>zoom(1.15);
 document.querySelector('#zoom-out').onclick=()=>zoom(.87);
 return {destroy(){resize.disconnect()},reset(){angle=.38;scale=1;paint()},highlight(key){hot=key;paint()}};
}
