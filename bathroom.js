// Local coordinates in metres, measured from the entry side along the
// fixture wall. Approximate centres from A306-13, not manufacturer geometry.
export function layout(room,items){
  const xs=room.points.map(p=>p[0]),ys=room.points.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),back=Math.min(...ys);
  const door=room.surfaces.find(s=>s.virtual);
  const sign=room.points[door.index][0]===left?1:-1;
  const origin=sign===1?left:right;
  const centers={basin:.44,wc:1.10,shower:right-left-.41};
  return items.filter(item=>item.fixture).map(item=>({
    item,sign,x:origin+sign*centers[item.fixture],y:back
  }));
}

export function bathroom({ctx,room,items,target,point,poly,faces,selection,hover,s,flat}){
  const z=room.elevation,project=([x,y,h])=>point([x,y],z+h);
  const at=(points,color,line,width=1,face)=>{
    const shape=poly(points.map(project));
    if(color){ctx.fillStyle=color;ctx.fill(shape)}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(shape)}
    if(face)faces.push({object:room,...face,shape});
  };
  const xs=room.points.map(p=>p[0]),ys=room.points.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const floor=room.points.map(([x,y])=>[x,y,0]);
  if(!target)at(floor,'#cedfda','#567c76',1,{});
  function line(a,b,color='#a6beb9',width=.7){
    const p=project(a),q=project(b);
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  if(!target)for(let x=x0+.3;x<x1;x+=.3)line([x,y0,0],[x,y1,0]);
  if(!target)for(let y=y0+.3;y<y1;y+=.3)line([x0,y,0],[x1,y,0]);
  // Cut away walls facing the camera, retaining their selectable outlines.
  if(!flat&&!target)floor.forEach((p,i)=>{
    const q=floor[(i+1)%floor.length],side=room.surfaces[i];
    const front=project(p)[0]>project(q)[0];
    const chosen=selection?.side===side||hover?.side===side;
    const h=front ? .07 : room.height,up=v=>[v[0],v[1],h];
    if(side.virtual){
      if(chosen)line(p,q,'#ad4a00',4);
      return;
    }
    at([p,q,up(q),up(p)],chosen?'#f8d49f':front?'#9cbcb6':p[1]===q[1]?'#f6faf9':'#e0eeeb','#709c94',1.1,{side});
    if(front)return;
    for(let k=.3;k<h-.01;k+=.3)line([...p.slice(0,2),k],[...q.slice(0,2),k],'#c8dbd8');
    const len=Math.hypot(p[0]-q[0],p[1]-q[1]);
    for(let k=.3;k<len-.01;k+=.3){
      const xy=[p[0]+(q[0]-p[0])*k/len,p[1]+(q[1]-p[1])*k/len];
      line([...xy,0],[...xy,h],'#c8dbd8');
    }
  });
  const fixtures=target?[target]:layout(room,items);
  const depth=f=>project([f.x,f.y+.25,0])[2];
  fixtures.sort((a,b)=>depth(a)-depth(b));
  for(const {x,y,item} of fixtures){
    const face={component:item.number,name:item.name};
    const active=!target&&(selection?.component===item.number||hover?.component===item.number);
    const edge=active?'#007965':'#567078',white=active?'#aaf4dd':'#fcfefe';
    const local=([u,v,h])=>[x+u,y+v,h];
    function ring([v,h,w,d,power=1]){
      const pow=n=>Math.sign(n)*Math.abs(n)**power;
      return Array.from({length:48},(_,i)=>{
        const t=i*Math.PI/24;
        return local([w*pow(Math.cos(t)),v+d*pow(Math.sin(t)),h]);
      });
    }
    function disk(profile,fill,border=edge){
      at(ring(profile),fill,border,active?1.8:1,face);
    }
    function loft(profiles){
      const rings=profiles.map(ring);
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j];
        const strips=a.map((p,i)=>{
          const k=(i+1)%a.length;
          return [p,a[k],b[k],b[i]];
        });
        const depth=strip=>project(strip[0])[2]+project(strip[1])[2];
        strips.sort((a,b)=>depth(a)-depth(b));
        for(const strip of strips){
          const shade=Math.round(212+29*(strip[0][0]-x)/profiles[j-1][2]);
          const color=active?'#60cab6':'rgb('+(shade-10)+','+(shade+4)+','+(shade+7)+')';
          at(strip,color,color,.9,face);
        }
      }
      disk(profiles.at(-1),white);
    }
    function pipe(path,r){
      const pts=path.map(local).map(project);
      const shape=new Path2D();
      for(const [a,b] of pts)shape.lineTo(a,b);
      ctx.lineCap='round';
      const w=Math.max(2,r*s);
      for(const [k,c] of [[1,edge],[.72,active?'#43d3b6':'#9bb2bb'],[.26,'#f8ffff']]){
        ctx.lineWidth=w*k;ctx.strokeStyle=c;ctx.stroke(shape);
      }
      // A wider invisible hit area keeps the thin shower rail easy to select.
      for(let i=1;i<pts.length;i++){
        const [u,v]=pts[i-1],[a,b]=pts[i],hit=new Path2D();
        const t=Math.atan2(b-v,a-u),r=w/2+5;
        hit.arc(u,v,r,t+Math.PI/2,t+3*Math.PI/2);
        hit.arc(a,b,r,t-Math.PI/2,t+Math.PI/2);
        hit.closePath();faces.push({object:room,...face,shape:hit});
      }
    }
    ctx.save();
    if(item.fixture==='wc'){
      if(!target)disk([.33,0,.225,.36],'#48696333',null);
      loft([[.305,0,.145,.245,.7],[.3,.04,.14,.24,.7],[.29,.21,.115,.20],[.375,.32,.178,.285],[.375,.405,.183,.29]]);
      disk([.422,.425,.18,.248],'#e3eaec');
      disk([.422,.45,.18,.248],white);
      disk([.425,.451,.119,.172],'#91a7ad');
      disk([.43,.452,.106,.145],'#dbeaec',null);
      loft([[.115,.39,.15,.087,.4],[.115,.78,.174,.095,.42],[.115,.81,.17,.092,.42]]);
      disk([.115,.814,.044,.026],'#adbec4');
    }else if(item.fixture==='basin'){
      if(!target)disk([.245,0,.31,.215],'#48696326',null);
      pipe([[0,.01,.49],[0,.25,.49],[0,.25,.72]],.055);
      loft([[.25,.64,.105,.10],[.24,.745,.264,.198,.8],[.235,.82,.285,.222,.63]]);
      disk([.27,.822,.23,.162],'#afc5cb');
      disk([.274,.823,.209,.143],'#e2eef0',null);
      disk([.24,.824,.022,.022],'#91aab0');
      pipe([[0,.066,.83],[0,.066,.96],[0,.198,.96],[0,.198,.927]],.036);
      pipe([[0,.066,.975],[0,.14,.996]],.021);
    }else{
      if(!target)disk([.42,.005,.086,.086,.22],'#91a8aa');
      if(!target)for(let k=-2;k<=2;k++)line(local([-.058,.42+k*.025,.006]),local([.058,.42+k*.025,.006]),edge,1);
      pipe([[-.145,.09,1.05],[.145,.09,1.05]],.064);
      pipe([[0,.06,1.18],[0,.06,2.1]],.028);
      pipe([[0,.06,1.72],[0,.17,1.87],[0,.205,1.91]],.041);
      pipe([[0,.19,1.90],[0,.225,1.96]],.099);
      if(!flat)pipe(Array.from({length:33},(_,i)=>{
        const t=i/32;
        return [-.12+.12*t-.105*Math.sin(Math.PI*2*t),.11+.09*Math.sin(Math.PI*t),1.05+.67*t-.85*Math.sin(Math.PI*t)];
      }),.015);
    }
    ctx.restore();
  }
}
