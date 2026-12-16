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
  const catalogRooms={};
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
  return {graph,catalogRooms,documents:[...documents.values()]};
}

export async function readGraph() {
  const response = await fetch('./data/demo/rooms.jsonld?v=hus7');
  if (!response.ok) throw Error('Kunde inte läsa rumsregistret');
  const model=await loadHusH().catch(err=>{console.warn('IFC saknas i rumsfiltret',err);return null});
  const extra=await fetch('./data/hus-h/graph.jsonld?v=bath8');
  return indexGraph([...(await response.json())['@graph'],...(await extra.json())['@graph']],model);
}
