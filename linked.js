import {knowledge} from './knowledge.js';
import {loadHusH,ifcUrl} from './ifc-data.js';
// Each document has a single identity, even when several rooms refer to it.
export function indexGraph(nodes,model=null) {
  const byId = new Map(nodes.map(node => [node['@id'], node]));
  const documents = new Map();
  for (const node of byId.values()) {
    if (node['@type'] !== 'foaf:Document') continue;
    documents.set(node['@id'], {...node, roomIds: []});
  }
  const building = nodes.find(n => n['@type'] === 'bot:Building');
  const rooms = {};
  const floors = [building.floor].flat().map(ref => byId.get(ref));
  for (const floor of floors) for (const id of floor.spaces) {
    const room = byId.get(id);
    const key = id.replace(/^demo:/, '');
    const docs = [];
    for (const ref of new Set(room.source || [])) {
      const doc = documents.get(ref);
      if (!doc) continue;
      doc.roomIds.push(key);
      docs.push(doc);
    }
    rooms[key] = {...room, floor:floor.name, floorId:floor['@id'].split(':').pop(), docs, area: room.areaM2.toLocaleString('sv')+' m²',
      technical: [['Ventilation',room.ventilation],['Uppvärmning',room.heating],[room.missing,null]]};
  }
  const levels = floors.map(f => ({
    id: f['@id'].split(':').pop(), name: f.name,
    rooms: Object.fromEntries(f.spaces.map(ref => {
      const key = ref.replace(/^demo:/,'');
      return [key,rooms[key]];
    }))
  }));
  // The IFC is the source for every space in its own model. Keep demo navigation separate.
  const catalogRooms={...rooms};
  const source=[...documents.values()].find(doc=>doc.file===ifcUrl);
  // The drawings are references for the model. Only sheets containing a floor plan
  // are included in room results, and their connection is via the storey.
  const refs=(source?.references||[]).map(id=>documents.get(id)).filter(Boolean);
  for(const d of refs)d.isReference=true;
  const plans=refs.filter(d=>model?.floors.some(f=>d.floorPlans?.includes(f.floor)));
  for(const d of plans)d.viaFloor=d.floorPlans.join(' / ');
  if(model&&source)for(const space of model.spaces){
    const key='ifc-'+space.guid;
    catalogRooms[key]={number:space.code,name:space.label,floor:space.floor,function:space.objectType};
    source.roomIds.push(key);
    for(const d of plans)if(d.floorPlans.includes(space.floor))d.roomIds.push(key);
  }
  const graph=knowledge(byId,documents);
  return {graph,rooms,catalogRooms,levels,documents:[...documents.values()]};
}

export async function readGraph() {
  const response = await fetch('./data/demo/rooms.jsonld');
  if (!response.ok) throw Error('Kunde inte läsa rumsregistret');
  const model=await loadHusH().catch(err=>{console.warn('IFC saknas i rumsfiltret',err);return null});
  const extra=await fetch('./data/hus-h/graph.jsonld');
  return indexGraph([...(await response.json())['@graph'],...(await extra.json())['@graph']],model);
}
