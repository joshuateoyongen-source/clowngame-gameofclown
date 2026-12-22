/* Clown Game analytics. Local, event-driven, versioned storage. No network use. */
(() => {
  'use strict';
  const difficulty = Object.freeze({
    "A Fake":1,Akallopisos:4,Akindynos:2,Allardi:2,Annamensis:2,Barberi:2,
    Biaculeatus:1,Bicinctus:2,Chagosensis:3,Chrysargyrus:4,Chrysogaster:2,
    Chrysopterus:3,Clarkii:3,Ephippium:1,Epigrammata:1,Frenatus:3,Fuscocaudatus:2,
    Japonicus:3,Latezonatus:1,Laticlavius:3,Latifasciatus:2,Leucokranos:1,
    Maohiensis:3,Mccullochi:1,Melanopus:2,Milii:2,Nigripes:1,Ocellaris:2,
    Omanensis:2,Pacificus:4,Percula:2,Perideraion:1,Polymnus:2,Rubrocinctus:3,
    Sandarancinos:1,Sebae:2,Snyderi:1,Thiellei:1,Tricinctus:3
  });
  const names = Object.keys(difficulty);
  const aliases = new Map(names.map(n => [n.toLowerCase(), n]));
  aliases.set("it's a fake", "A Fake");
  aliases.set("latifaciatus", "Latifasciatus"); // spelling in the existing fish database
  aliases.set("sandaracinos", "Sandarancinos");
  const canonical = s => aliases.get(String(s || '').trim().toLowerCase());
  const modes = Object.freeze({
    free:'Free Play', beginner:'Clown Beginner', surviveal:'Clown Surviveal',
    cluny:'Cluny Court', point:'Point Party', chase:'Triggerfish Chase', partyduel:'Party Duels', fps:'Clown: Rogue Protocol'
  });
  const difficultyLabels = ['','Easy','Moderate','Challenging','Very challenging'];
  const modeKeys = Object.keys(modes);
  const colors = ['#40c8ad','#728cf2','#f5bc63','#f477a1','#80c8ff','#b5a3ff','#a9da86'];
  const diffColors = ['','#65d6a5','#82b9ff','#f5bc63','#fa8aa0'];
  const DB_NAME = 'clown-game-analytics-v1', FALLBACK = 'clown-analytics-event-v1:';
  let dbPromise, storageWarning = false, sequence = 0;
  const pending = new Set(), volatile = new Map(), recentIds = new Set();
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+(++sequence);
  function db() {
    if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
      const req = indexedDB.open(DB_NAME,1);
      req.onupgradeneeded = () => req.result.createObjectStore('events',{keyPath:'id'});
      req.onsuccess = () => { req.result.onversionchange=()=>req.result.close(); resolve(req.result); };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Analytics storage blocked'));
    }).catch(() => null);
    return dbPromise;
  }
  function writeFallback(e) {
    try { const key=FALLBACK+e.id; if (localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify(e)); }
    catch (_) { storageWarning=true; volatile.set(e.id,e); }
  }
  function record(mode,kind,data={},id=uid()) {
    const event = { ...data, id:String(id), mode, kind, at:Date.now() };
    if(recentIds.has(event.id))return event.id;
    recentIds.add(event.id);
    if(recentIds.size>512)recentIds.delete(recentIds.values().next().value);
    const work = (async () => {
      const database=await db();
      if (!database) { writeFallback(event); return; }
      try {
        await new Promise((resolve,reject) => {
          const tx=database.transaction('events','readwrite');
          const req=tx.objectStore('events').add(event);
          // A retry of the same online submission or result is not a new event.
          req.onerror = ev => { if(req.error?.name==='ConstraintError'){ev.preventDefault();ev.stopPropagation();} };
          tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
        });
      } catch (_) { writeFallback(event); }
    })().catch(()=>writeFallback(event));
    pending.add(work); work.finally(()=>pending.delete(work));
    return event.id;
  }
  function guess(mode,actual,chosen,ms,session,id) {
    const a=canonical(actual), g=canonical(chosen);
    if (!modes[mode]||!a||!g) return;
    return record(mode,'guess',{actual:a,chosen:g,correct:a===g,ms:Number.isFinite(ms)&&ms>=0?Math.round(ms):null,session:session||mode},id);
  }
  async function load() {
    await Promise.all([...pending]);
    const found=new Map();
    try {
      const database=await db();
      if(database) {
        const list=await new Promise((resolve,reject)=>{
          const req=database.transaction('events').objectStore('events').getAll();
          req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
        });
        for(const e of list) found.set(e.id,e);
      }
    } catch (_) { storageWarning=true; }
    try {
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key?.startsWith(FALLBACK)){
          const e=JSON.parse(localStorage.getItem(key));
          if(e?.id&&!found.has(e.id))found.set(e.id,e);
        }
      }
    } catch (_) { storageWarning=true; }
    for(const [id,e] of volatile) if(!found.has(id))found.set(id,e);
    return [...found.values()].sort((a,b)=>a.at-b.at);
  }
  window.clownAnalytics=Object.freeze({guess,record,session:uid});
  // Dashboard helpers. All aggregation/chart work happens only when the page is open.
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const $=id=>document.getElementById(id);
  const fmt=n=>Number(n||0).toLocaleString(undefined,{maximumFractionDigits:1});
  const percent=(n,d)=>d?100*n/d:0;
  const pct=(n,d)=>d?percent(n,d).toFixed(1)+'%':'—';
  const sum=(arr,key)=>arr.reduce((s,e)=>s+(Number(e[key])||0),0);
  const mean=(arr,key)=>arr.length?sum(arr,key)/arr.length:0;
  const euro=n=>'€'+Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const seconds=n=>Number.isFinite(n)?(n/1000).toFixed(2)+' s':'—';
  const duration=n=>`${Math.floor(n/3600000)}h ${Math.floor(n/60000)%60}m`;
  const count=(arr,kind)=>arr.filter(e=>e.kind===kind).length;
  const groups=(arr,key)=>{const m=new Map();for(const e of arr){const k=typeof key==='function'?key(e):e[key];if(!m.has(k))m.set(k,[]);m.get(k).push(e);}return m;};
  const correct=arr=>arr.filter(e=>e.correct).length;
  const guesses=arr=>arr.filter(e=>e.kind==='guess');
  function streak(arr,field='correct'){
    let best=0, current=0;
    const states=new Map();
    for(const e of arr){const k=e.session||e.mode;const n=e[field]?(states.get(k)||0)+1:0;states.set(k,n);best=Math.max(best,n);current=n;}
    return {best,current};
  }
  const text=(tag,txt,cls)=>el(tag,cls,txt);
  const empty=msg=>text('p',msg||'No recorded data for these filters yet.','ca-empty');
  function scoreCards(items){
    const grid=el('div','ca-kpis');
    for(const [label,value,details] of items){const card=el('div','ca-kpi');card.append(text('span',label,'ca-muted'),text('strong',String(value)));if(details)card.append(text('small',details));grid.append(card);}
    return grid;
  }
  function panel(title,content,sub){
    const card=el('section','ca-panel');card.append(text('h3',title));if(sub)card.append(text('p',sub,'ca-muted'));card.append(content);return card;
  }
  function grid(...children){const g=el('div','ca-grid');g.append(...children);return g;}
  function bars(items,{max,unit='',multi=false}={}){
    if(!items.length)return empty();
    const root=el('div','ca-bars');
    max=max||Math.max(1,...items.map(i=>multi?i.values.reduce((a,b)=>a+b,0):i.value));
    items.forEach((i,index)=>{
      const row=el('div','ca-bar-row');const header=el('div','ca-bar-label');
      header.append(text('span',i.label),text('strong',i.display??fmt(multi?i.values.reduce((a,b)=>a+b,0):i.value)+unit));
      const track=el('div','ca-bar-track');track.setAttribute('aria-hidden','true');
      const values=multi?i.values:[i.value];
      values.forEach((v,j)=>{const b=el('span');b.style.width=Math.max(0,Math.min(100,v/max*100))+'%';b.style.background=multi?['#40c8ad','#f47791'][j]:i.color||colors[index%colors.length];track.append(b);});
      row.append(header,track);root.append(row);
    });
    return root;
  }
  function donut(items,center,subtitle){
    const total=items.reduce((a,b)=>a+b.value,0);if(!total)return empty();
    const wrap=el('div','ca-donut-wrap'), ring=el('div','ca-donut');
    let offset=0;const slices=items.filter(x=>x.value>0).map((i,j)=>{const start=offset;offset+=i.value/total*100;return `${i.color||colors[j%colors.length]} ${start}% ${offset}%`;});
    ring.style.background='conic-gradient('+slices.join(',')+')';
    const hole=el('div','ca-donut-hole');hole.append(text('strong',center),text('span',subtitle));ring.append(hole);
    const legend=el('div','ca-legend');
    items.forEach((i,j)=>{const row=el('div','ca-key');const dot=el('i');dot.style.background=i.color||colors[j%colors.length];row.append(dot,text('span',i.label),text('strong',fmt(i.value)+' · '+pct(i.value,total)));legend.append(row);});
    wrap.append(ring,legend);return wrap;
  }
  // Native SVG, no external chart library or ongoing animations.
  function line(points,{max,unit='',label='Value'}={}){
    if(!points.length)return empty();
    const W=680,H=190,L=51,R=19,T=12,B=35, hi=max||Math.max(1,...points.map(p=>p.y));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('class','ca-line');svg.setAttribute('role','img');svg.setAttribute('aria-label',label+' over time. Latest: '+fmt(points.at(-1).y)+unit);
    function add(tag,attrs,txt){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;svg.append(n);return n;}
    const span=points.at(-1).x-points[0].x;
    const px=i=>L+(W-L-R)*(points.length===1?.5:span>0?(points[i].x-points[0].x)/span:i/(points.length-1)), py=v=>H-B-(H-B-T)*v/hi;
    for(let i=0;i<=4;i++){const y=py(hi*i/4);add('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'#2b4358'});add('text',{x:L-8,y:y+4,'text-anchor':'end',fill:'#a7bfd2','font-size':11},fmt(hi*i/4)+unit);}
    const path=points.map((p,i)=>(i?'L':'M')+px(i)+','+py(p.y)).join(' ');
    add('path',{d:path,fill:'none',stroke:'#55d7c2','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'});
    if(points.length===1)add('circle',{cx:px(0),cy:py(points[0].y),r:4,fill:'#55d7c2'});
    const indexes=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];
    indexes.forEach((i,j)=>{if(indexes.length===3&&j===1&&(px(i)-px(0)<96||px(points.length-1)-px(i)<96))return;add('text',{x:px(i),y:H-12,fill:'#a7bfd2','font-size':11,'text-anchor':indexes.length===1?'middle':j===0?'start':j===indexes.length-1?'end':'middle'},points[i].label);});
    const wrapper=el('div');wrapper.append(svg,text('p','Latest: '+fmt(points.at(-1).y)+unit,'ca-chart-note'));return wrapper;
  }
  function sample(points,max=160){if(points.length<=max)return points;return Array.from({length:max},(_,i)=>points[Math.round(i*(points.length-1)/(max-1))]);}
  const dayLabel=at=>new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'2-digit'});
  function cumulative(arr){
    let total=0;const days=groups(arr,e=>{const d=new Date(e.at);d.setHours(0,0,0,0);return +d;});
    return sample([...days].map(([x,g])=>({x,label:dayLabel(x),y:total+=g.length})));
  }
  function runningAccuracy(arr,field='correct',windowSize=50){
    let hits=0;const out=[];
    for(let i=0;i<arr.length;i++){hits+=arr[i][field]?1:0;if(i>=windowSize)hits-=arr[i-windowSize][field]?1:0;out.push({label:dayLabel(arr[i].at),x:arr[i].at,y:percent(hits,Math.min(i+1,windowSize))});}
    return sample(out);
  }
  function modeBar(arr,accuracy){return bars(modeKeys.filter(k=>selected.has(k)).map(k=>{const g=arr.filter(e=>e.mode===k);return {label:modes[k],value:accuracy?percent(correct(g),g.length):g.length,display:accuracy?pct(correct(g),g.length):fmt(g.length),color:colors[modeKeys.indexOf(k)]};}),{max:accuracy?100:undefined});}
  function stats(arr){
    const times=arr.filter(e=>Number.isFinite(e.ms));
    return {correct:correct(arr),incorrect:arr.length-correct(arr),best:streak(arr).best,times,avg:times.length?mean(times,'ms'):NaN,fastest:times.filter(e=>e.correct).reduce((n,e)=>Math.min(n,e.ms),Infinity)};
  }
  function overview(events){
    const g=guesses(events),s=stats(g);const difficultyBars=[1,2,3,4].map(d=>{const a=g.filter(e=>difficulty[e.actual]===d);return {label:d+' · '+difficultyLabels[d],values:[correct(a),a.length-correct(a)],display:fmt(correct(a))+' correct / '+fmt(a.length)+' guesses'};});
    content.append(scoreCards([['Total guesses',fmt(g.length)],['Correct guesses',fmt(s.correct)],['Overall accuracy',pct(s.correct,g.length)],[ 'Best correct streak',fmt(s.best)],['Species identified',new Set(g.filter(e=>e.correct).map(e=>e.actual)).size+' / '+names.length],['Average response',seconds(s.avg)],['Recorded game sessions',fmt(new Set(events.filter(e=>e.session&&['guess','gameStart','lessonStart','duelStart','runStart'].includes(e.kind)).map(e=>e.session)).size)]]));
    content.append(grid(panel('Correct vs incorrect',donut([{label:'Correct',value:s.correct,color:'#40c8ad'},{label:'Incorrect',value:s.incorrect,color:'#f47791'}],pct(s.correct,g.length),'accuracy')),panel('Accuracy by gamemode',modeBar(g,true))));
    content.append(panel('Accuracy trend',line(runningAccuracy(g),{max:100,unit:'%',label:'Rolling accuracy'}),'Rolling accuracy over the last 50 submitted guesses (or fewer at the start).'));
    content.append(grid(panel('Guesses by gamemode',modeBar(g,false)),panel('Results by difficulty',bars(difficultyBars,{multi:true}),'Green = correct · pink = incorrect')));
    content.append(panel('Cumulative guesses',line(cumulative(g),{label:'Cumulative guesses'}),'Within the selected time period.'));
  }
  const photoMap=new Map();
  function photo(name){
    if(!photoMap.size&&typeof fish!=='undefined')for(const f of fish){const n=canonical(f.species);if(n&&!photoMap.has(n))photoMap.set(n,f.image);}
    const src=photoMap.get(name);
    if(!src)return el('div','ca-photo-placeholder',name);
    const image=el('img','ca-photo');image.src=src;image.alt=name;image.loading='lazy';image.decoding='async';return image;
  }
  function speciesRows(g){
    const grouped=groups(g,'actual');
    return names.map(name=>{const list=grouped.get(name)||[],n=list.length,c=correct(list),d=difficulty[name],acc=percent(c,n);return {name,n,c,wrong:n-c,d,acc,mastery:acc*(.6+.1*d),gap:acc-[0,95,85,75,65][d]};});
  }
  function ranked(rows,title,limit,weak){
    const eligible=rows.filter(r=>r.n>=10).sort((a,b)=>weak?a.gap-b.gap||b.n-a.n||a.name.localeCompare(b.name):b.mastery-a.mastery||b.n-a.n||a.name.localeCompare(b.name)).slice(0,limit);
    const root=el('div','ca-rank-grid');
    for(const r of eligible){const card=el('article','ca-rank');const info=el('div');info.append(text('h4',r.name),text('strong',r.acc.toFixed(1)+'%'),text('p',difficultyLabels[r.d]+' · '+fmt(r.n)+' guesses','ca-muted'),text('small',weak?'Versus target: '+(r.gap>=0?'+':'')+r.gap.toFixed(1)+' percentage points':'Mastery: '+r.mastery.toFixed(1)));card.append(photo(r.name),info);root.append(card);}
    if(eligible.length<limit)root.append(empty(eligible.length?'More species need at least 10 guesses to qualify.':'At least 10 guesses of a species are needed to qualify.'));
    return panel(title,root,weak?'Ranked by accuracy relative to the difficulty-specific target.':'Ranked by accuracy × difficulty multiplier.');
  }
  function speciesPage(events){
    const rows=speciesRows(guesses(events));
    content.append(ranked(rows,'Top 3 most mastered clowns',3,false),ranked(rows,'2 species needing improvement',2,true));
    const tools=el('div','ca-table-tools'), search=el('input');search.type='search';search.placeholder='Search species';search.setAttribute('aria-label','Search species');
    const sorting=el('select');sorting.setAttribute('aria-label','Sort species');
    for(const [v,l] of [['name','Name A–Z'],['n','Most encounters'],['c','Most correct'],['wrong','Most incorrect'],['acc','Highest accuracy'],['mastery','Highest mastery'],['d','Highest difficulty'],['gap','Most below target']]){const o=el('option','',l);o.value=v;sorting.append(o);}
    tools.append(search,sorting);
    const scroll=el('div','ca-table-scroll'),table=el('table','ca-table'),thead=el('thead'),tr=el('tr'),tbody=el('tbody');
    const columns=[['Species','name'],['Difficulty','d'],['Guesses','n'],['Correct','c'],['Incorrect','wrong'],['Accuracy','acc'],['Mastery','mastery']];
    let sortKey='name',desc=false;
    columns.forEach(([label,key])=>{const th=el('th');const button=el('button','ca-sort',label);button.type='button';button.onclick=()=>{desc=sortKey===key?!desc:key!=='name';sortKey=key;sorting.value=key;draw();};th.append(button);tr.append(th);});thead.append(tr);table.append(thead,tbody);scroll.append(table);
    function draw(){tbody.replaceChildren();const data=rows.filter(r=>r.name.toLowerCase().includes(search.value.toLowerCase())).sort((a,b)=>{if(sortKey==='name')return (desc?-1:1)*a.name.localeCompare(b.name);if(!a.n&&b.n&&['acc','mastery','gap'].includes(sortKey))return 1;if(a.n&&!b.n&&['acc','mastery','gap'].includes(sortKey))return -1;return (desc?-1:1)*(a[sortKey]-b[sortKey])||a.name.localeCompare(b.name);});
      for(const r of data){const row=el('tr');const d=el('td'),badge=text('span',String(r.d),'ca-diff');badge.style.color=diffColors[r.d];badge.title=difficultyLabels[r.d];d.append(badge);
        const acc=el('td'), track=el('div','ca-mini-track'),fill=el('span');fill.style.width=r.acc+'%';track.append(fill);acc.append(text('span',r.n?r.acc.toFixed(1)+'%':'—'),track);
        row.append(text('td',r.name),d,text('td',fmt(r.n)),text('td',fmt(r.c)),text('td',fmt(r.wrong)),acc,text('td',r.n?r.mastery.toFixed(1):'—'));tbody.append(row);}
    }
    search.oninput=draw;sorting.onchange=()=>{sortKey=sorting.value;desc=!['name','gap'].includes(sortKey);draw();};draw();
    const body=el('div');body.append(tools,scroll);content.append(panel('All 39 species',body,'Difficulty 1 is easy; 4 is very challenging. Mastery multipliers: 0.70 / 0.80 / 0.90 / 1.00. Weakness targets: 95% / 85% / 75% / 65%. These are game-defined, not measured community averages.'));
  }
  function confusion(events){
    const g=guesses(events), matrix=new Map(),wrongPairs=new Map();
    for(const e of g){const key=e.actual+'|'+e.chosen;matrix.set(key,(matrix.get(key)||0)+1);if(!e.correct){const pair=[e.actual,e.chosen].sort().join('|');wrongPairs.set(pair,(wrongPairs.get(pair)||0)+1);}}
    const pairs=[...wrongPairs].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    const root=el('div','ca-pair-grid');
    for(const [key,n] of pairs.slice(0,2)){const [a,b]=key.split('|'),card=el('article','ca-pair'),photos=el('div','ca-pair-photos');for(const name of [a,b]){const x=el('div');x.append(photo(name),text('strong',name));photos.append(x);}card.append(photos,text('h4',fmt(n)+' mix-ups'),text('p',a+' → '+b+': '+fmt(matrix.get(a+'|'+b)), 'ca-muted'),text('p',b+' → '+a+': '+fmt(matrix.get(b+'|'+a)),'ca-muted'));root.append(card);}
    if(!pairs.length)root.append(empty('No incorrect species pairs recorded.'));
    content.append(panel('Most commonly confused pairs',root,'Both directions of each mix-up are combined.'));
    content.append(panel('Most frequent mix-ups',bars(pairs.slice(0,10).map(([key,value])=>({label:key.replace('|',' ↔ '),value,color:'#f47791'})))));
    const wrapper=el('div'),detail=text('p','Select a cell to inspect the actual and guessed species.','ca-matrix-detail'),scroller=el('div','ca-matrix-scroll'),table=el('table','ca-matrix'),head=el('thead'),h=el('tr'),body=el('tbody');
    h.append(text('th','Actual ↓ / Guess →'));names.forEach(n=>h.append(text('th',n)));head.append(h);
    const maxWrong=Math.max(1,...[...matrix].filter(([k])=>{const [a,b]=k.split('|');return a!==b;}).map(([,v])=>v));
    for(const a of names){const r=el('tr');r.append(text('th',a));for(const b of names){const n=matrix.get(a+'|'+b)||0,td=el('td'),btn=el('button','ca-cell',n?String(n):'·');btn.type='button';btn.title=a+' → '+b+': '+n;btn.setAttribute('aria-label',btn.title);if(n){btn.style.background=a===b?'#176f62':`rgba(228,75,105,${.28+.62*n/maxWrong})`;}btn.onclick=()=>{detail.textContent='Actual: '+a+' · Guess: '+b+' · '+fmt(n)+' '+(n===1?'time':'times')+(a===b?' (correct)':' (incorrect)');};td.append(btn);r.append(td);}body.append(r);}
    table.append(head,body);scroller.append(table);wrapper.append(detail,scroller);
    content.append(panel('Species confusion matrix',wrapper,'Green diagonal = correct; pink = incorrect. Scroll horizontally and vertically to explore all 39 species.'));
  }
  function duels(events){
    const g=guesses(events.filter(e=>['cluny','partyduel'].includes(e.mode))),s=stats(g),results=events.filter(e=>['cluny','partyduel'].includes(e.mode)&&e.kind==='duelEnd'),finished=results.filter(e=>e.outcome==='win'||e.outcome==='loss'),wins=finished.filter(e=>e.outcome==='win').length;
    const outcomes=finished.map(e=>({...e,won:e.outcome==='win',session:'duels'}));
    const winStreak=streak(outcomes,'won'), opponentGroups=[...groups(finished,e=>e.opponent||'Online opponent')];
    content.append(scoreCards([['Duels started',fmt(count(events,'duelStart'))],['Completed duels',fmt(finished.length)],['Wins',fmt(wins)],['Losses',fmt(finished.length-wins)],['Win rate',pct(wins,finished.length)],['Current win streak',fmt(winStreak.current)],['Best win streak',fmt(winStreak.best)],['Guess accuracy',pct(s.correct,g.length)],['Correct / total guesses',fmt(s.correct)+' / '+fmt(g.length)],['Best correct streak',fmt(s.best)],['Fastest correct guess',seconds(s.fastest)],['Average response',seconds(s.avg)]]));
    content.append(grid(panel('Duel results',donut([{label:'Wins',value:wins,color:'#40c8ad'},{label:'Losses',value:finished.length-wins,color:'#f47791'}],pct(wins,finished.length),'win rate')),panel('Win rate by opponent',bars(opponentGroups.map(([label,arr])=>{const w=arr.filter(e=>e.outcome==='win').length;return {label,value:percent(w,arr.length),display:pct(w,arr.length)+' · '+arr.length+' duels'};}),{max:100}))));
    content.append(panel('Win rate trend',line(runningAccuracy(outcomes,'won',20),{max:100,unit:'%',label:'Rolling win rate'}),'Last 20 completed duels.'));
    const timed=g.filter(e=>Number.isFinite(e.ms));let running=0;
    const pts=timed.map((e,i)=>{running+=e.ms;if(i>=30)running-=timed[i-30].ms;return {label:dayLabel(e.at),x:e.at,y:running/Math.min(i+1,30)/1000};});
    content.append(panel('Response time trend',line(sample(pts),{unit:' s',label:'Response time'}),'Rolling mean of the last 30 submitted duel guesses.'));
    const byMode=[...groups(finished,e=>e.variant||modes[e.mode])];
    content.append(panel('Wins by duel type',bars(byMode.map(([label,arr])=>{const w=arr.filter(e=>e.outcome==='win').length;return {label,value:percent(w,arr.length),display:w+' / '+arr.length};}),{max:100})));
  }
  function survival(events){
    const a=events.filter(e=>e.mode==='surviveal'),g=guesses(a),s=stats(g),runs=a.filter(e=>e.kind==='runEnd'),completed=runs.filter(e=>e.outcome!=='abandon'),escapes=completed.filter(e=>e.outcome==='escape').length;
    const damage=a.filter(e=>e.kind==='damage'),healing=a.filter(e=>e.kind==='heal'),days=a.filter(e=>e.kind==='dayReached'),purchases=a.filter(e=>e.kind==='purchase'),normal=a.filter(e=>e.kind==='daySurvived');
    const death=completed.filter(e=>e.outcome!=='escape'&&!e.special),specialDeath=completed.filter(e=>e.outcome!=='escape'&&e.special);
    content.append(scoreCards([['Runs started',fmt(count(a,'runStart'))],['Successful escapes',fmt(escapes)],['Escape rate',pct(escapes,completed.length),'Completed runs only'],['Runs abandoned',fmt(runs.length-completed.length)],['Highest day reached',days.length?days.reduce((n,e)=>Math.max(n,e.day),0):'—'],['Average day reached',completed.length?mean(completed,'day').toFixed(1):'—'],['Normal days survived',fmt(normal.length)],['Recorded run time',duration(sum(runs,'durationMs'))],['Damage taken',fmt(sum(damage,'amount'))+' HP'],['Health restored',fmt(sum(healing,'amount'))+' HP'],['Triggerfish reaches',fmt(count(a,'encounter'))],['Jumpscare sounds',fmt(count(a,'jumpscare'))],['Caught by Triggerfish',fmt(completed.filter(e=>e.outcome==='caught').length)],['Special days entered',fmt(count(a,'specialStart'))],['Special days survived',fmt(count(a,'specialSurvived'))],['Special-day deaths',fmt(specialDeath.length)],['Merchant purchases',fmt(purchases.length)],['Clown Coins spent',fmt(sum(purchases,'price'))],['Guess accuracy',pct(s.correct,g.length)],['Best correct streak',fmt(s.best)],['Euros from escapes',euro(sum(a.filter(e=>e.kind==='escapeReward'),'amount'))]]));
    content.append(grid(panel('Escape outcomes',donut([{label:'Escaped',value:escapes,color:'#40c8ad'},{label:'Failed',value:completed.length-escapes,color:'#f47791'}],pct(escapes,completed.length),'escape rate')),panel('Damage vs healing',bars([{label:'Damage taken',value:sum(damage,'amount'),color:'#f47791'},{label:'Health restored',value:sum(healing,'amount'),color:'#40c8ad'}],{unit:' HP'}))));
    const hist=Array.from({length:7},(_,i)=>({label:i*7+1+'–'+(i+1)*7,value:completed.filter(e=>e.day>i*7&&e.day<=(i+1)*7).length}));
    content.append(grid(panel('Final day reached',bars(hist),'Completed runs, grouped by seven-day intervals.'),panel('Normal-day deaths',bars([...groups(death,'day')].sort((a,b)=>a[0]-b[0]).map(([day,arr])=>({label:'Day '+day,value:arr.length,color:'#f47791'}))),'Special-day deaths excluded.')));
    content.append(panel('Run progression',line(sample(completed.map((e,i)=>({label:'Run '+(i+1),y:e.day}))),{max:49,label:'Day reached'})));
    content.append(grid(panel('Damage sources',bars([...groups(damage,'source')].map(([label,arr])=>({label:label||'Other',value:sum(arr,'amount'),color:'#f47791'})).sort((a,b)=>b.value-a.value),{unit:' HP'})),panel('Most purchased items',bars([...groups(purchases,'item')].map(([label,arr])=>({label,value:arr.length})).sort((a,b)=>b.value-a.value).slice(0,10)))));
  }
  function other(events){
    const b=events.filter(e=>e.mode==='beginner'),g=guesses(b),s=stats(g),passed=b.filter(e=>e.kind==='lessonEnd'&&e.passed);
    content.append(panel('Clown Beginner',scoreCards([['Quizzes started',fmt(count(b,'lessonStart'))],['Quizzes finished',fmt(count(b,'lessonEnd'))],['Lessons passed',fmt(passed.length)],['Unique lessons passed',fmt(new Set(passed.map(e=>e.level)).size)],['Highest lesson passed',passed.length?Math.max(...passed.map(e=>e.level)):'—'],['Accuracy',pct(s.correct,g.length)],['Best correct streak',fmt(s.best)],['Euros earned',euro(sum(b.filter(e=>e.kind==='lessonReward'),'amount'))],['Completed quiz time',duration(sum(b.filter(e=>e.kind==='lessonEnd'),'durationMs'))]])));
    const c=events.filter(e=>e.mode==='case'), rewards=c.filter(e=>e.kind==='caseReward');
    let collection=[],lifetime=0;try{collection=JSON.parse(localStorage.getItem('clownCaseCollection')||'[]');if(!Array.isArray(collection))collection=[];lifetime=Number(localStorage.getItem('clownCaseLifetimeCount'))||0;}catch(_){}
    const best=rewards.reduce((best,e)=>!best||e.value>best.value?e:best,null);
    const caseColors={Blue:'#3b82f6',Purple:'#a855f7',Pink:'#f478b9',Red:'#ef4444',Gold:'#ffd700',Random:'#c0c0c0'};
    const caseStats=scoreCards([['Cases opened (recorded)',fmt(rewards.length)],['Gold clowns obtained',fmt(rewards.filter(e=>e.rewardTier==='Gold').length)],['CrabTrak obtained',fmt(rewards.filter(e=>e.crabtrak).length)],['Euros from cases & sales',euro(sum(c.filter(e=>e.kind==='caseCash'),'amount'))],['Most valuable case reward',best?euro(best.value):'—',best?.name],['Lifetime cases (existing save)',fmt(lifetime)],['Collection value (current)',euro(sum(collection,'value'))]]);
    content.append(panel('Clown Cases',caseStats,'Clown Cases are not guessing modes, so gamemode checkboxes do not affect them. Recorded case metrics follow the time filter; current collection and existing lifetime count do not.'));
    content.append(panel('Case rarity distribution',donut(Object.entries(caseColors).map(([label,color])=>({label,color,value:rewards.filter(e=>e.tier===label).length})),fmt(rewards.length),'case rewards'),'Random shows the silver roll, regardless of the final reward tier.'));
  }
  const screen=$('analytics-screen'),home=$('home-screen'),open=$('analytics-button'),close=$('analytics-back'),content=$('analytics-content'),filters=$('analytics-filters'),tabs=$('analytics-tabs'),message=$('analytics-lock-message'),status=$('analytics-status');
  const selected=new Set(modeKeys);let allEvents=[],activeTab='Overview',period='lifetime',opening=false;
  const pages={Overview:overview,Species:speciesPage,Misidentifications:confusion,Duels:duels,Surviveal:survival,Other:other};
  function timeCutoff(){const now=new Date();if(period==='today'){now.setHours(0,0,0,0);return +now;}return period==='7'?Date.now()-7*86400000:period==='30'?Date.now()-30*86400000:0;}
  function render(){
    if(screen.hidden)return;
    content.replaceChildren();const cutoff=timeCutoff(),events=allEvents.filter(e=>e.at>=cutoff&&(selected.has(e.mode)||(activeTab==='Other'&&e.mode==='case')));
    status.textContent=storageWarning?'Some browser storage is unavailable; recent data may not persist.':'Statistics from this browser, recorded since the analytics update.';
    for(const b of tabs.children){const current=b.textContent===activeTab;b.setAttribute('aria-selected',String(current));b.classList.toggle('active',current);}
    pages[activeTab](events);
  }
  for(const k of modeKeys){const label=el('label'),input=el('input');input.type='checkbox';input.checked=true;input.onchange=()=>{if(input.checked)selected.add(k);else selected.delete(k);render();};label.append(input,document.createTextNode(modes[k]));filters.append(label);}
  for(const name of Object.keys(pages)){const b=el('button','ca-tab',name);b.type='button';b.setAttribute('role','tab');b.onclick=()=>{activeTab=name;render();};tabs.append(b);}
  $('analytics-period').onchange=e=>{period=e.target.value;render();};
  open.addEventListener('click',async()=>{
    if(opening||home.hidden)return;opening=true;open.disabled=true;message.hidden=true;
    try{
      allEvents=await load();
      if(guesses(allEvents).length<165){message.textContent='Analytics locked. Keep identifying clowns across gamemodes to unlock your personal analytics.';message.hidden=false;return;}
      if(home.hidden)return;
      home.hidden=true;screen.hidden=false;document.body.classList.add('clown-analytics-active');activeTab='Overview';render();close.focus();
    }finally{opening=false;open.disabled=false;}
  });
  close.addEventListener('click',()=>{screen.hidden=true;content.replaceChildren();allEvents=[];document.body.classList.remove('clown-analytics-active');home.hidden=false;open.focus();});
})();
