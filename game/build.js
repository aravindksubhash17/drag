const rims=[[[724,614,35,61],[1062,615,55,82]],[[726,618,36,61],[1080,620,53,83]],[[721,607,37,62],[1067,610,55,84]],[[720,620,36,62],[1100,634,54,83]]];
const plates=[[1497,601,90,54],[1494,628,92,50],[1481,577,86,44],[1490,625,80,47]];
const rearPlates=[[.508,.73,.217,.16],[.499,.758,.214,.161],[.505,.65,.209,.156],[.505,.663,.21,.15]];
const paints=['Factory','Lagoon','Orchid','Lime','Gold','Ruby'];
const hues=[0,180,281,83,44,351];
const neon=['Off','Ice','Mint','Rose'], neonColors=['','#11beff','#70ff96','#ff178d'];
const skins=[null,null,null,null];
const costs=[[450,950],[700,1300],[350,750]];
const upgrades=['Engine','Turbo','Tires'];
let previewCar=0,tab='style',angle=0,showcase;
const lockAt=[0,2,6,4];
function unlocked(i){return progress.stage>=lockAt[i]}
const setupFor=i=>progress.garage[i];
function context(w,h){
 const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;return tmp.getContext('2d')
}
function colorBody(p,i,setup,isRear){
 if(!setup.paint)return;
 const w=p.canvas.width,h=p.canvas.height;
 const region=isRear?null:[
  'M667 665 L707 532 L817 478 L981 369 L1234 353 L1308 343 L1638 373 L1623 438 L1655 485 L1653 667 L1580 692 L1138 704 Z',
  'M655 664 L696 529 L825 480 L1027 378 L1280 382 L1498 364 L1615 396 L1638 506 L1649 635 L1572 696 L1144 710 Z',
  'M646 664 L714 491 L822 475 L1048 394 L1271 396 L1328 361 L1660 387 L1649 649 L1546 699 L1185 710 Z',
  'M654 665 L690 515 L829 471 L970 379 L1236 378 L1452 439 L1612 443 L1648 549 L1640 685 L1214 704 Z'
 ][i];
 const a=p.getImageData(0,0,w,h),d=a.data;
 const tint=hues[setup.paint]/60;
 const ch=[5,3,1].map(n=>1-clamp(Math.min((tint+n)%6,4-(tint+n)%6)));
 for(let y=isRear?0:345;y<(isRear?h:710);y++){
   for(let x=isRear?0:649;x<(isRear?w:1660);x++){
     const j=(y*w+x)*4;if(!d[j+3])continue;
     const r=d[j],g=d[j+1],b=d[j+2],v=Math.max(r,g,b),l=Math.min(r,g,b);
     let mix=i===1?clamp((l-45)/95):i===0?clamp((b-r-12)/45):i===2?clamp((r-b-24)/55):clamp((r-g-10)/55);
     if(!mix)continue;
     if(isRear){
       if((y>155&&y<245&&r>g*1.8&&i!==2)||(i===2&&y>126&&y<220&&r>g*2))continue;
     }else{
       if((i===3&&x>1280&&y>480&&y<555)||(i===2&&x>1190&&y>460&&y<555&&g<70))continue;
     }
     const floor=i===1?Math.max(0,(v-191)*2.2):l;
     for(let k=0;k<3;k++)d[j+k]+=mix*(floor+ch[k]*(v-floor)-d[j+k]);
   }
 }
 if(region){
  const layer=context(w,h);layer.putImageData(a,0,0);
  p.save();p.clip(new Path2D(region));p.drawImage(layer.canvas,0,0);p.restore()
 }else p.putImageData(a,0,0)
}
function plate(p,frame,name){
 if(!name)return;
 let [x,y,w,h]=frame;
 p.save();p.translate(x,y);p.transform(1,0,.07,1,0,0);p.fillStyle='#d1d7de';p.fillRect(-w/2,-h/2,w,h);
 p.strokeStyle='#141826';p.lineWidth=2;p.strokeRect(-w/2,-h/2,w,h);
 p.fillStyle='#0c1624';p.font='900 '+Math.round(h*.68)+'px Arial';p.textAlign='center';p.fillText(name,0,h*.24,w*.9);p.restore()
}
function wheel(p,frame,kind){
 if(!kind)return;
 const [x,y,rx,ry]=frame;
 p.save();p.translate(x,y);p.scale(rx,ry);
 const gradient=p.createLinearGradient(0,-1,.1,1);
 [kind===1?'#ffe6ac':'#e6f4ff',kind===1?'#70481f':'#253752',kind===1?'#d79d54':'#b4ccff'].forEach((v,i)=>gradient.addColorStop(i/2,v));
 const ring=(radius,color,stroke,thickness)=>{
   p.beginPath();p.arc(0,0,radius,0,Math.PI*2);p.fillStyle=color;p.fill();
   if(stroke){p.lineWidth=thickness;p.strokeStyle=stroke;p.stroke()}
 };
 ring(.95,'#090c16',gradient,.042);
 ring(.87,'#060914','#465163',.018);
 ring(.68,'#252b38','#0c1220',.03);
 ring(.53,'#151924','#464651',.015);
 p.fillStyle='#aa211d';p.fillRect(.49,-.25,.17,.5);
 const n=kind===1?6:12;
 for(let j=0;j<n;j++){
   p.rotate(Math.PI*2/n);p.fillStyle=gradient;
   p.beginPath();p.moveTo(-.11,.1);p.lineTo(-.095,.53);p.lineTo(-.13,.91);p.lineTo(.02,.91);p.lineTo(.072,.24);p.lineTo(.16,.1);p.fill();
   p.strokeStyle='#050913';p.lineWidth=.018;p.stroke();
   p.fillStyle='#0007';p.beginPath();p.moveTo(-.09,.19);p.lineTo(-.09,.8);p.lineTo(-.046,.75);p.fill()
 }
 ring(.23,'#23212a',gradient,.026);
 ring(.105,'#090b13','#a7b1c4',.02);
 for(let j=0;j<5;j++){p.rotate(Math.PI*2/5);p.fillStyle='#a1a5ac';p.fillRect(-.02,.145,.04,.047)}
 p.restore()
}
function aero(p,i,rear,kind){
 if(!kind)return;
 p.save();
 if(rear){p.translate(p.canvas.width*.5,p.canvas.height*(i===2?.17:.09));p.scale(p.canvas.width/640,1)}
 else {p.translate([1436,1449,1464,1450][i],[333,350,345,378][i]);p.transform(.65,.04,-.18,.76,0,0)}
 p.fillStyle='#080c17';p.strokeStyle='#6683ae';p.lineWidth=2;
 for(const side of [-1,1])p.fillRect(side*207,-7,14,100);
 const section=(dx,dy,w,h)=>{p.fillRect(dx,dy,w,h);p.strokeRect(dx,dy,w,h)};
 section(-315,-9,630,18);
 if(kind===2)section(-316,15,632,11);
 for(const side of [-1,1])section(side*310-6,-19,12,kind===2?66:45);
 p.restore()
}
function renderBuild(i){
 const cfg=setupFor(i),front=context(1672,941),back=context(cuts[i][2],cuts[i][3]);
 front.drawImage($('#cover'+i),0,0,1672,941);
 back.drawImage(sprites,...cuts[i],0,0,back.canvas.width,back.canvas.height);
 colorBody(front,i,cfg,false);colorBody(back,i,cfg,true);
 for(const f of rims[i])wheel(front,f,cfg.rim);
 aero(front,i,false,cfg.wing);aero(back,i,true,cfg.wing);
 if(cfg.glow){
    front.save();front.translate(1190,703);front.scale(1,.107);front.globalCompositeOperation='lighter';
    const g=front.createRadialGradient(0,0,0,0,0,508);
    g.addColorStop(0,neonColors[cfg.glow]+'bc');g.addColorStop(1,neonColors[cfg.glow]+'00');
    front.fillStyle=g;front.fillRect(-508,-508,1016,1016);front.restore()
 }
 plate(front,plates[i],cfg.plate);
 plate(back,rearPlates[i].map((x,n)=>x*(n%2?back.canvas.height:back.canvas.width)),cfg.plate);
 skins[i]={hero:front.canvas,rear:back.canvas}
}
function refreshCover(i){
 if(!sprites.naturalWidth||!$('#cover'+i).naturalWidth)return;
 if(!skins[i])renderBuild(i);
 if(i===car){
 const c=$('#poster');c.width=1672;c.height=941;c.getContext('2d').drawImage(skins[i].hero,0,0)
 }
}
function inspect(){
 const canvas=$('#inspect');if(!canvas||!dialog.open)return;
 const p=canvas.getContext('2d'),hero=skins[previewCar].hero;
 const wave=lessMotion?0:Math.sin(performance.now()/2500)*.038;
 const crop=1+angle+wave;
 const w=1290/crop,h=566/crop;
 p.drawImage(hero,clamp(1154-w/2,0,1672-w),clamp(532-h/2,0,941-h),w,h,0,0,1180,518);
 if(!lessMotion)showcase=requestAnimationFrame(inspect)
}
function garage(i=car,section='style'){
 previewCar=i;tab=section;angle=0;cancelAnimationFrame(showcase);
 const cfg=setupFor(i),c=tune(i,cfg.parts),available=unlocked(i)||eventType==='practice';
 if(!skins[i])renderBuild(i);
 const opts=(title,key,items)=>'<div class="modRow"><small>'+title+'</small><div>'+items.map((n,j)=>'<button class="'+(cfg[key]===j?'lit':'')+'" aria-pressed="'+(cfg[key]===j)+'" data-action="part" data-id="'+j+'" data-key="'+key+'" title="'+n+'" aria-label="'+n+'">'+(key==='paint'&&j?'<span class="chip" style="background:hsl('+hues[j]+' 90% 54%)"></span>':n)+'</button>').join('')+'</div></div>';
 let controls=opts('Paint','paint',paints)+opts('Rims','rim',['Stock','Bronze','Chrome'])+opts('Wing','wing',['Stock','GT','Double'])+opts('Neon','glow',neon)+'<label class="modRow"><small>Plate</small><input aria-label="Number plate" maxlength="7" placeholder="Factory" id="plate" value="'+cfg.plate+'"></label>';
 if(section==='parts'){
   controls=cfg.parts.map((lv,k)=>{
    const cost=costs[k][lv];
    return '<div class="upgrade"><div><h3>'+upgrades[k]+' · '+lv+'/2</h3><p>'+['+38 HP per stage','+52 HP per stage','Faster launches'][k]+'</p></div><button '+(!cost||progress.cash<cost||!unlocked(i)?'disabled':'')+' class="secondary" data-action="buy" data-id="'+k+'">'+(cost?money(cost):'Max')+'</button></div>'
   }).join('')+'<p>Upgrades apply to this car. Win races or complete a daily challenge to earn credits.</p>'
 }
 show('Garage <span class="funds">'+money(progress.cash)+'</span>',
 '<div class="tabs fleet">'+[0,1,3,2].map(j=>'<button data-action="model" class="'+(i===j?'lit':'')+'" data-id="'+j+'">'+vehicles[j].name+(unlocked(j)?'':' <small>Win '+lockAt[j]+'</small>')+'</button>').join('')+'</div>'+
 '<div class="shop"><div><div class="inspect"><canvas id="inspect" width="1180" height="518"></canvas><button data-action="zoom">Zoom</button></div>'+
 '<h3>'+c.name+' &nbsp; <span class="lime">'+c.hp+' HP</span></h3><p>'+c.engine+' · '+c.drive+' · '+c.gears.length+' speed · '+c.limit+' RPM</p>'+
 '<p class="msg">'+(unlocked(i)?(i===car?'Current ride':'Ready to drive'):'Win career event '+lockAt[i]+' to unlock. Available in practice.')+'</p></div>'+
 '<div><div class="tabs"><button data-action="style" class="'+(section==='style'?'lit':'')+'">Customize</button><button data-action="parts" class="'+(section==='parts'?'lit':'')+'">Upgrade</button></div>'+controls+'</div></div>'+
 btns(secondary('close','Back'),available?primary('equip',i===car?'Done':'Drive this car'):primary('testDrive','Try in practice')),'garage');
 const plateInput=$('#plate');
 if(plateInput)plateInput.oninput=()=>{cfg.plate=plateInput.value=clean(plateInput.value).slice(0,7);renderBuild(i);refreshCover(i);if(lessMotion)inspect();save()};
 inspect()
}
function buy(k){
 const cfg=setupFor(previewCar),idx=cfg.parts[k],cost=costs[k][idx];
 if(!cost||progress.cash<cost||!unlocked(previewCar))return;
 progress.cash-=cost;cfg.parts[k]++;audioStart();play(1,.4);save();updateMenu();garage(previewCar,'parts')
}
