const money=x=>'$'+x.toLocaleString('en-US'),clean=x=>String(x).toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12);
const blank=()=>({paint:0,rim:0,glow:0,wing:0,plate:'',parts:[0,0,0]});
const progress=saved.progress||{stage:0,cash:0,day:'',ghosts:{},garage:[blank(),blank(),blank(),blank()],alias:'',guided:false,volume:.75,quality:'high',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,contrast:false};
let eventType=saved.eventType||'career',track=+saved.track||0;
const raceTypes=['career','quick','practice','daily','ghost'];
const titles=['Career','Quick race','Practice','Daily','Ghost'];
const tour=[
 [0,0,.94,'First lights'],[1,0,1.01,'Desert heat'],[2,0,1.074,'Above the clouds'],[3,1,.956,'Storm warning'],
 [0,1,1.006,'Bay showdown'],[2,1,1.045,'Summit sprint'],[1,2,1.01,'Gold rush'],[3,2,1.072,'Midnight legend']
];
const meta=['Harbor lights · Standard grip','Sunset · High grip','Dawn · Thin air','Night · Wet surface'];
const today=()=>new Date().toISOString().slice(0,10);
let raceDay='',index=0,factor=1,targetTime=0,ghostData=null,guiding=false,hold='',coachStep=0,slowFinish=false,unlockedName='',earned=0,completed=false,lastTicket,runType,worldTrack=0;
function dailyPlan(day){
 const n=Math.floor(Date.parse(day)/86400000);
 return [n%4,1,n%2?.98:1.012,2+n%3]
}
function setup(){
 factor=1;index=Math.min(progress.stage,tour.length-1);
 if(eventType==='career')[track,level,factor]=tour[index];
 if(eventType==='daily')[track,level,factor]=dailyPlan(today());
 if(!unlocked(car)&&eventType!=='practice')car=0;
 if(eventType==='ghost'&&!progress.ghosts[track])eventType='quick';
 targetTime=eventType==='ghost'?progress.ghosts[track].time:rivalTime(level,track,factor);
 lessMotion=!progress.motion;document.body.classList.toggle('contrast',progress.contrast);
 document.body.classList.toggle('still',lessMotion)
}
function label(){
 const label=eventType==='career'?(progress.stage===8?'Legend':'Career '+(index+1)+'/8'):titles[raceTypes.indexOf(eventType)];
 setText('#modeText',label);
 setText('#goalText',eventType==='practice'?'No stakes · All cars':eventType==='daily'?dailyPlan(today())[3]+' perfect shifts + win':(eventType==='career'?tour[index][3]+' · ':'')+'Beat '+fmt(targetTime)+' s');
 setText('#cash',money(progress.cash));
 setText('#trackname',tracks[track]);
 setText('#rivalLabel',eventType==='quick'?'Difficulty':'Opponent');
 setText('#levelname',eventType==='practice'?'Solo':eventType==='ghost'?'Ghost':levels[level])
}
function selectEvent(type){
 eventType=type;setup();save();updateMenu();dialog.close()
}
function trackPicker(){
 show('Choose track','<div class="destinations">'+tracks.map((name,i)=>'<button data-action="destination" data-id="'+i+'" class="destination '+(i===track?'chosen':'')+'"><canvas width="390" height="140"></canvas><b>'+name+'</b><small>'+meta[i]+'</small></button>').join('')+'</div><p class="note">Picking a track starts a quick race setup. Practice stays in solo mode.</p>'+btns(secondary('events','All events'),secondary('close','Back')),'places');
 all('.destination canvas').forEach((el,i)=>el.getContext('2d').drawImage(i?$('#sky'+i):sky,0,0,390,140))
}
function events(){
 const g=progress.ghosts[track],d=dailyPlan(today());
 const desc=[
 (progress.stage===8?'Series complete · Replay the final':(index+1)+' / 8 · '+tour[index][3])+' · '+tracks[tour[index][0]],
 'Choose any track and difficulty. Earn credits every run.',
 'Solo laps with any car. No records or rewards.',
 tracks[d[0]]+' · Win with '+d[3]+' perfect shifts · '+(progress.day===today()?'Claimed':'$1,500 bonus'),
 g?tracks[track]+' · Chase your '+fmt(g.time)+' s best':('Set a time at '+tracks[track]+' first.')
 ];
 show('Events','<div class="eventList">'+raceTypes.map((key,i)=>'<button data-action="event" data-id="'+i+'" class="'+(eventType===key?'lit':'')+'" '+(!g&&i===4?'disabled':'')+'><b>'+titles[i]+'</b><span>'+desc[i]+'</span></button>').join('')+'</div><p class="note">Win career events 2, 4 and 6 to unlock cars. Daily events change at midnight UTC.</p>'+btns(secondary('tracks','Tracks'),primary('close','Back')),'events')
}
function prefs(){
 show('Settings','<label class="setting">Volume<input aria-label="Volume" type="range" min="0" max="100" value="'+(muted?0:Math.round(progress.volume*100))+'" id="volume"></label>'+
 '<label class="setting">Graphics<select id="graphics"><option value="high">High detail</option><option value="eco">Battery saver</option></select></label>'+
 '<label class="setting">Reduce motion<input id="motion" type="checkbox" '+(!progress.motion?'checked':'')+'></label>'+
 '<label class="setting">High contrast cues<input id="contrast" type="checkbox" '+(progress.contrast?'checked':'')+'></label>'+
 '<p class="note">Reduced motion disables camera shake, speed streaks, tire smoke and the slow-motion finish.</p>'+btns(secondary('guide','Replay guide'),primary('close','Done')),'prefs');
 const v=$('#volume');
 v.oninput=()=>{muted=v.value==='0';if(!muted)progress.volume=+v.value/100;save();updateSound()};
 v.onchange=()=>{audioStart();play(1,.48)};
 $('#graphics').value=progress.quality;
 $('#graphics').onchange=e=>{progress.quality=e.target.value;save()};
 $('#motion').onchange=e=>{progress.motion=!e.target.checked;setup();save()};
 $('#contrast').onchange=e=>{progress.contrast=e.target.checked;setup();save()}
}
function initRun(){
 setup();raceDay=today();runType=eventType;
 guiding=!progress.guided;hold='';coachStep=0;slowFinish=false;completed=false;unlockedName='';earned=0;
 ghostData=eventType==='ghost'?{...progress.ghosts[track],...replay(progress.ghosts[track],true)}:null;
 $('#skip').hidden=!guiding;
 setText('#raceTrack',tracks[track]);
 setText('#oppName',ghostData?'Best':'Rival');
 $('.lane:nth-child(2)').hidden=eventType==='practice'
}
function rival(){
 if(ghostData){
   const at=t*20,j=Math.floor(at),arr=ghostData.path;
   o.x=j>=arr.length-1?distance+(t-ghostData.time)*ghostData.speed/3.6:arr[j]+(at-j)*(arr[j+1]-arr[j]);o.gear=t>ghostData.rt*step?1:0
 }else if(eventType!=='practice')runRival(o,t,level,track,factor)
}
function guide(action){
 if(action==='skip'||action==='shift'){
  progress.guided=true;save();guiding=false;$('#skip').hidden=true
 }
 if(hold==='start'){jump();coachStep=1}
 if(hold==='shift')flashShift(upshift(s,t));
 hold='';last=performance.now()
}
function coach(){
 if(!guiding)return false;
 if(!s.gear&&ticks===0)hold='start';
 if(coachStep===1&&s.gear===1&&rev(s)>=s.car.zone[0]+.022)hold='shift';
 if(hold){carry=0;return true}return false
}
function award(){
 const win=eventType!=='practice'&&s.finish<targetTime;
 const ghost={track,car,parts:setupFor(car).parts.slice(),rt:Math.round(s.rt/step),shifts:s.shifts.filter(f=>f.label!=='Missed').map(f=>Math.round(f.time/step)),time:s.finish};
 lastTicket=null;
 personal=false;
 if(eventType==='practice')return false;
 personal=!progress.ghosts[track]||s.finish<progress.ghosts[track].time;
 if(personal)progress.ghosts[track]=ghost;
 if(!bests[car]||s.finish<bests[car])bests[car]=s.finish;
 lastTicket=ghost;
 earned=100+s.perfect*50+(win?200+75*level:0);
 if(runType==='career'&&win&&progress.stage<8){
   progress.stage++;earned+=500;completed=true;
   let k=lockAt.indexOf(progress.stage);
   if(k>=0)unlockedName=vehicles[k].name
 }
 if(runType==='daily'&&win&&s.perfect>=dailyPlan(raceDay)[3]&&progress.day!==raceDay){earned+=1500;progress.day=raceDay;completed=true}
 progress.cash+=earned;
 runs++;if(win)wins++;
 logs.unshift({car,track,level,win,time:s.finish,speed:s.v*3.6});logs=logs.slice(0,10);
 save();return win
}
function results(){
 mode='results';silence();cancelAnimationFrame(frame);
 const solo=eventType==='practice',win=award();
 summary={time:s.finish,car,track,level,win,speed:s.v*3.6};
 play(1,.42,win?1.45:.65);
 let extra=unlockedName?unlockedName+' unlocked':completed?(runType==='daily'?'Daily bonus earned':progress.stage===8?'Legend rank unlocked':'Next event unlocked'):'';
 let note=solo?'Practice runs don’t affect your records.':(win?'Won by ':'Lost by ')+fmt(Math.abs(targetTime-s.finish))+' s. '+(extra||(early?'Wait for green.':!win?'Try a cleaner launch or upgrade in the garage.':runType==='daily'&&progress.day!==raceDay?'Aim for '+dailyPlan(raceDay)[3]+' perfect shifts.':''));
 const title=solo?'Practice':win?(ghostData?'Ghost beaten':'You win'):(ghostData?'Ghost wins':'Rival wins');
 show(title,'<small>'+s.car.name+' · '+tracks[track]+' · '+titles[raceTypes.indexOf(runType)]+'</small><div class="score '+(win?'lime':'')+'">'+fmt(s.finish)+'<span> S</span></div>'+
 '<div class="statRow"><span>'+(solo?'Solo run':(personal?'New track best':(ghostData?'Ghost ':'Rival ')+fmt(targetTime)+' s'))+'</span><span class="lime">'+(solo?'':'+ '+money(earned))+'</span></div>'+
 '<div class="stats">'+stat(early?'False start':'Reaction',fmt(s.rt)+' s')+stat('Trap speed',Math.round(summary.speed)+' km/h')+stat('Perfect shifts',s.perfect+' / '+s.shifts.length)+'</div><p>'+note+'</p>'+
 '<div class="links"><button data-action="slip">'+svg('download')+' Save card</button><button data-action="share">Share</button>'+(solo?'':'<button data-action="world">Leaderboard</button>')+'</div>'+
 btns(secondary('home','Menu'),primary('start',completed&&runType==='career'&&progress.stage<8?'Next race':'Race again'))+
 '<p id="saveStatus" role="status"></p>','result','home')
}
const liveURL='@host@';
const offline=location.protocol==='file:';
function world(forTrack=track){
 worldTrack=forTrack;
 const ticket=lastTicket?.track===forTrack?lastTicket:progress.ghosts[forTrack];
 const alias=clean(progress.alias||'');
 show('Global times','<div class="tabs worldTabs">'+tracks.map((n,i)=>'<button class="'+(i===forTrack?'lit':'')+'" data-action="rankTab" data-id="'+i+'">'+n+'</button>').join('')+'</div>'+
 '<div id="leaders" class="history"><p>Loading times…</p></div><p id="rankStatus" role="status"></p>'+
 (offline?'<p>Open the live leaderboard to see other drivers.'+(ticket?' Your run will be ready for you to submit.':'')+'</p><a class="primary online" rel="noopener" target="_blank" href="'+liveURL+'/race.html#board='+encodeURIComponent(JSON.stringify(ticket||{track:forTrack}))+'">Open online</a>':
 (ticket?'<p>Post '+fmt(ticket.time)+' s as a public alias. Only your quickest time per track is kept in the standings.</p><div class="entry"><input aria-label="Driver alias" id="alias" maxlength="12" value="'+alias+'" placeholder="Alias"><button class="secondary" id="post">Post time</button></div>':'<p>Set a time on this track to enter.</p>'))+
 btns(secondary(mode==='results'?'backResult':'records','Back'),primary('home','Menu')),'world','home');
 const list=$('#leaders'),status=$('#rankStatus');
 if(offline){list.innerHTML='';return}
 const pull=async()=>{
  try{
   let r=await fetch('/api/rank?track='+forTrack,{cache:'no-store'});
   if(!r.ok)throw Error();
   let rows=await r.json();
   list.innerHTML=rows.length?rows.map((r,i)=>'<div class="statRow"><span class="'+(r.mine?'lime':'')+'">'+(i+1)+' &nbsp; '+clean(r.alias)+'</span><small>'+vehicles[r.car].name+'</small><b>'+fmt(r.ms/1000)+' s</b></div>').join(''):'<p>No posted runs yet. Set the first time.</p>'
  }catch{list.innerHTML='<p>Standings unavailable. Check your connection and reopen this tab.</p>'}
 };
 pull();
 if(!ticket)return;
 const input=$('#alias'),post=$('#post');input.oninput=()=>input.value=clean(input.value);
 post.onclick=async()=>{
   const alias=clean(input.value);
   if(alias.length<2){status.textContent='Use 2–12 letters, numbers, hyphens or underscores.';return}
   post.disabled=true;
   try{
    const r=await fetch('/api/rank',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...ticket,alias})});
    if(!r.ok)throw Error();
    const updated=await r.json();progress.alias=alias;save();status.textContent=updated.improved?'Time posted.':'Your best time is already faster or tied.';await pull()
   }catch{post.disabled=false;status.textContent='Could not post this time. Check your connection and retry.'}
 }
}
function shareCard(){
 const page=slip(true);
 const text='Can you beat '+fmt(s.finish)+' s at '+tracks[track]+' in Midnight Shift?';
 page.toBlob(async blob=>{
  const f=new File([blob],'Midnight-Shift.png',{type:'image/png'});
  try{
    if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:'Midnight Shift',text:text+' '+liveURL});return}
    if(navigator.share){await navigator.share({text,url:liveURL});return}
    await navigator.clipboard.writeText(text+' '+liveURL);setText('#saveStatus','Challenge link copied. Use Save card for the image.')
  }catch(e){if(e.name!=='AbortError')slip(false)}
 })
}
function openRecords(){
 records();
 panel.querySelector('.history')?.classList.add('smallList');
 panel.insertAdjacentHTML('beforeend',btns(primary('world','Global leaderboard')))
}
Object.assign(acts,{
 garage:()=>garage(),records:openRecords,events,settings:prefs,skip:()=>guide('skip'),tracks:trackPicker,share:shareCard,slip:()=>slip(false),
 world:()=>world(),rankTab:i=>world(i),backResult:()=>{panel.innerHTML=resultMarkup;dialog.className='result'},
 guide:()=>{progress.guided=false;save();start()},style:()=>garage(previewCar),parts:()=>garage(previewCar,'parts'),buy,
 model:i=>{audioStart();play(6,.45,[1.1,.97,1.35,.85][i]);garage(i,tab)},
 zoom:()=>{angle=angle?0:.36;if(lessMotion)inspect()},
 part:(id,btn)=>{const thing=btn.dataset.key;setupFor(previewCar)[thing]=id;renderBuild(previewCar);refreshCover(previewCar);save();garage(previewCar)},
 equip:()=>{choose(previewCar);dialog.close()},testDrive:()=>{eventType='practice';choose(previewCar);start()},
 destination:i=>{track=i;selectEvent(eventType==='practice'?'practice':'quick')},
 event:i=>selectEvent(raceTypes[i]),level:()=>eventType==='quick'?popOptions(options.hidden):events()
});
let resultMarkup='';
function boot(){
 setup();updateMenu();
 window.addEventListener('load',()=>refreshCover(car),{once:true});
 if(location.hash.startsWith('#board=')){
  try{
    const data=JSON.parse(decodeURIComponent(location.hash.slice(7)));
    history.replaceState(null,'',location.pathname);
    if(!Number.isInteger(data.track)||!tracks[data.track])return;
    if(data.parts){const checked=replay(data);lastTicket={...data,time:checked.time}}
    world(data.track)
  }catch{}
 }
}
boot()
