import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {parseHusH,ifcUrl,sides} from '../ifc-data.js';
import {orderSides} from '../ifc-render.js';
const source=readFileSync(new URL('../'+ifcUrl,import.meta.url),'utf8');
const model=parseHusH(source);
test('Read unmodified Hus H spatial draft and all property sets',()=>{
  assert.equal(createHash('sha256').update(source).digest('hex'),'80dfe8bb676becdd40cb8aa2c97b984dd46f33f3e4576409ea7355269a03006a');
  assert.equal(model.building,'Hus H');
  assert.equal(model.floor,'Plan 1');
  assert.equal(model.spaces.length,15);
  assert.deepEqual(model.zones.map(z=>z.spaces.length),[5,5,5]);
  assert.equal(new Set(model.zones.flatMap(z=>z.spaces)).size,15);
  const all=[...model.spaces,...model.zones];
  assert.equal(new Set(all.map(o=>o.guid)).size,18);
  assert.equal(all.flatMap(o=>Object.keys(o.sets)).length,63);
  assert.equal(all.flatMap(o=>Object.values(o.props)).length,177);
  assert.equal(model.spaces.filter(o=>o.props.DrawingArea_m2==null).length,6);
  assert.doesNotMatch(source,/=IFCWALL/);
});
test('Kitchen side metrics are derived from the extrusion, with separate source floor areas',()=>{
  const kitchen=model.spaces.find(o=>o.code==='APT-001-R03');
  assert.equal(kitchen.height,2.4);
  assert.equal(kitchen.props.DrawingArea_m2,13);
  assert.equal(kitchen.props['gross floor area'],9.65);
  assert.equal(sides(kitchen)[2].area.toFixed(2),'7.64');
  assert.equal(sides(kitchen)[1].area.toFixed(2),'7.28');
  for(const o of model.spaces)assert.ok(sides(o).every(s=>s.length>0&&s.area===s.length*o.height));
});
test('Overlapping side faces are painted from back to front',()=>{
  const faces=[2,3,1].map(n=>({left:0,right:10,depth:()=>n}));
  assert.deepEqual(orderSides(faces).map(f=>f.depth(1)),[1,2,3]);
});
