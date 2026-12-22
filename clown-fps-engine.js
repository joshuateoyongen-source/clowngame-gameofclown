// Rogue Protocol V16 — abandoned underwater facility raycaster.
// All art is local, with no external renderer or network dependencies.
(() => {
const W=640,H=360,FOV=Math.PI/2,PROJ=W/2/Math.tan(FOV/2),CEIL=1.42,EYE=.50,S=144,VIEWS=12;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const TAU=Math.PI*2;
const art={"guard":{"row":0,"frames":2,"span":0.85,"robot":true},"scout":{"row":2,"frames":2,"span":0.7,"robot":true},"heavy":{"row":4,"frames":2,"span":1.14,"robot":true},"interceptor":{"row":6,"frames":2,"span":0.91,"robot":true},"warden":{"row":8,"frames":2,"span":1.26,"robot":true},"worker":{"row":10,"frames":2,"span":0.8,"robot":true},"observer":{"row":12,"frames":2,"span":0.7,"robot":true},"partner":{"row":14,"frames":2,"span":0.9,"robot":true},"labdesk":{"row":0,"span":1.04,"frames":1,"robot":false},"securitydesk":{"row":1,"span":1.04,"frames":1,"robot":false},"workbench":{"row":2,"span":1.04,"frames":1,"robot":false},"tank":{"row":3,"span":1.0,"frames":1,"robot":false,"altRow":4},"pipe":{"row":5,"span":1.16,"frames":1,"robot":false,"altRow":6},"reactor":{"row":7,"span":1.13,"frames":1,"robot":false,"altRow":8},"pump":{"row":9,"span":0.76,"frames":1,"robot":false,"altRow":10},"locker":{"row":11,"span":0.98,"frames":1,"robot":false},"server":{"row":12,"span":0.98,"frames":1,"robot":false},"cabinet":{"row":13,"span":0.98,"frames":1,"robot":false},"chair":{"row":14,"span":0.6,"frames":1,"robot":false},"bench":{"row":15,"span":0.9,"frames":1,"robot":false},"crate":{"row":16,"span":0.7,"frames":1,"robot":false},"terminal":{"row":17,"span":0.95,"frames":1,"robot":false},"elevator":{"row":18,"span":0.95,"frames":1,"robot":false},"ammo":{"row":19,"span":0.42,"frames":1,"robot":false},"health":{"row":20,"span":0.42,"frames":1,"robot":false},"camera":{"row":21,"span":1.08,"frames":1,"robot":false},"table":{"row":22,"span":1.04,"frames":1,"robot":false},"weaponrack":{"row":23,"span":1.04,"frames":1,"robot":false},"sofa":{"row":24,"span":1.0,"frames":1,"robot":false},"medbed":{"row":25,"span":1.04,"frames":1,"robot":false}};

Object.assign(art,{roller:{row:16,frames:2,span:.86,robot:true,ground:true},walker:{row:18,frames:2,span:1.08,robot:true,ground:true},bookshelf:{row:26,span:1.14,frames:1,robot:false},banquet:{row:27,span:2.25,frames:1,robot:false}});
const palettes={
 security:{wall:'#526a77',trim:'#222f39',accent:'#60d4ec',floor:[52,66,76],ceiling:[41,51,59],label:'SECURITY'},
 assembly:{wall:'#76695b',trim:'#332e2a',accent:'#f4b548',floor:[70,65,57],ceiling:[55,49,43],label:'FABRICATION'},
 research:{wall:'#708f91',trim:'#24383e',accent:'#77e8cf',floor:[56,79,78],ceiling:[46,65,67],label:'ANEMONE LAB'},
 reactor:{wall:'#625774',trim:'#2f273b',accent:'#d49bfa',floor:[58,50,67],ceiling:[43,37,51],label:'REACTOR'}
};
const roomPalettes={
 'briefing':{wall:'#806346',trim:'#392c27',accent:'#f4c476',floor:[79,63,49],ceiling:[57,47,39]},'lounge':{wall:'#9a7354',trim:'#493128',accent:'#f2c792',floor:[98,68,48],ceiling:[62,46,35]},
 'medical':{wall:'#b2bbb0',trim:'#526a68',accent:'#6bffcb',floor:[112,130,121],ceiling:[88,105,99]},'intake':{wall:'#8eada6',trim:'#345e5b',accent:'#9ef5d8',floor:[73,105,101],ceiling:[53,78,75]},
 'laboratory':{wall:'#83aba6',trim:'#275555',accent:'#6bffc8',floor:[76,114,110],ceiling:[40,79,77]},'experiments':{wall:'#82739d',trim:'#342c4e',accent:'#e698ff',floor:[77,60,104],ceiling:[52,38,75]},'containment':{wall:'#476e55',trim:'#183b2b',accent:'#a0ff8f',floor:[45,84,63],ceiling:[28,53,43]},
 'security':{wall:'#3a6a91',trim:'#192f45',accent:'#81cbff',floor:[44,65,88],ceiling:[32,46,65]},'surveillance':{wall:'#344866',trim:'#172338',accent:'#72b6ff',floor:[39,52,80],ceiling:[22,33,55]},'command hall':{wall:'#2d5472',trim:'#122833',accent:'#9beeff',floor:[33,62,80],ceiling:[30,43,55]},
 'warehouse':{wall:'#7e6857',trim:'#403527',accent:'#ffc45e',floor:[86,73,57],ceiling:[56,48,35]},'stores':{wall:'#92774d',trim:'#493e29',accent:'#ffe08a',floor:[89,76,46],ceiling:[58,48,31]},
 'fabrication':{wall:'#8b543e',trim:'#492a22',accent:'#ffab55',floor:[84,55,43],ceiling:[62,41,35]},'assembly':{wall:'#756149',trim:'#312a20',accent:'#ffd467',floor:[84,68,45],ceiling:[48,42,30]},'assembly hall':{wall:'#895038',trim:'#442b23',accent:'#ffbc62',floor:[86,58,41],ceiling:[49,34,28]},
 'upperarmory':{wall:'#615a45',trim:'#292922',accent:'#f8d26b',floor:[67,65,47],ceiling:[41,43,33]},'maintenance':{wall:'#53665b',trim:'#263b32',accent:'#e3c16c',floor:[57,68,58],ceiling:[39,51,44]},'cooling':{wall:'#406f83',trim:'#1b3e54',accent:'#64e8ff',floor:[38,69,92],ceiling:[27,46,65]},'reactorhall':{wall:'#744c84',trim:'#382846',accent:'#efa4ff',floor:[73,45,84],ceiling:[48,32,62]},
 'elevator lobby':{wall:'#3b7471',trim:'#183b38',accent:'#84ffb6',floor:[38,81,74],ceiling:[28,52,50]},'service corridor':{wall:'#56636e',trim:'#283038',accent:'#eabf58',floor:[50,56,65],ceiling:[31,39,48]},'stairwell':{wall:'#596771',trim:'#26313d',accent:'#e4bb62',floor:[55,65,74],ceiling:[32,41,50]},'passage':{wall:'#465663',trim:'#23303b',accent:'#9ebcce',floor:[46,56,63],ceiling:[28,36,44]}
};
Object.assign(roomPalettes,{
 'vertical atrium':{wall:'#536d88',trim:'#182f44',accent:'#9cf5f0',floor:[44,67,84],ceiling:[38,56,78]},
 ballroom:{wall:'#79272e',trim:'#502719',accent:'#ffd27d',floor:[108,65,36],ceiling:[98,65,38]},
 'lock chamber':{wall:'#3b7471',trim:'#183b38',accent:'#84ffb6',floor:[38,81,74],ceiling:[28,52,50]},
 'throne room':{wall:'#49334e',trim:'#211b32',accent:'#f4be70',floor:[58,37,66],ceiling:[30,22,40]},
 'transfer hall':{wall:'#3c4d57',trim:'#192632',accent:'#e9b45d',floor:[53,62,70],ceiling:[37,42,48]},

 archive:roomPalettes.warehouse,analysis:roomPalettes.laboratory,powercontrol:roomPalettes.security,powerbus:roomPalettes.cooling,checkpoint:roomPalettes.surveillance,operations:roomPalettes.commandhall||roomPalettes['command hall'],dispatch:roomPalettes.briefing,shipping:roomPalettes.stores,transit:roomPalettes.maintenance,emergency:roomPalettes.upperarmory,evacuation:roomPalettes['elevator lobby']
});
const roomPalette=(theme,room)=>roomPalettes[room]||palettes[theme]||palettes.security;
// Conservative circular bounds used for movement and path planning. Narrow furniture is
// tested as an oriented rectangle so it does not make an entire cell impassable.
const shapes={labdesk:[.20,.44],securitydesk:[.20,.44],workbench:[.20,.44],tank:[.27,.27],reactor:[.33,.33],pipe:[.23,.23],pump:[.27,.27],locker:[.21,.26],server:[.21,.26],cabinet:[.21,.26],chair:[.18,.18],bench:[.20,.41],crate:[.29,.29]};
shapes.table=[.28,.42];shapes.weaponrack=[.20,.44];shapes.sofa=[.24,.43];shapes.medbed=[.26,.43];shapes.bookshelf=[.20,.40];shapes.banquet=[1.0,.57];
const cylinderKinds=new Set(['tank','reactor','pipe','pump']);
const atlas=new Image(),furniture=new Image();
let assetState=null;
const loadArt=(img,path)=>new Promise(resolve=>{img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=path;});
const photos=new Map(),posterCache=new Map();
function photoFor(clue,variant){
 const paths=clue.images,ordered=[...paths.slice(variant%paths.length),...paths.slice(0,variant%paths.length)],key=ordered[0];
 let photo=photos.get(key);if(photo)return photo;
 const im=new Image();photo={im,loaded:false,failed:false};photos.set(key,photo);let i=0;
 im.onload=()=>{photo.loaded=true;posterCache.clear();};
 im.onerror=()=>{if(++i<ordered.length)im.src=ordered[i];else{photo.failed=true;posterCache.clear();}};
 im.src=ordered[0];return photo;
}
function poster(clue,variant,room,theme){
 const photo=photoFor(clue,variant);
 const key=[clue.id,clue.name,variant%clue.images.length,room,theme].join('|');if(posterCache.has(key))return posterCache.get(key);
 const b=buffer(256,256),c=b.getContext('2d'),pal=roomPalette(theme,room);
 c.drawImage(texture(theme,1,0,room),0,0);
 c.fillStyle=pal.trim;c.fillRect(11,37,234,180);c.strokeStyle=pal.accent;c.lineWidth=3;c.strokeRect(14,40,228,174);
 c.fillStyle='#08151c';c.fillRect(22,77,212,107);
 if(photo.loaded&&photo.im.width){const im=photo.im,w=im.width,h=im.height,scale=Math.min(212/w,107/h),dw=w*scale,dh=h*scale;c.drawImage(im,22+(212-dw)/2,77+(107-dh)/2,dw,dh);}
 else{c.fillStyle=pal.accent;c.font='bold 13px monospace';c.textAlign='center';c.fillText('SPECIMEN ARCHIVE',128,132);}
 c.textAlign='center';c.fillStyle=pal.accent;c.font='bold 15px monospace';c.fillText('CLOWN PASSKEY',128,62);
 c.font='bold 24px Bahnschrift, sans-serif';c.fillText(clue.name.toUpperCase(),128,205,216);
 posterCache.set(key,b);return b;
}
const loreCache=new Map();
function loreTexture(entry,room,theme){
 const key=[entry.title,room,theme].join('|');if(loreCache.has(key))return loreCache.get(key);
 const b=buffer(256,256),c=b.getContext('2d'),pal=roomPalette(theme,room);
 c.drawImage(texture(theme,1,0,room),0,0);
 const note=entry.type==='Note';
 c.fillStyle=note?'#614c2d':'#0b1822';c.fillRect(16,42,224,177);
 c.fillStyle=note?'#ebd6a3':'#102d36';c.fillRect(23,49,210,163);
 c.strokeStyle=note?'#a98b50':pal.accent;c.lineWidth=2;c.strokeRect(26,52,204,157);
 c.textAlign='center';c.fillStyle=note?'#5b3925':'#9ff2d9';c.font='bold 15px monospace';c.fillText(note?'PERSONAL NOTE':'PRIVATE MESSAGE',128,76);
 c.font='bold 13px monospace';c.fillText(entry.title,128,101,190);
 c.fillStyle=note?'#705540':'#57968f';for(let i=0;i<5;i++)c.fillRect(36,116+i*10,172-(i%3)*14,2);
 c.fillStyle=note?'#6f3f27':'#b1ffc9';c.font='bold 15px monospace';c.fillText('[E] READ',128,194);
 loreCache.set(key,b);return b;
}
const challengeCache=new Map();
function challengeTexture(entry,room,theme){
 const key=[entry.reward,entry.task?.title,room,theme].join('|');if(challengeCache.has(key))return challengeCache.get(key);
 const b=buffer(256,256),c=b.getContext('2d'),color={health:'#68ffac',ammo:'#ffc968',alarm:'#a6aaff'}[entry.reward],label={health:'MEDICAL CACHE',ammo:'AMMO CACHE',alarm:'ALARM CONTROL'}[entry.reward];
 c.drawImage(texture(theme,1,0,room),0,0);c.fillStyle='#091b25';c.fillRect(13,48,230,161);c.strokeStyle=color;c.lineWidth=3;c.strokeRect(18,53,220,151);
 c.fillStyle=color;c.textAlign='center';c.font='bold 18px monospace';c.fillText(entry.task?.title||label,128,79,202);
 if(entry.reward==='health'){c.fillRect(119,94,18,56);c.fillRect(100,113,56,18);}else if(entry.reward==='ammo'){for(let i=0;i<3;i++)c.fillRect(104+i*18,99,12,46);}else{c.strokeStyle=color;c.beginPath();c.arc(128,122,24,0,Math.PI*2);c.stroke();c.fillRect(125,108,6,19);c.fillRect(125,133,6,6);}
 c.font='bold 14px monospace';c.fillText('E · RESTORE SYSTEM',128,179,200);challengeCache.set(key,b);return b;
}
const ready=Promise.all([loadArt(atlas,'rogue-models.png'),loadArt(furniture,'rogue-furniture.png')]).then(ok=>assetState=ok.every(Boolean));
const buffer=(w,h)=>{const b=document.createElement('canvas');b.width=w;b.height=h;return b;};
const rgb=(c)=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
function polygon(c,pts,fill,stroke=null){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function screen(c,x,y,w,h,pal,room,style){
 c.fillStyle='#111b23';c.fillRect(x-4,y-4,w+8,h+8);c.fillStyle='#6d818a';c.fillRect(x-2,y-2,w+4,h+4);
 let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#0b2631');g.addColorStop(1,'#071317');c.fillStyle=g;c.fillRect(x,y,w,h);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle='#476b703a';c.lineWidth=.7;
 for(let ix=x+5;ix<x+w;ix+=12){c.beginPath();c.moveTo(ix,y+14);c.lineTo(ix,y+h);c.stroke();}
 for(let iy=y+18;iy<y+h;iy+=12){c.beginPath();c.moveTo(x,iy);c.lineTo(x+w,iy);c.stroke();}
 c.fillStyle=pal.accent;c.font='bold 9px monospace';c.fillText(room.toUpperCase().slice(0,20),x+6,y+11);
 c.fillStyle='#2c8a8f';c.fillRect(x+4,y+15,w-8,1);
 if(style==='diagram'){
   c.strokeStyle='#6be6d5';c.lineWidth=1.4;
   c.strokeRect(x+10,y+26,w*.44,h*.52);c.strokeRect(x+w*.57,y+26,w*.31,h*.23);c.strokeRect(x+w*.57,y+h*.65,w*.31,h*.18);
   c.beginPath();c.moveTo(x+w*.45,y+h*.48);c.lineTo(x+w*.57,y+h*.48);c.lineTo(x+w*.57,y+h*.36);c.stroke();
   for(let i=0;i<5;i++){c.fillStyle=i%2?pal.accent:'#3d8184';c.fillRect(x+15+i*8,y+h-15,4,6+i*2);}
 }else if(style==='radar'){
   const cx=x+w*.36,cy=y+h*.62,r=Math.min(w*.28,h*.36);c.strokeStyle='#459b9c';for(const s of [.35,.67,1]){c.beginPath();c.arc(cx,cy,r*s,0,TAU);c.stroke();}
   c.beginPath();c.moveTo(cx-r,cy);c.lineTo(cx+r,cy);c.moveTo(cx,cy-r);c.lineTo(cx,cy+r);c.stroke();
   c.strokeStyle=pal.accent;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+r*.75,cy-r*.55);c.stroke();c.fillStyle=pal.accent;
   for(const [dx,dy] of [[.3,.4],[-.6,-.2],[.1,-.65]])c.fillRect(cx+dx*r-1,cy+dy*r-1,3,3);
   for(let i=0;i<5;i++){c.fillStyle=i===3?'#f2a74c':'#7dc1ba';c.fillRect(x+w*.70,y+25+i*9,w*.22,2);}
 }else{
   c.strokeStyle=pal.accent;c.lineWidth=1.6;c.beginPath();
   for(let i=0;i<=32;i++){const xx=x+5+i*(w-10)/32,yy=y+h*.55+Math.sin(i*1.2)*h*.12+Math.sin(i*.31)*h*.13;i?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();
   for(let i=0;i<6;i++){c.fillStyle=i===4?'#f4af54':'#357f83';c.fillRect(x+6+i*(w-12)/6,y+h-13,(w-15)/6-2,6);}
 }
 c.fillStyle='#9ae4da';c.font='6px monospace';c.fillText('LINK OK  //  SYS 04',x+5,y+h-3);c.restore();
}
function texture(theme,tile,variant,room){
 const key=[theme,tile,variant,room].join('|');if(Engine.textures[key])return Engine.textures[key];
 const pal=roomPalette(theme,room),b=buffer(256,256),c=b.getContext('2d');
 if(room==='ballroom'&&tile!==2){
   const g=c.createLinearGradient(0,0,256,256);g.addColorStop(0,'#a23d42');g.addColorStop(.5,'#762129');g.addColorStop(1,'#4c2024');c.fillStyle=g;c.fillRect(0,0,256,256);
   c.fillStyle='#643721';c.fillRect(0,177,256,79);c.fillStyle='#a46b3b';c.fillRect(0,177,256,7);c.fillStyle='#d3a455';c.fillRect(0,25,256,6);c.fillRect(0,172,256,5);c.fillRect(0,241,256,8);
   c.strokeStyle='#d4a55b';c.lineWidth=3;c.strokeRect(14,39,228,125);c.strokeStyle='#855937';c.lineWidth=2;c.strokeRect(21,46,214,111);
   for(let x=0;x<256;x+=64){c.fillStyle='#40261e';c.fillRect(x+5,188,54,47);c.fillStyle='#9b6336';c.fillRect(x+8,191,48,41);c.fillStyle='#724123';c.fillRect(x+12,195,40,33);}
   for(const x of [25,231]){c.fillStyle='#ca9b4c';c.fillRect(x-3,35,6,132);c.beginPath();c.arc(x,39,7,0,TAU);c.fill();}
   if(variant%3===0){c.fillStyle='#d8b367';c.fillRect(125,86,6,49);c.beginPath();c.ellipse(128,130,13,7,0,0,TAU);c.fill();for(const x of [115,141]){c.strokeStyle='#d8b367';c.lineWidth=3;c.beginPath();c.arc(x,104,12,0,Math.PI);c.stroke();c.fillStyle='#f5e4ae';c.fillRect(x-2,92,4,11);c.fillStyle='#ffca66';c.beginPath();c.ellipse(x,89,3,5,0,0,TAU);c.fill();}}
   else{c.strokeStyle='#ad7e45';c.lineWidth=1.5;for(const sg of [-1,1]){c.beginPath();c.moveTo(128,103);c.bezierCurveTo(128+sg*65,41,128+sg*75,160,128,103);c.stroke();}c.fillStyle='#d1a05b';c.beginPath();c.arc(128,103,5,0,TAU);c.fill();}
   return Engine.textures[key]=b;
 }
 const g=c.createLinearGradient(0,0,256,256);g.addColorStop(0,pal.wall);g.addColorStop(.5,pal.wall);g.addColorStop(1,pal.trim);
 c.fillStyle=g;c.fillRect(0,0,256,256);
 // Powder coated panels, dirt, seams, brushed highlights and fasteners.
 let rnd=(variant+1)*7341;const rand=()=>((rnd=(rnd*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<1900;i++){c.fillStyle=rand()>.52?'#ffffff0b':'#00000013';c.fillRect(rand()*256,rand()*256,1+rand()*4,1);}
 c.fillStyle=pal.trim;c.fillRect(0,0,256,11);c.fillRect(0,240,256,16);c.fillRect(0,0,6,256);c.fillRect(250,0,6,256);
 c.fillStyle='#b9ced244';c.fillRect(7,13,242,2);c.fillRect(7,238,242,2);
 c.fillStyle='#1a2631';c.fillRect(9,33,238,7);c.fillRect(9,214,238,8);
 c.fillStyle=pal.accent;c.fillRect(10,34,236,2);
 for(const x of [12,240])for(const y of [20,47,206,232]){c.fillStyle='#17252c';c.beginPath();c.arc(x,y,3.7,0,TAU);c.fill();c.fillStyle='#a1b4bd';c.fillRect(x-1,y-1,3,1);}
 if(tile===2){
   if(variant===9){c.fillStyle='#1e303b';c.fillRect(0,0,256,256);c.fillStyle='#516571';c.fillRect(8,8,240,240);c.fillStyle='#263a45';c.fillRect(15,15,226,222);for(let y=28;y<225;y+=32){c.fillStyle='#64808b';c.fillRect(18,y,220,3);}c.fillStyle='#e6b75b';c.fillRect(15,118,226,7);c.font='bold 16px monospace';c.textAlign='center';c.fillText('SECTOR BULKHEAD',128,100);c.textAlign='left';return Engine.textures[key]=b;}

   c.fillStyle='#384651';c.fillRect(10,12,236,224);c.fillStyle='#121e28';c.fillRect(11,14,234,8);c.fillRect(124,25,8,192);
   for(const x of [20,138]){c.fillStyle='#657b85';c.fillRect(x,30,98,175);c.fillStyle='#293943';c.fillRect(x+4,34,90,167);c.fillStyle='#425965';c.fillRect(x+8,40,82,158);}
   c.fillStyle='#202a32';c.fillRect(12,207,232,25);for(let x=-15;x<256;x+=30)polygon(c,[[x,207],[x+13,207],[x+38,232],[x+25,232]],'#d5a444');
   c.fillStyle=variant===8?'#09251d':'#120b0b';c.fillRect(70,52,116,29);c.fillStyle=variant===8?'#94ffbd':'#ff615e';c.font='bold 15px monospace';c.textAlign='center';c.fillText(variant===8?'AUTO ACCESS':'BIOLOCK',128,72);c.textAlign='left';
   c.fillStyle=pal.accent;c.fillRect(29,86,7,105);c.fillRect(220,86,7,105);
 } else if(variant===6){
   c.fillStyle='#102b38';c.fillRect(18,46,220,152);const sea=c.createLinearGradient(0,50,0,192);sea.addColorStop(0,'#257c8a');sea.addColorStop(1,'#061f32');c.fillStyle=sea;c.fillRect(25,53,206,138);
   c.save();c.beginPath();c.rect(25,53,206,138);c.clip();for(let i=0;i<9;i++){const x=28+rand()*200,y=80+rand()*80;c.fillStyle='#9ad6cc55';c.beginPath();c.ellipse(x,y,4+rand()*8,3,0,0,TAU);c.fill();polygon(c,[[x-4,y],[x-12,y-5],[x-12,y+5]],'#9ad6cc55');}for(let i=0;i<13;i++){const x=25+rand()*206;c.strokeStyle=i%2?'#326f69':'#5b6b68';c.lineWidth=3;c.beginPath();c.moveTo(x,191);c.quadraticCurveTo(x-10,175,x+4,155+rand()*25);c.stroke();}c.restore();c.strokeStyle='#75929a';c.lineWidth=5;c.strokeRect(22,50,212,144);
 } else if(variant===1||variant===2||variant===5){
   // Wall mounted widescreen display and separate narrow diagnostic panel.
   c.fillStyle='#23323c';c.fillRect(16,59,224,119);c.fillStyle='#7e9297';c.fillRect(18,61,220,115);
   screen(c,27,70,144,96,pal,room,variant===1?'radar':variant===2?'diagram':'wave');
   screen(c,181,70,47,96,pal,'SYS',variant===2?'wave':'diagram');
   c.fillStyle='#2b3943';c.fillRect(20,183,216,12);for(let i=0;i<9;i++){c.fillStyle=i===6?'#efaf55':pal.accent;c.fillRect(26+i*22,187,10,3);}
 } else if(variant===3){
   // Notice board, work orders and pinned blueprint (no floating signage).
   c.fillStyle='#27353c';c.fillRect(20,61,216,133);c.fillStyle='#b2a180';c.fillRect(24,65,208,125);
   for(const [x,y,w,h,angle] of [[31,71,57,70,-.04],[98,78,56,76,.035],[163,69,58,55,-.03],[166,134,50,48,.03],[35,151,60,30,.035]]){
     c.save();c.translate(x+w/2,y+h/2);c.rotate(angle);c.fillStyle='#d8ded5';c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#334f61';c.fillRect(-w/2+4,-h/2+7,w-8,4);for(let j=0;j<Math.floor((h-20)/7);j++){c.fillStyle='#74838a';c.fillRect(-w/2+5,-h/2+16+j*7,w-12-j%3*7,2);}c.fillStyle='#a55246';c.beginPath();c.arc(0,-h/2+3,2,0,TAU);c.fill();c.restore();
   }
 } else if(variant===4){
   // Ventilation panel and power conduit, integrated into the wall.
   c.fillStyle='#223039';c.fillRect(20,61,216,115);c.fillStyle='#93a2a5';c.fillRect(23,64,210,109);c.fillStyle='#18242e';c.fillRect(28,69,200,99);
   for(let y=73;y<165;y+=11){c.fillStyle='#53646a';c.fillRect(31,y,194,7);c.fillStyle='#9faeac';c.fillRect(31,y,194,1);}
   for(let x of [48,208]){c.fillStyle='#313c40';c.fillRect(x,177,7,28);c.fillStyle=pal.accent;c.fillRect(x+2,181,3,20);}
 } else if(variant===6){
   c.fillStyle='#1c2d37';c.fillRect(18,54,220,130);c.fillStyle='#85999b';c.fillRect(23,59,210,120);
   c.fillStyle='#20343d';c.fillRect(28,64,200,110);c.fillStyle=pal.accent;c.font='bold 18px monospace';c.textAlign='center';c.fillText(room.toUpperCase().slice(0,17),128,110);c.font='11px monospace';c.fillStyle='#aad5d9';c.fillText('AUTHORIZED PERSONNEL',128,137);c.textAlign='left';c.fillStyle=pal.accent;c.fillRect(82,150,92,3);
 } else if(variant===7){
   // Industrial liquid feed pipes along the wall, with actual round shading.
   for(let x of [76,128,180]){
     const pg=c.createLinearGradient(x-17,0,x+17,0);pg.addColorStop(0,'#253442');pg.addColorStop(.22,'#74919b');pg.addColorStop(.46,pal.accent);pg.addColorStop(.75,'#34575f');pg.addColorStop(1,'#1b252e');c.fillStyle=pg;c.fillRect(x-17,42,34,170);
     for(let y of [56,124,196]){c.fillStyle='#26343c';c.fillRect(x-23,y,46,12);c.fillStyle='#a0afb0';c.fillRect(x-23,y,46,3);}
   }
 } else {
   c.fillStyle='#3b4a51';c.fillRect(19,63,218,126);c.fillStyle=pal.trim;c.fillRect(24,68,208,116);
   for(let x=30;x<230;x+=24){c.fillStyle='#7c8f9222';c.fillRect(x,72,2,108);}
   c.fillStyle='#647a80';c.fillRect(25,179,206,3);
 }
 if(tile!==2){
   if(room==='ballroom'){c.fillStyle='#6c321e';c.fillRect(0,174,256,53);c.fillStyle='#d6a85c';c.fillRect(0,171,256,4);c.fillRect(0,36,256,5);c.strokeStyle='#ddb35c';c.lineWidth=3;c.strokeRect(13,45,230,119);c.strokeRect(19,50,218,109);for(const x of [13,243]){c.fillStyle='#ad753a';c.fillRect(x-5,43,10,127);}c.fillStyle='#8c3b2c';for(let x=16;x<256;x+=48)c.fillRect(x,185,39,35);}
   if(/medical|intake|laboratory/.test(room)){c.strokeStyle='#ecfff22a';c.lineWidth=1;for(let x=0;x<256;x+=32)c.strokeRect(x,40,32,174);}
   if(/lounge|briefing/.test(room)){c.fillStyle='#382b25';c.fillRect(8,198,240,15);c.fillStyle='#e3b67f';c.fillRect(8,198,240,2);}
   if(/fabrication|assembly|warehouse|upperarmory|stairwell/.test(room)){c.fillStyle='#23272b';c.fillRect(12,198,232,13);for(let x=-8;x<244;x+=24)polygon(c,[[x,198],[x+10,198],[x+23,211],[x+13,211]],'#d3a948');}
 }
 // Floor-level armored kick plate.
 c.fillStyle='#17242d';c.fillRect(9,224,238,13);c.fillStyle='#a1b4ba38';c.fillRect(10,224,236,2);
 return Engine.textures[key]=b;
}
class Engine{
 constructor(canvas,map,stairs={},theme='security',decor=[],level=null){
   Engine.textures={};this.c=canvas;canvas.width=W;canvas.height=H;this.ctx=canvas.getContext('2d',{alpha:false});this.ctx.imageSmoothingEnabled=true;
   this.map=map.map(r=>r.split('').map(Number));this.stairs=stairs||{};this.ceilings=level?.ceilings||{};this.theme=theme;this.pal=palettes[theme]||palettes.security;this.level=level;this.clock=0;this.doors={};this.doorMotion={};this.autoDoors=level?.autoDoors||[];this.bulkheadKeys=new Set((level?.sections||[]).flatMap(s=>s.gate.map(([x,y])=>x+','+y)));this.autoDoorKeys=new Set(this.autoDoors.map(([x,y])=>x+','+y));for(const [x,y] of this.autoDoors)this.doors[x+","+y]=0;
   this.decor=decor;this.colliders=decor.filter(o=>shapes[o.kind]).map(o=>({...o,shape:shapes[o.kind],co:Math.cos(o.a||0),si:Math.sin(o.a||0)}));
   this.propBuckets=new Map();for(const o of this.colliders){const r=Math.hypot(...o.shape)+.3;for(let y=Math.floor(o.y-r);y<=Math.floor(o.y+r);y++)for(let x=Math.floor(o.x-r);x<=Math.floor(o.x+r);x++){const key=x+','+y;if(!this.propBuckets.has(key))this.propBuckets.set(key,[]);this.propBuckets.get(key).push(o);}}

   this.depth=new Float32Array(W);this.doorDepth=new Float32Array(W);this.doorBottom=new Float32Array(W);
   this.bg=buffer(W/2,H/2);this.bgctx=this.bg.getContext('2d');this.bgdata=this.bgctx.createImageData(W/2,H/2);this.floorCells=Object.keys(this.stairs).length;this.roomColors=this.map.map((row,y)=>row.map((_,x)=>roomPalette(this.theme,this.level?.roomAt(x+.5,y+.5)||'passage')));
 }
 floor(x,y){return this.stairs[Math.floor(x)+','+Math.floor(y)]||0;}
 ceiling(x,y){return this.ceilings[Math.floor(x)+','+Math.floor(y)]??this.floor(x,y)+CEIL;}
 wall(x,y){const mx=Math.floor(x),my=Math.floor(y);return this.doors[mx+','+my]>=.98?0:this.map[my]?.[mx]??1;}
 openDoor(x,y){const k=x+','+y;if(this.doors[k]===undefined)this.doors[k]=0;}
 tick(dt,actors=[]){
   this.clock+=dt;const auto=this.autoDoorKeys;let event=null;
   for(const k in this.doors){
     const [x,y]=k.split(',').map(Number),old=this.doors[k],isAuto=auto.has(k);
     const near=isAuto&&actors.some(o=>Math.hypot(o.x-x-.5,o.y-y-.5)<1.8);
     const next=clamp(old+dt*(isAuto?(near?1.6:-.75):.82),0,1),dir=Math.sign(next-old);
     if(dir&&dir!==this.doorMotion[k]&&actors[0]){
       const d=Math.hypot(actors[0].x-x-.5,actors[0].y-y-.5);
       // A three-tile bulkhead is heard as one mechanism, not three sounds.
       if(d<14&&(!event||d<event.distance))event={x,y,distance:d,opening:dir>0};
     }
     this.doorMotion[k]=dir;this.doors[k]=next;
   }
   if(event)this.onDoorMotion?.(event);
 }
 solidProp(x,y,r=.18){
   for(const o of this.propBuckets.get(Math.floor(x)+','+Math.floor(y))||[]){const dx=x-o.x,dy=y-o.y;
     if(cylinderKinds.has(o.kind)){if(dx*dx+dy*dy<(o.shape[0]+r)**2)return true;}
     else{const lx=dx*o.co+dy*o.si,ly=-dx*o.si+dy*o.co;const a=Math.max(0,Math.abs(lx)-o.shape[0]),b=Math.max(0,Math.abs(ly)-o.shape[1]);if(a*a+b*b<r*r)return true;}
   }return false;
 }
 canStand(x,y,r=.18){return !this.wall(x-r,y-r)&&!this.wall(x+r,y-r)&&!this.wall(x-r,y+r)&&!this.wall(x+r,y+r)&&!this.solidProp(x,y,r);}
 move(o,dx,dy){const free=(x,y)=>Math.abs(this.floor(x,y)-this.floor(o.x,o.y))<=.16&&this.canStand(x,y);if(free(o.x+dx,o.y))o.x+=dx;if(free(o.x,o.y+dy))o.y+=dy;}
 ray(x,y,a,max=40,draw=false){
   const dx=Math.cos(a),dy=Math.sin(a);let mx=Math.floor(x),my=Math.floor(y),sx=dx<0?-1:1,sy=dy<0?-1:1,ddx=Math.abs(1/dx),ddy=Math.abs(1/dy),tx=(dx<0?x-mx:mx+1-x)*ddx,ty=(dy<0?y-my:my+1-y)*ddy,d=0,side=0,door=null,steps=[],previousFloor=this.floor(mx,my),originFloor=previousFloor,previousCeil=this.ceiling(mx,my),originCeil=previousCeil;
   while(d<max){
     const oldX=mx,oldY=my;
     if(tx<ty){d=tx;tx+=ddx;mx+=sx;side=0;}else{d=ty;ty+=ddy;my+=sy;side=1;}
     if(d>max)break;
     const tile=this.wall(mx,my),open=this.doors[mx+','+my]||0,hit={d,side,tile,u:side?x+d*dx:y+d*dy,mx,my,oldX,oldY,open,steps};
     if(tile){if(draw&&tile===2&&open>0&&open<.98){door=hit;continue;}hit.door=door;return hit;}
     if(draw){const fl=this.floor(mx,my),ce=this.ceiling(mx,my);if(fl!==previousFloor||fl!==originFloor||ce!==previousCeil||ce!==originCeil)steps.push({d,end:Math.min(tx,ty,max),fl,prev:previousFloor,ce,prevCe:previousCeil});previousFloor=fl;previousCeil=ce;}
   }
   return {d:max,side:0,tile:1,u:0,mx:0,my:0,oldX:0,oldY:0,steps,door};
 }
 visible(a,b){
   const d=Math.hypot(b.x-a.x,b.y-a.y);if(this.ray(a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),d).d<d-.12)return false;
   // Props at chest height provide actual cover. Short crates and benches do not
   // completely hide a hovering robot.
   for(const o of this.colliders){if(!['locker','server','cabinet','tank','reactor','pipe'].includes(o.kind))continue;
     const vx=b.x-a.x,vy=b.y-a.y,t=clamp(((o.x-a.x)*vx+(o.y-a.y)*vy)/(d*d||1),0,1);
     if(t>.04&&t<.96&&Math.hypot(a.x+vx*t-o.x,a.y+vy*t-o.y)<Math.min(...o.shape)*.85)return false;
   }return true;
 }
 background(p,horizon,eye){
   const data=this.bgdata.data,bw=W/2,bh=H/2,cs=Math.cos(p.a),sn=Math.sin(p.a),floor=this.pal.floor,ceil=this.pal.ceiling;
   for(let y=0,i=0;y<bh;y++){
     const sy=y*2+.5,down=sy>horizon,z=down?Math.max(.05,eye-this.floor(p.x,p.y)):Math.max(.05,this.ceiling(p.x,p.y)-eye),den=Math.max(.75,Math.abs(sy-horizon)),d=Math.min(36,z*PROJ/den),step=2*d/PROJ;
     let wx=p.x+d*cs+d*sn*W/2/PROJ,wy=p.y+d*sn-d*cs*W/2/PROJ;
     const shade=clamp(1-d*.050,.25,.97);
     for(let x=0;x<bw;x++,i+=4,wx-=sn*step,wy+=cs*step){
       const fx=wx-Math.floor(wx),fy=wy-Math.floor(wy),tile=(Math.floor(wx)+Math.floor(wy))&1;
       let v=tile?6:0,rr=0,gg=0,bb=0;
       const rp=this.roomColors[Math.floor(wy)]?.[Math.floor(wx)]||this.pal,base=down?rp.floor:rp.ceiling;
       if(d<20){
         if(fx<.026||fy<.026||fx>.974||fy>.974)v-=24;
         else if(fx<.055||fy<.055)v+=10;
         if(down&&rp===roomPalettes.ballroom){v+=Math.sin(fx*40)*5;if(fy<.07||fy>.93)v-=23;rr+=8;} else if(down){
           if(fy>.32&&fy<.68&&fx>.12&&fx<.88){v+=7;gg+=3;bb+=6;}
           // Slotted service trenches and embedded aisle strips.
           if((Math.floor(wy)%4+4)%4===0 && (fy<.10||fy>.9)){v+=14;rr=10;gg=5;}
           if(fx>.13&&fx<.17&&fy>.13&&fy<.17)v-=15;
         } else if(rp===roomPalettes.ballroom){if(fx<.065||fy<.065||fx>.935||fy>.935){v-=22;rr+=8;}else if(Math.hypot(fx-.5,fy-.5)<.075){v+=64;rr+=35;gg+=18;}} else {
           if(fy>.42&&fy<.57&&fx>.12&&fx<.88){v+=107;rr=this.theme==='reactor'?35:10;gg=this.theme==='research'?31:10;bb=33;}
           if(fx<.08||fx>.92)v-=19;
         }
       }
       if(this.alertLight){rr+=this.alertLight*(down?22:65);gg-=this.alertLight*16;bb-=this.alertLight*16;}
       data[i]=clamp((base[0]+v+rr)*shade,0,255);data[i+1]=clamp((base[1]+v+gg)*shade,0,255);data[i+2]=clamp((base[2]+v+bb)*shade,0,255);data[i+3]=255;
     }
   }
   this.bgctx.putImageData(this.bgdata,0,0);this.ctx.imageSmoothingEnabled=false;this.ctx.drawImage(this.bg,0,0,W,H);this.ctx.imageSmoothingEnabled=true;
 }
 wallStrip(hit,x,d,horizon,eye,door=false,width=2){
   const c=this.ctx,room=this.level?.roomAt(hit.oldX+.5,hit.oldY+.5)||'passage';
   const seed=Math.abs(hit.mx*17+hit.my*11+hit.side*5);
   let variant=seed%8;if(['lounge','briefing','elevator lobby'].includes(room))variant=[0,3,6,0,3,0,6,0][seed%8];if(['service corridor','stairwell','passage'].includes(room))variant=[0,0,4,6,0,7,4,0][seed%8];
   if(['laboratory','analysis','intake','medical','briefing','security','surveillance','powercontrol','operations'].includes(room))variant=[0,2,3,5,6,0,4,0][seed%8];
   if(['cooling','reactorhall','powerbus','fabrication','assembly','containment'].includes(room))variant=[7,4,0,5,2,6,0,7][seed%8];
   if(['transit','shipping','evacuation','passage','warehouse','stores'].includes(room))variant=[0,4,6,7,0,3,4,0][seed%8];
   if(hit.tile===2&&this.autoDoorKeys.has(hit.mx+','+hit.my))variant=8;else if(hit.tile===2&&this.bulkheadKeys.has(hit.mx+','+hit.my))variant=9;
   // Deliberately place a screen and notice board immediately visible in the entry room.

   const fl=this.floor(hit.oldX,hit.oldY),ceil=this.ceiling(hit.oldX,hit.oldY),panel=Math.min(CEIL,ceil-fl),h=panel*PROJ/d,y=horizon+(eye-fl-panel)*PROJ/d,rawU=hit.u-Math.floor(hit.u),u=(hit.side?hit.my>hit.oldY:hit.mx<hit.oldX)?1-rawU:rawU,open=door?hit.open:0,hh=h*(1-open),clue=hit.tile===1?this.level?.passkeyAt?.(hit.oldX,hit.oldY,hit.mx,hit.my):null,lore=hit.tile===1?this.level?.loreAt?.(hit.oldX,hit.oldY,hit.mx,hit.my):null,wallChallenge=hit.tile===1?this.level?.challengeAt?.(hit.oldX,hit.oldY,hit.mx,hit.my):null,challenge=wallChallenge?.mount==='padlock'?wallChallenge:null,tex=clue?poster(clue,clue.variant,room,this.theme):lore?loreTexture(lore,room,this.theme):challenge?challengeTexture(challenge,room,this.theme):texture(this.theme,hit.tile,variant,room);
   const shade=clamp(1-d*.045,.31,1)*(hit.side?.78:1);
   if(ceil-fl>panel+.01){
     const upperY=horizon+(eye-ceil)*PROJ/d,upperH=y-upperY;
     const upper=texture(this.theme,1,0,room),column=Math.min(255,Math.floor(u*256));
     c.drawImage(upper,column,0,1,256,x,upperY,width,upperH);
     c.fillStyle='rgba(3,8,15,'+(1-shade)+')';c.fillRect(x,upperY,width,upperH);
     c.fillStyle='#7eb1bc55';c.fillRect(x,y-2,width,2);
   }
   c.drawImage(tex,Math.min(255,Math.floor(u*256)),Math.floor(open*256),1,Math.max(1,256-Math.floor(open*256)),x,y,width,hh);
   c.fillStyle='rgba(3,8,15,'+(1-shade)+')';c.fillRect(x,y,width,hh);
   if(this.alertLight){c.fillStyle='rgba(220,24,25,'+(this.alertLight*.20)+')';c.fillRect(x,y,width,hh);
     if(!door&&!clue&&!lore&&!challenge&&seed%4===0&&u>.32&&u<.68){c.fillStyle='rgba(255,58,48,'+(.25+this.alertLight*.65)+')';c.fillRect(x,y+h*.06,width,Math.max(1,h*.045));}}
   if(!clue&&!lore&&!challenge&&!door&&hit.tile!==2&&(variant===1||variant===2||variant===5)&&u>.11&&u<.67&&d<10){const scan=70+((this.clock*22+seed*7)%95);c.fillStyle='rgba(115,235,232,'+(shade*.34)+')';c.fillRect(x,y+scan/256*h,width,Math.max(1,h/256));}
   return y+hh;
 }
 draw(p,objects,flash){
   const c=this.ctx,horizon=H/2+Math.tan(p.pitch||0)*PROJ+(p.bob||0)*1.15+(p.land||0),eye=(p.floor||0)+EYE+(p.jump||0)-(p.crouch||0);
   this.alertLight=!this.blackout&&(this.alarm||0)>=3?(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches? .65 : .48+.35*Math.sin(this.clock*Math.PI*1.4)):0;
   this.background(p,horizon,eye);
   const step=window.clownSettings?.batterySaver?4:2;
   for(let x=0;x<W;x+=step){
     const a=p.a+Math.atan((x-W/2)/PROJ),cs=Math.cos(a-p.a),hit=this.ray(p.x,p.y,a,40,true),d=Math.max(.05,hit.d*cs);
     this.depth.fill(d,x,x+step);this.doorDepth.fill(Infinity,x,x+step);this.doorBottom.fill(-Infinity,x,x+step);
     this.wallStrip(hit,x,d,horizon,eye,false,step);
     // Draw projected raised surfaces/riser edges back-to-front.
     for(let i=hit.steps.length-1;i>=0;i--){const st=hit.steps[i],z=Math.max(.05,st.d*cs),end=Math.max(z+.001,st.end*cs),y1=horizon+(eye-st.fl)*PROJ/z,y2=horizon+(eye-st.fl)*PROJ/end,prev=horizon+(eye-st.prev)*PROJ/z;
       if(st.fl!==this.floor(p.x,p.y)){c.fillStyle=this.theme==='reactor'?'#584f69':'#536b73';c.fillRect(x,Math.min(y1,y2),step,Math.abs(y1-y2)+1);c.fillStyle='#a6bac244';c.fillRect(x,y1,step,1);}
       if(st.fl!==st.prev){c.fillStyle='#273c48';c.fillRect(x,Math.min(y1,prev),step,Math.abs(y1-prev)+1);c.fillStyle='#8eafb5';c.fillRect(x,Math.min(y1,prev),step,1);}
       const cy1=horizon+(eye-st.ce)*PROJ/z,cy2=horizon+(eye-st.ce)*PROJ/end,cprev=horizon+(eye-st.prevCe)*PROJ/z;
       if(st.ce!==this.ceiling(p.x,p.y)){c.fillStyle='#293c50';c.fillRect(x,Math.min(cy1,cy2),step,Math.abs(cy1-cy2)+1);}
       if(st.ce!==st.prevCe){c.fillStyle='#405467';c.fillRect(x,Math.min(cy1,cprev),step,Math.abs(cy1-cprev)+1);c.fillStyle='#7897a4';c.fillRect(x,Math.max(cy1,cprev)-1,step,1);}

     }
     if(hit.door){const z=Math.max(.05,hit.door.d*cs),bottom=this.wallStrip(hit.door,x,z,horizon,eye,true,step);this.doorDepth.fill(z,x,x+step);this.doorBottom.fill(bottom,x,x+step);}
   }
   const cs=Math.cos(p.a),sn=Math.sin(p.a);
   const sprites=objects.filter(o=>Math.abs(o.x-p.x)<40&&Math.abs(o.y-p.y)<40).map(o=>{const dx=o.x-p.x,dy=o.y-p.y;return {...o,z:dx*cs+dy*sn,s:-dx*sn+dy*cs};}).filter(o=>o.z>.14).sort((a,b)=>b.z-a.z);
   for(const o of sprites)this.drawObject(o,p,horizon,eye);
   if(this.blackout){
     const mask=this.darkMask||(this.darkMask=buffer(W,H)),m=mask.getContext('2d');m.globalCompositeOperation='source-over';m.clearRect(0,0,W,H);m.fillStyle='rgba(0,5,12,.985)';m.fillRect(0,0,W,H);m.globalCompositeOperation='destination-out';
     const light=(x,y,r,strength)=>{const g=m.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(.48,'rgba(0,0,0,'+strength*.78+')');g.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=g;m.fillRect(x-r,y-r,r*2,r*2);};const lag=Math.atan2(Math.sin((p.flashlightA??p.a)-p.a),Math.cos((p.flashlightA??p.a)-p.a));light(W/2+Math.tan(lag)*PROJ,H/2,H*.34,.96);
     const ally=sprites.find(o=>o.kind==='partner');if(ally&&ally.z<8&&this.visible(p,ally)){const x=W/2+PROJ*ally.s/ally.z,y=horizon+(eye-this.floor(ally.x,ally.y)-EYE)*PROJ/ally.z;if(x>0&&x<W)light(x,y,Math.min(85,65/ally.z+24),.85);}
     m.globalCompositeOperation='source-over';c.drawImage(mask,0,0);
   }else{c.fillStyle='rgba(0,85,110,.045)';c.fillRect(0,0,W,H);}
   this.weapon(p,flash);
   if(p.damage>0){const g=c.createRadialGradient(W/2,H/2,H*.23,W/2,H/2,W*.60);g.addColorStop(0,'#ff161200');g.addColorStop(1,'rgba(255,25,30,'+p.damage*.66+')');c.fillStyle=g;c.fillRect(0,0,W,H);}
   c.strokeStyle=p.hitmark>0?'#ffd375':'#eaffff';c.lineWidth=1.4;c.beginPath();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(W/2+dx*4,H/2+dy*4);c.lineTo(W/2+dx*10,H/2+dy*10);}c.stroke();
 }
 drawObject(o,p,horizon,eye){
   const c=this.ctx,k=o.kind==='exit'?'elevator':o.kind,m=art[k],floor=this.floor(o.x,o.y),cx=W/2+PROJ*o.s/o.z;
   if(['partnerBullet','enemyBullet','bossOrb','shockOrb'].includes(k)){
     const x=Math.round(cx),y=horizon+(eye-o.height)*PROJ/o.z;if(x<0||x>=W||y<0||y>=H||o.z>=this.depth[x]||(o.z>this.doorDepth[x]&&y<this.doorBottom[x]))return;
     const r=clamp(PROJ*.025/o.z,1.4,5),cs=Math.cos(p.a),sn=Math.sin(p.a),tz=o.z-(o.vx*cs+o.vy*sn)*.016,ts=o.s-(-o.vx*sn+o.vy*cs)*.016;
     const color=k==='partnerBullet'?'#79e7ff':k==='shockOrb'?'#ff57dc':k==='bossOrb'?'#ffb32f':'#ff5548';
     if(tz>.15){const tx=W/2+PROJ*ts/tz,ty=horizon+(eye-o.height)*PROJ/tz,ix=clamp(Math.round(tx),0,W-1);if(tx>=0&&tx<W&&tz<this.depth[ix]&&!(tz>this.doorDepth[ix]&&ty<this.doorBottom[ix])){c.strokeStyle=color+'aa';c.lineWidth=r*1.7;c.beginPath();c.moveTo(cx,y);c.lineTo(cx+clamp(tx-cx,-20,20),y+clamp(ty-y,-20,20));c.stroke();}}
     c.shadowColor=color;c.shadowBlur=10;c.fillStyle=color;c.beginPath();c.arc(cx,y,k==='shockOrb'?r*1.6:r,0,TAU);c.fill();c.shadowBlur=0;c.fillStyle='#fff';c.beginPath();c.arc(cx,y,r*.35,0,TAU);c.fill();return;
   }
   if(k==='puzzleProp'||k==='goldKey'){
     const center=floor+(k==='puzzleProp'?(o.mount==='table'?.72:.62):.32),size=Math.min(180,PROJ*(k==='goldKey'?.34:.58)/o.z),cy=horizon+(eye-center)*PROJ/o.z;if(cx+size<0||cx-size>W||o.z>=this.depth[clamp(Math.round(cx),0,W-1)])return;
     const pulse=.62+.28*Math.sin(this.clock*5);c.save();c.shadowColor=k==='goldKey'?'#ffd957':'#54ff93';c.shadowBlur=13+8*pulse;c.translate(cx,cy);
     if(k==='goldKey'){c.strokeStyle='#ffd957';c.lineWidth=Math.max(2,size*.10);c.beginPath();c.arc(-size*.13,0,size*.22,0,TAU);c.moveTo(size*.08,0);c.lineTo(size*.42,0);c.lineTo(size*.42,size*.17);c.moveTo(size*.28,0);c.lineTo(size*.28,-size*.14);c.stroke();}
     else{c.fillStyle='#101923';c.strokeStyle='#58ff9a';c.lineWidth=Math.max(2,size*.05);if(o.mount==='padlock'){c.strokeRect(-size*.30,-size*.13,size*.60,size*.48);c.beginPath();c.arc(0,-size*.13,size*.20,Math.PI,TAU);c.stroke();}else{c.fillStyle='#433c35';c.fillRect(-size*.58,size*.24,size*1.16,size*.16);c.fillRect(-size*.48,size*.38,size*.10,size*.58);c.fillRect(size*.38,size*.38,size*.10,size*.58);c.fillStyle='#101923';c.fillRect(-size*.38,-size*.28,size*.76,size*.56);c.strokeRect(-size*.38,-size*.28,size*.76,size*.56);c.fillStyle='#58ff9a';for(let i=-1;i<=1;i++){c.beginPath();c.arc(i*size*.19,0,size*.055,0,TAU);c.fill();}}}
     c.restore();return;
   }
   if(['seaweed','puddle','brokenpanel','pipeleak','wallcrack'].includes(k)){
     const center=floor+(k==='puddle'?.02:.38),size=Math.min(260,PROJ*(k==='puddle'?.72:.68)/o.z),cy=horizon+(eye-center)*PROJ/o.z;if(o.z>=this.depth[clamp(Math.round(cx),0,W-1)])return;c.save();c.globalAlpha=.72;
     if(k==='puddle'){c.fillStyle='#2798a955';c.beginPath();c.ellipse(cx,cy,size*.55,size*.12,0,0,TAU);c.fill();c.strokeStyle='#75e7e777';c.stroke();}
     if(k==='seaweed'){c.strokeStyle='#245f35';c.lineWidth=Math.max(2,size*.06);for(let n=-2;n<=2;n++){c.beginPath();c.moveTo(cx+n*size*.08,cy+size*.35);c.bezierCurveTo(cx+n*size*.15,cy,cx-n*size*.10,cy-size*.15,cx+n*size*.04,cy-size*.45);c.stroke();}}
     if(k==='pipeleak'){c.strokeStyle='#91ecff88';c.lineWidth=Math.max(1,size*.025);for(let n=0;n<4;n++){const x=cx+(n-1.5)*size*.07;c.beginPath();c.moveTo(x,cy-size*.4);c.lineTo(x+Math.sin(this.clock*3+n)*size*.03,cy+size*.38);c.stroke();}}
     if(k==='brokenpanel'){c.fillStyle='#172127';c.fillRect(cx-size*.38,cy-size*.28,size*.76,size*.56);c.strokeStyle='#b7a37b';c.strokeRect(cx-size*.38,cy-size*.28,size*.76,size*.56);c.strokeStyle='#ff984f';for(let n=0;n<4;n++){c.beginPath();c.moveTo(cx-size*.25+n*size*.15,cy);c.lineTo(cx-size*.15+n*size*.13,cy+size*.3);c.stroke();}}
     if(k==='wallcrack'){c.strokeStyle='#071115bb';c.lineWidth=Math.max(1,size*.025);c.beginPath();c.moveTo(cx,cy-size*.45);c.lineTo(cx-size*.1,cy-size*.1);c.lineTo(cx+size*.08,cy+size*.1);c.lineTo(cx-size*.12,cy+size*.42);c.stroke();}
     c.restore();return;
   }
   if(k==='triggerfishBoss'){
     const center=floor+EYE+Math.sin(this.clock*2)*.05,size=Math.min(700,PROJ*1.65/o.z),cy=horizon+(eye-center)*PROJ/o.z;if(o.z>=this.depth[clamp(Math.round(cx),0,W-1)])return;c.save();c.translate(cx,cy);const flip=Math.cos((o.a||0)-p.a)>0?-1:1;c.scale(flip,1);c.shadowColor='#ff763e';c.shadowBlur=o.attack?22:7;
     const body=c.createLinearGradient(-size*.45,-size*.3,size*.45,size*.3);body.addColorStop(0,'#f2d15d');body.addColorStop(.45,'#c68534');body.addColorStop(1,'#614027');c.fillStyle=body;c.strokeStyle='#261b17';c.lineWidth=Math.max(2,size*.025);c.beginPath();c.ellipse(0,0,size*.44,size*.31,0,0,TAU);c.fill();c.stroke();
     c.fillStyle='#3b2a25';for(let n=-2;n<=2;n++)c.fillRect(n*size*.13-size*.025,-size*.29,size*.05,size*.58);c.fillStyle='#d9a544';c.beginPath();c.moveTo(-size*.38,0);c.lineTo(-size*.70,-size*.34);c.lineTo(-size*.63,size*.32);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(0,-size*.28);c.lineTo(size*.12,-size*.55);c.lineTo(size*.23,-size*.25);c.closePath();c.fill();c.stroke();
     c.fillStyle='#fff';c.beginPath();c.arc(size*.25,-size*.08,size*.07,0,TAU);c.fill();c.fillStyle='#121212';c.beginPath();c.arc(size*.27,-size*.08,size*.035,0,TAU);c.fill();c.fillStyle='#4a211b';c.beginPath();c.arc(size*.42,size*.06,size*.07,-1.1,1.1);c.fill();c.shadowBlur=0;c.restore();return;
   }
   if(k==='spark'){
     const cy=horizon+(eye-floor-.52)*PROJ/o.z,r=Math.min(40,18/o.z)*(1-o.life*.3);c.globalAlpha=clamp(o.life*3,0,1);
     if(o.z<this.depth[clamp(Math.round(cx),0,W-1)])for(let i=0;i<12;i++){const a=i*2.399+this.clock*2;c.fillStyle=i%2?'#ffc66b':'#fff4ca';c.fillRect(cx+Math.cos(a)*r,cy+Math.sin(a)*r,2,2);}c.globalAlpha=1;return;
   }
   if(!m)return;
   const robot=m.robot,base=0,span=m.span*(o.boss?1.55:1),ground=floor+base;
   const bob=robot&&!m.ground?Math.sin(this.clock*3.5+(o.phase||o.x))*.026+(o.gesture?Math.sin(o.gesture*8)*.09:0):0;
   const center=robot?(m.ground?floor+span/2:floor+EYE+bob)-(o.dead||0)*.36:ground+span/2+(o.lift||0);
   const size=Math.min(1200,PROJ*span/o.z),cy=horizon+(eye-center)*PROJ/o.z,left=cx-size/2,top=cy-size/2;
   if(left>W||left+size<0||top>H||top+size<0)return;
   const sheet=robot?atlas:furniture,frameSize=robot?144:128,views=robot?12:24;const angle=Math.atan2(p.y-o.y,p.x-o.x)-(o.viewA??o.a??0),view=((Math.round(angle/TAU*views)%views)+views)%views;
   const pose=robot?Math.floor(this.clock*5+(o.phase||0))%m.frames:0,row=m.altRow!==undefined&&Math.floor(this.clock*1.9+o.x)%2?m.altRow:m.row+pose;
   const shade=clamp(1-o.z*.034,.34,1);
   c.globalAlpha=o.dead?Math.max(0,1-o.dead):1;
   if(robot && !o.dead && o.z<this.depth[clamp(Math.round(cx),0,W-1)]){
     const yy=horizon+(eye-floor)*PROJ/o.z;
     c.fillStyle='#07121b55';c.beginPath();c.ellipse(cx,yy,Math.min(size*.31,150),Math.min(size*.055,22),0,0,TAU);c.fill();
   }
   if(sheet.width>0&&sheet.height>0){

     // Draw contiguous visible spans rather than hundreds of single-pixel strips.
     // Behind a partly open door, clip only the portion hidden by its moving leaf.
     const start=Math.max(0,Math.ceil(left)),end=Math.min(W,Math.floor(left+size));
     const clipAt=x=>o.z>=this.depth[x]?Infinity:o.z>this.doorDepth[x]?Math.max(top,this.doorBottom[x]):top;
     let sx=start;
     while(sx<end){
       const ct=clipAt(sx);let ex=sx+1;
       while(ex<end&&(clipAt(ex)===ct||Math.abs(clipAt(ex)-ct)<.8))ex++;
       if(ct<top+size){if(k==='health'){c.save();c.beginPath();c.rect(sx,ct,ex-sx,top+size-ct);c.clip();const glow=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,size*.49));glow.addColorStop(0,'#38ff8677');glow.addColorStop(1,'#38ff8600');c.fillStyle=glow;c.fillRect(sx,ct,ex-sx,top+size-ct);c.restore();}
         const u=(sx-left)/size*frameSize,sw=(ex-sx)/size*frameSize,v=clamp((ct-top)/size*frameSize,0,frameSize);
         if(k==='health'){c.shadowColor='#52ff91';c.shadowBlur=10;}
         if(o.hp>0&&k!=='worker'&&k!=='partner'&&(robot||k==='camera')){c.shadowColor='rgba(255,45,50,.65)';c.shadowBlur=5;}
         c.drawImage(sheet,view*frameSize+u,row*frameSize+v,sw,frameSize-v,sx,ct,ex-sx,size*(1-v/frameSize));c.shadowBlur=0;
       }
       sx=ex;
     }
   }
   if((o.attack||o.hit)&&robot&&k!=='partner'&&o.z<this.depth[clamp(Math.round(cx),0,W-1)]){
     c.fillStyle=o.hit?'#ff7e61':'#ffd977';c.beginPath();c.arc(cx+size*.16,cy,size*.045,0,TAU);c.fill();
   }
   c.globalAlpha=1;
 }
 weapon(p,flash){
   const c=this.ctx;c.save();c.translate(W/2+(p.bob||0)*.7,H+(p.reload||0)*50+(flash>0?9:0)+Math.abs(p.bob||0)*.6+(p.land||0)*.6);
   const glow=p.weapon===1?'#db9cff':'#76e5f4',metal=c.createLinearGradient(-65,0,70,0);metal.addColorStop(0,'#14232c');metal.addColorStop(.3,'#869ca6');metal.addColorStop(.54,'#455965');metal.addColorStop(.8,'#647b86');metal.addColorStop(1,'#111d27');
   // Gloves, grip, separate receiver, luminous cell, vent banks and sight.
   polygon(c,[[-116,7],[-84,-35],[-51,-51],[-29,-30],[-44,9]],'#172631','#384958');
   polygon(c,[[119,7],[76,-28],[51,-52],[32,-33],[50,9]],'#172631','#384958');
   for(let i=0;i<4;i++){polygon(c,[[-86+i*10,-27],[-66+i*7,-39],[-50+i*5,-33],[-75+i*8,-20]],'#394a55');}
   polygon(c,[[-58,10],[-49,-72],[-26,-100],[27,-100],[48,-72],[67,10]],metal,'#101e27');
   polygon(c,[[-36,-74],[-22,-119],[23,-119],[38,-74],[26,-49],[-27,-49]],'#252f3a','#899da6');
   polygon(c,[[-23,-121],[-17,-132],[18,-132],[25,-120],[15,-111],[-15,-111]],'#111d28','#6b828d');
   c.fillStyle='#0c1720';c.fillRect(-17,-126,34,9);c.fillStyle=glow;c.fillRect(-9,-124,18,3);
   polygon(c,[[-24,-102],[24,-102],[31,-65],[22,-44],[-22,-44],[-31,-65]],'#172833','#42616e');
   c.fillStyle=glow;c.fillRect(-9,-93,18,39);c.fillStyle='#101f2a';for(let i=0;i<5;i++){c.fillRect(-9,-90+i*7,18,2);}
   for(let sign of [-1,1]){for(let i=0;i<5;i++){c.fillStyle='#172630';c.fillRect(sign*38-7,-59+i*9,14,4);c.fillStyle='#a2b5bc';c.fillRect(sign*38-7,-59+i*9,14,1);}
     if(p.weapon===1){c.fillStyle=glow;c.fillRect(sign*32-3,-86,6,28);}}
   c.fillStyle='#526a76';c.fillRect(-17,-33,34,35);c.fillStyle='#23313a';for(let i=0;i<4;i++)c.fillRect(-14,-28+i*7,28,3);
   if(flash>0){const g=c.createRadialGradient(0,-141,2,0,-141,50);g.addColorStop(0,'#fffde4');g.addColorStop(.25,'#ffdb70df');g.addColorStop(1,'#ffd15a00');c.fillStyle=g;c.fillRect(-52,-193,104,104);polygon(c,[[0,-179],[8,-148],[33,-145],[10,-136],[0,-117],[-9,-136],[-30,-144],[-9,-149]],'#fff2b2');}
   c.restore();
 }
}
Engine.textures={};Engine.ready=ready;Object.defineProperty(Engine,'loaded',{get:()=>assetState});Engine.EYE=EYE;Engine.shapes=shapes;window.RogueEngine=Engine;
})();
