import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {parseHusH,ifcUrl,sides} from '../ifc-data.js';
import {orderSides} from '../ifc-render.js';
const source=readFileSync(new URL('../'+ifcUrl,import.meta.url),'utf8');
const model=parseHusH(source);
test('IFC spatial aggregation, units and floor placement',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),'dfa1dea3ddbbb3c6be5bfa92312cd047425da5887835c1e6712e1fde8e52e7b6');
  assert.equal(model.building,'Hus H');
  assert.deepEqual(model.floors.map(f=>[f.floor,f.elevation,f.spaces.length]),[['Plan 1',0,16],['Plan 2',2.92,18]]);
  assert.deepEqual(model.zones.map(z=>z.spaces.length),[5,5,6,6,6,6]);
  assert.equal(new Set(model.spaces.map(o=>o.guid)).size,34);
  for(const o of model.spaces){
    assert.equal(o.height,o.label==='Badrum'?2.4:2.7);
    assert.equal(o.floor,'Plan '+o.props.Level);
    assert.equal(o.code,o.props.RoomNumber);
  }
});
test('Surface GUIDs, quantities and interpreted boundaries',()=>{
  const surfaces=model.spaces.flatMap(sides);
  assert.equal(new Set(surfaces.map(s=>s.guid)).size,258);
  assert.equal(surfaces.filter(s=>s.virtual).length,57);
  for(const o of model.spaces)for(const s of sides(o)){
    assert.ok(Math.abs(s.area-s.length*o.height)<.001);
    assert.ok(s.code.startsWith(o.code+'-Y'));
  }
});
test('Overlapping side faces are painted from back to front',()=>{
  const faces=[2,3,1].map(n=>({left:0,right:10,depth:()=>n}));
  assert.deepEqual(orderSides(faces).map(f=>f.depth(1)),[1,2,3]);
});
