const distance=402.336, step=1/240, countdown=2.7;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const vehicles=[
 {name:'Kaze GT',hp:420,drive:'AWD',engine:'Twin-turbo I6',weight:1510,grip:10.55,limit:8200,zone:[.775,.925],gears:[70,111,154,199,245,302],pitch:1},
 {name:'Rei RZ',hp:560,drive:'RWD',engine:'3.0 L turbo I6',weight:1530,grip:9.26,limit:7600,zone:[.8,.925],gears:[79,124,172,218,272,328],pitch:.9},
 {name:'Veloce X',hp:595,drive:'RWD',engine:'5.2 L V10',weight:1480,grip:9.7,limit:9000,zone:[.85,.925],gears:[66,103,140,177,216,259,319],pitch:1.23},
 {name:'Cinder V8',hp:565,drive:'RWD',engine:'6.2 L V8',pitch:.91,weight:1640,grip:9.95,limit:7600,zone:[.8,.925],gears:[77,116,160,202,253,301]}
];
const levels=['Rookie','Street','Pro'];
const tracks=['Tokyo Bay','Dubai Express','Alpine Pass','Neon Rain'];
const boosts=[1,1.025,.976,.95];
function tune(type,parts=[0,0,0]){
 const c=vehicles[type], [motor,turbo,tires]=parts;
 return {...c,hp:c.hp+motor*38+turbo*52,grip:c.grip+tires*.55,zone:[c.zone[0],c.zone[1]]}
}
function vehicle(type,parts){
  return {car:tune(type,parts),gear:0,v:0,x:0,cut:0,boost:0,stalled:0,lever:0,last:0,perfect:0,shifts:[],finish:0};
}
function rev(s){return s.gear?clamp(s.v*3.6/s.car.gears[s.gear-1],.12,1):.12}
function launch(s,t){s.gear=1;s.rt=t;s.last=t;s.boost=.28}
function upshift(s,t,forced=false){
 const g=s.gear,c=s.car,r=rev(s);
 if(!g||g>=c.gears.length||s.cut>0||t-s.last<.38||r<.48)return '';
 let label,cut;
 if(forced){label='Missed';cut=.49}
 else if(r<c.zone[0]){label='Early';cut=.29+Math.min(.35,1.7*(c.zone[0]-r))}
 else if(r>c.zone[1]){label='Late';cut=.28}
 else{label='Perfect';cut=.095;s.perfect++}
 s.shifts.push({label,rpm:Math.round(c.limit*r),gear:g,time:t});
 s.gear++;s.last=t;s.cut=cut;s.boost=label==='Perfect'?.47:0;s.lever=cut;s.stalled=0;
 return label
}
function move(s,t,scale=1){
 if(!s.gear)return '';
 let label='',r=rev(s),c=s.car;
 if(s.cut>0){s.cut-=step;s.v=Math.max(0,s.v-.3*step)}
 else if(r>=.99999){
    s.stalled+=step;
    if(s.stalled>.36)label=upshift(s,t,true)
 }else{
   const power=c.hp*745.7*.87/c.weight;
   const powerBand=1-1.8*Math.pow(r-.84,2);
   const bog=s.gear>1?clamp((r-.2)*2.65,.42,1):1;
   const pull=Math.min(c.grip,power*powerBand/Math.max(1,s.v))*bog;
   const drag=.14+.00028*s.v*s.v;
   s.v=Math.min(c.gears[s.gear-1]/3.6,s.v+step*(scale*pull*(s.boost>0?1.09:1)-drag));
   s.boost=Math.max(0,s.boost-step)
 }
 s.x+=s.v*step;
 if(!s.finish && s.x>=distance)s.finish=t-(s.x-distance)/s.v;
 return label
}
function runRival(s,t,l,course=0,factor=1){
 if(!s.gear&&t>=[.7,.42,.21][l])launch(s,t);
 if(rev(s)>=[.745,.94,.882][l])upshift(s,t);
 move(s,t,[.90,1.01,.994][l]*boosts[course]*factor)
}
function rivalTime(l,course=0,factor=1){
 const s=vehicle(3);
 for(let i=1;i<=7200&&!s.finish;i++)runRival(s,i*step,l,course,factor);
 return s.finish;
}
const targets=levels.map((_,l)=>rivalTime(l));
function replay(input,collect=false){
 const {car,track,parts,rt,shifts}=input;
 if(!Number.isInteger(car)||!vehicles[car]||!Number.isInteger(track)||!tracks[track]||
 !Array.isArray(parts)||parts.length!==3||parts.some(x=>!Number.isInteger(x)||x<0||x>2)||
 !Array.isArray(shifts)||shifts.length>6||shifts.some(x=>!Number.isInteger(x)||x<0||x>6000)||
 !Number.isInteger(rt)||rt<0||rt>576)throw Error('Invalid input');
 const sim=vehicle(car,parts),path=[];
 let n=0;
 for(let i=0;i<=6300&&!sim.finish;i++){
   if(i===rt)launch(sim,i*step);
   if(i>rt)move(sim,i*step,boosts[track]);
   if(shifts[n]===i){if(!upshift(sim,i*step))throw Error('Bad shift');n++}
   if(collect&&i%12===0)path.push(sim.x)
 }
 if(!sim.finish||n!==shifts.length)throw Error('Incomplete run');
 return {time:sim.finish,speed:sim.v*3.6,path,perfect:sim.perfect}
}


export {replay};
