import {renderFocus,resolveSelection} from './focus.js?v=focus10';
import {loadHusH} from './ifc-data.js';
import {createGIS,icon} from './gis.js?v=ac35f4e';
import {readGraph} from './linked.js?v=bath8';
import {archiveView} from './archive.js';
import {showSpec} from './knowledge.js?v=groups1';
import {showSheet} from './sheet.js?v=ac35f4e';
import {husViewer} from './ifc-viewer.js?v=bath8';
const {graph,catalogRooms,documents}=await readGraph().catch(error=>{
 document.querySelector('#content').textContent='Rumsregistret kunde inte öppnas. Ladda om sidan eller starta via webbservern.';
 throw error;
});
const main=document.querySelector('#content'), crumbBuilding=document.querySelector('#crumb-building'), crumbRoom=document.querySelector('#crumb-room'), crumbSep=document.querySelector('#crumb-sep');
let scene=null;
const demoTeamsMessages=[];
const building = {number:'1001', name:'Hus H', manager:'Anna Andersson', email:'anna.andersson@example.com', phone:'010-000 00 00'};
const husModel=await loadHusH().catch(()=>null);
let currentRoute=null;const routeHistory=[];let backNavigation=false;
const backButton=document.querySelector('#page-back');
// Keep the selected object as the return destination for both Back controls.
main.addEventListener('click',event=>{
 const link=event.target.closest('.focus-open');
 if(!link||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
 currentRoute=link.hash.replace('#fokus?', '#byggnad?');
 history.replaceState(null,'',currentRoute);
});
backButton.addEventListener('click',()=>{
 let target=routeHistory.pop();
 if(!target && currentRoute.startsWith('#fokus?'))target=currentRoute.replace('#fokus?', '#byggnad?');
 if(!target && currentRoute!=='#karta')target='#karta';
 if(target){backNavigation=true;location.hash=target}
});
function route(){
 let [view,key]=location.hash.slice(1).split('?')[0].split('/');
 if(view==='rum'||(view==='byggnad'&&key)){
   history.replaceState(null,'',key==='floor2'?'#byggnad?plan=2':'#byggnad');
   view='byggnad';
 }
 if(!['karta','byggnad','sok','ritningar','fokus'].includes(view))view='karta';
 const nextRoute=location.hash||'#karta';
 if(currentRoute && currentRoute!==nextRoute && !backNavigation){
   if(routeHistory.at(-1)===nextRoute)routeHistory.pop();
   else routeHistory.push(currentRoute);
 }
 backNavigation=false;
 currentRoute=nextRoute;
 backButton.disabled=view==='karta'&&!routeHistory.length;
 crumbBuilding.href='#byggnad';
 crumbBuilding.style.display=['byggnad','fokus'].includes(view)?'':'none';
 document.querySelector('#building-sep').style.display=crumbBuilding.style.display;
 crumbSep.style.display='none';
 crumbRoom.textContent='';
 document.querySelectorAll('[data-nav]').forEach(a=>{
   const active=a.dataset.nav===(view==='fokus'?'byggnad':view);
   a.classList.toggle('active',active);
   if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 if(scene){scene.destroy();scene=null}
 document.body.classList.toggle('map-page',view==='karta');
 if(view==='karta')mapView();
 else if(view==='fokus')focusView();
 else if(view==='byggnad')scene=husViewer(main,new URLSearchParams(location.hash.split('?')[1]),graph,showDoc);
 else if(view==='sok')searchView();
 else archiveView(main,documents,catalogRooms,showDoc,key);
 window.scrollTo(0,0);
}
function focusView(){
 const q=new URLSearchParams(location.hash.split('?')[1]);
 const face=resolveSelection(husModel,graph,q);
 if(!face){
   main.innerHTML='<p>Objektet hittades inte i Hus H.</p><a class="secondary" href="#byggnad">Välj rum i modellen</a>';
   return;
 }
 crumbBuilding.href='#byggnad?plan='+face.object.props.Level;
 crumbSep.style.display='';
 scene=renderFocus(main,graph,face,catalogRooms,showDoc,q,husModel);
 crumbRoom.textContent=scene.title;
}
function mapView(){scene=createGIS(main)}
function searchView(){
 main.innerHTML=`<div class="heading"><div><span class="eyebrow">FASTIGHETER & KONTAKTER</span><h1>Sök fastighet</h1><p class="sub">Hitta en byggnad och se vem som ansvarar för den.</p></div><span class="pill">Fiktiva exempeluppgifter</span></div><div class="search-layout"><section class="card search-card"><label class="search-label" for="building-search">Sök på byggnadsnummer, namn eller förvaltare</label><div class="search-field"><span aria-hidden="true">⌕</span><input id="building-search" type="search" placeholder="Till exempel 1001 eller Hus H" autocomplete="off"></div><p class="result-count" id="result-count" role="status" aria-live="polite"></p><div id="search-results"></div></section><aside class="card team-card teams-panel"><div class="teams-top"><div><span class="eyebrow">SAMARBETE</span><h2>Microsoft Teams</h2></div><a class="teams-open" href="https://teams.microsoft.com/" rel="noopener noreferrer">Öppna Teams</a></div><div class="teams-demo-label">Exempelvy · inte ansluten till Microsoft Teams</div><div class="teams-contact"><span class="teams-avatar">AA</span><div><strong>Anna Andersson</strong><small>Fastighetsförvaltare · fiktiv kontakt</small></div></div><div class="teams-chat" id="teams-messages" aria-live="polite"><div class="teams-day">Exempelkonversation</div><div class="teams-message incoming"><strong>Anna Andersson</strong><p>Hej! Hör gärna av dig om du har frågor om Hus H.</p></div></div><form id="teams-demo-form" class="teams-composer"><label class="search-label" for="teams-demo-input">Prova att skriva ett exempelmeddelande</label><textarea id="teams-demo-input" rows="2" maxlength="500" placeholder="Skriv ett exempelmeddelande..." required></textarea><button type="submit" class="teams-send">Lägg till exempel</button></form><p class="teams-note">Exempelmeddelanden visas bara under besöket och skickas inte. Använd Öppna Teams för att kontakta någon på riktigt.</p></aside></div>`;
 const input=document.querySelector('#building-search'), results=document.querySelector('#search-results'),count=document.querySelector('#result-count');
 function filter(){const query=input.value.trim().toLocaleLowerCase('sv');const match=[building.number,building.name,building.manager,building.email,building.phone].some(v=>v.toLocaleLowerCase('sv').includes(query));count.textContent=match?'1 fastighet':'Inga fastigheter hittades';results.innerHTML=match?`<article class="result-card"><div class="result-header"><div><span class="eyebrow">BYGGNAD ${building.number}</span><h2>${building.name}</h2><p>Plan 1 och 2 · 34 rum</p></div><span class="result-icon" aria-hidden="true">⌂</span></div><div class="divider"></div><span class="eyebrow">ANSVARIG FASTIGHETSFÖRVALTARE</span><div class="manager"><span class="avatar" aria-hidden="true">AA</span><div><strong>${building.manager}</strong><span>Fastighetsförvaltare</span></div></div><div class="contact-details"><div><span>E-post</span><strong>${building.email}</strong></div><div><span>Telefon</span><strong>${building.phone}</strong></div></div><a class="secondary" href="#byggnad">Öppna byggnad</a></article>`:'<div class="empty-state">Prova ett annat nummer, namn eller sökord.</div>'}
 input.addEventListener('input',filter);filter();
 const chat=document.querySelector('#teams-messages');function renderTeamsMessages(){chat.querySelectorAll('.outgoing').forEach(el=>el.remove());for(const message of demoTeamsMessages){const item=document.createElement('div');item.className='teams-message outgoing';const label=document.createElement('strong');label.textContent='Du · exempel';const content=document.createElement('p');content.textContent=message;item.append(label,content);chat.append(item)}chat.scrollTop=chat.scrollHeight}renderTeamsMessages();document.querySelector('#teams-demo-form').addEventListener('submit',event=>{event.preventDefault();const field=document.querySelector('#teams-demo-input'),value=field.value.trim();if(!value)return;demoTeamsMessages.push(value);field.value='';renderTeamsMessages()});
}
function showDoc(d){
 const modal=document.querySelector('#preview'),pdf=d.format==='PDF';
 document.querySelector('#preview-title').textContent=d.name;
 modal.classList.toggle('sheet',!!d.preview);
 if(d.fictional)return showSpec(modal,d,catalogRooms);
 if(d.preview)return showSheet(modal,d,d.showFloor||catalogRooms[d.selectedRoom]?.floor);
 const content=document.querySelector('#preview-content');
 content.replaceChildren();
 function add(tag,cls,value){
  const node=document.createElement(tag);node.className=cls;node.textContent=value;content.append(node);return node
 }
 add('p','pdf-note',[d.project,d.category,d.roomIds.length>6?d.roomIds.length+' rum':d.roomIds.length?d.roomIds.map(key=>catalogRooms[key].number+' '+catalogRooms[key].name).join(', '):'Utan rumskoppling'].join(' · '));
 add('p','meta',[d.description,d.discipline,d.date,d.revision?'Rev. '+d.revision:'Revision saknas'].join(' · '));
 if(d.originalTitle) add('p','file-location',d.originalTitle+' · '+d.projectTitle+' · Nr '+d.number+' · '+d.pages+' sidor');
 else add('p','file-location','Filplats · '+(d.origin||d.file));
 if(pdf){
  const frame=add('iframe','pdf-frame','');frame.title='Förhandsvisning av '+d.name;frame.src=d.file+'#view=FitH';
 }
 if(d.format==='IFC'){
  const view=add('a','secondary','Öppna i Utforska byggnaden');
  view.href='#byggnad'+(d.selectedRoom?.startsWith('ifc-')?'?room='+d.selectedRoom.slice(4):'');view.onclick=()=>modal.close();
  if(d.references?.length){
   const refs=add('a','secondary','Dokument och Ritningar ('+d.references.length+')');
   refs.href='#ritningar/hus-h';refs.onclick=()=>modal.close();
  }
 }
 const link=add('a','primary','Hämta '+d.name);
 link.href=d.file;
 link.download=d.name;
 modal.showModal();
}
// Keep the sheet zoom and room selection mounted underneath the PDF.
const reader=document.querySelector('#pdf-reader');
document.querySelector('#preview-content').addEventListener('click',event=>{
 const link=event.target.closest('a[data-read-pdf]');
 if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 const frame=document.createElement('iframe');
 frame.className='pdf-frame';
 frame.title=document.querySelector('#preview-title').textContent;
 frame.src=link.href;
 reader.querySelector('a').href=link.href.split('#')[0];
 reader.append(frame);
 reader.showModal();
});
reader.onclose=()=>reader.querySelector('iframe')?.remove();
document.querySelector('#preview').onclose=()=>document.querySelector('#preview-content').replaceChildren();
document.querySelector('#close-preview').onclick=()=>document.querySelector('#preview').close();
document.querySelectorAll('[data-icon]').forEach(a=>a.insertAdjacentHTML('afterbegin',icon(a.dataset.icon,19)));
if(!location.hash)history.replaceState(null,'','#karta');
window.addEventListener('hashchange',route);route();
