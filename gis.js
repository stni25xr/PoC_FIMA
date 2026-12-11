// The map uses the same ArcGIS SceneView and Öxnehaga footprint data as web-gis.
let sdkPromise;
function loadArcGIS(){
 if(sdkPromise)return sdkPromise;
 sdkPromise=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://js.arcgis.com/4.30/esri/themes/light/main.css';document.head.append(css);
  const script=document.createElement('script');script.src='https://js.arcgis.com/4.30/';script.onload=()=>resolve(window.require);script.onerror=()=>reject(new Error('ArcGIS kunde inte laddas.'));document.head.append(script);
 });return sdkPromise;
}
export function createGIS(container,{onSelect}){
 let disposed=false,view,highlight,clickHandle;const status=container.querySelector('.gis-status');
 const showError=()=>{if(!disposed){status.textContent='Kartan kunde inte laddas. Kontrollera internetanslutningen och försök igen.';status.classList.add('gis-error')}};
 loadArcGIS().then(require=>new Promise((resolve,reject)=>require(['esri/Map','esri/views/SceneView','esri/layers/GeoJSONLayer'],(Map,SceneView,GeoJSONLayer)=>resolve({Map,SceneView,GeoJSONLayer}),reject))).then(async({Map,SceneView,GeoJSONLayer})=>{
  if(disposed)return;
  const footprints=new GeoJSONLayer({url:'./data/Main_byggnad.geojson',outFields:['*'],popupEnabled:false,elevationInfo:{mode:'on-the-ground'},renderer:{type:'simple',symbol:{type:'polygon-3d',symbolLayers:[{type:'extrude',size:5,material:{color:[148,163,184,0.8]},edges:{type:'solid',color:[255,255,255,0.6],size:0.5}}]}}});
  const boundary=new GeoJSONLayer({url:'./data/Oxnehaga-Area.geojson',popupEnabled:false,renderer:{type:'simple',symbol:{type:'simple-fill',color:[0,0,0,0],outline:{color:[251,146,60],width:2}}}});
  const map=new Map({basemap:'osm',ground:'world-elevation',layers:[footprints,boundary]});
  view=new SceneView({container:container.querySelector('.gis-view'),map,camera:{position:{latitude:57.7688,longitude:14.26315,z:1600},tilt:40},popupEnabled:false});
  view.highlightOptions={color:'#58b47c',haloOpacity:.9,fillOpacity:.35};
  await view.when();if(disposed){view.destroy();return}status.hidden=true;
  const layerView=await view.whenLayerView(footprints);if(disposed)return;
  clickHandle=view.on('click',async event=>{try{const hit=await view.hitTest(event,{include:[footprints]});if(disposed)return;const graphic=hit.results.find(r=>r.graphic?.layer===footprints)?.graphic;if(!graphic)return;if(highlight)highlight.remove();highlight=layerView.highlight(graphic);onSelect(graphic.attributes||{});}catch(error){console.warn('Kunde inte välja byggnaden:',error)}});
 }).catch(error=>{console.warn('GIS-kartan kunde inte laddas:',error);showError()});
 return {destroy(){disposed=true;if(clickHandle)clickHandle.remove();if(highlight)highlight.remove();if(view)view.destroy()}};
}
