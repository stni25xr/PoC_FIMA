const collator = new Intl.Collator('sv', {numeric:true, sensitivity:'base'});
export const compare = (a,b) => collator.compare(a,b);
const normalize = s => s.toLocaleLowerCase('sv').normalize('NFD').replace(/\p{M}/gu,'');
export const pageSize = 50;

export function catalog(documents, rooms) {
  return documents.map(doc => {
    const {name,description,project,discipline,category,format,date,revision,file,origin,roomIds} = doc;
    const room = doc.fictional&&doc.scope==='Hela huset'?'Hela huset':doc.viaFloor?'Via '+doc.viaFloor.toLowerCase():roomIds.length>6?roomIds.length+' rum':roomIds.map(key => rooms[key].number).join(', ') || '–';
    const details = roomIds.flatMap(key => [rooms[key].number,rooms[key].name,rooms[key].function,rooms[key].floor]);
    const search = normalize([name,...(doc.entries||[]).flatMap(e=>[e.sheet.section,...e.sheet.fields.map(f=>f.value)]),description,project,discipline,category,format,date,revision,
      revision && 'rev '+revision,file,origin,room,doc.number,doc.originalTitle,doc.projectTitle,doc.propertyName,doc.jobNumber,doc.drawingType,doc.authorOrg,...(doc.floorPlans||[]),...details].join(' '));
    return {...doc,room,search};
  });
}

export function queryCatalog(rows, filters, sort, ascending, page) {
  const terms = normalize(filters.text || '').match(/\bplan\s+\d+\b|\S+/g) || [];
  const hits = rows.filter(row => {
    if (filters.room === 'unlinked' ? row.roomIds.length :
      filters.room && !row.roomIds.includes(filters.room)) return false;
    return ['project','discipline','format'].every(key => !filters[key] || filters[key] === row[key])
      && terms.every(term => /^plan\s+\d+$/.test(term)
        ? new RegExp('\\bplan\\s+'+term.split(/\s+/)[1]+'\\b').test(row.search)
        : row.search.includes(term));
  });
  hits.sort((a,b) => {
    const x = a[sort], y = b[sort];
    if (!x || !y) return Number(!x) - Number(!y);
    return (ascending ? 1 : -1)*compare(x,y) || compare(a.name,b.name);
  });
  const pages = Math.max(1,Math.ceil(hits.length/pageSize));
  const current = Math.min(Math.max(1,page),pages);
  const start = (current-1)*pageSize;
  return {total:hits.length, pages, current, start, items:hits.slice(start,start+pageSize)};
}
