// ArcGIS SceneView and Öxnehaga building footprints are reused from web-gis.
let sdkPromise;
function loadArcGIS(){
 if(sdkPromise)return sdkPromise;
 sdkPromise=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://js.arcgis.com/4.30/esri/themes/light/main.css';document.head.append(css);
  const script=document.createElement('script');script.src='https://js.arcgis.com/4.30/';script.onload=()=>resolve(window.require);script.onerror=()=>reject(new Error('ArcGIS SDK unavailable'));document.head.append(script);
 }).catch(error=>{sdkPromise=null;throw error});return sdkPromise;
}
function timed(promise,ms){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('ArcGIS loading timed out')),ms);promise.then(value=>{clearTimeout(timer);resolve(value)},error=>{clearTimeout(timer);reject(error)})})}
export function createGIS(container,{onSelect}){
 let disposed=false,view,highlight,clickHandle,fallback=false;const status=container.querySelector('.gis-status'),mapElement=container.querySelector('.gis-view');
 async function showFallback(){
  if(disposed||fallback)return;fallback=true;if(view){view.destroy();view=null}mapElement.replaceChildren();
  status.hidden=false;status.classList.add('gis-error');status.textContent='3D-kartan kunde inte laddas. En förenklad 2D-karta visas istället.';
  try{
   const response=await fetch('./data/Main_byggnad.geojson');if(!response.ok)throw Error('Building data unavailable');const data=await response.json();if(disposed)return;
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1000 650');svg.setAttribute('role','img');svg.setAttribute('aria-label','Förenklad karta över byggnader i Öxnehaga');svg.classList.add('gis-fallback');
   const extent={minX:14.251,maxX:14.276,minY:57.762,maxY:57.781},project=([x,y])=>[(x-extent.minX)/(extent.maxX-extent.minX)*1000,(extent.maxY-y)/(extent.maxY-extent.minY)*650];
   for(const feature of data.features){const geometry=feature.geometry;if(!geometry||!['Polygon','MultiPolygon'].includes(geometry.type))continue;const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
    for(const polygon of polygons){const ring=polygon[0];if(!ring?.length)continue;const coords=ring.map(project);if(!coords.some(([x,y])=>x>=0&&x<=1000&&y>=0&&y<=650))continue;const shape=document.createElementNS(ns,'polygon');shape.setAttribute('points',coords.map(p=>p.join(',')).join(' '));shape.setAttribute('tabindex','0');shape.setAttribute('role','button');shape.setAttribute('aria-label',feature.properties?.objekttyp||'Byggnad');const select=()=>{svg.querySelectorAll('.selected').forEach(el=>el.classList.remove('selected'));shape.classList.add('selected');onSelect(feature.properties||{})};shape.addEventListener('click',select);shape.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();select()}});svg.append(shape)}
   }mapElement.append(svg);
  }catch(error){if(!disposed)status.textContent='Kartan kunde inte laddas. Kontrollera internetanslutningen och ladda om sidan.';console.warn('Fallback map unavailable:',error)}
 }
 timed(loadArcGIS().then(require=>new Promise((resolve,reject)=>require(['esri/Map','esri/views/SceneView','esri/layers/GeoJSONLayer'],(Map,SceneView,GeoJSONLayer)=>resolve({Map,SceneView,GeoJSONLayer}),reject))),15000).then(async({Map,SceneView,GeoJSONLayer})=>{
  if(disposed||fallback)return;
  const footprints=new GeoJSONLayer({url:'./data/Main_byggnad.geojson',outFields:['*'],popupEnabled:false,elevationInfo:{mode:'on-the-ground'},renderer:{type:'simple',symbol:{type:'polygon-3d',symbolLayers:[{type:'extrude',size:5,material:{color:[148,163,184,0.8]},edges:{type:'solid',color:[255,255,255,0.6],size:0.5}}]}}});
  const boundary=new GeoJSONLayer({url:'./data/Oxnehaga-Area.geojson',popupEnabled:false,renderer:{type:'simple',symbol:{type:'simple-fill',color:[0,0,0,0],outline:{color:[251,146,60],width:2}}}});
  const map=new Map({basemap:'osm',ground:'world-elevation',layers:[footprints,boundary]});
  view=new SceneView({container:mapElement,map,camera:{position:{latitude:57.7688,longitude:14.26315,z:1600},tilt:40},popupEnabled:false});view.highlightOptions={color:'#58b47c',haloOpacity:.9,fillOpacity:.35};
  await timed(view.when(),20000);if(disposed||fallback)return;const layerView=await timed(view.whenLayerView(footprints),15000);if(disposed||fallback)return;
  status.hidden=true;clickHandle=view.on('click',async event=>{try{const hit=await view.hitTest(event,{include:[footprints]});if(disposed)return;const graphic=hit.results.find(r=>r.graphic?.layer===footprints)?.graphic;if(!graphic)return;if(highlight)highlight.remove();highlight=layerView.highlight(graphic);onSelect(graphic.attributes||{})}catch(error){console.warn('Could not select building:',error)}});
 }).catch(error=>{console.warn('3D map unavailable:',error);showFallback()});
 return {destroy(){disposed=true;if(clickHandle)clickHandle.remove();if(highlight)highlight.remove();if(view)view.destroy()}};
}
