// STEP reader for this IFC4 spatial draft. Coordinates are in metres.
// Scope: closed polyline profiles, identity placements and vertical extrusions.
export const ifcUrl='./data/ifc/Hus_H_Spatial_Draft.ifc';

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
  for(const match of source.matchAll(/^(#\d+)=(IFC[A-Z0-9_]+)\((.*)\);\s*$/gm)){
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
  check(source.includes("FILE_SCHEMA(('IFC4'))") && all('IFCSIUNIT').some(e=>e.args[2]==='$'&&e.args[3]==='.METRE.'));
  for(const e of all('IFCAXIS2PLACEMENT3D')){
    check(e.args[1]==='$'&&e.args[2]==='$'&&list(args(e.args[0],'IFCCARTESIANPOINT')[0]).every(v=>Number(v)===0));
  }
  const properties=new Map();
  for(const {args:rel} of all('IFCRELDEFINESBYPROPERTIES')){
    // The exported relationships omit the description slot. Resolve their last two fields.
    const set=args(rel.at(-1),'IFCPROPERTYSET');
    const pairs=list(set[4]).map(ref=>{
      const prop=args(ref,'IFCPROPERTYSINGLEVALUE');
      const [,type,raw]=prop[2].match(/^(IFC\w+)\((.*)\)$/);
      return [literal(prop[0]),type==='IFCAREAMEASURE'?Number(raw):literal(raw)];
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
    check(refs[0]===refs.at(-1)&&refs.length>=4);
    const points=refs.slice(0,-1).map(ref=>list(args(ref,'IFCCARTESIANPOINT')[0]).map(Number));
    const sets=properties.get(id);
    const props=Object.assign({},...Object.values(sets));
    const zone=type==='IFCSPATIALZONE';
    return {id,guid:literal(a[0]),name:literal(a[2]),description:literal(a[3]),objectType:literal(a[4]),
      label:literal(a[7]),ifcClass:zone?'IfcSpatialZone':'IfcSpace',zone,
      code:props['room designation']||props.ApartmentID,apartment:props.ApartmentID,
      height:Number(solid[3]),elevation:Number(props.Elevation_m||0),sets,props,points};
  }
  const spaces=all('IFCSPACE').map(readSolid);
  const zones=all('IFCSPATIALZONE').map(readSolid);
  for(const zone of zones){
    const group=all('IFCRELASSIGNSTOGROUP').find(r=>r.args.at(-1)===zone.id);
    const ids=list(group.args.at(-3));
    zone.spaces=spaces.filter(s=>ids.includes(s.id));
    check(zone.spaces.every(s=>s.apartment===zone.code));
  }
  return {building:literal(all('IFCBUILDING')[0].args[2]),floor:literal(all('IFCBUILDINGSTOREY')[0].args[2]),
    project:literal(all('IFCPROJECT')[0].args[2]),zones,spaces};
}

export function sides(object){
  return object.points.map(([x,y],i)=>{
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
