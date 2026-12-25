const roomPath='/api/duel',pauseKey=$('[data-action=pause]'),net=$('#network');
const peer=()=>duel.snap.drivers[1-duel.snap.me];
const localDriver=()=>duel.snap.drivers[duel.snap.me];
const inviteURL=()=>location.origin+location.pathname+'#duel='+duel.id;
const mpEnter=(name,title)=>'<button class="primary" data-action="'+name+'">'+title+'</button>';
function roomKey(id){
 const storage='ms.seat.'+id;
 try{
  const key=sessionStorage.getItem(storage)||crypto.randomUUID();
  sessionStorage.setItem(storage,key);return key
 }catch{return crypto.randomUUID()}
}
function newDuel(id=crypto.randomUUID()){
 return {id,key:roomKey(id),baseCar:car,baseTrack:track,selectedCar:car,selectedTrack:track,bestRTT:Infinity,offset:0,played:0,finished:0,
  lastSync:performance.now(),timer:0,snap:null,loading:false,screen:'',busy:false,live:false}
}
function duelError(message){
 leaveRoom(false);
 show('Race unavailable','<p>'+message+'</p>'+btns(secondary('close','Menu'),mpEnter('friends','Create a room')),'mp')
}
function clearRoomUI(){
 net.hidden=true;
 pauseKey.innerHTML=svg('pause');pauseKey.title='Pause (Esc)';pauseKey.setAttribute('aria-label','Pause');
 $('#run').classList.remove('duelRun');
 $('#oppName').removeAttribute('title');
}
function leaveRoom(send=true){
 const d=duel;
 if(!d){dialog.close();return}
 clearTimeout(d.timer);
 if(send&&d.snap)fetch(roomPath,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({id:d.id,key:d.key,op:'leave',round:d.snap.round})}).catch(()=>{});
 if(send)try{sessionStorage.removeItem('ms.seat.'+d.id)}catch{}
 duel=null;
 clearRoomUI();car=d.baseCar;track=d.baseTrack;
 history.replaceState(null,'',location.pathname+location.search);
 home()
}
function confirmQuit(){
 if(!duel||!duel.live||dialog.open)return;
 show('Leave race?','<p>The live race keeps running. Leaving awards the race to your friend.</p>'+btns(secondary('mpLeave','Leave'),mpEnter('mpStay','Keep racing')),'mpQuit','mpStay')
}
function roomMsg(text,failed=false){
 const el=$('#roomMsg');if(el){el.textContent=text;el.classList.toggle('warn',failed)}
}
async function rpc(d,op,extra={}){
 const sent=performance.now();
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4800);
 try{
   const response=await fetch(roomPath,{method:'POST',cache:'no-store',signal:ctrl.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:d.id,key:d.key,op,round:d.snap?.round,...extra})});
   const data=await response.json(),received=performance.now();
   if(duel!==d)return;
   if(!response.ok){
     if([409,410].includes(response.status)){duelError(data.error);return}
     throw Error(data.error)
   }
   if(!Number.isFinite(data.now))throw Error('Missing race clock');
   const rtt=received-sent;d.rtt=rtt;
   if(!d.live&&rtt<d.bestRTT){d.offset=data.now-(received+sent)/2;d.bestRTT=rtt}
   d.lastSync=received;net.hidden=true;
   if(data.invite)return data;
   if(!d.snap||data.revision>=d.snap.revision){
     d.snap=data;
     receiveRoom(d)
   }
   return data
 }finally{clearTimeout(timer)}
}
function carIcons(){
 for(const el of all('canvas[data-car]')){
   const i=Number(el.dataset.car),[x,y,w,h]=cuts[i];
   const paint=()=>{el.width=w;el.height=h;el.getContext('2d').drawImage(sprites,x,y,w,h,0,0,w,h)};
   if(sprites.naturalWidth)paint();else sprites.addEventListener('load',paint,{once:true})
 }
}
function carPic(i){return '<canvas data-car="'+i+'" aria-hidden="true"></canvas>'}
function setupRoom(invite){
 const d=duel;
 if(invite){d.guest=true;d.selectedTrack=invite.track;if(d.selectedCar===invite.car)d.selectedCar=(invite.car+1)%4}
 const location=invite?'<div class="vsTrack"><small>Invited by '+clean(invite.host)+'</small><b>'+tracks[invite.track]+' · '+vehicles[invite.car].name+'</b></div>':
 '<small>Choose a track</small><div class="mpTracks">'+tracks.map((n,i)=>'<button data-action="mpTrack" data-id="'+i+'" aria-pressed="'+(d.selectedTrack===i)+'"><canvas width="300" height="102"></canvas>'+n+'</button>').join('')+'</div>';
 show(invite?'Join race':'Race a friend',
  '<label class="nameLine"><small>Driver name</small><input id="mpName" autocomplete="off" spellcheck="false" maxlength="12" placeholder="'+(invite?'Driver 2':'Driver 1')+'" value="'+clean(progress.driver||progress.alias||'')+'"></label>'+
  location+'<div class="nameLine"><small>Choose your car</small><span>Stock builds only</span></div>'+
  '<div class="mpCars">'+vehicles.map((c,i)=>'<button data-action="mpCar" data-id="'+i+'" aria-pressed="'+(d.selectedCar===i)+'">'+carPic(i)+c.name+'</button>').join('')+'</div>'+
  '<p id="roomMsg" role="status">'+(invite?'You’ll start together once you both tap Ready.':'Create a two-player room, then send your friend the invite link.')+'</p>'+
  btns(secondary('mpLeave','Cancel'),mpEnter('mpCreate',invite?'Join race':'Create room')),'mp','mpLeave');
 $('#mpName').oninput=e=>e.target.value=clean(e.target.value);
 $('#mpName').onkeydown=e=>{if(e.key==='Enter')submitRoom()};
 carIcons();
 all('.mpTracks canvas').forEach((el,i)=>{
   const img=i?$('#sky'+i):sky;
   const draw=()=>el.getContext('2d').drawImage(img,0,0,300,102);
   if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true})
 })
}
function friends(){
 if(offline){
   show('Race a friend','<p>Open the online game to create a room and race in real time.</p><a class="primary online" target="_blank" rel="noopener" href="'+liveURL+'/race#friends">Go online</a>','mp');return
 }
 duel=newDuel();setupRoom()
}
async function openInvite(id){
 if(!/^[0-9a-f-]{36}$/.test(id))return duelError('Invalid invite. Ask for a new link.');
 const d=duel=newDuel(id);
 show('Joining room','<p id="roomMsg">Checking the invite…</p>'+btns(secondary('mpLeave','Cancel')),'mp','mpLeave');
 try{
   const res=await rpc(d,'peek');
   if(!res||duel!==d)return;
   if(res.invite)setupRoom(res);else schedule(d,200)
 }catch{if(duel===d)duelError('Could not open the room. Check your connection and reopen the link.')}
}
function selectPart(key,i){
 if(!duel||duel.busy)return;
 duel['selected'+key]=i;
 all('[data-action="mp'+key+'"]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.id)===i));
 if(key==='Car'){audioStart();play(1,.32,1+i*.1)}
}
async function submitRoom(){
 const d=duel;
 if(!d||d.busy||!$('#mpName'))return;
 audioStart();d.busy=true;
 const name=clean($('#mpName').value)||(d.guest?'DRIVER-2':'DRIVER-1');
 if($('#mpName').value){progress.driver=name;save()}
 const submit=$('[data-action=mpCreate]');
 submit.disabled=true;roomMsg('Connecting…');
 try{
   const data=await rpc(d,d.guest?'join':'create',{name,track:d.selectedTrack,car:d.selectedCar});
   if(!data||duel!==d)return;
   history.replaceState(null,'','#duel='+d.id);schedule(d,180)
 }catch{
   if(duel===d){submit.disabled=false;roomMsg('Connection failed. Check your internet and try again.',true)}
 }finally{d.busy=false}
}
function schedule(d,ms){
 if(duel!==d)return;
 clearTimeout(d.timer);
 d.timer=setTimeout(()=>syncRoom(d),ms)
}
function localInput(){
 return {rt:Math.round(s.rt/step),shifts:s.shifts.filter(v=>v.label!=='Missed').map(v=>Math.round(v.time/step)),finish:!!s.finish}
}
function needInput(d){
 if(!d.live||!s?.gear||localDriver().ms!==null)return false;
 const sent=localDriver().run;
 return !!s.finish||!sent||sent.shifts.length<localInput().shifts.length
}
async function syncRoom(d){
 if(duel!==d||!d.snap||d.loading)return;
 d.loading=true;
 try{
   if(needInput(d))await rpc(d,'input',localInput());else await rpc(d,'sync')
 }catch{
   if(duel!==d)return;
   if(d.live){net.hidden=false;net.textContent='Reconnecting…'}
   else roomMsg('Connection lost. Reconnecting…',true)
 }finally{
   d.loading=false;
   if(duel===d&&performance.now()-d.lastSync>24000)duelError('Connection lost. Reopen the invite when you’re back online.');
   if(duel===d&&d.snap&&!d.snap.drivers.some(p=>p.left)){
     const delay=d.live?Math.max(60,220-(d.rtt||0)):d.snap.drivers.length===1?1200:d.snap.done?850:630;
     schedule(d,Math.max(delay,performance.now()-d.lastSync>3000?1250:0))
   }
 }
}
function sendInputs(){
 const d=duel;
 if(!d?.live||!s.gear)return;
 rpc(d,'input',localInput()).catch(()=>schedule(d,60))
}
async function signalReady(again){
 const d=duel;
 if(!d||d.busy||!d.snap)return;
 d.busy=true;audioStart();play(1,.35);
 try{
   await rpc(d,again?'again':'ready',{value:!localDriver().ready})
 }catch{if(duel===d)roomMsg('Could not confirm. Try again.',true)}
 finally{d.busy=false}
}
function mpSeat(driver,mine,ended=false){
 if(!driver)return '<div class="seat empty">'+svg('team')+'<b>Open lane</b><small>Waiting for friend</small></div>';
 const label=ended?(driver.left?'Left':driver.again?'Rematch ready':driver.ms===null?'Did not finish':driver.perfect+' perfect shifts'):driver.ready?'Ready':'In room';
 return '<div class="seat '+(mine?'mine':'')+'">'+carPic(driver.car)+'<strong>'+clean(driver.name)+(mine?' <em>YOU</em>':'')+'</strong><span>'+vehicles[driver.car].name+'</span>'+
 (ended?'<b class="display">'+(driver.ms===null?'DNF':fmt(driver.ms/1000)+' s')+'</b>':'')+
 '<small class="'+((ended?driver.again:driver.ready)?'lime':'')+'">'+label+'</small></div>'
}
function lineup(d,ended=false){
 const {drivers,me}=d.snap;
 return '<div class="lineup">'+mpSeat(drivers[me],true,ended)+'<i>VS</i>'+mpSeat(drivers[1-me],false,ended)+'</div>'
}
function renderRoom(d){
 const me=localDriver(),opp=peer(),r=d.snap;
 const key=JSON.stringify([r.round,me.ready,opp?.name,opp?.car,opp?.ready]);
 if(d.screen===key){
  if($('#roomMsg')?.classList.contains('warn'))roomMsg('Connected');
  return
 }
 d.screen=key;
 const text=opp?me.ready?'Waiting for '+opp.name+' to get ready…':opp.ready?opp.name+' is ready. Ready up to start.':'Tap Ready when you’re set to race.':'Send the link to one friend. The room stays open for 30 minutes.';
 const row=opp?'':'<div class="invite"><input aria-label="Invite link" readonly id="inviteURL"><button class="secondary" data-action="mpCopy">'+svg('copy')+'Copy link</button>'+(navigator.share?'<button class="secondary" data-action="mpShare">Share</button>':'')+'</div>';
 show('Race room','<div class="mpInfo"><small>'+tracks[r.track]+' · 402 m</small><small class="lime">'+r.drivers.length+' / 2 drivers</small></div>'+
  lineup(d)+row+'<p id="roomMsg" role="status">'+text+'</p>'+
  (opp?'<p class="how">Tap or press Space on green. Shift in the highlighted RPM band.</p>':'')+
  btns(secondary('mpLeave','Leave'),opp?mpEnter('mpReady',me.ready?'Cancel ready':'Ready'):'<span class="waiting">Waiting for friend</span>'),'mp','mpLeave');
 if(!opp){$('#inviteURL').value=inviteURL();$('#inviteURL').onclick=e=>e.target.select()}
 carIcons()
}
async function copyInvite(useShare){
 const url=inviteURL();
 try{
   if(useShare&&navigator.share){await navigator.share({title:'Midnight Shift',text:'Race me at '+tracks[duel.snap.track]+'!',url});return}
   await navigator.clipboard.writeText(url);roomMsg('Invite copied. Send it to your friend.')
 }catch(e){
   if(e.name==='AbortError')return;
   $('#inviteURL')?.select();
   roomMsg('Select and copy the invite link above.')
 }
}
function receiveRoom(d){
 const r=d.snap;
 if(r.done){finishDuel(d);return}
 if(!r.green){renderRoom(d);return}
 if(d.played!==r.round){startDuel(d);return}
 const run=peer().run;
 if(run&&JSON.stringify(run)!==d.otherInput)catchUpOpponent(d,run)
}
function catchUpOpponent(d,input){
 d.otherInput=JSON.stringify(input);
 d.otherData=replay({car:peer().car,track,parts:[0,0,0],...input},true);
 o.rt=input.rt*step
}
function opponentAt(d,sec){
 const data=d.otherData;
 if(!data)return;
 const j=Math.max(0,sec*20),n=Math.floor(j),path=data.path;
 o.gear=sec>=o.rt?1:0;
 const x=n>=path.length-1?distance+(sec-data.time)*data.speed/3.6:path[n]+(j-n)*(path[n+1]-path[n]);
 // The input stream is sparse. Correct the predicted pose smoothly after each packet.
 o.x+=clamp(x-o.x,-1.4,1.4)
}
function startDuel(d){
 const r=d.snap,mine=localDriver();
 d.live=true;d.played=r.round;d.green=r.green-d.offset;
 d.otherInput='';d.otherData=null;d.screen='';
 mode='racing';car=mine.car;track=r.track;
 if(dialog.open)dialog.close();
 $('#lobby').hidden=true;$('#run').hidden=false;$('#run').classList.add('duelRun');
 refreshCover(car);
 ghostData=null;guiding=false;hold='';slowFinish=false;early=false;flash='';expires=0;
 s=vehicle(car);o=vehicle(peer().car);ticks=-Math.ceil(5.5/step);t=ticks*step;carry=0;
 if(peer().run)catchUpOpponent(d,peer().run);
 $('#skip').hidden=true;
 setText('#raceTrack',tracks[track]);setText('#oppName',peer().name);$('#oppName').title=peer().name;
 $('.lane:nth-child(2)').hidden=false;
 pauseKey.innerHTML=svg('x');pauseKey.title='Leave live race';pauseKey.setAttribute('aria-label','Leave live race');
 meter.style.setProperty('--lo',s.car.zone[0]*100+'%');meter.style.setProperty('--hi',s.car.zone[1]*100+'%');
 resize();cancelAnimationFrame(frame);silence();
 if(mine.ms!==null){waitFinish(d);return}
 driveSound();play(1,.35);
 d.resume=mine.run;
 tickDuel(performance.now());
 if(mode==='racing'){draw();frame=requestAnimationFrame(loop)}
}
function tickDuel(now){
 const d=duel;
 if(!d.live||mode!=='racing')return;
 const target=Math.min(6300,Math.floor((now-d.green)/(step*1000)));
 while(ticks<target){
   t=++ticks*step;
   if(ticks===0||ticks===-180||ticks===-360)play(1,.26,ticks===0?1.8:1.25);
   if(ticks<0)continue;
   opponentAt(d,t);
   flashShift(move(s,t,boosts[track]));
   if(d.resume?.rt===ticks)launch(s,t);
   if(d.resume?.shifts.includes(ticks))upshift(s,t);
   if(!s.gear&&!d.resume&&t>=(early?.8:2.4))jump();
   if(s.finish){draw();sendInputs();waitFinish(d);return}
 }
 if(now-d.lastSync>3500){net.hidden=false;net.textContent='Reconnecting…'}
 else if(d.snap.now-peer().seen>7000){net.hidden=false;net.textContent='Waiting for friend’s connection'}
}
function waitFinish(d){
 mode='duelWait';cancelAnimationFrame(frame);silence();
 show('Across the line','<small>'+tracks[track]+'</small><div class="score lime">'+fmt(s.finish||localDriver().ms/1000)+'<span> S</span></div><p id="roomMsg">Waiting for the official result…</p>'+btns(secondary('mpLeave','Leave room')),'mp','mpLeave')
}
function finishDuel(d){
 const r=d.snap,me=localDriver(),other=peer();
 d.live=false;
 if(!other){duelError('Your friend left the room.');return}
 const key=JSON.stringify([r.round,'done',me.again,other.again,other.left]);
 if(d.screen===key)return;
 d.screen=key;mode='duelResult';cancelAnimationFrame(frame);silence();net.hidden=true;
 const a=me.ms,b=other.ms;
 const tied=a===b&&!other.left,won=a!==null&&(b===null||a<b)||other.left&&b===null;
 const title=other.left&&b===null?'Friend left':tied?(a===null?'No finish':'Dead heat'):won?'You win':other.name+' wins';
 const msg=other.left?'Your friend has left this room.':me.again?'Waiting for your friend to accept…':other.again?'Your friend wants a rematch.':a===null||b===null?'A driver did not finish in time.':tied?'Both cars crossed together.':(won?'Won':'Lost')+' by '+fmt(Math.abs(a-b)/1000)+' s.';
 show(title,'<div class="mpInfo"><small>'+tracks[r.track]+' · Round '+r.round+'</small><small>Head to head</small></div>'+lineup(d,true)+
 '<p role="status" id="roomMsg">'+msg+'</p>'+btns(secondary('mpLeave','Menu'),other.left?'':me.again?'<span class="waiting">Rematch requested</span>':mpEnter('mpAgain',other.again?'Accept rematch':'Rematch')),'mp','mpLeave');
 carIcons()
}
Object.assign(acts,{
 friends,mpCar:i=>selectPart('Car',i),mpTrack:i=>selectPart('Track',i),mpCreate:submitRoom,mpCopy:()=>copyInvite(false),mpShare:()=>copyInvite(true),
 mpReady:()=>signalReady(false),mpAgain:()=>signalReady(true),mpLeave:()=>leaveRoom(),mpStay:()=>dialog.close()
});
function roomRoute(){
 if(offline)return;
 if(location.hash==='#friends')friends();
 else if(location.hash.startsWith('#duel='))openInvite(location.hash.slice(6))
}
window.addEventListener('hashchange',()=>{if(!duel&&mode==='home')roomRoute()});
roomRoute()
