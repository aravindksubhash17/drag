require('node:fs').mkdirSync('test-output',{recursive:true});
const {chromium}=require('playwright'),url=require('url').pathToFileURL(require('path').resolve('public/race.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>{console.log(String(e))});await p.goto(url);
 await p.waitForTimeout(300);
 console.log(await p.evaluate(()=>{
 progress.guided=true;muted=true;
 const stats=[];
 const simulate=()=>{
   start();cancelAnimationFrame(frame);
   for(let i=0;i<6500&&mode==='racing';i++){
      last=0;update(step*1000+.00001);
      if(mode==='results')break;
      if(!s.gear&&ticks===45)jump();
      if(rev(s)>.887&&s.cut<=0)upshift(s,t)
   }
   if(mode!=='results'||lastTicket&&Math.abs(replay(lastTicket).time-s.finish)>1e-6)throw Error('replay failure '+s.finish);
   stats.push([runType,car,track,summary.win,fmt(s.finish),fmt(targetTime),progress.stage,earned,progress.cash,unlockedName]);
   home()
 };
 for(let k=0;k<8;k++){
   if(k===2)choose(1);if(k===4)choose(3);if(k===6)choose(2);
   if(k>=1){
     for(let part of [2,1,0]){
       let n=setupFor(car).parts[part],price=costs[part][n];
       if(price&&progress.cash>=price){progress.cash-=price;setupFor(car).parts[part]++}
     }
   }
   simulate();
 }
 eventType='ghost';simulate();
 eventType='daily';simulate();simulate();
 eventType='practice';simulate();
 return stats
 }));
 await p.evaluate(()=>{eventType='quick';track=2;car=2;setupFor(2).plate="V10";setupFor(2).glow=1;renderBuild(2);updateMenu();start();cancelAnimationFrame(frame);for(let i=0;i<1310;i++){last=0;update(4.16668);if(!s.gear&&ticks===45)jump();if(rev(s)>.889&&s.cut<=0)flashShift(upshift(s,t))}draw()});
 await p.screenshot({path:'test-output/alpine.png'});
 await p.evaluate(()=>{home();garage(2);});
 await p.screenshot({path:'test-output/veloce.jpg'});
 }finally{await b.close()}
})()
