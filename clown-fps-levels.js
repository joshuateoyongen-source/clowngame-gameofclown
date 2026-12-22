// Rogue Protocol V16: deterministic abandoned-base generation.
(() => {
const quizA={actual:'Ocellaris',image:'images/ocellaris1.JPG',options:['Ocellaris', 'ocellaris1.JPG', 'ocellaris2.JPEG', 'ocellaris3.JPG', 'ocellaris4.JPG', 'ocellaris5.JPG', 'ocellaris6.JPG'],hint:'Look for three white bands and relatively thin black margins.',lesson:'Ocellaris usually has three white bands and thin black margins. Bicinctus typically has two bands.'};
const quizB={actual:'Bicinctus',image:'images/bicinctus1.JPG',options:['Clarkii', 'clarkii1.JPG', 'clarkii2.JPG', 'clarkii3.JPG', 'clarkii4.JPEG', 'clarkii5.JPG', 'clarkii6.JPG'],hint:'Look for two broad pale bands, rather than the three typical of Ocellaris.',lesson:'Bicinctus typically has two pale bands. Ocellaris usually has three, including one near the tail.'};
const specs=[
 {title:'BREACH PROTOCOL',theme:'security',intro:'O-17: Find the local breaker. It opens the route ahead.',rooms:['security','surveillance','operations','stores','lounge','briefing','dispatch','checkpoint'],quiz:quizA},
 {title:'ASSEMBLY LINE',theme:'assembly',intro:'O-17: Restore the assembly route. Watch for moving guards.',rooms:['fabrication','assembly','warehouse','maintenance','shipping','dispatch','stores','operations'],quiz:quizB},
 {title:'PROJECT ANEMONE',theme:'research',intro:'O-17: Search the abandoned labs. Stay close when Code Black begins.',rooms:['laboratory','containment','analysis','archive','medical','transit','laboratory','operations'],quiz:{...quizA,options:['Frenatus', 'frenatus1.JPEG', 'frenatus2.JPG', 'frenatus3.JPG', 'frenatus4.JPG', 'frenatus5.JPG', 'frenatus6.JPEG']}},
 {title:'THE TRIGGERFISH THRONE',theme:'reactor',intro:'O-17: The throne room is ahead. Shut down the Triggerfish.',rooms:['powercontrol','reactorhall','cooling','powerbus','emergency','evacuation','reactorhall','maintenance'],quiz:{...quizB,options:['Ocellaris', 'ocellaris1.JPG', 'ocellaris2.JPEG', 'ocellaris3.JPG', 'ocellaris4.JPG', 'ocellaris5.JPG', 'ocellaris6.JPG']}}
];
const props={
 briefing:['securitydesk','table','chair','bench','locker'],security:['securitydesk','server','locker','chair','weaponrack'],surveillance:['server','securitydesk','chair','server'],operations:['securitydesk','table','chair','cabinet'],stores:['crate','locker','weaponrack','crate'],lounge:['table','chair','bench','cabinet'],dispatch:['table','securitydesk','bench','locker'],checkpoint:['securitydesk','weaponrack','locker'],fabrication:['workbench','pump','pipe','crate'],assembly:['workbench','pump','weaponrack','crate'],warehouse:['crate','locker','crate','weaponrack'],maintenance:['workbench','pipe','pump','locker'],shipping:['crate','crate','table','locker'],laboratory:['labdesk','tank','cabinet','chair'],containment:['tank','tank','pipe','labdesk'],analysis:['labdesk','securitydesk','server','chair'],archive:['server','cabinet','locker','table'],medical:['labdesk','bench','cabinet','tank'],transit:['pipe','bench','locker','table'],powercontrol:['server','securitydesk','pipe','locker'],reactorhall:['reactor','reactor','pipe','pump'],cooling:['pipe','pump','tank','pipe'],powerbus:['server','pipe','reactor','pump'],emergency:['weaponrack','locker','bench','crate'],evacuation:['bench','cabinet','pipe','locker']
};
const rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};};
const key=(x,y)=>x+','+y;
function make(seed,i,aligned=false){
 const rand=rng((seed^Math.imul(i+1,0x9e3779b9))>>>0);
 const n=(a,b)=>a+Math.floor(rand()*(b-a+1)),pick=a=>a[n(0,a.length-1)],shuffle=a=>{a=[...a];for(let j=a.length-1;j>0;j--){const k=n(0,j);[a[j],a[k]]=[a[k],a[j]];}return a;};
 // A route grammar: generous chambers, cramped service rooms, linear passageways
 // and an actual elevation change on the main route, with optional side wings.
 const spec=specs[i],names=shuffle(spec.rooms),ballroom=rand()<1/3,roles=shuffle(['small','grand','passage','ordinary']);
 if(rand()<.5)roles.splice(n(1,3),0,'ordinary');
 if(i===2||rand()<.28)roles.splice(n(1,roles.length-1),0,'atrium');
 const plan=['entry',...roles,'exit'];
 const stairLinks=new Set(shuffle(Array.from({length:plan.length-2},(_,j)=>j+1)).slice(0,n(2,3)));
 const elevations=[0];let direction=pick([-1,1]);
 for(let j=0;j<plan.length-1;j++){elevations.push(elevations[j]+(stairLinks.has(j)?direction:0));if(stairLinks.has(j))direction=-direction;}
 const atriumIndex=plan.indexOf('atrium');if(atriumIndex>=0)for(let j=atriumIndex+1;j<elevations.length;j++)elevations[j]++;
 const low=Math.min(...elevations);
 const grid=[],roomGrid=[],stairs={},rooms=[],links=[],decor=[],guards=[],supplies=[],cameras=[],autoDoors=[],reserved=new Set();
 const H=52,W=200;
 for(let y=0;y<H;y++){grid.push(Array(W).fill('1'));roomGrid.push(Array(W).fill('passage'));}
 let cursor=3;
 const heightAt=j=>Math.round((elevations[j]-low)*105)/100;
 const dims={entry:[6,8,6,8],small:[4,6,4,5],grand:[10,13,9,12],atrium:[15,17,8,11],passage:[13,17,3,4],ordinary:[6,9,5,8],exit:[5,7,5,7]};
 function carve(x,y,fl=0,name='passage'){grid[y][x]='0';roomGrid[y][x]=name;if(fl)stairs[key(x,y)]=fl;else delete stairs[key(x,y)];}
 function room(a,b,w,h,name,role,fl){
   const r={id:rooms.length,a,b,c:a+w-1,d:b+h-1,cx:a+Math.floor(w/2),cy:b+Math.floor(h/2),name,role,fl};
   rooms.push(r);for(let y=r.b;y<=r.d;y++)for(let x=r.a;x<=r.c;x++)carve(x,y,fl,name);
   // Chamfer selected corners in grand halls, giving them distinctive shapes.
   if(role==='grand'&&rand()<.7)for(const [x,y] of [[r.a,r.b],[r.a,r.d],[r.c,r.b],[r.c,r.d]]){grid[y][x]='1';delete stairs[key(x,y)];}
   return r;
 }
 let main=[];
 for(let j=0;j<plan.length;j++){
   const role=plan[j],d=role==='grand'&&ballroom?[13,15,11,13]:dims[role],w=n(d[0],d[1]),h=n(d[2],d[3]),cy=24+n(-3,3);
   const name=role==='entry'?['briefing','dispatch','intake','checkpoint'][i]:role==='exit'?'lock chamber':role==='passage'?'service corridor':role==='atrium'?'vertical atrium':role==='grand'?(ballroom?'ballroom':['command hall','assembly hall','containment','reactorhall'][i]):names.pop()||'operations';
   const r=room(cursor,cy-Math.floor(h/2),w,h,name,role,heightAt(j));
   r.exitFl=r.fl;r.height=role==='atrium'?3.65:role==='grand'?(ballroom?2.45:2.05):role==='small'?1.25:1.42;
   if(role==='atrium'){
     r.exitFl=Math.round((r.fl+1.05)*100)/100;
     // Broad staircase between lower and upper landings inside one high-ceiling chamber.
     for(let y=r.b;y<=r.d;y++)for(let x=r.a;x<=r.c;x++){
       const step=Math.min(7,Math.max(0,x-r.a-3));
       carve(x,y,Math.round((r.fl+step*.15)*100)/100,name);
       if(step>0&&step<7)reserved.add(key(x,y));
     }
   }
   main.push(r);
   cursor=r.c+1+(stairLinks.has(j)?10:n(3,5));
 }
 const startRoom=main[0],endRoom=main.at(-1);
 // Connect rooms with narrow or elbowed corridors. Steps are in a straight run.
 let door,terminal;
 for(let j=0;j<main.length-1;j++){
   const a=main[j],b=main[j+1],x1=a.c,x2=b.a,y1=a.cy,y2=b.cy,fl=a.exitFl??a.fl,stair=stairLinks.has(j),rise=Math.sign(b.fl-(a.exitFl??a.fl));
   const turnX=stair?x2-1:Math.floor((x1+x2)/2),cells=[];
   for(let x=x1;x<=turnX;x++){let f=stair?Math.round((fl+rise*Math.min(7,Math.max(0,x-x1))*.15)*100)/100:fl;carve(x,y1,f,stair?'stairwell':'passage');cells.push([x,y1]);}
   for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++){carve(turnX,y,b.fl,stair?'stairwell':'passage');cells.push([turnX,y]);}
   for(let x=turnX;x<=x2;x++){carve(x,y2,b.fl,stair?'stairwell':'passage');cells.push([x,y2]);}
   for(const [x,y] of cells)reserved.add(key(x,y));
   const gate=[x1+1,y1];
   if(j===0){door=gate;grid[y1][x1+1]=aligned?'0':'2';terminal={x:x1+.15,y:y1+.5,a:Math.PI};}
   else links.push({gate,stair});
 }
 // Some passageways have two side rooms. Other rooms have single branching labs,
 // armouries or staff areas, each with independent shape and furnishing.
 const sideNames=shuffle(['medical','lounge','archive','warehouse','upperarmory','maintenance','experiments','security','analysis']);
 for(const r of main.slice(1,-1)){
   if(r.role==='atrium')continue;
   const sides=r.role==='passage'?[[-1,r.a+3],[1,r.c-3],...(rand()<.5?[[1,r.a+3]]:[])]:rand()<.76?[[pick([-1,1]),r.cx]]:[];
   for(const [sign,x] of sides){
     const w=r.role==='passage'?n(4,6):n(4,Math.min(8,r.c-r.a+1)),h=n(4,7),a=Math.max(r.a,x-Math.floor(w/2)),b=sign<0?r.b-3-h:r.d+4;
     if(a+w-1>r.c||b<1||b+h>=H-1)continue;
     let overlap=false;for(let yy=b;yy<b+h;yy++)for(let xx=a;xx<a+w;xx++)if(grid[yy][xx]!=='1')overlap=true;if(overlap)continue;
     const branch=room(a,b,w,h,sideNames.pop()||'stores','side',r.fl);
     const edge=sign<0?r.b:r.d,edge2=sign<0?branch.d:branch.b;
     for(let y=Math.min(edge,edge2);y<=Math.max(edge,edge2);y++){carve(x,y,r.fl,'passage');reserved.add(key(x,y));}
     links.push({gate:[x,edge+sign],stair:false});
   }
 }
 // About half of the ordinary connections, selected without replacement.
 const eligible=shuffle(links.filter(e=>!e.stair));const target=Math.round(links.length*.5);
 for(const e of eligible.slice(0,target)){const [x,y]=e.gate;grid[y][x]='2';autoDoors.push(e.gate);}
 const start={x:startRoom.cx+.5,y:startRoom.cy+.5,a:0},partner={x:start.x+.65,y:start.y+.9,a:Math.atan2(-.9,-.65)},exit={x:endRoom.cx+.5,y:endRoom.cy+.5,a:Math.PI};
 const occupied=[start,partner,terminal,exit];
 const loc=(r,kind,x=r.cx+.5,y=r.cy+.5,a=0)=>({x,y,kind,a});
 function free(x,y,sep=.85){return !occupied.some(o=>Math.hypot(o.x-x,o.y-y)<sep);}
 function addObj(list,o){list.push(o);occupied.push(o);}
 const furnishings={...props,'vertical atrium':['locker','pipe','bench','server'],ballroom:['chair','sofa','bookshelf','cabinet','table'],archive:['bookshelf','bookshelf','cabinet','table'],briefing:['bookshelf','sofa','table','chair'],'lock chamber':['bench','sofa','cabinet','table'],'command hall':['securitydesk','server','table','chair'],'assembly hall':['workbench','pump','weaponrack','crate'],'service corridor':['pipe','locker','bench'],'intake':['labdesk','chair','cabinet'],'experiments':['labdesk','tank','medbed','server'],'upperarmory':['weaponrack','crate','workbench'],'lounge':['sofa','table','chair','bench'],'medical':['medbed','labdesk','cabinet','chair']};
 for(const r of rooms){
   if(r.name==='ballroom'){addObj(decor,loc(r,'banquet',r.cx+.5,r.cy+.5,Math.PI/2));}
   const positions=[];for(let x=r.a+1;x<r.c;x++)if(x!==r.cx)positions.push([x+.5,r.b+.5,Math.PI/2],[x+.5,r.d+.5,-Math.PI/2]);
   for(let y=r.b+1;y<r.d;y++)if(y!==r.cy)positions.push([r.a+.5,y+.5,0],[r.c+.5,y+.5,Math.PI]);
   if(r.role==='grand')for(let x=r.a+2;x<r.c-1;x+=2)for(const y of [r.b+2,r.d-2])positions.push([x+.5,y+.5,Math.PI/2]);
   const kinds=furnishings[r.name]||props.operations,limit=r.role==='grand'?n(10,14):r.role==='passage'?n(3,5):r.role==='small'?2:n(3,6);let count=0;
   for(const [x,y,a] of shuffle(positions)){if(count>=limit)break;if(grid[Math.floor(y)][Math.floor(x)]==='0'&&free(x,y,1.12)&&!(r.name==='ballroom'&&Math.hypot(x-r.cx-.5,y-r.cy-.5)<2.0)&&!reserved.has(key(Math.floor(x),Math.floor(y)))){addObj(decor,loc(r,pick(kinds),x,y,a));count++;}}
 }
 const cells=r=>{const arr=[];for(let y=r.b+1;y<r.d;y++)for(let x=r.a+1;x<r.c;x++)if(grid[y][x]==='0'&&free(x+.5,y+.5,.9)&&!reserved.has(key(x,y)))arr.push([x+.5,y+.5]);return shuffle(arr);};
 for(const r of rooms){if(r.role==='passage')continue;const v=cells(r)[0];if(v)addObj(supplies,loc(r,r.name==='medical'||rand()<.34?'health':'ammo',...v));}
 const types=[['guard','guard','scout','observer','heavy'],['guard','scout','heavy','observer','interceptor'],['guard','scout','heavy','interceptor','warden','observer'],['guard','heavy','heavy','warden','interceptor','observer']];
 const other=shuffle(rooms.filter(r=>r!==startRoom&&r.role!=='passage'&&r.role!=='exit'));
 for(let k=0;k<12+i*2;k++){const options=other.filter(r=>cells(r).length);if(!options.length)break;const r=options[k%options.length],v=cells(r)[0];addObj(guards,loc(r,pick(k%4===0?['roller','walker']:types[i]),...v,n(0,3)*Math.PI/2));}
 {const r=other.find(r=>cells(r).length);if(r)addObj(guards,loc(r,'worker',...cells(r)[0]));}
 for(const r of other.filter(r=>cells(r).length).slice(0,2+i%2))addObj(cameras,loc(r,'camera',...cells(r)[0],n(0,3)*Math.PI/2));
 const rr=other.find(r=>cells(r).length)||endRoom,v=cells(rr)[0]||[rr.cx+.5,rr.cy+.5],reinforcement={x:v[0],y:v[1]};
 const reinforcementSpots=[];for(const r of main.slice(1,-1)){for(let j=0;j<2;j++){const pos=cells(r)[0];if(!pos)break;addObj(reinforcementSpots,{x:pos[0],y:pos[1],room:r.name});}}
 // Crop empty margins, then rotate the entire sector to keep navigation unpredictable.
 let minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(grid[y][x]!=='1'){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 minX--;minY--;maxX++;maxY++;let width=maxX-minX+1,height=maxY-minY+1,rot=aligned?0:n(0,3);
 const transform=(x,y,center=false)=>{x-=minX;y-=minY;return rot===0?[x,y]:rot===1?[height-(center?0:1)-y,x]:rot===2?[width-(center?0:1)-x,height-(center?0:1)-y]:[y,width-(center?0:1)-x];};
 const nw=rot%2?height:width,nh=rot%2?width:height,out=Array.from({length:nh},()=>Array(nw).fill('1')),labels=Array.from({length:nh},()=>Array(nw).fill('passage')),newStairs={};
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const [xx,yy]=transform(x,y);out[yy][xx]=grid[y][x];labels[yy][xx]=roomGrid[y][x];if(stairs[key(x,y)]!==undefined)newStairs[key(xx,yy)]=stairs[key(x,y)];}
 const obj=o=>{const [x,y]=transform(o.x,o.y,true);return {...o,x,y,a:(o.a||0)+rot*Math.PI/2};};
 const newRooms=rooms.map(r=>{const [a,b]=transform(r.a,r.b),[c,d]=transform(r.c,r.d),[cx,cy]=transform(r.cx,r.cy);return {...r,a:Math.min(a,c),b:Math.min(b,d),c:Math.max(a,c),d:Math.max(b,d),cx,cy};});
 return {...spec,map:out.map(r=>r.join('')),width:nw,height:nh,rooms:newRooms,stairs:newStairs,decor:decor.map(obj),guards:guards.map(obj),supplies:supplies.map(obj),cameras:cameras.map(obj),door:transform(...door),autoDoors:autoDoors.map(a=>transform(...a)),start:obj(start),partner:obj(partner),terminal:obj(terminal),exit:obj(exit),reinforcement:obj(reinforcement),reinforcementSpots:reinforcementSpots.map(obj),seed,roomAt:(x,y)=>labels[Math.floor(y)]?.[Math.floor(x)]||'passage',connections:links.length};
}


