const svg=name=>'<svg class="ico" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
all('[data-i]').forEach(el=>el.outerHTML=svg(el.dataset.i));
const dialog=$('#dialog'),panel=$('#panel'),options=$('#options');
const storageKey='midnightShift.v2';
let saved={},canStore=true,duel=null;
try{saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch{canStore=false}
let car=vehicles[saved.car]&&saved.car<4?+saved.car:0,level=levels[saved.level]?+saved.level:1,muted=!!saved.muted;
let logs=Array.isArray(saved.logs)?saved.logs:[],bests=Array.isArray(saved.bests)?saved.bests:[null,null,null,null],wins=+saved.wins||0,runs=+saved.runs||0;
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({car:duel?.baseCar??car,level,muted,logs,bests,wins,runs,progress,track:duel?.baseTrack??track,eventType}))}catch{canStore=false}
}
function updateMenu(){
 setup();label();refreshCover(car);
 const c=tune(car,setupFor(car).parts);
 $('#carName').textContent=c.name;
 $('#specs').innerHTML=c.hp+' HP<span></span>'+c.drive+'<span></span>'+c.gears.length+' Speed';
 $('#levelname').textContent=levels[level];
 all('#bars b').forEach((el,i)=>el.classList.toggle('on',i<=level));
 options.innerHTML=levels.map((l,i)=>'<button data-action="pick" data-id="'+i+'" class="'+(level===i?'chosen':'')+'">'+l+'<small>'+rivalTime(i,track).toFixed(3)+' s</small></button>').join('');
 updateSound()
}
function updateSound(){
 all('.sound').forEach(el=>{el.innerHTML=svg(muted?'mute':'volume');el.setAttribute('aria-label',muted?'Enable sound':'Mute sound');el.title=muted?'Enable sound (M)':'Mute sound (M)'})
}
let ac,buffers=[],motor,bus;
function audioStart(){
 if(muted)return;
 try{
    if(!ac){
       ac=new AudioContext();bus=ac.createGain();bus.connect(ac.destination);
       audioData.forEach((src,i)=>{const bytes=Uint8Array.from(atob(src),c=>c.charCodeAt(0));ac.decodeAudioData(bytes.buffer).then(b=>{buffers[i]=b;if(i===[0,2,3,4][car]&&mode==='racing')driveSound()}).catch(()=>{})})
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    bus.gain.setTargetAtTime(progress.volume,ac.currentTime,.015)
 }catch{}
}
function play(i,vol,rate=1,loop=false){
 if(!buffers[i]||muted||!ac)return;
 const b=ac.createBufferSource(),g=ac.createGain();
 b.buffer=buffers[i];b.playbackRate.value=rate;b.loop=loop;
 g.gain.value=vol;b.connect(g).connect(bus);b.start();return {b,g}
}
function driveSound(){if(!motor&&!muted)motor=play([0,2,3,4][car],.42,.48,true)}
function silence(){
 if(motor){motor.g.gain.setTargetAtTime(0,ac.currentTime,.025);motor.b.stop(ac.currentTime+.15);motor=null}
}
function soundToggle(){
 muted=!muted;
 if(muted){silence();if(bus)bus.gain.setTargetAtTime(0,ac.currentTime,.015)}
 else{audioStart();if(mode==='racing')driveSound();else play(1,.4)}
 save();updateSound()
}
function choose(i){const lastCar=car;
 car=(i+4)%4;if(!unlocked(car)&&eventType!=='practice'){const peek=car;car=lastCar;garage(peek);return}updateMenu();save();audioStart();play(1,.33,1+car*.12)
}
function popOptions(open){
 options.hidden=!open;$('#level').setAttribute('aria-expanded',open)
}
function show(title,content,name,back='close'){
 popOptions(false);
 dialog.className=name;
 panel.innerHTML='<div class="panelTitle"><h2 id="dialogTitle">'+title+'</h2><button autofocus class="close" aria-label="Close" data-action="'+back+'">'+svg('x')+'</button></div>'+content;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0
}
const primary=(action,title)=>'<button class="primary" data-action="'+action+'">'+title+svg('go')+'</button>';
const secondary=(action,title)=>'<button class="secondary" data-action="'+action+'">'+title+'</button>';
const btns=(...items)=>'<div class="btns">'+items.join('')+'</div>';
const row=(num,title,body)=>'<div class="row"><strong>0'+num+'</strong><div><h3>'+title+'</h3><p>'+body+'</p></div></div>';
function showHelp(){
 show('How to play',row(1,'Launch on green','Wait for the three red lights to turn green, then tap or press <kbd>Space</kbd>. A false start delays your launch by 0.8 seconds.')+
 row(2,'Shift in the green zone','The throttle is automatic. Tap or press <kbd>Space</kbd> each time the white marker reaches the green band. A perfect shift gives you a burst of power.')+
 row(3,'Beat the rival','Cross the quarter-mile line first. Miss a shift and the gearbox shifts for you after a delay. Try to beat the rival and your own best time.')+
 row(4,'Race a friend','Create a room and copy the link. Send it to a friend, then both press Ready. Live races use stock cars and can’t be paused.')+
 '<p class="note">Pause solo races with <kbd>Esc</kbd> or the pause button. Use the arrows on the main screen to change cars.</p>'+btns(primary('close','Got it')),'guide')
}
const fmt=n=>Number(n).toFixed(3);
const stat=(title,value)=>'<div><small>'+title+'</small><b>'+value+'</b></div>';
function records(){
 show('Records','<small>All tracks &nbsp; / &nbsp; Quarter mile</small><div class="stats">'+stat('Runs',runs)+stat('Wins',wins)+stat('Best time',runs?fmt(Math.min(...bests.filter(Boolean)))+' s':'—')+'</div>'+
   vehicles.map((c,i)=>'<div class="statRow"><span class="display">'+c.name+'</span><span class="lime">'+(bests[i]?fmt(bests[i])+' s':'—')+'</span></div>').join('')+
   (logs.length?'<br><small>Recent runs</small><div class="history">'+logs.map(r=>'<div class="statRow"><div>'+vehicles[r.car].name+'<small>'+tracks[r.track]+'</small></div><span class="'+(r.win?'lime':'dim')+'">'+(r.win?'WIN':'LOSS')+'</span><div>'+fmt(r.time)+' s<small>'+Math.round(r.speed)+' km/h</small></div></div>').join('')+'</div>':'<p>Finish your first race to set a time.</p>')+
   '<p class="note">'+(canStore?'Records are saved in this browser.':'Browser storage unavailable. Records last until you close this page.')+'</p>','records')
}
let mode='home',s,o,t,ticks,last,carry,frame=0,early=false,flash='',expires=0,personal=false,summary;
const signal=$('#signal'),lightbox=$('.lights'),lights=all('.lights b'),meter=$('.meter'),action=$('#action');
function start(){
 if(dialog.open)dialog.close();popOptions(false);
 $('#lobby').hidden=true;$('#run').hidden=false;
 initRun();mode='racing';s=vehicle(car,setupFor(car).parts);o=vehicle(3);ticks=-Math.round(countdown/step);t=ticks*step;carry=0;
 flash='';expires=0;early=false;
 resize();
 meter.style.setProperty('--lo',s.car.zone[0]*100+'%');
 meter.style.setProperty('--hi',s.car.zone[1]*100+'%');
 silence();audioStart();driveSound();play(1,.33,.85);
 last=performance.now();cancelAnimationFrame(frame);draw();frame=requestAnimationFrame(loop)
}
function pause(){
 if(mode!=='racing')return;
 if(duel){confirmQuit();return}
 mode='paused';cancelAnimationFrame(frame);silence();
 show('Race paused','<p>'+s.car.name+' &nbsp; / &nbsp; '+tracks[track]+' &nbsp; / &nbsp; '+levels[level]+'</p>'+btns(secondary('home','Exit'),secondary('start','Restart'),primary('resume','Resume')),'paused','resume')
}
function resume(){
 dialog.close();mode='racing';last=performance.now();audioStart();driveSound();frame=requestAnimationFrame(loop)
}
function home(){
 if(dialog.open)dialog.close();mode='home';cancelAnimationFrame(frame);silence();$('#lobby').hidden=false;$('#run').hidden=true;updateMenu()
}
function flashShift(label){
 if(!label)return;
 if(setupFor(car).parts[1]||car<2)play(5,.43,1+car*.1);
 flash=label+' shift';expires=t+.62;
 play(1,label==='Perfect'?.64:.52,label==='Perfect'?1.08:.77)
}
function jump(){
 launch(s,t);play(1,.58,.85);flash=early?'False start':t<.26?'Perfect launch':t<.52?'Good launch':'Slow launch';expires=t+.7;
 if(duel)sendInputs()
}
function gas(){
 if(mode!=='racing')return;
 update(performance.now());
 if(mode!=='racing')return;
 if(hold){guide(hold);return}
 if(guiding)return;
 if(t<0){if(t> -countdown+.28)early=true;return}
 if(!s.gear){if(!early)jump();return}
 const hit=upshift(s,t);flashShift(hit);
 if(duel&&hit)sendInputs()
}
function update(now){
 if(duel){tickDuel(now);return}
 if(hold){last=now;return}
 slowFinish=!lessMotion&&s.x>=distance-12;
 carry+=Math.max(0,Math.min((now-last)/1000,.25))*(slowFinish?.36:1);last=now;
 while(carry>=step && mode==='racing'){
  carry-=step;t=++ticks*step;
  if(ticks===0||ticks===-180||ticks===-360)play(1,.28,ticks===0?1.8:1.25);
  if(ticks<0)continue;
  rival();
  flashShift(move(s,t,boosts[track]));
  if(coach())return;
  if(!s.gear&&t>=(early?.8:2.4))jump();
  if(s.finish){draw();results();resultMarkup=panel.innerHTML;return}
 }
}
function loop(){
 if(mode!=='racing')return;
 update(performance.now());
 if(mode==='racing'){draw();frame=requestAnimationFrame(loop)}
}
function setText(q,value){const el=$(q);if(el.textContent!==String(value))el.textContent=value}
function draw(){
 scene(s,o,t,car);
 const c=s.car,g=s.gear;
 let r=g?rev(s):.24+.13*(1+Math.sin(t*6.8))+.07*Math.sin(t*3);
 if(s.cut>0)r+=(s.shifts.at(-1).rpm/c.limit-r)*(s.cut/s.lever);
 if(s.stalled)r-=Math.sin(t*52)**2*.029;
 if(motor){
    const now=ac.currentTime;
    motor.b.playbackRate.setTargetAtTime((.25+r*1.59)*c.pitch,now,.032);
    motor.g.gain.setTargetAtTime(!g?.43:s.cut>0?.26:.91,now,.03)
 }
 const ready=g&&r>=c.zone[0]&&r<=c.zone[1]&&s.cut<=0&&g<c.gears.length;
 const canShift=g<c.gears.length;
 const go=t>=0;
 setText('#clock',fmt(Math.max(0,t)));setText('#speed',Math.round(s.v*3.6));
 setText('#rpm',Math.round(c.limit*r/10)*10);setText('#gear',g||'N');
 setText('#target',!g?'Launch on green':!canShift?'Top gear':ready?'Shift now':s.stalled?'Redline':'Shift in green');
 $('#youBar').style.width=clamp(s.x/distance)*100+'%';$('#oppBar').style.width=clamp(o.x/distance)*100+'%';
 meter.style.setProperty('--rpm',r*100+'%');
 lightbox.hidden=!!g;lightbox.classList.toggle('go',go);
 lights.forEach((el,i)=>el.classList.toggle('red',t>=-2.25+i*.75));
 let title='',message='',color='#fff';
 if(!g){
   title=early?'False start':go?'Launch!':'Get ready';
   message=early?'0.8 s launch delay':go?'Tap or press Space':'Launch on green';
   color=early?'#ff5964':go?'var(--lime)':'#fff'
 }else if(t<expires){
   title=flash;color=flash.startsWith('Perfect')?'var(--lime)':flash.startsWith('Good')?'white':'#ff7566';
   message=flash.includes('launch')?'Shift in the green zone':flash.includes('shift')?s.shifts.at(-1).rpm+' rpm':''
 }else if(ready){title='Shift!';color='var(--lime)'}
 else if(s.stalled&&canShift){title='Shift!';color='#ff5364'}
 else if(!s.shifts.length&&r<.7){message='Tap in the green zone'}
 if(hold){title=hold==='start'?'Launch!':'Shift now!';message=hold==='start'?'Tap or press Space to launch':'Tap or press Space in the zone';color='var(--lime)'}
 else if(guiding&&s.gear){message='Watch the RPM gauge'}
 else if(slowFinish){title='Finish';message=''}
 if(duel&&t< -countdown){title='Head to head';message='VS '+peer().name}
 setText('#callout',title);$('#callout').style.color=color;setText('#hint',message);
 action.classList.toggle('ready',!!ready||(!g&&go&&!early));
 setText('#action span',!g?early?'Wait':'Launch':!canShift?'Top gear':ready?'Shift now':'Shift')
}
function slip(returnCanvas=false){
 const page=document.createElement('canvas');page.width=1080;page.height=1350;const p=page.getContext('2d');
 p.fillStyle='#080f1d';p.fillRect(0,0,1080,1350);p.drawImage(skins[car].hero,-360,0,1440,810);
 const shade=p.createLinearGradient(0,0,0,815);
 shade.addColorStop(0,'#040915bf');shade.addColorStop(.35,'#04091500');shade.addColorStop(.64,'#04091500');shade.addColorStop(.99,'#080f1d');
 p.fillStyle=shade;p.fillRect(0,0,1080,815);
 const put=(txt,x,y,size,col='#fff',align='left')=>{
    p.textAlign=align;p.font=(size>=48?'italic 1000 ':'bold ')+size+'px Arial';p.fillStyle=col;p.fillText(txt,x,y)
 };
 const lime='#c1ff26';
 put('MIDNIGHT SHIFT',65,99,56,lime);put('1/4 MILE   /   '+tracks[track].toUpperCase(),1015,95,28,'white','right');
 put(s.car.name.toUpperCase()+'    /    '+titles[raceTypes.indexOf(runType)].toUpperCase(),65,751,34);put(runType==='practice'?'SOLO':summary.win?'WIN':'LOSS',1015,750,42,lime,'right');
 put(fmt(s.finish)+' S',60,917,160,lime);
 const lines=[runType==='practice'?['POWER',s.car.hp+' HP']:[ghostData?'GHOST TIME':'RIVAL TIME',fmt(targetTime)+' S'],['TRAP SPEED',Math.round(summary.speed)+' KM/H'],['REACTION',fmt(s.rt)+' S'],['PERFECT SHIFTS',s.perfect+' / '+s.shifts.length]];
 lines.forEach(([a,b],i)=>{let y=1016+i*78;p.fillStyle='#31415a';p.fillRect(65,y-56,950,2);put(a,65,y,28,'#b8c9e2');put(b,1015,y,36,'white','right')});
 if(returnCanvas)return page;
 const link=document.createElement('a');link.href=page.toDataURL('image/png');link.download='Midnight-Shift-'+fmt(s.finish)+'s.png';link.click();setText('#saveStatus','Time slip ready · PNG')
}
function closeDialog(){
 if(duel){if(dialog.classList.contains('mpQuit'))dialog.close();else leaveRoom();return}
 if(mode==='paused')resume();else if(mode==='results'&&dialog.className==='world')acts.backResult();else if(mode==='results')home();else dialog.close()
} 
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{});
}
const acts={start,help:showHelp,garage,records,close:closeDialog,home,pause,resume,sound:soundToggle,slip,full:fullscreen,
 prev:()=>choose(car-1),next:()=>choose(car+1) ,choose:i=>{choose(i);dialog.close()},
 level:()=>popOptions(options.hidden),pick:i=>{level=i;popOptions(false);save();updateMenu();$('#level').focus()},
 race:()=>{if(mode==='home')start()},gas};
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!e.target.closest('.difficulty'))popOptions(false);
 if(btn){const id=btn.dataset.action;if(id!=='gas'||e.detail===0)acts[id]?.(Number(btn.dataset.id),btn);return}
 if(e.target===dialog)closeDialog()
});
$('#run').addEventListener('pointerdown',e=>{
 if(e.button===0&&e.isPrimary&&!e.target.closest('.raceTools')){e.preventDefault();gas()}
});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return;
 if(e.code==='Space')e.preventDefault();
 if(e.repeat)return;
 if(e.code==='KeyM'){soundToggle();return}
 if(dialog.open){
   if(duel&&e.code==='Space'){if(e.target.tagName==='BUTTON'&&!e.target.classList.contains('close'))e.target.click();return}
   if(e.code==='Space'){
     if(mode==='results'&&dialog.className==='result')start();else if(mode==='paused')resume();else if(e.target.tagName==='BUTTON')e.target.click()
   }
   return
 }
 if(e.key==='Escape'){e.preventDefault();if(mode==='racing')pause();else popOptions(false);return}
 if(mode==='racing'){if(e.code==='Space'||e.code==='ArrowUp')gas();else if(e.code==='KeyP')pause();return}
 if(mode==='home'){
   if(e.code==='Space')start();
   else if(e.key==='ArrowLeft')choose(car-1);
   else if(e.key==='ArrowRight')choose(car+1)
 }
});
document.addEventListener('visibilitychange',()=>{if(duel){if(!document.hidden)syncRoom(duel);return}if(document.hidden)pause()});
window.addEventListener('resize',()=>{if(s&&!$('#run').hidden){resize();draw()}});
if(!document.fullscreenEnabled)all('.full').forEach(el=>el.hidden=true);
document.addEventListener('fullscreenchange',()=>{const full=document.fullscreenElement;$('.full').innerHTML=svg(full?'exit':'full');$('.full').title=full?'Exit fullscreen':'Fullscreen'});

