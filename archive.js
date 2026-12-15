import {catalog,compare,queryCatalog} from './catalog.js';
import {icon} from './gis.js';

const columns = [
  ['name','Filnamn'],['format','Filtyp'],['description','Beskrivning'],
  ['discipline','Disciplin'],['project','Projekt'],['room','Rum'],
  ['date','Datum'],['revision','Rev.']
];
const blank = () => ({text:'',project:'',room:'',discipline:'',format:''});
const archiveState = {filters:blank(), sort:'name', ascending:true, page:1};

export function archiveView(main, docs, rooms, open, initialRoom) {
  if(initialRoom==='hus-h'||initialRoom==='beskrivningar'){
    archiveState.filters={...blank(),project:'Hus H',format:'PDF',text:initialRoom==='hus-h'?'Relationshandling':'Fiktiv beskrivning'};
    archiveState.sort='name';archiveState.ascending=true;archiveState.page=1;
  }else if(initialRoom&&Object.hasOwn(rooms,initialRoom)){
    archiveState.filters={...blank(),room:initialRoom};
    archiveState.page=1;
  }
  main.innerHTML = '<section class="catalogue"></section>';
  render(main.firstElementChild,docs,rooms,open,archiveState,false);
}

export function roomDocuments(container, docs, rooms, open) {
  container.classList.add('catalogue');
  render(container,docs,rooms,open,{filters:blank(),sort:'name',ascending:true,page:1},true);
}

function render(container,docs,rooms,open,state,inRoom) {
  const rows = catalog(docs,rooms);
  const heading = inRoom ? '<h2>Relaterade dokument</h2>' : '<h1>Dokument och Ritningar</h1>';
  const fields = inRoom ? columns.filter(([key])=>!['room','project'].includes(key)) : columns;
  const showFilters = !inRoom || rows.length > 10;
  container.innerHTML = `
    <div class="catalog-title">${heading}<span class="doc-count" role="status"></span></div>
    <div class="filter-strip" ${showFilters?'':'hidden'}>
      <label class="catalog-search">${icon('search',18)}
        <input type="search" aria-label="Sök i filnamn och metadata" placeholder="Sök filnamn eller metadata" autocomplete="off">
      </label>
      <button class="clear-filters" type="button">Rensa</button>
    </div>
    <div class="doc-scroll" tabindex="0" role="region" aria-label="Dokumentlista">
      <table class="doc-grid" aria-label="Dokument och Ritningar">
        <thead><tr></tr></thead><tbody></tbody>
      </table>
    </div>
    <div class="doc-pages" hidden>
      <button type="button" class="prev">Föregående</button>
      <span></span>
      <button type="button" class="next">Nästa</button>
    </div>`;
  const $ = sel => container.querySelector(sel);
  const filterBar = $('.filter-strip'), reset = $('.clear-filters'), search = $('input');
  const controls = new Map([['text',search]]);
  search.value = state.filters.text;
  const selects = [
    ['project','Alla projekt'],['room','Alla rum'],['discipline','Alla discipliner'],['format','Alla filtyper']
  ];
  for (const [key,label] of selects) {
    if (!showFilters || (inRoom && ['project','room'].includes(key))) continue;
    const select = document.createElement('select');
    select.setAttribute('aria-label',fields.find(([k])=>k===key)[1]);
    select.add(new Option(label,''));
    if (key === 'room') {
      for (const [id,r] of Object.entries(rooms)) select.add(new Option(r.number+' '+r.name,id));
      select.add(new Option('Utan rumskoppling','unlinked'));
    } else {
      for (const value of [...new Set(rows.map(r=>r[key]).filter(Boolean))].sort(compare))
        select.add(new Option(value,value));
    }
    select.value = state.filters[key];
    controls.set(key,select);
    filterBar.insertBefore(select,reset);
  }
  for (const [key,control] of controls) {
    control.addEventListener(key==='text'?'input':'change',()=>{
      state.filters[key]=control.value;
      state.page=1;
      update();
    });
  }
  reset.onclick=()=>{
    state.filters=blank();
    for (const control of controls.values()) control.value='';
    state.page=1;update();search.focus();
  };
  const heads = new Map();
  for (const [key,label] of fields) {
    const th=document.createElement('th');
    th.scope='col';th.dataset.key=key;
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.title='Sortera efter '+label;
    button.onclick=()=>{
      state.ascending = state.sort===key ? !state.ascending : key!=='date';
      state.sort=key;state.page=1;update();
    };
    th.append(button);$('thead tr').append(th);heads.set(key,th);
  }
  $('.prev').onclick=()=>{state.page--;update()};
  $('.next').onclick=()=>{state.page++;update()};

  function update() {
    const {total,pages,current,start,items} = queryCatalog(rows,state.filters,state.sort,state.ascending,state.page);
    state.page=current;
    const filtered = Object.values(state.filters).some(Boolean);
    reset.disabled=!filtered;
    $('.doc-count').textContent = filtered ? total+' av '+rows.length+' dokument' : total+' dokument';
    for (const [key,th] of heads) {
      if (key===state.sort) th.setAttribute('aria-sort',state.ascending?'ascending':'descending');
      else th.removeAttribute('aria-sort');
    }
    const body=$('tbody');
    body.replaceChildren();
    for (const doc of items) {
      const tr=body.insertRow();
      for (const [key] of fields) {
        const td=tr.insertCell();
        const value=doc[key] || '–';
        td.title=key==='room'&&doc.viaFloor?'Ritningen visar '+doc.viaFloor+' i Hus H':key==='room' ? doc.roomIds.map(id=>rooms[id].number+' '+rooms[id].name).join(', ')||'Utan rumskoppling' : value;
        if (key==='name') {
          const btn=document.createElement('button');
          btn.type='button';btn.className='doc-open';btn.textContent=value;
          btn.onclick=()=>open({...doc,selectedRoom:state.filters.room});
          td.append(btn);
        } else if (key==='format') {
          const badge=document.createElement('span');
          badge.className='format-code';badge.dataset.format=value;badge.textContent=value;td.append(badge);
        } else td.textContent=value;
      }
    }
    if (!total) {
      const cell=body.insertRow().insertCell();
      cell.colSpan=fields.length;cell.className='no-docs';
      cell.textContent=filtered?'Inga träffar. Ändra sökningen eller rensa filtren.':'Inga dokument.';
    }
    $('.doc-scroll').scrollTop=0;
    $('.doc-pages').hidden=pages===1;
    $('.doc-pages span').textContent=(start+1)+'–'+(start+items.length)+' av '+total;
    $('.prev').disabled=current===1;$('.next').disabled=current===pages;
  }
  update();
}