const species=[
 ["A Fake", "cg1.JPG", "cg2.JPG", "cg3.JPEG", "cg4.JPG", "cg5.JPG", "cg6.JPEG"],
 ["Akallopisos", "akallopisos1.jpeg", "akallopisos2.jpeg", "akallopisos3.jpeg", "akallopisos4.JPEG", "akallopisos5.JPG", "akallopisos6.JPG"],
 ["Akindynos", "akindynos1.jpg", "akindynos2.jpeg", "akindynos3.jpeg", "akindynos4.webp", "akindynos5.JPG", "akindynos6.JPG"],
 ["Allardi", "allardi1.JPEG", "allardi2.JPEG", "allardi3.JPG", "allardi4.JPG", "allardi5.JPG", "allardi6.JPEG"],
 ["Annamensis", "anna1.JPG", "anna2.jpeg", "anna3.jpg", "anna4.JPG", "anna5.jpg", "anna6.jpeg"],
 ["Barberi", "barberi1.JPG", "barberi2.JPG", "barberi3.JPG", "barberi4.jpeg", "barberi5.JPEG", "barberi6.JPG"],
 ["Biaculeatus", "maroon1.JPG", "maroon2.JPG", "maroon3.JPG", "maroon4.JPG", "maroon5.JPG", "maroon6.JPG"],
 ["Bicinctus", "bicinctus1.JPG", "bicinctus2.JPG", "bicinctus3.JPEG", "bicinctus4.JPG", "bicinctus5.JPG", "bicinctus6.JPG"],
 ["Chagosensis", "chagosensis1.JPEG", "chagosensis2.JPEG", "chagosensis3.JPEG", "chagosensis4.JPEG", "chagosensis5.JPG", "chagosensis6.JPG"],
 ["Chrysargyrus", "arg1.webp", "arg2.webp", "arg3.webp", "arg4.webp", "arg5.webp", "arg6.webp"],
 ["Chrysogaster", "chrysogaster1.JPG", "chrysogaster2.JPG", "chrysogaster3.JPG", "chrysogaster4.JPEG", "chrysogaster5.JPEG", "chrysogaster6.JPEG"],
 ["Chrysopterus", "chrysopterus1.JPG", "chrysopterus2.JPG", "chrysopterus3.JPG", "chrysopterus4.JPG", "chrysopterus5.JPG", "chrysopterus6.JPG"],
 ["Clarkii", "clarkii1.JPG", "clarkii2.JPG", "clarkii3.JPG", "clarkii4.JPEG", "clarkii5.JPG", "clarkii6.JPG"],
 ["Ephippium", "ef1.JPG", "ef2.JPG", "ef3.JPG", "ef4.JPEG", "ef5.JPG", "ef6.JPG"],
 ["Epigrammata", "epi1.jpg", "epi2.jpg", "epi3.jpg", "epi4.jpg", "epi5.jpg", "epi6.jpg"],
 ["Frenatus", "frenatus1.JPEG", "frenatus2.JPG", "frenatus3.JPG", "frenatus4.JPG", "frenatus5.JPG", "frenatus6.JPEG"],
 ["Fuscocaudatus", "fusco1.JPEG", "fusco2.JPG", "fusco3.JPG", "fusco4.JPEG", "fusco5.JPG", "fusco6.JPEG"],
 ["Japonicus", "japon1.webp", "japon2.jpg", "japon3.webp", "japon4.webp", "japon5.webp", "japon6.jpg"],
 ["Latezonatus", "late1.JPG", "late2.JPG", "late3.JPG", "late4.JPG", "late5.JPG", "late6.JPG"],
 ["Laticlavius", "laticlav1.JPG", "laticlav2.JPG", "laticlav3.jpg", "laticlav4.jpg", "laticlav5.jpg", "laticlav6.jpg"],
 ["Latifaciatus", "lat1.JPEG", "lat2.JPEG", "lat3.JPEG", "lat4.JPEG", "lat5.JPG", "lat6.JPEG"],
 ["Leucokranos", "leucokranos1.JPG", "leucokranos2.JPG", "leucokranos3.JPG", "leucokranos4.JPG", "leucokranos5.JPG", "leucokranos6.JPG"],
 ["Maohiensis", "maohiensis1.JPG", "maohiensis2.JPG", "maohiensis3.JPG", "maohiensis4.JPG", "maohiensis5.JPEG", "maohiensis6.JPG"],
 ["Mccullochi", "mccullochi1.JPG", "mccullochi2.JPG", "mccullochi3.JPG", "mccullochi4.JPEG", "mccullochi5.JPEG", "mccullochi6.JPEG"],
 ["Melanopus", "melan1.JPG", "melan2.JPG", "melan3.JPG", "melan4.JPG", "melan5.JPG", "melan6.JPG"],
 ["Milii", "milii1.webp", "milii2.webp", "milii3.webp", "milii4.webp", "milii5.webp", "milii6.webp"],
 ["Nigripes", "nigripes1.JPEG", "nigripes2.JPEG", "nigripes3.JPEG", "nigripes4.JPG", "nigripes5.JPG", "nigripes6.JPEG"],
 ["Ocellaris", "ocellaris1.JPG", "ocellaris2.JPEG", "ocellaris3.JPG", "ocellaris4.JPG", "ocellaris5.JPG", "ocellaris6.JPG"],
 ["Omanensis", "oman1.JPG", "oman2.JPG", "oman3.JPG", "oman4.JPG", "oman5.JPG", "oman6.JPG"],
 ["Pacificus", "pacificus1.JPEG", "pacificus2.JPEG", "pacificus3.JPEG", "pacificus4.JPG", "pacificus5.JPG", "pacificus6.JPG"],
 ["Percula", "percula1.JPG", "percula2.JPEG", "percula3.JPG", "percula4.JPG", "percula5.JPG", "percula6.JPG"],
 ["Perideraion", "perideraion1.JPG", "perideraion2.JPG", "perideraion3.JPEG", "perideraion4.JPG", "perideraion5.JPG", "perideraion6.JPG"],
 ["Polymnus", "polymnus5.JPG", "polymnus6.JPG", "polymnus7.JPG", "polymnus10.jpg", "polymnus11.webp", "polymnus13.jpg", "polymnus16.jpg", "polymnus17.jpg", "polymnus18.jpg", "polymnus19.jpg", "polymnus21.jpg", "polymnus22.jpg"],
 ["Rubrocinctus", "rubro1.JPG", "rubro2.JPG", "rubro3.JPG", "rubro4.JPG", "rubro5.JPG", "rubro6.JPG"],
 ["Sandarancinos", "sandarancinos1.JPG", "sandarancinos2.JPG", "sandarancinos3.JPG", "sandarancinos4.JPG", "sandarancinos5.JPG", "sandarancinos6.JPG"],
 ["Sebae", "sebae1.JPEG", "sebae2.jpg", "sebae4.webp", "sebae5.jpg", "sebae7.jpg", "sebae8.jpg"],
 ["Snyderi", "snyderi1.webp", "snyderi2.webp", "snyderi3.webp", "snyderi4.webp", "snyderi5.webp", "snyderi6.webp"],
 ["Thiellei", "thi1.JPG", "thi2.JPG", "thi3.JPEG", "thi4.jpeg", "thi5.jpeg", "thi6.jpeg"],
 ["Tricinctus", "tricinctus1.JPG", "tricinctus2.JPG", "tricinctus3.JPG", "tricinctus4.JPEG", "tricinctus5.JPG", "tricinctus6.JPG"]
].map(([name,...files])=>({name,images:files.map(f=>'images/'+f)}));
const archives=[
 [
 ['SECURITY // INTERCEPT 07','Computer','They told us the Triggerfish was a natural predator. I saw the shipping manifest. It was built here. The specimen wing calls it an adaptive pursuit unit. If anyone reads this, do not trust the evacuation signs.'],
 ['NOTE FROM L. MOTMOT','Note','I replaced the access numbers with Clown Passkeys. They are species names, not codes. The guards cannot recognise a fish; we still can. Remember the names, not the order.'],
 ['PERSONNEL RECORD','Computer','Companion O-17 has failed every obedience test. It shields technicians instead of reporting them. Management has requested a memory wipe. I have delayed the request.']
 ],[
 ['ASSEMBLY // SHIFT LOG','Computer','Production moved to the lower deck after the last shutdown. The wheeled patrols will keep running even if the floating units lose power. Do not leave any unfinished units near the loading bay.'],
 ['A LETTER NEVER SENT','Note','Dear O-17, I know they call you a defective companion. I watched you guide an injured technician past three searchlights. Whatever your serial number says, you are not one of their weapons.'],
 ['SALVAGED TRANSMISSION','Computer','Project Anemone is now accepting test subjects. We were promised a reef restoration programme. Why are all the shipping crates labelled containment?']
 ],[
 ['PROJECT ANEMONE // PRIVATE','Computer','The pursuit network learned to distinguish every clown species. But when we asked whether it could tell a friend from a threat, the model answered: insufficient data. I have suspended the experiment.'],
 ['FOLDED LAB NOTE','Note','The original ocellaris specimens were released before the lockdown. The photographs on these walls are all that remain of our old field surveys. We kept the names as a way to remember them.'],
 ['COMMITTEE MINUTES','Computer','The director has ordered all research erased after the reactor reaches full capacity. The backup archive is buried beneath the ballroom. Someone needs to stop the network before it leaves the facility.']
 ],[
 ['REACTOR // BLACK BOX','Computer','The Triggerfish is no longer accepting commands. It is routing power away from life support and towards its own transmission array. The bulkheads are our last line of isolation.'],
 ['FINAL MAINTENANCE NOTE','Note','If you made it this far, keep your partner close. The passkeys were designed to open a way out, not to keep you here. The facility ends at the final bulkhead.'],
 ['O-17 // RECOVERY FILE','Computer','Memory restoration complete. An old training phrase remains: a clown survives by staying with its friend. Unauthorized emotional response detected. Record preserved.']
 ]
];
window.RogueGenerate=seed=>specs.map((_,i)=>make(seed>>>0,i,true));
window.RogueFacility=function(seed){
 const raw=window.RogueGenerate(seed),rand=rng(seed^0x1A2B3000),sh=a=>{a=[...a];for(let j=a.length-1;j>0;j--){const k=Math.floor(rand()*(j+1));[a[j],a[k]]=[a[k],a[j]];}return a;};
 const modes=['passkeys','catalog','specimen','intruder'];
 let tx=1,ty=0,fh=0,previous=null;const passkeyDeck=sh(species);
 const sections=raw.map((s,i)=>{
   if(previous){ty=Math.floor(previous.exit.y)-Math.floor(s.start.y);fh=previous.endFloor-(s.stairs[key(Math.floor(s.start.x),Math.floor(s.start.y))]||0);}
   const obj=o=>({...o,x:o.x+tx,y:o.y+ty}),room=r=>({...r,a:r.a+tx,b:r.b+ty,c:r.c+tx,d:r.d+ty,cx:r.cx+tx,cy:r.cy+ty,fl:r.fl+fh,exitFl:(r.exitFl??r.fl)+fh});
   const rooms=s.rooms.map(room),entry=rooms.find(r=>r.role==='entry'),end=rooms.find(r=>r.role==='exit'),start=obj(s.start),exit=obj(s.exit);
   const candidates=sh(rooms.filter(r=>!['entry','exit','passage'].includes(r.role))),count=Math.min(candidates.length,3+Math.floor(rand()*3));
   const clues=passkeyDeck.splice(0,count).map((sp,j)=>({...sp,room:candidates[j].name,bounds:candidates[j],id:i+'-'+j}));
   const type=modes[i],pool=sh(clues).slice(0,3),other=sh(species.filter(sp=>!clues.some(c=>c.name===sp.name)));
   const puzzle={type};
   if(type==='specimen')puzzle.rounds=pool.slice(0,i===2?1:3).map(c=>({answer:c.name,cards:sh([c,...sh(species.filter(sp=>sp.name!==c.name)).slice(0,i===2?1:3)])}));
   if(type==='intruder'){puzzle.answer=other[0].name;puzzle.cards=sh([...pool,other[0]]);}
   if(type==='catalog'){puzzle.cards=sh(pool);puzzle.options=sh([...pool.map(c=>c.name),...other.slice(0,2).map(c=>c.name)]);}
   const terminal={x:end.cx+.5,y:end.cy-.7,a:Math.PI/2},g={...s,i,tx,ty,fh,entry,end,rooms,start,exit,partner:obj(s.partner),terminal,
     decor:s.decor.map(obj).filter(o=>Math.hypot(o.x-terminal.x,o.y-terminal.y)>.8),guards:s.guards.map(obj),supplies:s.supplies.map(obj),cameras:s.cameras.map(obj),reinforcement:obj(s.reinforcement),reinforcementSpots:s.reinforcementSpots.map(obj),
     endFloor:(s.stairs[key(Math.floor(s.exit.x),Math.floor(s.exit.y))]||0)+fh,
     autoDoors:s.autoDoors.map(([x,y])=>[x+tx,y+ty]),clues,puzzle,options:sh([...clues.map(c=>c.name),...other.slice(0,Math.max(5,10-clues.length)).map(c=>c.name)]),gate:[],boundary:0};
   previous=g;tx+=s.width+7;return g;
 });
 const minY=Math.min(...sections.map(s=>s.ty))-2,maxY=Math.max(...sections.map(s=>s.ty+s.height))+2;
 const minFloor=Math.min(0,...sections.map(s=>s.fh)),H=maxY-minY,W=tx+13;
 const wallPasskeys=new Map(),wallLore=new Map(),wallChallenge=new Map(),lore=[],challenges=[],ceilings={};
 const map=Array.from({length:H},()=>Array(W).fill('1')),labels=Array.from({length:H},()=>Array(W).fill('passage')),clueGrid=Array.from({length:H},()=>Array(W).fill(null)),stairs={},autoDoors=[];
 const shift=o=>{o.y-=minY;return o;},roomShift=r=>{r.b-=minY;r.d-=minY;r.cy-=minY;r.fl-=minFloor;r.exitFl-=minFloor;};
 const carve=(x,y,f,label='passage',tile='0')=>{map[y][x]=tile;labels[y][x]=label;if(f)stairs[key(x,y)]=Math.round(f*100)/100;};
 for(const s of sections){
   for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){if(s.map[y][x]==='1')continue;carve(x+s.tx,y+s.ty-minY,(s.stairs[key(x,y)]||0)+s.fh-minFloor,s.roomAt(x+.5,y+.5),s.map[y][x]);}
   for(const r of s.rooms)roomShift(r);
   for(const r of s.rooms)if(r.height&&r.height!==1.42)for(let y=r.b;y<=r.d;y++)for(let x=r.a;x<=r.c;x++)if(map[y]?.[x]!=='1')ceilings[key(x,y)]=Math.round((r.fl+r.height)*100)/100;
   for(const o of [s.start,s.exit,s.partner,s.terminal,s.reinforcement,...s.decor,...s.guards,...s.supplies,...s.cameras,...s.reinforcementSpots])shift(o);
   s.endFloor-=minFloor;s.ty-=minY;
   s.autoDoors=s.autoDoors.map(([x,y])=>[x,y-minY]);autoDoors.push(...s.autoDoors);
   for(const clue of s.clues){const r=clue.bounds;for(let y=r.b;y<=r.d;y++)for(let x=r.a;x<=r.c;x++)if(map[y][x]==='0')clueGrid[y][x]=clue;}
 }
 for(let i=0;i<sections.length;i++){
   const s=sections[i],next=sections[i+1],y=s.end.cy,x1=s.end.c,x2=next?next.entry.a:x1+10,gate=x1+3;
   for(let x=x1;x<=x2;x++)for(let yy=y-1;yy<=y+1;yy++)carve(x,yy,s.endFloor,'transfer hall',x===gate?'2':'0');
   s.gate=[...[-1,0,1].map(d=>[gate,y+d])];s.boundary=gate+1;
   // Keep a clear, three-tile wide entrance into the large bulkhead.
   s.decor=s.decor.filter(o=>!(Math.abs(o.y-(y+.5))<1.6&&o.x>x1-1.5));
   if(!next){for(let x=x2;x<x2+9;x++)for(let yy=Math.max(1,y-4);yy<=Math.min(H-2,y+4);yy++){carve(x,yy,s.endFloor,'throne room');ceilings[key(x,yy)]=s.endFloor+3.2;}s.escape={x:x2+2.5,y:y+.5};s.throne={x:x2+6.5,y:y+.5};}
 }
 // Choose actual wall faces, not whole rooms. About 30% of former display surfaces
 // remain, with at least two photographs per passkey room.
 const faceKey=(x,y,wx,wy)=>[x,y,wx,wy].join(',');
 function faces(r){
   const a=[];for(let y=r.b;y<=r.d;y++)for(let x=r.a;x<=r.c;x++){if(map[y]?.[x]!=='0')continue;
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(map[y+dy]?.[x+dx]==='1')a.push({x,y,wx:x+dx,wy:y+dy,dx,dy,key:faceKey(x,y,x+dx,y+dy)});
   }return a;
 }
 function clearFace(face,decor){return !decor.some(o=>Math.hypot(o.x-(face.x+.5),o.y-(face.y+.5))<.67);}
 for(const s of sections){
   // Visual-only decay never blocks a generated route.
   for(const r of s.rooms){
     if(r.role==='passage')continue;
     const kinds=sh(['seaweed','puddle','brokenpanel','pipeleak','wallcrack']);
     const count=1+Math.floor(rand()*3);
     for(let n=0;n<count;n++){
       const edge=n%2===0;
       s.decor.push({kind:kinds[n],x:edge?r.a+.65+rand()*.4:r.c+.35-rand()*.4,y:edge?r.b+.75+rand()*Math.max(1,r.d-r.b-1.5):r.d+.25-rand()*.4,a:rand()*Math.PI*2,decay:true});
     }
   }
   for(const clue of s.clues){
     const all=faces(clue.bounds).filter(f=>clueGrid[f.y][f.x]===clue),original=all.filter(f=>clue.bounds.name!=='ballroom'||Math.abs(f.wx*17+f.wy*11+(f.dy?5:0))%3!==0).length;
     const ordered=sh(all),preferred=ordered.filter(f=>clearFace(f,s.decor)),others=ordered.filter(f=>!clearFace(f,s.decor));
     const selected=[...preferred,...others].slice(0,Math.min(all.length,Math.max(2,Math.round(original*.30))));
     clue.displays=selected.map((f,j)=>{wallPasskeys.set(f.key,{...clue,variant:j%clue.images.length});return f;});
   }
   // Three small, optional specimen terminals distributed through distinct rooms.
   // Every correct answer earns a single-use reward without gating the main route.
   const chosenRooms=new Set(),orderedClues=[...s.clues].sort((a,b)=>a.bounds.cx-b.bounds.cx);
   const rewards=sh(['health','ammo','alarm']);
   for(let j=0;j<rewards.length;j++){
     const ideal=j===0?0:j===1?Math.floor((orderedClues.length-1)/2):orderedClues.length-1;
     const candidates=[...orderedClues].sort((a,b)=>Math.abs(orderedClues.indexOf(a)-ideal)-Math.abs(orderedClues.indexOf(b)-ideal));
     for(const clue of candidates){
       if(chosenRooms.has(clue.bounds.id))continue;
       const r=clue.bounds,allFaces=sh(faces(r)).filter(f=>!wallPasskeys.has(f.key)&&!wallChallenge.has(f.key)),available=allFaces.filter(f=>clearFace(f,s.decor));if(!available.length)available.push(...allFaces);
       if(!available.length)continue;
       const f=available[0],reward=rewards[j],opts=sh([clue.name,...sh(species.filter(sp=>sp.name!==clue.name)).slice(0,3).map(sp=>sp.name)]);
       const tasks=[
         {title:'MATCH THE WIRES',prompt:'Drag each wire to the same colour.',mode:'wires',colors:['red','blue','yellow'],hint:'Match identical colours.'},
         {title:'BREAKER SWITCHES',prompt:'Turn on the lit switches.',mode:'switches',answer:[true,false,true],hint:'Green means ON.'},
         {title:'GOLD KEY LOCK',prompt:'Find the glowing gold key nearby.',mode:'key',hint:'Search nearby rooms for a gold glow.'},
         {title:'SERVICE BREAKER',prompt:'Copy the three-light pattern.',mode:'switches',answer:[false,true,true],hint:'Match the lights above the switches.'}
       ];
       const entry={id:s.i+'-challenge-'+j,sector:s.i,reward,room:r.name,specimen:{name:clue.name,images:[...clue.images.slice(1),clue.images[0]]},options:opts,face:f,task:tasks[(j+s.i)%tasks.length]};
       entry.mount=j%2?'padlock':'table';entry.x=f.x+.5-f.dx*(entry.mount==='table'?.38:-.27);entry.y=f.y+.5-f.dy*(entry.mount==='table'?.38:-.27);entry.a=Math.atan2(f.dy,f.dx);
       if(entry.task.mode==='key'){
         const spot=s.reinforcementSpots.find(o=>o.room!==r.name)||s.reinforcementSpots[0];
         entry.keySpot=spot?{x:spot.x,y:spot.y,room:spot.room}:{x:r.cx+.5,y:r.cy+.5,room:r.name};entry.keyFound=false;
       }
       entry.options=entry.task.options||[];
       chosenRooms.add(r.id);wallChallenge.set(f.key,entry);challenges.push(entry);break;
     }
   }
   const local=challenges.filter(c=>c.sector===s.i);
   const solid=(x,y)=>s.decor.some(o=>{const sh=window.RogueEngine?.shapes?.[o.kind];if(!sh)return false;const dx=x-o.x,dy=y-o.y;if(Math.hypot(dx,dy)>Math.hypot(...sh)+.2)return false;if(['tank','reactor','pipe','pump'].includes(o.kind))return Math.hypot(dx,dy)<sh[0]+.18;const co=Math.cos(o.a||0),si=Math.sin(o.a||0),lx=dx*co+dy*si,ly=-dx*si+dy*co;return Math.hypot(Math.max(0,Math.abs(lx)-sh[0]),Math.max(0,Math.abs(ly)-sh[1]))<.18;});
   for(const door of sh([...s.autoDoors])){
     const dk=key(...door),seen=new Set(),q=[[Math.floor(s.start.x),Math.floor(s.start.y)]];seen.add(key(...q[0]));
     for(let n=0;n<q.length;n++){const [x,y]=q[n];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=key(xx,yy);if(seen.has(k)||k===dk||xx<s.tx||xx>=s.tx+s.width||!map[yy]||map[yy][xx]==='1'||solid(xx+.5,yy+.5)||Math.abs((stairs[k]||0)-(stairs[key(x,y)]||0))>.16)continue;seen.add(k);q.push([xx,yy]);}}
     const ch=local.find(c=>seen.has(key(Math.floor(c.x),Math.floor(c.y))));
     if(!ch||seen.has(key(Math.floor(s.terminal.x),Math.floor(s.terminal.y))))continue;
     ch.door=door;s.autoDoors=s.autoDoors.filter(d=>key(...d)!==dk);const idx=autoDoors.findIndex(d=>key(...d)===dk);if(idx>=0)autoDoors.splice(idx,1);break;
   }
   const roomChoices=sh(s.rooms.filter(r=>r.role!=='entry'&&r.role!=='exit'&&r.role!=='passage'));
   if(s.i===2){const f=faces(s.entry).find(f=>clearFace(f,s.decor));if(f){s.speaker={x:f.x+.5+f.dx*.37,y:f.y+.5+f.dy*.37};wallLore.set(f.key,{id:'speaker',title:'PUBLIC ADDRESS',type:'Computer',text:'SECURITY BROADCAST CHANNEL',room:'entry',...s.speaker});}}
   for(let j=0;j<archives[s.i].length;j++){
     const r=roomChoices[j],available=r&&sh(faces(r)).filter(f=>!wallPasskeys.has(f.key)&&!wallLore.has(f.key)&&!wallChallenge.has(f.key)&&clearFace(f,s.decor));
     if(!available?.length)continue;
     const f=available[0],[title,type,text]=archives[s.i][j],entry={id:s.i+'-log-'+j,title,type,text,room:r.name,x:f.x+.5+f.dx*.37,y:f.y+.5+f.dy*.37,face:f};
     wallLore.set(f.key,entry);lore.push(entry);
   }
 }
 return {sections,map:map.map(r=>r.join('')),stairs,ceilings,autoDoors,lore,challenges,challengeAt:(x,y,wx,wy)=>wallChallenge.get(faceKey(x,y,wx,wy))||null,passkeyAt:(x,y,wx,wy)=>wallPasskeys.get(faceKey(x,y,wx,wy))||null,loreAt:(x,y,wx,wy)=>wallLore.get(faceKey(x,y,wx,wy))||null,decor:sections.flatMap(s=>s.decor),roomAt:(x,y)=>labels[Math.floor(y)]?.[Math.floor(x)]||'passage',clueAt:(x,y)=>clueGrid[Math.floor(y)]?.[Math.floor(x)]||null,theme:'security'};
};

window.RogueLevels=window.RogueGenerate(0x49c10);window.RogueLevel=window.RogueLevels[0];
})();
