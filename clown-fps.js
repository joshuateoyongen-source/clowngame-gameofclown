(() => {
 const $=id=>document.getElementById(id), screen=$('rogue-screen'), canvas=$('rogue-canvas');
 let paAudio=null;let codeBlack=false, broadcastAt=0,broadcastIndex=-1,boss=null,bossAttack=null,ending=0,sectorAt=0,failedLocks=0;
 let puzzleRound=0,companionTask=null,nextScout=0,nextMed=0,combatUntil=0,normalMusicHeld=false,musicFallback=[],foundLore=new Set();
 let facility,brief=null,briefPending=false,chosen=[],level=window.RogueLevel, mission=0,supplies=[],reinforced=false,exposure=0,reloadTime=0,transition=false;
 let activeChallenge=null,solvedChallenges=new Set(),waveCounts=new Map(),usedSpots=new Set(),nextWave=0,furthestX=0,patrolSpent=0;
 let talk=null,talkQueue=[],talkSeen=new Set(),talkCooldown=0,lastRoom="";
 let firing=false, weapon=0, cameras=[], sparks=[], bullets=[], kills=0, mapVisible=true, campaignSeed=0,mapAt=0,hudAt=0;
 let exploredRooms = new Set();
let replenishedRooms = new Set(),roomRepopulateAt=new Map();
let nextRoomReplenishment = 0;
 
 const weapons=[{name:"PULSE CARBINE",cap:24,rate:190,damage:1,reload:1.1},{name:"ION REPEATER",cap:36,rate:105,damage:1,reload:1.45}];
 const robotTypes={guard:{hp:3,speed:.85,damage:5,range:6.5,cool:1.4},scout:{hp:2,speed:1.45,damage:4,range:6,cool:1.1},heavy:{hp:5,speed:.65,damage:12,range:7,cool:1.6},worker:{hp:2,speed:.45,damage:0,range:0,cool:2},observer:{hp:2,speed:1.1,damage:0,range:0,cool:2},interceptor:{hp:4,speed:1.8,damage:9,range:5.5,cool:.85},warden:{hp:9,speed:.48,damage:18,range:7,cool:1.8},triggerfishBoss:{hp:70,speed:.62,damage:14,range:10,cool:1.2}};
 Object.assign(robotTypes,{roller:{hp:4,speed:1.6,damage:6,range:3.8,cool:1.15},walker:{hp:7,speed:.8,damage:15,range:4.6,cool:1.45}});
 const gun=()=>weapons[weapon];

 const rogueMusic = new Audio("duelsmusic/cggocmusic.mp3");

rogueMusic.loop = true;
rogueMusic.volume = 0.15;
rogueMusic.preload = "auto";
const alarmSound=new Audio('clownfps/alarm.mp3');alarmSound.loop=true;alarmSound.volume=.25;alarmSound.onerror=()=>{if(!alarmSound.src.endsWith('alarm-fallback.mp3'))alarmSound.src='clownfps/alarm-fallback.mp3';};rogueMusic.onerror=()=>{if(!rogueMusic.src.endsWith('cggocduelsmusic.mp3'))rogueMusic.src='duelsmusic/cggocduelsmusic.mp3';};
function syncAlarm(){if(active&&!done&&(!paused||quiz)&&alarm>=3){if(alarmSound.paused)alarmSound.play().catch(()=>{});}else if(!alarmSound.paused){alarmSound.pause();alarmSound.currentTime=0;}}

 // Small, reusable audio bank. The door channel is deliberately monophonic:
 // a different opening/closing door immediately restarts the same sound.
 let effects=null,shotChannel=0;
 function initEffects(){if(effects||typeof Audio!=='function')return;const make=path=>{const a=new Audio('clownfps/'+path+'.mp3');a.preload='auto';return a;};effects={fire:[make('fire'),make('fire'),make('fire')],reload:make('reload'),door:make('automaticdoor')};}
 function playEffect(kind,volume){if(!effects)return;const a=kind==='fire'?effects.fire[shotChannel++%effects.fire.length]:effects[kind];if(!a)return;try{a.pause();a.currentTime=0;a.volume=volume;a.play()?.catch?.(()=>{});}catch{}}
 function stopEffects(){if(!effects)return;for(const a of [...effects.fire,effects.reload,effects.door]){try{a.pause();a.currentTime=0;}catch{}}}
 function stopMainMusic(){
   if(normalMusicHeld)return;normalMusicHeld=true;
   if(window.clownRunNormalMusic?.fadeOut){window.clownRunNormalMusic.fadeOut();for(const id of ['background-music-1','background-music-2']){const a=$(id);a?.pause?.();}return;}
   musicFallback=['background-music-1','background-music-2'].map(id=>$(id)).filter(a=>a?.pause).map(a=>{const wasPlaying=!a.paused;const block=()=>{if(normalMusicHeld)a.pause();};a.addEventListener('play',block);a.pause();return {a,wasPlaying,block};});
 }
 function restoreMainMusic(){if(!normalMusicHeld)return;normalMusicHeld=false;if(window.clownRunNormalMusic?.restore){window.clownRunNormalMusic.restore();return;}for(const {a,wasPlaying,block} of musicFallback){a.removeEventListener('play',block);if(wasPlaying)a.play()?.catch?.(()=>{});}musicFallback=[];}

 const seedPanel=document.createElement('div');seedPanel.id='rogue-seed-panel';const seedLabel=document.createElement('label');seedLabel.textContent='CAMPAIGN SEED';const seedField=document.createElement('input');seedField.type='text';seedField.maxLength=8;seedField.setAttribute?.('aria-label','Campaign seed (8 hexadecimal digits)');const seedApply=document.createElement('button');seedApply.textContent='Load seed';seedPanel.append(seedLabel,seedField,seedApply);$('rogue-pause').querySelector('.rogue-panel').append(seedPanel);
 seedApply.onclick=()=>{if(!/^[0-9a-f]{1,8}$/i.test(seedField.value.trim())){seedField.setCustomValidity?.('Enter up to eight hexadecimal digits.');seedField.reportValidity?.();return;}seedField.setCustomValidity?.('');campaignSeed=parseInt(seedField.value,16)>>>0;facility=RogueFacility(campaignSeed);window.RogueLevels=facility.sections;mission=0;loadMission(false,true);};
 seedField.addEventListener('input',()=>seedField.setCustomValidity?.(''));
 const bossHUD=document.createElement('div');bossHUD.id='rogue-boss';bossHUD.hidden=true;bossHUD.innerHTML='<strong>TRIGGERFISH · STATION OVERSEER</strong><div><i></i></div><small></small>';const bossFill=bossHUD.querySelector('i');$('rogue-hud').append(bossHUD);const pa=document.createElement('div');pa.id='rogue-pa';pa.hidden=true;$('rogue-hud').append(pa);const fade=document.createElement('div');fade.id='rogue-ending-fade';screen.append(fade);
 const mini=document.createElement("canvas");mini.id="rogue-minimap";mini.width=180;mini.height=120;$("rogue-hud").append(mini);
 const info=document.createElement("div");info.id="rogue-sector";$("rogue-hud").append(info);
 const alarmStatus=document.createElement("div");alarmStatus.id="rogue-alarm-status";$("rogue-alarm").append(alarmStatus);
 let engine,p,partner,guards,active=false,paused=true,quiz=false,done=false,frame=0,last=0,drawAt=0,keys=new Set(),alarm=0,quiet=0,flash=0,ammo=24,reserve=96,hp=100,unlocked=false,session,quizAt,partnerWait=false,shotAt=0,partnerShot=0;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const say=t=>{const el=$('rogue-dialogue');if(el.textContent===t)return;const named=/^(O-17|Partner|TRIGGERFISH):\s*/.exec(t);el.dataset.speaker=named?.[1]||'SYSTEM';el.textContent=t.replace(/^(Partner):/,'O-17:');el.getAnimations?.().forEach(a=>a.cancel());el.animate?.([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:220});};
 const lock=()=>{try{const r=canvas.requestPointerLock?.();r?.catch?.(()=>{});}catch{}};
 function hud(){syncAlarm();bossHUD.hidden=!boss||boss.hp<=0; if(boss&&!bossHUD.hidden)bossFill.style.width=100*boss.hp/boss.maxHp+"%"; $('rogue-health').textContent=`HEALTH ${Math.ceil(hp)} HP`; $('rogue-ammo').textContent=`${gun().name} · ${ammo} / ${reserve}`; [...$('rogue-bars').children].forEach((b,i)=>{const fill=clamp(alarm-i,0,1);b.classList.toggle('lit',fill>0);b.style?.setProperty('--alarm-fill',fill*100+'%');});$('rogue-bars').classList.toggle('max',alarm>=3);alarmStatus.textContent=(alarm>=5?'LOCKDOWN':alarm>=3?'RED ALERT':alarm>=2?'TRACKED':alarm>0?'SUSPICIOUS':'CLEAR')+' · '+Math.floor(alarm)+'/5';alarmStatus.classList.toggle('alert',alarm>=3); info.textContent=`SECTOR ${String(mission+1).padStart(2,'0')} / ${window.RogueLevels.length} · ${level.title} · ${kills} DISABLED · SEED ${campaignSeed.toString(16).toUpperCase().padStart(8,'0')}`; $('rogue-objective').textContent=unlocked?(mission===3?'Enter the Triggerfish throne room':'Proceed through the bulkhead'):puzzleObjective()+' · unlock bulkhead';const relay=facility.challenges.find(c=>c.sector===mission&&c.door&&!solvedChallenges.has(c.id));if(!unlocked&&relay)$('rogue-objective').textContent='Restore '+relay.task.title+' · '+relay.room.toUpperCase();if(boss&&boss.hp>0)$('rogue-objective').textContent='Defeat the Triggerfish';$('rogue-objective').dataset.floor=facility.roomAt(p.x,p.y)==='stairwell'?'STAIRWELL':'DECK '+(Math.round(engine.floor(p.x,p.y)/1.05)+1); }
 function raise(n=1){alarm=clamp(alarm+n,0,5);quiet=0;if(engine)engine.alarm=alarm;}
 function start(){if(active)return;initEffects();stopMainMusic();mission=0;campaignSeed=(Math.random()*0x100000000)>>>0;facility=RogueFacility(campaignSeed);window.RogueLevels=facility.sections;loadMission(false);}
 function loadMission(carry,reseed=false){stopPA();codeBlack=false;broadcastIndex=-1;broadcastAt=0;boss=null;bossAttack=null;bossHUD.querySelector('small').textContent='';ending=0;sectorAt=0;failedLocks=0;mini.hidden=!mapVisible;fade.style.opacity=0;pa.hidden=true;
  exploredRooms.clear();
replenishedRooms.clear();
roomRepopulateAt.clear();
nextRoomReplenishment = 0;
  
  level=window.RogueLevels[mission];activeChallenge=null;solvedChallenges.clear();waveCounts.clear();usedSpots.clear();nextWave=0;furthestX=level.start.x;brief=null;briefPending=true;chosen=[];puzzleRound=0;companionTask=null;nextScout=12;nextMed=0;combatUntil=0;foundLore.clear();stopEffects();lorePanel.hidden=true;lorePrompt.hidden=true;transition=false;reinforced=false;firing=false;cameras=facility.sections.flatMap(s=>s.cameras).map(o=>({...o,kind:"camera",hp:2,scan:0}));sparks=[];bullets=[];talk=null;talkQueue=[];talkSeen=new Set();talkCooldown=.9;lastRoom='';mapAt=hudAt=0;if(!carry){weapon=0;kills=0;}exposure=reloadTime=0;supplies=facility.sections.flatMap(s=>s.supplies).map(o=>({...o}));engine=new RogueEngine(canvas,facility.map,facility.stairs,level.theme,facility.decor,facility);engine.onDoorMotion=event=>playEffect('door',clamp(.65*(1-event.distance/16),.08,.65));p={...level.start,weapon,pitch:0,jump:0,vz:0,crouch:0,bob:0,land:0,walkPhase:0,floor:engine.floor(level.start.x,level.start.y),damage:0,hitmark:0,reload:0};partner={...level.partner,kind:'partner',a:level.partner.a||0};guards=facility.sections.flatMap(s=>s.guards).map((g,i)=>({...g,kind:g.kind||'guard',a:g.a||0,hp:(robotTypes[g.kind]||robotTypes.guard).hp,origin:{...g},phase:i*2,hit:0,cool:1.5}));active=true;paused=true;quiz=done=unlocked=partnerWait=false;alarm=quiet=flash=shotAt=partnerShot=0;if(!carry){ammo=gun().cap;reserve=96;hp=100;}else{hp=Math.min(100,hp+25);reserve+=24;}keys.clear();firing=false;if(!carry&&!reseed){session=window.clownAnalytics?.session();window.clownAnalytics?.record('fps','gameStart',{session});}$('home-screen').hidden=true;screen.hidden=false;document.body.classList.add('rogue-active');$('rogue-terminal').hidden=true;$('rogue-pause').hidden=false;$('rogue-resume').hidden=false;$('rogue-pause-title').textContent=level.title;seedPanel.hidden=carry;seedField.value=campaignSeed.toString(16).toUpperCase().padStart(8,'0');$('rogue-resume').textContent='Enter facility';$('rogue-pause').querySelector('p').textContent='WASD move · Mouse look · Hold left click fire · Space jump · Ctrl crouch · Shift sprint · E interact · R reload · Q partner · M map';say('Partner: Stay with me. I’ll explain our next move.');hud();engine.draw(p,objects(),0);const current=engine;$('rogue-resume').disabled=RogueEngine.loaded!==true;RogueEngine.ready.then(ok=>{if(!active||engine!==current)return;$('rogue-resume').disabled=!ok;if(!ok){$('rogue-pause-title').textContent='MODEL ART NOT FOUND';$('rogue-pause').querySelector('p').textContent='Place rogue-models.png and rogue-furniture.png next to the FPS scripts, then reload.';return;}if(paused)engine.draw(p,objects(),0);});}
 function objects(){const puzzles=facility.challenges.filter(ch=>ch.sector===mission&&!solvedChallenges.has(ch.id)).flatMap(ch=>[{...ch,kind:'puzzleProp'},...(ch.task.mode==='key'&&!ch.keyFound?[{...ch.keySpot,kind:'goldKey',challengeId:ch.id}]:[])]);return [...guards.filter(g=>g.hp>0||(g.dead||0)<1),...cameras.filter(g=>g.hp>0),...sparks,...bullets,...facility.decor,...puzzles,partner,...(companionTask?.stage==='show'?[{kind:'health',x:partner.x+Math.cos(partner.a)*.35,y:partner.y+Math.sin(partner.a)*.35,a:partner.a,lift:.35}]:[]),...supplies,...facility.sections.filter((s,i)=>i>=mission&&(i!==mission||!unlocked)).map(s=>({...s.terminal,kind:'terminal'}))];}
 function puzzleObjective(){return {passkeys:'Find '+level.clues.length+' Clown Passkeys',specimen:'Identify the specimens at the BioLock',intruder:'Find the unregistered species',catalog:'Identify and label the archive specimens'}[level.puzzle.type];}
 function puzzleBrief(){return 'Find the green puzzle marker. Solve it to open the route. The BioLock is at the sector exit.';}
 function announceObjective(){hud();const el=$('rogue-objective'),r=el.getBoundingClientRect?.(),bounds=screen.getBoundingClientRect?.();if(!r||!bounds)return;const x=bounds.width/2-(r.left-bounds.left+r.width/2),y=bounds.height/2-(r.top-bounds.top+r.height/2);el.getAnimations?.().forEach(a=>a.cancel());el.animate?.([{opacity:0,transform:'translate(0,0) scale(.85)',offset:0},{opacity:0,transform:'translate('+x+'px,'+y+'px) scale(1.65)',offset:.08},{opacity:1,transform:'translate('+x+'px,'+y+'px) scale(1.65)',offset:.19},{opacity:1,transform:'translate('+x+'px,'+y+'px) scale(1.65)',offset:.57},{opacity:1,transform:'translate(0,0) scale(1)',offset:1}],{duration:3200,easing:'ease-in-out'});}
 function beginBrief(){if(!canBrief())return false;briefPending=false;brief={left:2,from:p.a,target:Math.atan2(partner.y-p.y,partner.x-p.x),pitch:p.pitch};talk=null;partner.gesture=2;keys.clear();firing=false;turnToward(partner,Math.atan2(p.y-partner.y,p.x-partner.x),1);say('O-17: '+puzzleBrief());announceObjective();return true;}
 function nextSector(){stopPA();pa.hidden=true;mission++;sectorAt=engine.clock;failedLocks=0;codeBlack=false;engine.blackout=false;mini.hidden=!mapVisible;level=facility.sections[mission];puzzleRound=0;chosen=[];if(companionTask?.kind==='scout')companionTask=null;nextScout=engine.clock+8;engine.theme=level.theme;unlocked=false;reinforced=false;alarm=Math.max(0,alarm-.25);quiet=0;exposure=0;hp=Math.min(100,hp+20);reserve+=24;briefPending=true;talk=null;talkQueue=[];talkSeen=new Set();talkCooldown=0;lastRoom='';partnerWait=false;partner.route=null;hud();}
 function resume(){if(!active||done||quiz||RogueEngine.loaded!==true)return;paused=false;syncAlarm();if(paAudio&&paAudio.paused&&!paAudio.ended)paAudio.play().catch(()=>{});if(rogueMusic.paused){
    rogueMusic.play().catch(() => {});
}seedPanel.hidden=true;$('rogue-pause').hidden=true;last=performance.now();drawAt=0;cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);lock();if(briefPending)beginBrief();}
 function pause(){if(!active||done||quiz||transition||ending)return;paAudio?.pause();stopEffects();paused=true;rogueMusic.pause();alarmSound.pause();alarmSound.currentTime=0;keys.clear();firing=false;cancelAnimationFrame(frame);$('rogue-pause-title').textContent='MISSION PAUSED';$('rogue-resume').textContent='Resume';$('rogue-pause').hidden=false;if(document.pointerLockElement===canvas)document.exitPointerLock();}
 function exit(){stopPA();pa.hidden=true;rogueMusic.pause();alarmSound.pause();alarmSound.currentTime=0;
rogueMusic.currentTime = 0;stopEffects();restoreMainMusic();lorePanel.hidden=true;lorePrompt.hidden=true;active=false;paused=true;keys.clear();firing=false;cancelAnimationFrame(frame);if(document.pointerLockElement===canvas)document.exitPointerLock();screen.hidden=true;document.body.classList.remove('rogue-active');$('home-screen').hidden=false;}
 function finish(win){stopPA();pa.hidden=true;bossHUD.hidden=true;rogueMusic.pause();alarmSound.pause();alarmSound.currentTime=0;
rogueMusic.currentTime = 0;stopEffects();lorePrompt.hidden=true;done=true;paused=true;keys.clear();firing=false;cancelAnimationFrame(frame);if(document.pointerLockElement===canvas)document.exitPointerLock();$('rogue-pause').hidden=false;$('rogue-pause-title').textContent=win?'MISSION COMPLETE':'MISSION FAILED';$('rogue-pause').querySelector('p').textContent='Robots disabled: '+kills+' · Logs recovered: '+foundLore.size+' · Field systems restored: '+solvedChallenges.size+' · Health: '+Math.ceil(hp)+' HP · Seed: '+campaignSeed.toString(16).toUpperCase();$('rogue-resume').hidden=true;window.clownAnalytics?.record('fps','gameEnd',{session,outcome:win?'win':'loss'});}
 function pickPartnerLine(){const lines=['I’m right here. What’s our next move?','I’ve got your back. Let’s keep moving.','We make a pretty good team, don’t we?','If you need me to hold position, just say so.'];return lines[(Math.floor(engine.clock/10)+mission)%lines.length];}
 function queueTalk(id,text,important=false){if(talkSeen.has(id))return;talkSeen.add(id);talkQueue.push({id,text,important});}
 function nearThreat(){return guards.some(g=>g.hp>0&&(robotTypes[g.kind]||robotTypes.guard).damage>0&&dist(g,p)<7&&Math.abs(engine.floor(g.x,g.y)-engine.floor(p.x,p.y))<.45&&engine.visible(p,g));}
 function safeForBrief(){return !firing&&!nearThreat()&&!cameras.some(c=>c.hp>0&&c.scan>.45)&&engine.clock>=combatUntil&&p.damage<=.04&&!reloadTime;}
 function canBrief(){return briefPending&&!companionTask&&safeForBrief()&&dist(p,partner)<3&&dist(p,partner)>.25&&engine.visible(p,partner)&&Math.abs(engine.floor(p.x,p.y)-engine.floor(partner.x,partner.y))<.25;}

 function updateTalk(dt){
   talkCooldown=Math.max(0,talkCooldown-dt);
   const room=facility.roomAt(p.x,p.y);
   if(room!==lastRoom){lastRoom=room;const loreLines=['This station used to study reef life. Now the halls are empty.','They built machines here to repair the reef. The Triggerfish turned them into guards.','I remember these labs. They called me O-17 before I had a name.','The throne room is ahead. The Triggerfish is using the reactor to control the station.'];queueTalk('sector-lore-'+mission,loreLines[mission],true);if(room==='stairwell')queueTalk('stairs','Careful on these stairs. I’ll follow you down or up.');if(room==='lock chamber')queueTalk('lobby','There’s the lock. Let’s use what we learned from the walls.');}
   
   const moving=['KeyW','KeyA','KeyS','KeyD','Space','ArrowLeft','ArrowRight'].some(k=>keys.has(k))||firing;
   if(talk&&(nearThreat()||moving||dist(p,partner)>3)){talk=null;talkCooldown=4;}
   if(mission===2&&broadcastIndex>=0&&!codeBlack)return;if(canBrief()){beginBrief();return;}
   if(!talk&&!companionTask&&talkQueue.length&&(!moving||talkQueue[0].important)&&!talkCooldown&&dist(p,partner)>.35&&dist(p,partner)<2.7&&Math.abs(engine.floor(p.x,p.y)-engine.floor(partner.x,partner.y))<.2&&engine.visible(p,partner)&&safeForBrief()){
     const item=talkQueue.shift();if(item.important){brief={left:2,from:p.a,target:Math.atan2(partner.y-p.y,partner.x-p.x),pitch:p.pitch,lore:true};keys.clear();firing=false;partner.gesture=2;say('O-17: '+item.text);return;}talk={...item,left:3.7,turn:0};partner.gesture=1.5;partner.route=null;say('Partner: '+talk.text);
   }
   if(talk){talk.left-=dt;talk.turn=Math.max(0,talk.turn-dt);turnToward(partner,Math.atan2(p.y-partner.y,p.x-partner.x),dt);if(talk.turn>0){turnToward(p,Math.atan2(partner.y-p.y,partner.x-p.x),dt*.55);p.pitch+=(0-p.pitch)*Math.min(1,dt*7);}if(talk.left<=0){talk=null;talkCooldown=6;}}
 }
 function turnToward(o,a,dt){const delta=Math.atan2(Math.sin(a-(o.a||0)),Math.cos(a-(o.a||0)));o.a=(o.a||0)+delta*Math.min(1,dt*9);}
 function shoot(){if(!active||paused||quiz||done||brief||ending||reloadTime>0||performance.now()-shotAt<gun().rate)return;shotAt=performance.now();if(!ammo){reload();return;}ammo--;playEffect('fire',.62);combatUntil=Math.max(combatUntil,engine.clock+2.5);flash=.09;raise(.045);const targets=[...guards,...cameras].filter(g=>g.hp>0&&dist(p,g)<40&&engine.visible(p,g)).map(g=>{
 const dx=g.x-p.x,dy=g.y-p.y,z=dx*Math.cos(p.a)+dy*Math.sin(p.a),side=-dx*Math.sin(p.a)+dy*Math.cos(p.a);
 const big=g.boss||g.kind==='heavy'||g.kind==='warden'||g.kind==='walker',camera=g.kind==='camera';
 const eye=(p.floor||0)+RogueEngine.EYE+(p.jump||0)-(p.crouch||0);
 const targetZ=engine.floor(g.x,g.y)+(camera?.91:g.kind==='roller'?.35:RogueEngine.EYE);
 return {g,d:z,hit:z>0&&Math.abs(side)<(camera?.17:g.boss?.58:big?.36:.27)&&Math.abs(eye+Math.tan(p.pitch)*z-targetZ)<(camera?.12:g.boss?.38:big?.24:.18)};
 }).filter(t=>t.hit).sort((a,b)=>a.d-b.d);if(targets.length){const g=targets[0].g;g.hp-=gun().damage;g.hit=.15;p.hitmark=.18;if(g.hp<=0){kills++;sparks.push({x:g.x,y:g.y,kind:"spark",life:.45});if(g.kind==="camera")say("Security camera disabled.");}}hud();}
 function reload(){if(reloadTime||ammo===gun().cap||!reserve)return;reloadTime=gun().reload;playEffect('reload',.57);say('Reloading…');}
 function importantPartner(text){if(!safeForBrief()||dist(p,partner)>4||!engine.visible(p,partner)){say('O-17: '+text);return;}brief={left:2,from:p.a,target:Math.atan2(partner.y-p.y,partner.x-p.x),pitch:p.pitch,lore:true};keys.clear();firing=false;partner.gesture=2;say('O-17: '+text);}
 function lockedPuzzleDoor(){return facility.challenges.find(ch=>ch.sector===mission&&ch.door&&!solvedChallenges.has(ch.id)&&dist(p,{x:ch.door[0]+.5,y:ch.door[1]+.5})<1.8);}
 function nearbyKey(){return facility.challenges.find(ch=>ch.sector===mission&&ch.task.mode==='key'&&!ch.keyFound&&ch.keySpot&&dist(p,ch.keySpot)<.75);}
 function interact(){if(brief)return;const keyItem=nearbyKey();if(keyItem){keyItem.keyFound=true;say('O-17: Gold key found. Take it to the glowing lock.');hud();return;}const blocked=lockedPuzzleDoor();if(blocked){importantPartner('That door is locked. Solve the green '+blocked.task.title.toLowerCase()+' in '+blocked.room+' first.');return;}const challenge=nearbyChallenge();if(challenge){openChallenge(challenge);return;}activeChallenge=null;if(!unlocked&&dist(p,level.terminal)<1.65){if(mission===2&&!codeBlack){say('O-17: Wait. Listen to the announcement.');return;}quiz=true;paused=true;paAudio?.pause();keys.clear();firing=false;cancelAnimationFrame(frame);if(document.pointerLockElement===canvas)document.exitPointerLock();$('rogue-terminal').hidden=false;$('rogue-terminal').dataset.status='scan';$('rogue-lesson').textContent='';$('rogue-hint').hidden=true;$('rogue-continue').hidden=true;$('rogue-override').hidden=false;$('rogue-ask').hidden=false;chosen=[];quizAt=performance.now();renderLock();return;}const log=nearbyLore();if(log){readLore(log);return;}if(dist(p,partner)<1.8){partner.gesture=1.8;partner.route=null;queueTalk('manual-'+Math.floor(engine.clock/10),pickPartnerLine());talkCooldown=0;return;}say('O-17: Follow the green marker. Solve the local puzzle, then reach the BioLock.');}
 function addSpecimen(parent,sp,onPick,selected=false){
   const card=document.createElement('button');card.className='rogue-specimen';card.classList.toggle('selected',selected);card.setAttribute?.('aria-label','Specimen photograph');const img=document.createElement('img');img.alt='Clownfish specimen';const fallback=document.createElement('span');fallback.className='rogue-photo-fallback';fallback.hidden=true;
   // Try the same labelled archive files as the wall displays; a missing image
   // never makes the puzzle unsolvable or substitutes the wrong species.
   let i=0;img.onerror=()=>{if(++i<sp.images.length)img.src=sp.images[i];else{img.hidden=true;fallback.hidden=false;fallback.textContent='Archive image unavailable: '+sp.name;}};img.src=sp.images[0];card.append(img,fallback);card.onclick=onPick;parent.append(card);return card;
 }
 const rewardNames={health:'MEDICAL CACHE',ammo:'AMMUNITION CACHE',alarm:'ALARM CONTROL'};
 function nearbyChallenge(){
   if(!p||!facility||brief)return null;let best=null,nearest=1.85;
   for(const ch of facility.challenges){if(solvedChallenges.has(ch.id))continue;const d=dist(p,ch);
     if(d>=nearest||Math.abs(engine.floor(p.x,p.y)-engine.floor(ch.x,ch.y))>.2||Math.cos(Math.atan2(ch.y-p.y,ch.x-p.x)-p.a)<.60||!engine.visible(p,ch))continue;
     best=ch;nearest=d;
   }return best;
 }
 function openChallenge(ch){
   if(solvedChallenges.has(ch.id))return;if(ch.task.mode==='key'&&!ch.keyFound){say('O-17: The lock needs a gold key. Check the nearby rooms.');return;}activeChallenge=ch;chosen=ch.task.mode==='switches'?[false,false,false]:[];quiz=true;paused=true;paAudio?.pause();keys.clear();firing=false;cancelAnimationFrame(frame);if(document.pointerLockElement===canvas)document.exitPointerLock();
   $('rogue-terminal').hidden=false;$('rogue-terminal').dataset.status='scan';$('rogue-lesson').textContent='';$('rogue-hint').hidden=true;$('rogue-continue').hidden=true;$('rogue-override').hidden=false;$('rogue-ask').hidden=false;quizAt=performance.now();renderLock();
 }
 function renderChallenge(){
   const ch=activeChallenge,opts=$('rogue-options');
   terminalPanel.querySelector('h2').textContent=ch.task.title;
   terminalPanel.querySelector('p').textContent=ch.task.prompt;opts.classList.remove('rogue-photo-options');
   const task=ch.task,display=document.createElement('div');display.className='rogue-engineering-display';
   if(task.mode==='wires'){
     display.classList.add('rogue-wire-board');const left=document.createElement('div'),right=document.createElement('div');left.className='wire-side';right.className='wire-side';
     const targets=['blue','yellow','red'];for(const color of task.colors){const node=document.createElement('button');node.className='wire-node '+color;node.textContent=color.toUpperCase();node.draggable=true;node.ondragstart=e=>e.dataTransfer?.setData('text/plain',color);node.onclick=()=>{display.dataset.held=color;};left.append(node);}
     for(const color of targets){const node=document.createElement('button');node.className='wire-node '+color+(chosen.includes(color)?' matched':'');node.textContent=chosen.includes(color)?'✓':color.toUpperCase();node.ondragover=e=>e.preventDefault();node.ondrop=e=>{e.preventDefault();const from=e.dataTransfer?.getData('text/plain');if(from===color&&!chosen.includes(color)){chosen.push(color);renderLock();}};node.onclick=()=>{if(display.dataset.held===color&&!chosen.includes(color)){chosen.push(color);renderLock();}};right.append(node);}
     display.append(left,right);verify.disabled=chosen.length!==task.colors.length;
   }else if(task.mode==='switches'){
     display.classList.add('rogue-switch-board');task.answer.forEach((on,i)=>{const wrap=document.createElement('div'),lamp=document.createElement('i'),toggle=document.createElement('button');lamp.className=on?'target-on':'target-off';toggle.className=chosen[i]?'switch-on':'switch-off';toggle.textContent=chosen[i]?'ON':'OFF';toggle.onclick=()=>{chosen[i]=!chosen[i];renderLock();};wrap.append(lamp,toggle);display.append(wrap);});verify.disabled=false;
   }else{display.classList.add('rogue-key-board');display.textContent='🔑 KEY INSERTED';verify.disabled=false;}
   lockSlots.append(display);verify.hidden=false;verify.textContent=task.mode==='key'?'UNLOCK':'CONFIRM';
 }
 function answerChallenge(){
   const ch=activeChallenge;if(!ch||solvedChallenges.has(ch.id))return;const task=ch.task;
   const correct=task.mode==='wires'?chosen.length===task.colors.length:task.mode==='switches'?chosen.every((v,i)=>v===task.answer[i]):task.mode==='key'?ch.keyFound:false;
   if(!correct){$('rogue-terminal').dataset.status='training';$('rogue-lesson').textContent='Not yet. Match the colours or lights and try again.';return;}
   solvedChallenges.add(ch.id);if(ch.door)engine.openDoor(...ch.door);let message='';
   if(ch.reward==='health'){const gained=Math.min(25,100-hp);hp+=gained;message='MEDICAL CACHE OPEN · +'+Math.round(gained)+' HP';}
   if(ch.reward==='ammo'){reserve+=36;message='AMMUNITION CACHE OPEN · +36 ammunition';}
   if(ch.reward==='alarm'){alarm=Math.max(0,alarm-2);engine.alarm=alarm;quiet=0;message='SECURITY SYSTEM RESET · −2 alarm levels (up to 2)';}
   $('rogue-terminal').dataset.status='verified';$('rogue-lesson').textContent=message+(ch.door?' · PASSAGE UNLOCKED':'');$('rogue-options').replaceChildren();lockSlots.replaceChildren();verify.hidden=true;$('rogue-override').hidden=true;$('rogue-ask').hidden=true;$('rogue-continue').hidden=false;hud();
 }
 function renderLock(){
   const opts=$('rogue-options');opts.replaceChildren();lockSlots.replaceChildren();lockSlots.classList.remove('rogue-field-photo');if(activeChallenge){renderChallenge();return;}const puzzle=level.puzzle;
   terminalPanel.querySelector('h2').textContent='BIOLOCK / '+{passkeys:'CLOWN PASSKEYS',specimen:'SPECIMEN IDENTIFICATION',intruder:'ARCHIVE INTRUDER',catalog:'SPECIMEN CATALOGUE'}[puzzle.type];
   opts.classList.toggle('rogue-photo-options',puzzle.type!=='passkeys');
   if(puzzle.type==='passkeys'){
     terminalPanel.querySelector('p').textContent='Select every required Clown Passkey in any order. Click a selected species to remove it.';
     for(let i=0;i<level.clues.length;i++){const slot=document.createElement('button');slot.className='rogue-slot';slot.textContent=chosen[i]||'—';slot.disabled=i>=chosen.length;slot.onclick=()=>{chosen.splice(i,1);renderLock();};lockSlots.append(slot);}
     for(const name of level.options){const b=document.createElement('button');b.textContent=name;b.disabled=!chosen.includes(name)&&chosen.length>=level.clues.length;b.classList.toggle('selected',chosen.includes(name));b.onclick=()=>{if(chosen.includes(name))chosen=chosen.filter(n=>n!==name);else chosen.push(name);renderLock();};opts.append(b);}
     verify.disabled=chosen.length!==level.clues.length;
   }else if(puzzle.type==='specimen'||puzzle.type==='intruder'){
     const task=puzzle.type==='specimen'?puzzle.rounds[puzzleRound]:puzzle;
     terminalPanel.querySelector('p').textContent=puzzle.type==='specimen'?'Specimen '+(puzzleRound+1)+' / '+puzzle.rounds.length+' · Select the photo of '+task.answer+'.':'Which photograph shows a species NOT on this sector’s walls?';
     for(const sp of task.cards)addSpecimen(opts,sp,()=>{chosen=[sp.name];renderLock();},chosen[0]===sp.name);
     verify.disabled=chosen.length!==1;
   }else{
     terminalPanel.querySelector('p').textContent='Assign a species name to each unlabelled photograph. Match all three specimens.';
     for(let i=0;i<puzzle.cards.length;i++){
       const sp=puzzle.cards[i],wrapper=document.createElement('div');wrapper.className='rogue-catalog-card';addSpecimen(wrapper,sp,()=>{},Boolean(chosen[i]));
       const select=document.createElement('select');select.setAttribute?.('aria-label','Identify specimen '+(i+1));const empty=document.createElement('option');empty.value='';empty.textContent='Choose species';select.append(empty);
       for(const name of puzzle.options){const o=document.createElement('option');o.value=name;o.textContent=name;select.append(o);}select.value=chosen[i]||'';select.onchange=()=>{chosen[i]=select.value;verify.disabled=puzzle.cards.some((_,j)=>!chosen[j]);};wrapper.append(select);opts.append(wrapper);
     }
     verify.disabled=puzzle.cards.some((_,j)=>!chosen[j]);
   }
   verify.textContent=puzzle.type==='passkeys'?'VERIFY PASSKEYS':'VERIFY IDENTIFICATION';verify.hidden=false;
 }
 function answer(){
   if(activeChallenge){answerChallenge();return;}if(unlocked)return;const puzzle=level.puzzle,report=(actual,guess)=>window.clownAnalytics?.guess('fps',actual,guess,performance.now()-quizAt,session);let correct=0,total=1;
   if(puzzle.type==='passkeys'){
     if(chosen.length!==level.clues.length)return;const expected=new Set(level.clues.map(c=>c.name)),selection=new Set(chosen);correct=[...selection].filter(n=>expected.has(n)).length;total=expected.size;
     const unused=[...selection].filter(n=>!expected.has(n));for(const c of level.clues)report(c.name,selection.has(c.name)?c.name:unused.shift());
   }else if(puzzle.type==='catalog'){
     if(puzzle.cards.some((_,i)=>!chosen[i]))return;total=puzzle.cards.length;for(let i=0;i<total;i++){report(puzzle.cards[i].name,chosen[i]);if(chosen[i]===puzzle.cards[i].name)correct++;}
   }else{
     if(chosen.length!==1)return;const q=puzzle.type==='specimen'?puzzle.rounds[puzzleRound]:puzzle;report(q.answer,chosen[0]);correct=chosen[0]===q.answer?1:0;
     if(correct&&puzzle.type==='specimen'&&puzzleRound+1<puzzle.rounds.length){puzzleRound++;chosen=[];quizAt=performance.now();renderLock();$('rogue-lesson').textContent='Correct! Next specimen.';return;}
   }
   if(correct!==total){failedLocks++;raise(Math.max(.65,3.2-alarm));spawnLockGuards();hud();$('rogue-terminal').dataset.status='training';$('rogue-lesson').textContent=total>1?correct+' / '+total+' correct. Change your selections and try again.':'Not quite. Compare the labelled wall photographs or ask your partner for a clue.';$('rogue-lesson').textContent+=' · ALARM TRIGGERED — security dispatched.';return;}
   unlocked=true;for(const [x,y] of level.gate)engine.openDoor(x,y);reserve+=24;alarm=Math.max(0,alarm-.25);$('rogue-terminal').dataset.status='verified';$('rogue-lesson').textContent='ACCESS GRANTED · BULKHEAD RELEASED · +24 ammunition';$('rogue-options').replaceChildren();lockSlots.replaceChildren();verify.hidden=true;$('rogue-override').hidden=true;$('rogue-ask').hidden=true;$('rogue-continue').hidden=false;queueTalk('unlocked','Nice work! We make a good team.');hud();
 }
 function nextStep(o,target){const sx=Math.floor(o.x),sy=Math.floor(o.y),tx=Math.floor(target.x),ty=Math.floor(target.y),q=[[sx,sy,null]],seen=new Set([`${sx},${sy}`]);for(let i=0;i<q.length;i++){const [x,y,first]=q[i];if(x===tx&&y===ty)return first||target;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=`${nx},${ny}`;if(seen.has(k)||(!engine.canStand(nx+.5,ny+.5)&&!engine.autoDoorKeys.has(k))||Math.abs(engine.floor(nx,ny)-engine.floor(x,y))>.16)continue;seen.add(k);q.push([nx,ny,first||{x:nx+.5,y:ny+.5}]);}}return o;}
 // Reachable targets are sampled from a bounded local flood fill, so the partner
 // cannot choose a destination behind a locked BioLock or across an unclimbable ledge.
 function nearbyRooms(actor,forward=false,exclude=null){
   const x0=Math.floor(actor.x),y0=Math.floor(actor.y),q=[[x0,y0,0]],seen=new Set([x0+','+y0]),source=facility.roomAt(p.x,p.y),out=[];
   for(let i=0;i<q.length;i++){const [x,y,d]=q[i],k=x+','+y,at={x:x+.5,y:y+.5};const name=facility.roomAt(at.x,at.y);
     if(d>=3&&d<=16&&name!==source&&name!==exclude&&!['passage','stairwell','transfer hall','service corridor'].includes(name)&&engine.canStand(at.x,at.y)&&dist(at,p)<11){
       const dx=at.x-p.x,dy=at.y-p.y,heading=(dx*Math.cos(p.a)+dy*Math.sin(p.a))/(dist(at,p)||1);
       if(!forward||heading>.35)out.push({...at,name,score:d-(forward?heading*3:0)-(name==='medical'?3:0)});
     }
     if(d>=16)continue;
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,nk=nx+','+ny;if(seen.has(nk)||(!engine.canStand(nx+.5,ny+.5)&&!engine.autoDoorKeys.has(nk))||Math.abs(engine.floor(nx,ny)-engine.floor(x,y))>.16)continue;seen.add(nk);q.push([nx,ny,d+1]);}
   }
   return out.sort((a,b)=>a.score-b.score);
 }
 function startMedSearch(){
   const target=nearbyRooms(partner,false)[0];if(!target){nextMed=engine.clock+5;return false;}
   companionTask={kind:'med',stage:'search',target,deadline:engine.clock+12,visits:0,until:0};nextMed=engine.clock+60;talk=null;partner.gesture=0;partner.route=null;say('Partner: You’re hurt. I’ll look for a medkit in the nearby rooms.');return true;
 }
 function startScout(){
   const target=nearbyRooms(partner,true)[0];nextScout=engine.clock+10+Math.random()*8;if(!target)return false;
   companionTask={kind:'scout',stage:'search',target,deadline:engine.clock+9,until:0};partner.route=null;say('Partner: I’ll check the next room. Stay close.');return true;
 }
 function returnPartner(task){task.stage='return';task.target=null;task.deadline=engine.clock+16;partner.route=null;partner.gesture=0;}
 function updateCompanion(dt,t){
   const clock=engine.clock;
   if(partnerWait&&!briefPending){if(companionTask?.stage!=='show')companionTask=null;return;}
   if(companionTask?.kind==='scout'&&hp<=40&&clock>=nextMed&&safeForBrief()){companionTask=null;partner.route=null;}
   if(!companionTask&&!briefPending&&!talk){
     if(hp<=40&&clock>=nextMed&&safeForBrief())startMedSearch();
     else if(hp>40&&clock>=nextScout&&safeForBrief()&&dist(p,partner)<3)startScout();
   }
   let task=companionTask;
   if(task){
     if(task.kind==='scout'&&(dist(partner,p)>10||clock>task.deadline)&&task.stage!=='return')returnPartner(task);
     if(task.kind==='med'&&task.stage==='search'&&(dist(partner,p)>13||clock>task.deadline)){task.success=false;returnPartner(task);}
     if(task.stage==='search'&&dist(partner,task.target)<.8){
       if(!task.until)task.until=clock+(task.kind==='med'?1.4:2.6);
       if(clock>=task.until){
         if(task.kind==='med'&&task.visits===0){const next=nearbyRooms(partner,false,task.target.name)[0];task.visits++;if(next){task.target=next;task.until=0;task.deadline=clock+10;partner.route=null;return;}}
         if(task.kind==='med')task.success=Math.random()<.70;
         returnPartner(task);
       }
     }
     if(task.stage==='return'&&dist(partner,p)<2&&engine.visible(p,partner)&&Math.abs(engine.floor(p.x,p.y)-engine.floor(partner.x,partner.y))<.23){
       if(task.kind==='scout'){companionTask=null;nextScout=clock+10+Math.random()*8;}
       else if(safeForBrief()){
         if(!task.success){say('Partner: I couldn’t find a medkit. I’ll try again later.');companionTask=null;}
         else{
           // Approach the player's front when possible so the carried medkit is visible.
           const pos={x:p.x+Math.cos(p.a)*1.15,y:p.y+Math.sin(p.a)*1.15};
           if(engine.canStand(pos.x,pos.y)&&Math.abs(engine.floor(pos.x,pos.y)-engine.floor(p.x,p.y))<.2&&dist(partner,pos)> .6){task.stage='approach';task.target=pos;task.deadline=clock+3;partner.route=null;}
           else{task.stage='show';task.until=clock+1.25;partner.gesture=1.25;say('Partner: Found a small medkit. Here, let me help.');}
         }
       }
     }
     if(task.stage==='approach'&&(!safeForBrief()||dist(p,partner)>3)){returnPartner(task);return;}
     if(task.stage==='approach'&&(dist(partner,task.target)<.6||clock>=task.deadline)){task.stage='show';task.until=clock+1.25;partner.gesture=1.25;say('Partner: Found a small medkit. Here, let me help.');}
     if(task.stage==='show'){
       if(!safeForBrief()||dist(p,partner)>2.3||!engine.visible(p,partner)){returnPartner(task);return;}
       turnToward(partner,Math.atan2(p.y-partner.y,p.x-partner.x),dt);
       if(clock>=task.until){const amount=Math.min(20,100-hp);hp+=amount;say('Partner: There. +'+amount+' HP.');companionTask=null;partner.gesture=0;hud();}
       return;
     }
     if(task.stage==='return'&&clock>task.deadline&&task.kind==='scout'){companionTask=null;}
   }
   task=companionTask;
   if(talk||(!task&&partnerWait&&partner.gesture<=0&&!briefPending))return;
   const target=task&&['search','approach'].includes(task.stage)?task.target:p,threshold=task&&['search','approach'].includes(task.stage)?.28:partner.gesture>0?.75:1.25;
   if(dist(partner,target)<=threshold)return;
   if(!partner.route||clock>(partner.routeAtClock||0)){partner.route=nextStep(partner,target);partner.routeAtClock=clock+.25;}
   const dest=partner.route,d=dist(partner,dest);if(d>.03){const a=Math.atan2(dest.y-partner.y,dest.x-partner.x);turnToward(partner,a,dt);const speed=briefPending?4.5:task?3.2:2.5;engine.move(partner,Math.cos(a)*Math.min(d,dt*speed),Math.sin(a)*Math.min(d,dt*speed));}
 }
 // Bounded navigable-cell searches permit cross-room patrols without per-frame pathfinding.
 function patrolRoute(g){
   const sx=Math.floor(g.x),sy=Math.floor(g.y),q=[{x:sx,y:sy,depth:0,parent:-1}],seen=new Set([sx+','+sy]),candidates=[],leash=Math.max(6,dist(g,g.origin)+1);
   for(let i=0;i<q.length;i++){
     const a=q[i];if(a.depth>=4&&engine.canStand(a.x+.5,a.y+.5))candidates.push(i);if(a.depth>=8)continue;
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=a.x+dx,y=a.y+dy,k=x+','+y;
       if(seen.has(k)||Math.hypot(x+.5-g.origin.x,y+.5-g.origin.y)>leash||(!engine.canStand(x+.5,y+.5)&&!engine.autoDoorKeys.has(k))||Math.abs(engine.floor(x,y)-engine.floor(a.x,a.y))>.16)continue;
       seen.add(k);q.push({x,y,depth:a.depth+1,parent:i});
     }
   }
   const room=facility.roomAt(g.x,g.y),score=i=>q[i].depth+(facility.roomAt(q[i].x+.5,q[i].y+.5)!==room?4:0);
   candidates.sort((a,b)=>score(b)-score(a));if(!candidates.length)return [];
   let index=candidates[Math.floor(Math.random()*Math.min(18,candidates.length))],path=[];
   while(index>=0){const a=q[index];path.push({x:a.x+.5,y:a.y+.5});index=a.parent;}return path.reverse();
 }
 function roamGuard(g,dt,type){
   if(!g.patrol?.length){if(engine.clock<(g.patrolAt||0)||patrolSpent>=2)return;patrolSpent++;g.patrol=patrolRoute(g);g.patrolAt=engine.clock+1+Math.random();g.stuck=0;}
   if(!g.patrol.length)return;let target=g.patrol[0];if(dist(g,target)<.10){g.patrol.shift();target=g.patrol[0];if(!target)return;}
   const angle=Math.atan2(target.y-g.y,target.x-g.x),speed=Math.min(dist(g,target),type.speed*.83*dt),old={x:g.x,y:g.y};turnToward(g,angle,dt);engine.move(g,Math.cos(angle)*speed,Math.sin(angle)*speed);
   g.stuck=dist(g,old)<speed*.2?(g.stuck||0)+dt:0;if(g.stuck>1.1){g.patrol=null;g.patrolAt=engine.clock+.4;g.stuck=0;}
 }

 function replenishUnexploredRooms(){

    const sector = facility.sections[mission];

    // Record rooms that the player has visited.
    for(const room of sector.rooms){

        if(
            p.x >= room.a &&
            p.x < room.c + 1 &&
            p.y >= room.b &&
            p.y < room.d + 1
        ){
            exploredRooms.add(mission + ":" + room.id);
        }
    }

    // A slow room-level check keeps the facility active without pathfinding
    // or spawning every frame.
    if(engine.clock < nextRoomReplenishment) return;

    nextRoomReplenishment = engine.clock + 5;
    if(guards.filter(g=>g.hp>0&&dist(g,p)<18).length>=8)return;

    for(const room of sector.rooms){

        const roomId = mission + ":" + room.id;

        if((roomRepopulateAt.get(roomId)||0)>engine.clock)continue;

        if(
            ["entry", "exit", "passage"].includes(room.role)
        ) continue;

        const center = {
            x: room.cx + 0.5,
            y: room.cy + 0.5
        };

        // Repopulate both explored and unexplored rooms, but never the room the
        // player currently occupies or a point visible on screen.
        if(dist(p,center)<6 || dist(p,center)>18)continue;

        // Check whether there are still enemies in the room.
        const population = guards.filter(g =>
            g.hp > 0 &&
            g.x >= room.a &&
            g.x < room.c + 1 &&
            g.y >= room.b &&
            g.y < room.d + 1
        ).length;

        if(population >= 1) continue;

        const spots = [...sector.reinforcementSpots,{...center,room:room.name}].filter(o =>

            o.x >= room.a &&
            o.x < room.c + 1 &&
            o.y >= room.b &&
            o.y < room.d + 1 &&

            dist(p,o) > 7 &&
            dist(partner,o) > 4 &&

            !engine.visible(p,o) &&
            engine.canStand(o.x,o.y) &&
            guards.every(g =>
                g.hp <= 0 || dist(g,o) > 0.8
            )
        );

        if(!spots.length) continue;

        const spot = spots[
            Math.floor(Math.random() * spots.length)
        ];

        const types = [
            "guard",
            "scout",
            "roller",
            "walker",
            "observer"
        ];

        const kind = types[
            Math.floor(Math.random() * types.length)
        ];

        guards.push({
            ...spot,
            kind: kind,
            a: Math.random() * Math.PI * 2,
            hp: robotTypes[kind].hp,
            origin: {...spot},
            phase: Math.random() * 6,
            hit: 0,
            cool: 2
        });

        replenishedRooms.add(roomId);
        roomRepopulateAt.set(roomId,engine.clock+18);

        // Only introduce one enemy per check.
        break;
    }
} 
 function deployReinforcements(){
   if(alarm<3||engine.clock<nextWave)return;nextWave=engine.clock+1;
   const desired=alarm>=4.9?5:alarm>=4.1?4:2,current=waveCounts.get(mission)||0;if(current>=desired)return;
   const candidates=facility.sections.slice(mission).flatMap(s=>s.reinforcementSpots).filter(o=>!usedSpots.has(o)&&o.x>Math.max(furthestX,p.x)+3&&dist(o,p)>7&&engine.canStand(o.x,o.y)&&!engine.visible(p,o)&&guards.every(g=>g.hp<=0||dist(g,o)>.8)).sort((a,b)=>a.x-b.x);
   let n=current;const rooms=new Set();
   while(n<desired&&candidates.length){let idx=candidates.findIndex(o=>!rooms.has(o.room));if(idx<0)idx=0;const o=candidates.splice(idx,1)[0];usedSpots.add(o);rooms.add(o.room);const kind=['guard','roller','interceptor','walker','heavy'][n];guards.push({...o,kind,a:Math.random()*Math.PI*2,hp:robotTypes[kind].hp,origin:{...o},phase:Math.random()*6,hit:0,cool:1.8});n++;}
   if(n>current){waveCounts.set(mission,n);if(current===0)say('Partner: Red alert! Reinforcements are moving into rooms ahead.');}
 }
 function spawnLockGuards(){if(failedLocks>4)return;const spots=level.reinforcementSpots.filter(o=>!usedSpots.has(o)&&dist(p,o)>3&&dist(p,o)<16&&!engine.visible(p,o)&&engine.canStand(o.x,o.y)&&guards.every(g=>g.hp<=0||dist(g,o)>.8)).sort((a,b)=>dist(p,a)-dist(p,b));if(spots.length<2){for(const r of level.rooms){if(r.role==='entry')continue;const o={x:r.cx+.5,y:r.cy+.5};if(dist(p,o)>3&&dist(p,o)<14&&!engine.visible(p,o)&&engine.canStand(o.x,o.y)&&guards.every(g=>g.hp<=0||dist(g,o)>.8)&&spots.every(g=>dist(g,o)>.8))spots.push(o);}}for(const o of spots.slice(0,2)){usedSpots.add(o);addGuard(o,'roller');}}
 function addGuard(o,kind){const g={...o,kind,a:Math.random()*Math.PI*2,hp:robotTypes[kind].hp,origin:{...o},phase:Math.random()*6,hit:0,cool:2};guards.push(g);return g;}
 function stopPA(){if(paAudio){paAudio.pause();paAudio=null;}}
 function playPA(i){stopPA();paAudio=new Audio('clownfps/codeblack-'+i+'.mp3');paAudio.volume=.8;paAudio.play().catch(()=>{});}
 const broadcastDurations=[4.8,2.5,2.7,4.2,3.3];
 const broadcastLines=['Attention all personnel, we have two intruders in our midst','One is a Clown robot','and the other is a pink crab','these are hostiles and must be destroyed immediately','security, establish Code Black'];
 function updateBroadcast(){if(mission!==2||codeBlack)return;if(broadcastIndex<0){if(engine.clock-sectorAt<5||brief)return;broadcastIndex=0;broadcastAt=engine.clock;if(level.speaker){brief={left:20,from:p.a,target:Math.atan2(level.speaker.y-p.y,level.speaker.x-p.x),pitch:p.pitch,lore:true,announcement:true};keys.clear();firing=false;}pa.hidden=false;pa.textContent='TRIGGERFISH / PA: '+broadcastLines[0];playPA(0);return;}if(engine.clock-broadcastAt<broadcastDurations[broadcastIndex])return;broadcastAt=engine.clock;broadcastIndex++;if(broadcastIndex<broadcastLines.length){pa.textContent='TRIGGERFISH / PA: '+broadcastLines[broadcastIndex];playPA(broadcastIndex);return;}stopPA();pa.hidden=true;brief=null;codeBlack=true;engine.blackout=true;mapVisible=true;mini.hidden=false;raise(3.2);say('O-17: Code Black. Lights out. Stay close.');}
 function startBoss(){boss=addGuard(level.throne,'triggerfishBoss');boss.boss=true;boss.hp=boss.maxHp=70;boss.a=Math.PI;bossAttack={next:engine.clock+3,phase:0,windup:0};hp=Math.min(100,hp+30);reserve+=72;for(const [dx,dy] of [[-2,-2],[-2,2],[1,-2],[1,2]]){const o={x:boss.x+dx,y:boss.y+dy};if(engine.canStand(o.x,o.y))addGuard(o,dy<0?'roller':'guard');}say('TRIGGERFISH: This station belongs to me.');announceObjective();}
 function bossProjectile(angle,speed=5,damage=12,kind='bossOrb'){bullets.push({kind,x:boss.x+Math.cos(angle)*.55,y:boss.y+Math.sin(angle)*.55,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,height:engine.floor(boss.x,boss.y)+RogueEngine.EYE,life:3,damage,enemy:true});}
 function updateBoss(dt){if(!boss)return;if(boss.hp<=0){bossHUD.hidden=true;alarm=0;syncAlarm();ending=.001;keys.clear();firing=false;for(const g of guards)if(dist(g,boss)<16)g.hp=0;partnerWait=false;say('O-17: The network is down. We can open the habitats again.');return;}const b=bossAttack,d=dist(p,boss),a=Math.atan2(p.y-boss.y,p.x-boss.x);turnToward(boss,a,dt);if(d>3.4&&d<12)engine.move(boss,Math.cos(a)*dt*.55,Math.sin(a)*dt*.55);if(b.windup>0){b.windup-=dt;if(b.windup<=0){if(b.phase===0)for(let n=-2;n<=2;n++)bossProjectile(b.aim+n*.13,6,11);if(b.phase===1)for(let n=0;n<12;n++)bossProjectile(n*Math.PI/6,4.2,13,'shockOrb');if(b.phase===2){for(const dy of [-2,2]){const o={x:boss.x-1,y:boss.y+dy};if(engine.canStand(o.x,o.y)&&dist(o,p)>2&&guards.filter(g=>g.hp>0&&dist(g,boss)<10).length<8)addGuard(o,'scout');}}boss.attack=.5;bossHUD.querySelector('small').textContent=['SPINE VOLLEY','SHOCK RING','MINIONS DEPLOYED'][b.phase];b.next=engine.clock+2.7;b.phase=(b.phase+1)%3;}}else if(engine.clock>=b.next){b.windup=1.1;b.aim=a;bossHUD.querySelector('small').textContent=['SPINE VOLLEY — STRAFE','SHOCK RING — FIND A GAP','SUMMONING GUARDS'][b.phase];say('TRIGGERFISH: '+bossHUD.querySelector('small').textContent);}}
 function updateEnding(dt){ending+=dt;turnToward(p,Math.atan2(partner.y-p.y,partner.x-p.x),dt*.5);turnToward(partner,Math.atan2(p.y-partner.y,p.x-partner.x),dt);if(dist(p,partner)>1.3){if(!partner.endRoute||dist(partner,partner.endRoute)<.15)partner.endRoute=nextStep(partner,p);const a=Math.atan2(partner.endRoute.y-partner.y,partner.endRoute.x-partner.x);engine.move(partner,Math.cos(a)*dt*1.8,Math.sin(a)*dt*1.8);}if(ending>2&&ending<4)say('O-17: Come on, friend. The reef is waiting for us.');fade.style.opacity=clamp((ending-4)/2,0,1);if(ending>=6){finish(true);fade.style.opacity=1;}}
 function startSlide(){if(!active||paused||quiz||brief||ending||p.slide||p.jump>0||p.vz>0||engine.clock<(p.nextSlide||0))return;const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight'),moving=keys.has('KeyW')||keys.has('KeyA')||keys.has('KeyS')||keys.has('KeyD');if(!sprint||!moving)return;p.slide={time:.7,a:p.a};p.nextSlide=engine.clock+1.25;}
 document.addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='ControlLeft'||e.code==='ControlRight'))startSlide();},true);
 function update(dt,t){if(ending){updateEnding(dt);return;}patrolSpent=0;updateBroadcast();engine.tick(dt,[p,partner,...guards.filter(g=>g.hp>0&&dist(g,p)<18)]);
 if(brief&&!brief.announcement&&!safeForBrief()){const wasLore=brief.lore;brief=null;if(!wasLore)briefPending=true;partner.gesture=0;say('O-17: Look out! We’ll talk when it’s safe.');}
 if(brief){brief.left-=dt;const d=Math.atan2(Math.sin(brief.target-brief.from),Math.cos(brief.target-brief.from)),u=clamp((2-brief.left)/.38,0,1),e=u*u*(3-2*u);p.a=brief.from+d*e;p.pitch=brief.pitch*(1-e);partner.gesture=Math.max(.1,brief.left);if(brief.left<=0){brief=null;keys.clear();partner.gesture=0;}return;}
 partner.gesture=Math.max(0,(partner.gesture||0)-dt);if(firing)shoot();sparks=sparks.filter(o=>(o.life-=dt)>0);for(const g of guards){if(g.hp<=0)g.dead=Math.min(1,(g.dead||0)+dt*1.4);g.attack=Math.max(0,(g.attack||0)-dt);}partner.attack=Math.max(0,(partner.attack||0)-dt);let f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),s=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);const norm=Math.max(1,Math.hypot(f,s)),crouching=keys.has('ControlLeft')||keys.has('ControlRight'),speed=(crouching?1.15:keys.has('ShiftLeft')||keys.has('ShiftRight')?3.3:2.2)*dt/norm;const oldX=p.x,oldY=p.y;p.crouch+=( (crouching?.17:0)-p.crouch)*Math.min(1,dt*12);if(p.jump>0||p.vz>0){p.vz-=dt*5.5;p.jump+=p.vz*dt;if(p.jump<=0){p.jump=0;p.vz=0;p.land=5;}}p.land*=Math.exp(-dt*12);p.a+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*2;engine.move(p,(Math.cos(p.a)*f-Math.sin(p.a)*s)*speed,(Math.sin(p.a)*f+Math.cos(p.a)*s)*speed);const moved=Math.hypot(p.x-oldX,p.y-oldY);p.walkPhase+=moved*11;p.bob+=( (moved>.0001?Math.sin(p.walkPhase)*(crouching?1.2:3.2):0)-p.bob)*Math.min(1,dt*12);p.floor+=(engine.floor(p.x,p.y)-p.floor)*Math.min(1,dt*12);p.pitch=clamp(p.pitch+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0))*dt*1.2,-.65,.65);p.damage=Math.max(0,p.damage-dt*2);p.hitmark=Math.max(0,p.hitmark-dt);if(reloadTime>0){reloadTime=Math.max(0,reloadTime-dt);p.reload=Math.sin(reloadTime/gun().reload*Math.PI);if(!reloadTime){const n=Math.min(gun().cap-ammo,reserve);ammo+=n;reserve-=n;say('Ready.');}}for(let i=supplies.length-1;i>=0;i--){const o=supplies[i];if(dist(p,o)<.55&&(o.kind!=='health'||hp<100)){if(o.kind==='health')hp=Math.min(100,hp+30);else reserve+=24;say(o.kind==='health'?'+30 HP':'+24 ammunition');supplies.splice(i,1);}}flash=Math.max(0,flash-dt);quiet+=dt;furthestX=Math.max(furthestX,p.x);let detected=0,cameraDetected=0;
 if(p.slide){p.slide.time-=dt;const v=5.2*Math.max(.18,p.slide.time/.7),bx=p.x,by=p.y;engine.move(p,Math.cos(p.slide.a)*v*dt,Math.sin(p.slide.a)*v*dt);p.crouch+=(.23-p.crouch)*Math.min(1,dt*18);if(p.slide.time<=0||Math.hypot(p.x-bx,p.y-by)<v*dt*.16)p.slide=null;}
 p.flashlightA=p.flashlightA===undefined?p.a:p.flashlightA+Math.atan2(Math.sin(p.a-p.flashlightA),Math.cos(p.a-p.flashlightA))*Math.min(1,dt*5);
 updateCompanion(dt,t);
 if(partner.gesture>0&&dist(partner,p)<1.5)turnToward(partner,Math.atan2(p.y-partner.y,p.x-partner.x),dt);
 for(const g of guards){if(g.hp<=0||g.boss)continue;if(dist(g,p)>23&&dist(g,partner)>23)continue;g.hit=Math.max(0,g.hit-dt);g.cool-=dt;const type=robotTypes[g.kind]||robotTypes.guard;const d=dist(g,p),angle=Math.atan2(p.y-g.y,p.x-g.x),recent=engine.clock-(g.lastSeenAt??-100)<1.3,seen=g.kind!=='worker'&&d<(codeBlack?11:p.crouch>.1?5.8:7.5)&&Math.abs(engine.floor(g.x,g.y)-engine.floor(p.x,p.y))<.4&&(d<2||recent||Math.cos(angle-g.a)>.20)&&engine.visible(g,p);if(seen){detected++;quiet=0;if(!recent)raise(g.kind==='observer'?.55:.38);g.lastSeenAt=engine.clock;g.patrol=null;if(d>2.4&&dist(g,g.origin)<8){turnToward(g,angle,dt);const oldX=g.x,oldY=g.y;engine.move(g,Math.cos(angle)*dt*type.speed,Math.sin(angle)*dt*type.speed);if(Math.hypot(g.x-oldX,g.y-oldY)<dt*type.speed*.3){if(!g.route||t>(g.routeAt||0)){g.route=nextStep(g,p);g.routeAt=t+450;}const target=g.route,a=Math.atan2(target.y-g.y,target.x-g.x);engine.move(g,Math.cos(a)*dt*type.speed,Math.sin(a)*dt*type.speed);}}turnToward(g,angle,dt);if(type.damage&&g.cool<=0&&d<type.range&&Math.abs(engine.floor(g.x,g.y)-engine.floor(p.x,p.y))<.4){const shot=angle+(Math.random()-.5)*(p.slide?.24:.08);bullets.push({kind:'enemyBullet',x:g.x+Math.cos(shot)*.25,y:g.y+Math.sin(shot)*.25,vx:Math.cos(shot)*5.2,vy:Math.sin(shot)*5.2,height:engine.floor(g.x,g.y)+RogueEngine.EYE,life:2.2,damage:type.damage,enemy:true});g.cool=type.cool;g.attack=.2;combatUntil=Math.max(combatUntil,engine.clock+3);}}else roamGuard(g,dt,type);}
 for(const cam of cameras){if(cam.hp<=0)continue;const a=cam.a+Math.sin(engine.clock*.65)*.9;const delta=Math.atan2(p.y-cam.y,p.x-cam.x)-a;if(dist(cam,p)<5.5&&Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.48&&engine.visible(cam,p)){cam.scan+=dt;quiet=0;if(cam.scan>.45){cameraDetected++;if(!cam.alerted){raise(1.1);cam.alerted=true;}}}else{cam.scan=Math.max(0,cam.scan-dt*2);if(cam.scan===0)cam.alerted=false;}cam.viewA=a;cam.attack=cam.scan>.45;}if(detected||cameraDetected)raise(dt*((detected?Math.min(.85,.28+.13*(detected-1)):0)+2.2*cameraDetected*.28));else if(quiet>4)alarm=Math.max(0,alarm-dt*.30);engine.alarm=alarm;deployReinforcements();replenishUnexploredRooms();if(t-partnerShot>520&&partner.gesture<=0&&!talk&&companionTask?.stage!=='show'){const g=guards.filter(g=>g.hp>0&&g.kind!=='worker'&&dist(g,partner)<7&&engine.visible(partner,g)&&Math.abs(engine.floor(g.x,g.y)-engine.floor(partner.x,partner.y))<.22).sort((a,b)=>dist(a,partner)-dist(b,partner))[0];if(g){const a=Math.atan2(g.y-partner.y,g.x-partner.x);turnToward(partner,a,.3);partner.attack=.18;bullets.push({kind:'partnerBullet',x:partner.x+Math.cos(a)*.24,y:partner.y+Math.sin(a)*.24,vx:Math.cos(a)*11,vy:Math.sin(a)*11,height:engine.floor(partner.x,partner.y)+RogueEngine.EYE,life:.78});partnerShot=t;if(dist(p,partner)<9)playEffect('fire',.23);}}
 advanceBullets(dt);
 if(unlocked&&mission<facility.sections.length-1&&p.x>level.boundary+.35){nextSector();}
 if(unlocked&&mission===3&&level.escape&&dist(p,level.escape)<3&&!boss)startBoss();updateBoss(dt);if(done)return;
 updateTalk(dt);
 if(t-hudAt>100){hud();const ch=nearbyChallenge(),log=nearbyLore();lorePrompt.hidden=!ch&&!log;lorePrompt.textContent=ch?'E · RESTORE / '+rewardNames[ch.reward]:log?'E · READ '+log.type.toUpperCase()+(foundLore.has(log.id)?' (RECOVERED)':''):'';hudAt=t;}}
 // Swept projectile collision: hits occur only when a visible shot reaches a robot.
 function advanceBullets(dt){
   for(const b of bullets){
     b.life-=dt;if(b.life<=0)continue;
     const dx=b.vx*dt,dy=b.vy*dt,len=Math.hypot(dx,dy),hitWall=engine.ray(b.x,b.y,Math.atan2(dy,dx),len).d;
     let first=Math.min(1,hitWall/(len||1)),victim=null;
     if(b.enemy){
       const px=p.x-b.x,py=p.y-b.y,f=clamp((px*dx+py*dy)/(len*len||1),0,first),radius=p.slide?.14:.27;
       if(Math.hypot(px-f*dx,py-f*dy)<radius&&Math.abs((p.floor||0)+RogueEngine.EYE-b.height)<.45){hp=Math.max(0,hp-(b.damage||8));p.damage=.7;b.life=0;combatUntil=engine.clock+3;hud();if(hp<=0){finish(false);return;}}
       else{b.x+=dx*first;b.y+=dy*first;if(first<.999)b.life=0;}continue;
     }
     for(const g of guards){if(g.hp<=0||g.kind==='worker'||Math.abs(engine.floor(g.x,g.y)+RogueEngine.EYE-b.height)>.24)continue;
       const gx=g.x-b.x,gy=g.y-b.y,f=(gx*dx+gy*dy)/(len*len||1);if(f<0||f>first)continue;
       const r=g.kind==='heavy'||g.kind==='warden'?.33:.24;
       if(Math.hypot(gx-f*dx,gy-f*dy)<r&&engine.visible(b,g)){first=f;victim=g;}
     }
     b.x+=dx*first;b.y+=dy*first;
     if(victim){victim.hp--;victim.hit=.15;if(victim.hp<=0){kills++;sparks.push({x:victim.x,y:victim.y,kind:'spark',life:.45});}b.life=0;}
     else if(first<.999||engine.wall(b.x,b.y))b.life=0;
   }bullets=bullets.filter(b=>b.life>0);
 }
 function drawMap(){if(!mapVisible)return;const c=mini.getContext('2d'),w=mini.width,h=mini.height;const scale=5,ox=w/2-p.x*scale,oy=h/2-p.y*scale;c.fillStyle=codeBlack?'#03080c':'#09151e';c.fillRect(0,0,w,h);for(let y=Math.max(0,Math.floor(p.y-h/scale/2));y<Math.min(facility.map.length,p.y+h/scale/2);y++)for(let x=Math.max(0,Math.floor(p.x-w/scale/2));x<Math.min(facility.map[0].length,p.x+w/scale/2);x++){c.fillStyle=engine.wall(x,y)?'#405765':'#172b36';c.fillRect(ox+x*scale,oy+y*scale,scale-.5,scale-.5);}const dot=(o,color,r)=>{c.fillStyle=color;c.shadowColor=color;c.shadowBlur=color==='#5cff8d'?8:0;c.beginPath();c.arc(ox+o.x*scale,oy+o.y*scale,r,0,Math.PI*2);c.fill();c.shadowBlur=0;};for(const ch of facility.challenges)if(ch.sector===mission&&!solvedChallenges.has(ch.id))dot(ch,'#5cff8d',2.6);dot(partner,'#f5ad55',2.5);dot(unlocked?{x:level.gate[1][0]+.5,y:level.gate[1][1]+.5}:level.terminal,unlocked?'#65ef9b':'#59d8ff',3);dot(p,'#fff',3);c.strokeStyle='#fff';c.beginPath();c.moveTo(w/2,h/2);c.lineTo(w/2+Math.cos(p.a)*6,h/2+Math.sin(p.a)*6);c.stroke();}
 function loop(t){if(!active||paused||done)return;const dt=Math.min(.05,(t-last)/1000);last=t;update(dt,t);if(paused||done)return;const settings=window.clownSettings||{},fps=settings.batterySaver?30:clamp(Number(settings.fps)||60,30,100);if(t-drawAt>=1000/fps-1){engine.draw(p,objects(),flash);if(t-mapAt>=120){drawMap();mapAt=t;}drawAt=t;}frame=requestAnimationFrame(loop);}
 function nearbyLore(){
   if(!p||!facility||brief)return null;
   let best=null,nearest=1.85;
   for(const log of facility.lore){const d=dist(p,log);if(d>=nearest||Math.abs(engine.floor(p.x,p.y)-engine.floor(log.x,log.y))>.2)continue;
     const angle=Math.atan2(log.y-p.y,log.x-p.x)-p.a;
     if(Math.cos(angle)<.60||!engine.visible(p,log))continue;best=log;nearest=d;
   }return best;
 }
 const lorePrompt=document.createElement('div');lorePrompt.id='rogue-lore-prompt';lorePrompt.hidden=true;$('rogue-hud').append(lorePrompt);
 const lorePanel=document.createElement('div');lorePanel.id='rogue-lore';lorePanel.hidden=true;
 const loreCard=document.createElement('div');loreCard.className='rogue-panel';const loreMeta=document.createElement('p'),loreTitle=document.createElement('h2'),loreBody=document.createElement('p'),loreClose=document.createElement('button');
 loreClose.textContent='Return to facility';loreCard.append(loreMeta,loreTitle,loreBody,loreClose);lorePanel.append(loreCard);screen.append(lorePanel);
 function readLore(log){if(brief)return;foundLore.add(log.id);quiz=true;paused=true;paAudio?.pause();keys.clear();firing=false;stopEffects();cancelAnimationFrame(frame);if(document.pointerLockElement===canvas)document.exitPointerLock();lorePanel.dataset.type=log.type;loreMeta.textContent=log.type.toUpperCase()+' / '+log.room.toUpperCase()+' · '+foundLore.size+' LOGS RECOVERED';loreTitle.textContent=log.title;loreBody.textContent=log.text;lorePrompt.hidden=true;lorePanel.hidden=false;}
 function closeLore(){if(lorePanel.hidden)return;lorePanel.hidden=true;quiz=false;resume();}
 loreClose.onclick=closeLore;
 const terminalPanel=$('rogue-terminal').querySelector('.rogue-panel');const terminalImage=terminalPanel.querySelector('img');terminalImage.hidden=true;terminalPanel.querySelector('h2').textContent='BIOLOCK / CLOWN PASSKEYS';terminalPanel.querySelector('p').textContent='Select every required Clown Passkey in any order. Click a selected species to remove it.';const lockSlots=document.createElement('div');lockSlots.id='rogue-lock-slots';terminalImage.before(lockSlots);const verify=document.createElement('button');verify.id='rogue-verify';verify.textContent='VERIFY PASSKEYS';verify.onclick=answer;terminalPanel.append(verify);$('rogue-ask').textContent='Ask partner for a clue';$('rogue-override').textContent='Return to facility';
 $('rogue-pause').querySelector('p').textContent='WASD move · Mouse look · Hold left click fire · Space jump · Ctrl crouch · Shift sprint · 1/2 weapons · R reload · E interact / read · Q partner · M map · Esc pause';$('rogue-start').onclick=start;$('rogue-resume').onclick=resume;$('rogue-exit').onclick=exit;$('rogue-ask').onclick=()=>{$('rogue-hint').textContent=activeChallenge?activeChallenge.task.hint:(level.puzzle.type==='passkeys'?level.clues.map(c=>c.room+' · starts with '+c.name[0]).join('  |  '):level.puzzle.type==='specimen'?'Find '+level.puzzle.rounds[puzzleRound].answer+' on the labelled wall displays. Compare the photos.':level.puzzle.type==='intruder'?'Registered species: '+level.clues.map(c=>c.name).join(', ')+'. Find the photo of a different species.':'Compare these photos to the labelled wall displays: '+level.clues.map(c=>c.name).join(', ')+'.');$('rogue-hint').hidden=false;};$('rogue-override').onclick=()=>{activeChallenge=null;quiz=false;$('rogue-terminal').hidden=true;resume();};$('rogue-continue').onclick=()=>{quiz=false;$('rogue-terminal').hidden=true;say(activeChallenge?'Partner: Nice work. That should help us.':'Partner: Bulkhead unlocked. Let’s go.');activeChallenge=null;resume();};canvas.addEventListener('mousedown',e=>{if(e.button!==0||!active||paused||quiz||brief)return;if(document.pointerLockElement!==canvas){lock();return;}firing=true;shoot();});document.addEventListener('mouseup',e=>{if(e.button===0)firing=false;});canvas.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('mousemove',e=>{if(active&&!paused&&!brief&&!ending&&document.pointerLockElement===canvas){if(talk&&Math.abs(e.movementX)+Math.abs(e.movementY)>12){talk.turn=0;}p.a+=e.movementX*.0025;p.pitch=clamp(p.pitch-e.movementY*.0025,-.65,.65);}});document.addEventListener('pointerlockchange',()=>{if(active&&!paused&&!quiz&&document.pointerLockElement!==canvas)pause();});document.addEventListener('keydown',e=>{if(!active)return;if(e.code==='Escape'){if(!lorePanel.hidden){closeLore();return;}if(!quiz&&!done)pause();return;}if(paused||brief||ending){if(brief)e.preventDefault();return;}if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyE','KeyR','KeyQ','Digit1','Digit2','KeyM'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();keys.add(e.code);if(!e.repeat){if(e.code==='KeyE')interact();if(e.code==='KeyM'&&!codeBlack){mapVisible=!mapVisible;mini.hidden=!mapVisible;}if(e.code==='Digit1'||e.code==='Digit2'){const next=e.code==='Digit1'?0:1;if(next!==weapon){reserve+=ammo;weapon=next;p.weapon=weapon;ammo=0;reloadTime=0;reload();hud();}}if(e.code==='KeyR')reload();if(e.code==='Space'&&p.jump===0&&p.vz===0&&!keys.has('ControlLeft')&&!keys.has('ControlRight'))p.vz=1.8;if(e.code==='KeyQ'){partnerWait=!partnerWait;partner.gesture=1.8;partner.route=null;say(partnerWait?'Partner: Holding position.':'Partner: Following you.');}}}},true);document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
})();
