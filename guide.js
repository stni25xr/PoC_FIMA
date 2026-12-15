// The videos play from their original host. Never store tracking parameters or media locally.
const chapters = [
  [3,'Navigera i modellen'],[22,'Följ en länk'],[9,'Jämför ritningar'],[4,'Välj modellager'],
  [10,'Dölj objekt'],[6,'Visa ett objekt separat'],[11,'Skär genom modellen'],
  [12,'Sök och filtrera'],[8,'Taggar i planvyn'],[2,'Välj mätplan'],[5,'Använd mätverktyg'],
  [13,'Mät i ett punktmoln'],[23,'Ta fram mängder'],[14,'Läs mängdlistan'],
  [15,'Spara en vy'],[7,'Checklistor för objekt'],[17,'Hantera ärenden'],[18,'Få överblick över ärenden'],
  [19,'Använd QR-koder'],[20,'Visa armering'],[21,'Infrastruktur']
];
const modal=document.querySelector('#guide');
const original='https://guides.ncc.com/5634.guide';
let selected=0;
function launch(){
  modal.innerHTML=`
   <header class="guide-head"><div class="brand">${document.querySelector('.topbar .brand').innerHTML}</div>
    <h2 id="guide-title">Guide</h2><button class="icon-btn" aria-label="Stäng guiden">×</button></header>
   <div class="guide-layout">
     <aside><div class="guide-label">StreamBIM · 21 avsnitt</div><nav aria-label="Videoavsnitt"></nav></aside>
     <section>
      <h3 aria-live="polite"></h3>
      <div class="guide-video"><video controls playsinline preload="metadata"></video>
       <div class="offline" hidden>Videon kunde inte laddas här. <a href="${original}" target="_blank" rel="noopener noreferrer">Öppna originalguiden</a></div>
      </div>
      <div class="guide-actions"><label><input type="checkbox"> Spela nästa automatiskt</label>
      <button class="secondary nextclip">Nästa avsnitt</button></div>
      <p class="source-note">Filmer från <a href="${original}" target="_blank" rel="noopener noreferrer">NCC Field · StreamBIM</a>. Vissa funktioner finns bara i StreamBIM.</p>
     </section>
   </div>
   <div class="quick-start"><strong>I FIMA</strong> Klicka på ett rum eller en sidoyta i Hus H. Välj Isolera rum för att se alla sidor. <a href="#byggnad">Utforska byggnaden</a></div>`;
  modal.querySelector('.icon-btn').onclick=()=>modal.close();
  modal.querySelector('.quick-start a').onclick=()=>modal.close();
  const tabs=modal.querySelector('nav'),player=modal.querySelector('video'),offline=modal.querySelector('.offline');
  const next=modal.querySelector('.nextclip');
  function choose(index,play=false){
    selected=index;
    const [file,label]=chapters[index];
    modal.querySelector('h3').textContent=(index+1)+'. '+label;
    Array.from(tabs.children).forEach((el,i)=>el.setAttribute('aria-current',String(i===index)));
    tabs.children[index].scrollIntoView({block:'nearest',inline:'nearest'});
    next.disabled=index===chapters.length-1;
    offline.hidden=true;player.hidden=false;
    player.src='https://guides.ncc.com/media/20240314/5634/Step'+file+'.highlighted.mp4';
    if(play)player.play().catch(()=>{});
  }
  player.onerror=()=>{offline.hidden=false;player.hidden=true};
  next.onclick=()=>choose(selected+1,true);
  player.onended=()=>{if(!next.disabled&&modal.querySelector('input').checked)choose(selected+1,true)};
  chapters.forEach(([,title],index)=>{
    const button=document.createElement('button');
    button.innerHTML='<span>'+(index+1)+'</span>'+title;
    button.onclick=()=>choose(index,true);tabs.append(button);
  });
  modal.onclose=()=>{player.onerror=null;player.pause();player.removeAttribute('src');player.load();modal.replaceChildren()};
  modal.showModal();choose(selected);
}
document.querySelector('#guide-open').onclick=launch;
