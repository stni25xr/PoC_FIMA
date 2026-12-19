// STEP reader for this IFC4 export. Convert millimetres to metres.
// Scope: closed polyline profiles, identity placements and vertical extrusions.
export const ifcUrl='./data/ifc/FIMAX_Hus_H.ifc';

function splitArgs(s) {
  const values=[];
  let start=0,quoted=false,depth=0;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(c==="'"){if(quoted && s[i+1]==="'") i++;else quoted=!quoted}
    else if(!quoted){
      if(c==='(') depth++;
      if(c===')') depth--;
      if(c===',' && !depth){values.push(s.slice(start,i).trim());start=i+1}
    }
  }
  values.push(s.slice(start).trim());
  return values;
}
const list=arg=>splitArgs(arg.slice(1,-1));
const literal=value=>value.startsWith("'")?value.slice(1,-1).replaceAll("''","'"):value;
export function parseHusH(source){
  const entities=new Map();
  for(const match of source.replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(_,hex)=>String.fromCharCode(...hex.match(/..../g).map(h=>parseInt(h,16)))).matchAll(/^(#\d+)=(IFC[A-Z0-9_]+)\((.*)\);\s*$/gm)){
    const [,id,type,args]=match;
    entities.set(id,{id,type,args:splitArgs(args)});
  }
  const all=type=>[...entities.values()].filter(e=>e.type===type);
  function args(id,type){
    const row=entities.get(id);
    if(!row||row.type!==type) throw Error('Ogiltig referens '+id+' / '+type);
    return row.args;
  }
  function check(condition){
    if(!condition)throw Error('Modellens format eller placering stöds inte av Hus H-vyn.');
  }
  check(source.includes("FILE_SCHEMA(('IFC4'))") && all('IFCSIUNIT').some(e=>e.args[1]==='.LENGTHUNIT.'&&e.args[2]==='.MILLI.'&&e.args[3]==='.METRE.'));
  const properties=new Map();
  for(const {args:rel} of all('IFCRELDEFINESBYPROPERTIES')){
    if(entities.get(rel.at(-1)).type==='IFCELEMENTQUANTITY')continue;
    const set=args(rel.at(-1),'IFCPROPERTYSET');
    const pairs=list(set[4]).map(ref=>{
      const prop=args(ref,'IFCPROPERTYSINGLEVALUE');
      const [,type,raw]=prop[2].match(/^(IFC\w+)\((.*)\)$/);
      return [literal(prop[0]),type==='IFCREAL'?Number(raw):literal(raw)];
    });
    for(const id of list(rel.at(-2))){
      if(!properties.has(id))properties.set(id,{});
      properties.get(id)[literal(set[2])]=Object.fromEntries(pairs);
    }
  }
  function readSolid({id,type,args:a}){
    const shape=args(a[6],'IFCPRODUCTDEFINITIONSHAPE');
    const body=args(list(shape[2])[0],'IFCSHAPEREPRESENTATION');
    const solid=args(list(body[3])[0],'IFCEXTRUDEDAREASOLID');
    const profile=args(solid[0],'IFCARBITRARYCLOSEDPROFILEDEF');
    check(list(args(solid[2],'IFCDIRECTION')[0]).map(Number).join() === '0,0,1');
    const refs=list(args(profile[2],'IFCPOLYLINE')[0]);
    const points=refs.map(ref=>list(args(ref,'IFCCARTESIANPOINT')[0]).map(v=>Number(v)/1000));
    check(points.length>=4&&points[0].join()===points.pop().join());
    const sets=properties.get(id),props=Object.assign({},...Object.values(sets));
    const zone=a[8]==='.COMPLEX.';
    return {id,guid:literal(a[0]),name:literal(a[2]),objectType:props.RoomFunction,
      label:literal(a[7]),ifcClass:'IfcSpace',zone,code:literal(a[2]),apartment:props.ApartmentID,
      height:Number(solid[3])/1000,sets,props,points};
  }
  const objects=all('IFCSPACE').map(readSolid);
  const children=new Map(all('IFCRELAGGREGATES').map(({args:a})=>[a[4],list(a[5]).map(id=>objects.find(o=>o.id===id))]));
  const floors=all('IFCBUILDINGSTOREY').map(({id,args:a})=>{
    const floor=literal(a[2]),elevation=Number(a[9])/1000,zones=children.get(id);
    for(const z of zones){
      z.spaces=children.get(z.id);
      check(z.zone&&z.spaces.every(o=>!o.zone&&o.apartment===z.code));
      for(const o of [z,...z.spaces])Object.assign(o,{floor,elevation});
    }
    return {guid:literal(a[0]),floor,elevation,zones,spaces:zones.flatMap(z=>z.spaces)};
  });
  const spaces=floors.flatMap(f=>f.spaces),zones=floors.flatMap(f=>f.zones);
  const proxies=new Map(all('IFCBUILDINGELEMENTPROXY').map(({id,args:a})=>[literal(a[2]),{id,guid:literal(a[0]),props:properties.get(id).FIMAX_Surface ?? properties.get(id).FIMA_Surface}]));
  for(const room of spaces)room.surfaces=sides(room).map(s=>{
    const code=room.code+'-Y'+String(s.index+1).padStart(2,'0');
    const {guid,id,props:p}=proxies.get(code);
    check(p.RoomGUID===room.guid&&p.RoomNumber===room.code&&Math.abs(p.Length_mm/1000-s.length)<0.0001&&p.Height_mm===room.height*1000);
    return {index:s.index,code,guid,id,length:p.Length_mm/1000,area:p.Area_m2,virtual:p.SurfaceType==='Virtual or opening'};
  });
  const b=all('IFCBUILDING')[0].args;
  return {building:literal(b[2]),guid:literal(b[0]),project:literal(all('IFCPROJECT')[0].args[2]),floors,zones,spaces};
}

export function sides(object){
  return object.surfaces||object.points.map(([x,y],i)=>{
    const [X,Y]=object.points[(i+1)%object.points.length];
    const length=Math.hypot(X-x,Y-y);
    return {index:i,length,area:length*object.height};
  });
}

let cached;
export async function loadHusH(){
  if(!cached){
    const response=await fetch(ifcUrl);
    if(!response.ok)throw Error('IFC '+response.status);
    cached=parseHusH(await response.text());
  }
  return cached;
}
