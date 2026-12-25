const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const canvas=$('#world'),ctx=canvas.getContext('2d',{alpha:false});
const sprites=$('#sprites'),sky=$('#sky');
const cuts=[[37,18,714,486],[776,31,731,471],[14,543,745,458],[778,522,741,480]];
const lamps=[[[.2,.43],[.31,.43],[.76,.43],[.86,.43]],[[.205,.462],[.29,.462],[.715,.462],[.798,.462]],[[.17,.412],[.84,.412]],[[.195,.43],[.79,.43]]];
const outlets=[[.28,.875],[.76,.894],[.505,.82],[.205,.89]];
let lessMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=1,H=1,pr=1,roadShade,texture;
function resize(){
 pr=progress.quality==='eco'?Math.min(1,1080/innerWidth):Math.min(window.devicePixelRatio||1,2,2400/innerWidth);
 W=innerWidth;H=innerHeight;
 canvas.width=W*pr;canvas.height=H*pr;
 ctx.setTransform(pr,0,0,pr,0,0);
 roadShade=ctx.createLinearGradient(0,H*.38,0,H);
 ['#94677c','#37446b','#202c4a','#202844','#141d32','#101727','#0d1220'].forEach((c,i)=>roadShade.addColorStop([0,.045,.1,.22,.48,.7,1][i],c));
 texture=document.createElement('canvas');texture.width=900;texture.height=512;
 const cache=texture.getContext('2d');
 let seed=99;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let j=0;j<46000;j++){
   cache.fillStyle=rand()<.6?'#00061c44':'#bdd2ff26';cache.fillRect(900*rand(),512*rand(),1+rand()*2,rand()*1.7+.3);
 }
}
function poly(color,...points){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fill();
}
function line(color,w,x,y,x1,y1){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke()
}
function box(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function glow(x,y,rx,ry,color,amount=1){
 if(rx<=0||ry<=0||x+rx<0||x-rx>W||y+ry<0||y-ry>H)return;
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color+'00');
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=amount;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function drawCar(type,state,x,y,sz,t,tag,player=false){
 const w=sz*2.06,h=w*cuts[type][3]/cuts[type][2],throttle=state.gear&&state.cut<=0;
 const bounce=lessMotion?0:Math.sin(t*63)*clamp(state.v/35)*sz*.004;
 const drop=lessMotion?0:clamp(state.boost/.48)*.022*h;
 const left=x-w/2,top=y-h+drop+bounce;
 glow(x,y+.13*sz,w*.72,sz*.63,player?(neonColors[setupFor(type).glow]||'#277cff'):'#fc2444',player&&setupFor(type).glow?.84:.35);
 for(let i of [-1,1]){
    const p=x+i*w*.32;
    glow(p,y+sz*.25,sz*.3,sz*1.18,'#ff102a',.45);
    glow(p,y+.16*sz,sz*.62,sz*.26,'#ff2535',.3)
 }
 ctx.fillStyle='#040615d1';ctx.beginPath();ctx.ellipse(x,y-.035*sz,sz*1.1,sz*.15,0,0,Math.PI*2);ctx.fill();
 if(player&&skins[type])ctx.drawImage(skins[type].rear,left,top,w,y-top);
 else if(sprites.naturalWidth)ctx.drawImage(sprites,...cuts[type],left,top,w,y-top);
 if(player&&setupFor(type).glow)glow(x,y,sz*1.45,sz*.15,neonColors[setupFor(type).glow],.7);
 if(!lessMotion&&progress.quality==='high'&&state.gear&&t-state.rt<1.18){
   let age=t-state.rt;
   for(let j=0;j<16;j++){
     const u=(j*.132+age*.75)%1;
     const qx=x+(j%2?-1:1)*sz*(.84+.96*u),qy=y+sz*(.28*u-.13*Math.sin(j));
     glow(qx,qy,sz*(.13+.41*u),sz*(.08+.39*u),'#bccfea',.17*(1-age/1.18))
   }
 }
 for(const pair of lamps[type]){
    const a=left+pair[0]*w,b=top+pair[1]*h;
    glow(a,b,w*.14,h*.19,'#ff1c23',throttle?.24:.46);
    glow(a,b,w*.35,h*.018,'#ff1423',.26)
 }
 if(state.gear>1 && state.cut<=0 && state.boost>.24){
    const px=left+w*outlets[type][0],py=top+h*outlets[type][1];
    let fire=sz*(.36+.19*Math.sin(t*115));
    glow(px,py,sz*.4,fire*1.22,'#ff6635',.88);
    poly('#ff6b36',px-sz*.075,py,px+sz*.08,py,px+.035*sz,py+fire);
    poly('#fffcd4',px-sz*.045,py,px+sz*.05,py,px+.02*sz,py+.72*fire);
    glow(px,py,.09*sz,.16*sz,'#47baff')
 }
 if(tag){
    ctx.save();let fs=clamp(sz*.086,10,18);
    ctx.font='900 italic '+fs+'px Arial';ctx.textAlign='center';
    const cy=top-2.22*fs,tw=ctx.measureText(tag).width+2*fs;
    ctx.translate(x,cy);ctx.transform(1,0,-.16,1,0,0);
    box(!player?'#fe3851':'#c1ff26',-tw/2,-fs,tw,fs*1.7);
    ctx.fillStyle=!player?'#fff':'#08101c';ctx.fillText(tag,0,fs*.22);
    ctx.restore();poly(!player?'#fe3851':'#c1ff26',x-fs*.48,cy+fs,x+fs*.48,cy+fs,x,cy+fs*1.5)
 }
}
function scene(s,o,t,type){
 const sky=track?$('#sky'+track):$('#sky');
 const kick=lessMotion?0:s.gear===1?clamp(1-(t-s.rt)*2):s.gear>1?clamp(1-(t-s.last)*4.5):0;
 canvas.style.transform=kick?'scale(1.014) translate('+2*kick*Math.sin(t*120)+'px,'+kick*3*Math.sin(t*92)+'px)':'';
 if(!duel&&eventType==='practice'){o.x=s.x}

 const portrait=W<=H,vel=clamp(s.v/66),zoom=lessMotion?0:vel;
 const view=portrait?.328:.403;
 const center=W*.5,horizon=H*view;
 const scale=Math.min(W*(portrait?.151:.12),H*.199)*(1-zoom*.065);
 const carY=portrait?.575:.731;
 const eye=(H*carY-horizon)/scale;
 const focal=scale*6.3;
 const delta=o.x-s.x;
 const front=delta<0?2.5*(1-Math.exp(delta/10)):0;
 const gap=delta<0?-front-(portrait?.46:.91)*(1-Math.exp(delta/6)):delta*.84;
 const cam=s.x-front;
 const scaleAt=z=>focal/Math.max(z+6.3,.28);
 const Z=z=>scaleAt(z-cam);
 const yAt=k=>horizon+eye*k;
 const sw=Math.max(W,H*(portrait?1.44:1.28))*(1+zoom*.026);
 const sh=Math.max(horizon*1.08,sw*.4);
 if(sky.naturalWidth)ctx.drawImage(sky,center-sw/2,horizon-sh*.91,sw,sh);
 else box('#344571',0,0,W,H);
 box(roadShade,0,horizon,W,H-horizon);
 // Reflect the skyline on the damp road.
 if(sky.naturalWidth){
  ctx.save();ctx.globalAlpha=.16;ctx.translate(center,horizon);ctx.scale(1,-1);ctx.drawImage(sky,-sw/2,-H*.71,sw,H*.71);ctx.restore()
 }
 glow(center,horizon,W*.22,H*.22,'#ff8861',.38);
 const far=cam+190;
 const strip=(a,b,x0,x1,col)=>{
   const u=Z(a),v=Z(b);
   poly(col,center+x0*u,yAt(u),center+x1*u,yAt(u),center+x1*v,yAt(v),center+x0*v,yAt(v))
 };
 for(const side of [-1,1]){
    for(const x of [1.04,2.14]){
      strip(cam-4.52,far,side*x,side*(x+.32),'#07122e50')
    }
    strip(cam-4.52,far,side*3.32,side*3.39,'#d2dfff');
    strip(cam-4.52,far,side*3.46,side*3.5,'#7695c8');
    strip(cam-4.52,far,side*3.52,side*5.2,'#0c1326');
    strip(cam-4.52,far,side*4.3,side*4.39,'#ffc276');
    for(let i=0;i<33;i++){
      let x=side*(3.51+.018*i);
      strip(cam-4.52,far,x,x+.02*side,'rgba(68,155,255,'+(.31-i*.009)+')')
    }
 }
 for(let j=Math.floor((cam-7)/7);j*7<far;j++){
    let a=j*7;
    if(a-cam> -6)strip(a,a+3.25,-.046,.046,'#d0ddfacc');
    if(a-cam> -6)strip(a,a+.05,-3.4,3.4,'#070e255e')
 }
 for(let j=Math.floor((cam-4)/12);j*12<cam+72;j++){
    const a=Z(j*12),b=Z(j*12+12);
    ctx.globalAlpha=track===3?.8:.56;
    ctx.drawImage(texture,0,yAt(b),W,yAt(a)-yAt(b));ctx.globalAlpha=1
 }
 // Guard rails, illuminated panels and light poles.
 for(const side of [-1,1]){
   const wall=(a,b,h1,h2,color,margin=3.97)=>{
     const u=Z(a),v=Z(b),x=center+side*margin*u,q=center+side*margin*v;
     poly(color,x,yAt(u)-u*h1,x,yAt(u)-u*h2,q,yAt(v)-v*h2,q,yAt(v)-v*h1)
   };
   const start=cam-4;
   wall(start,far,0,1.02,'#101930');wall(start,far,.12,.19,'#77b1fc');
   wall(start,far,.29,.86,'#233259');wall(start,far,.88,.91,'#3b5a88');
   wall(start,far,.98,1.05,'#90b9ee');wall(start,far,1.12,1.18,'#17264e');
   wall(start,far,1.35,1.4,'#1a2b51');
   for(let j=Math.ceil(far/4);j>=Math.floor(start/4);j--){
     const z=j*4;if(z-cam< -5)continue;
     const k=Z(z),x=center+side*3.97*k,y=yAt(k);
     wall(z,z+.13,.22,1.43,'#090f24');
     wall(z+.33,z+2.75,.46,.56,j%4===0?'#ff8650':'#63d8ff');
     if(j%2===0){
       wall(z+.22,z+3.75,.035,.12,'#13376c');
       glow(x,y-.51*k,.85*k,.5*k,j%4===0?'#ff5812':'#0d71ff',.58)
     }
     if(j%4===0 && k>.018*H){
        const high=y-4.05*k,to=x-side*.9*k;
        line('#070e25',k*.075,x,y-k,x,high);line('#5587b5',k*.012,x-side*k*.032,y-k,x-side*k*.032,high);
        line('#0f1630',.082*k,x,high,to,high-.22*k);
        line('#fff1ce',.06*k,to,high-.2*k,to+side*.55*k,high-.06*k);
        glow(to,high-.18*k,k*1.05,k*.52,'#ff945e',.65);
        glow(x-side*k*.8,y,k*.86,k*.63,'#fe703f',.21);
     }
     if(z>0&&z<402&&j%25===0){
        box('#0b1832',x-k*.54,y-2.45*k,k*1.08,k*.68);
        ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='900 italic '+.36*k+'px Arial';ctx.fillText(z,x,y-2*k)
     }
   }
 }
 for(const z of [distance,288,171,54]){
   if(z-cam< -4.8||z-cam>217)continue;
   const k=Z(z),y=yAt(k),h=y-3.55*k,span=4.12*k;
   for(const side of [-1,1]){
     const x=center+side*span;
     box('#060e23',x-k*.1,h,k*.23,k*2.55);
     box('#498bcd',x-k*.09,h,k*.04,k*2.55);
     box('#c7efff',x-.035*k,h+.34*k,k*.065,k*1.57);
     glow(x,h+k,k*.6,k*1.58,'#218cff',.55)
   }
   box('#080f25',center-span,h-k*.46,2*span,k*.9);
   box('#427fbb',center-span,h-k*.45,2*span,k*.045);
   box('#164983',center-span,h+.34*k,2*span,k*.1);
   const color=z===distance?'#c1ff26':['#87daff','#ffbd6e','#c0defb','#fa71dd'][track];
   for(const side of [-1,1]){
     box(color,center+side*2.83*k-1.1*k,h+.33*k,2.2*k,.055*k);
     glow(center+side*2.83*k,h+.38*k,k*1.5,k*.39,z===distance?'#c1ff26':'#0088ff',.7);
     if(z!==distance){
       for(let a=0;a<5;a++){
          let x=center+side*(2+a*.38)*k;
          poly('#80d5fc',x,h-k*.26,x-side*k*.19,h,x,h+k*.26,x+side*k*.17,h+k*.26,x-side*k*.02,h,x+side*k*.17,h-k*.26)
       }
     }
   }
   ctx.fillStyle=color;ctx.font='900 italic '+(z===distance?.57:.46)*k+'px Arial';ctx.textAlign='center';
   ctx.fillText(z===distance?'FINISH':tracks[track].toUpperCase(),center,h+.16*k);
 }
 for(const z of [0,distance]){
    if(z-cam< -5.6||z-cam>95)continue;
    if(z===0){strip(z,z+.14,-3.4,3.4,'#eeeffa');continue}
    for(let j=0;j<3;j++)for(let a=-9;a<9;a++)strip(z+j*.31,z+(j+1)*.31,a*.38,(a+1)*.38,(a+j)%2?'#f7faff':'#060a14');
 }
 const k=scaleAt(front),ko=scaleAt(front+gap);
 const you=()=>drawCar(type,s,center-1.54*k,yAt(k),k,t,t<.15?'YOU':'',true);
 const them=()=>{
 if(!duel&&eventType==='practice')return;
 ctx.save();
 if(ghostData)ctx.globalAlpha=.51;
 drawCar(duel?peer().car:ghostData?ghostData.car:type===3?0:3,o,center+1.54*ko,yAt(ko),ko,t,t<.15?(duel?peer().name:ghostData?'GHOST':'RIVAL'):'');
 ctx.restore()
 };
 if(delta>=0){them();you()}else{you();them()}
 if(track===3&&!lessMotion){
   for(let j=0;j<(progress.quality==='eco'?48:164);j++){
    const a=((j*.61803+t*.042)%1+1)%1*W,b=((j*.3729+t*1.28)%1+1)%1*H;
    line('#c4dbff50',1,a,b,a+3+vel*5,b-12-vel*10)
   }
 }
 if(zoom>.24&&progress.quality==='high'){
   for(let j=0;j<45;j++){
     const side=j%2===0?1:-1,f=(j*.372+t*(.82+zoom))%1;
     const x=side*(W*.4+W*.55*f),y=(j%13-3.5)*H*.067;
     line('rgba(191,226,255,'+zoom*.28+')',.65+f,center+x,horizon+y,center+x*(1+.15*zoom),horizon+y*(1+.15*zoom))
   }
 }
}
