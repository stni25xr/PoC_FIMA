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
export function createGIS(container,{onSelect,onError}){
 let disposed=false,view,highlight,clickHandle,fallback=false;const status=container.querySelector('.gis-status'),mapElement=container.querySelector('.gis-view');
 function showFallback(){if(!disposed){fallback=true;onError()}}
 timed(loadArcGIS().then(require=>new Promise((resolve,reject)=>require(['esri/Map','esri/views/SceneView','esri/layers/GeoJSONLayer'],(Map,SceneView,GeoJSONLayer)=>resolve({Map,SceneView,GeoJSONLayer}),reject))),7000).then(async({Map,SceneView,GeoJSONLayer})=>{
  if(disposed||fallback)return;
  const footprints=new GeoJSONLayer({url:'./data/Main_byggnad.geojson',outFields:['*'],popupEnabled:false,elevationInfo:{mode:'on-the-ground'},renderer:{type:'simple',symbol:{type:'polygon-3d',symbolLayers:[{type:'extrude',size:5,material:{color:[148,163,184,0.8]},edges:{type:'solid',color:[255,255,255,0.6],size:0.5}}]}}});
  const boundary=new GeoJSONLayer({url:'./data/Oxnehaga-Area.geojson',popupEnabled:false,renderer:{type:'simple',symbol:{type:'simple-fill',color:[0,0,0,0],outline:{color:[251,146,60],width:2}}}});
  const map=new Map({basemap:'osm',ground:'world-elevation',layers:[footprints,boundary]});
  view=new SceneView({container:mapElement,map,camera:{position:{latitude:57.7696,longitude:14.2682,z:580},tilt:40},popupEnabled:false});view.highlightOptions={color:'#58b47c',haloOpacity:.9,fillOpacity:.35};
  await timed(view.when(),20000);if(disposed||fallback)return;const layerView=await timed(view.whenLayerView(footprints),15000);if(disposed||fallback)return;
  status.hidden=true;clickHandle=view.on('click',async event=>{try{const hit=await view.hitTest(event,{include:[footprints]});if(disposed)return;const graphic=hit.results.find(r=>r.graphic?.layer===footprints)?.graphic;if(!graphic)return;if(highlight)highlight.remove();highlight=layerView.highlight(graphic);onSelect(graphic.attributes||{})}catch(error){console.warn('Could not select building:',error)}});
 }).catch(error=>{console.warn('3D map unavailable:',error);showFallback()});
 return {destroy(){disposed=true;if(clickHandle)clickHandle.remove();if(highlight)highlight.remove();if(view)view.destroy()}};
}
