require('node:fs').mkdirSync('test-output',{recursive:true});
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8834/';
const live=base.startsWith('https');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 const b2=await chromium.launch({channel:'chrome',headless:true});
 let errors=[],failures=[];
 try{
  const mk=async(br,w,h)=>{
   const page=await br.newPage({hasTouch:true,viewport:{width:w,height:h}});
   page.setDefaultTimeout(live?26000:11000);
   await page.addInitScript(()=>{if(navigator.clipboard)navigator.clipboard.writeText=async txt=>{window.testInvite=txt}});
   page.on('pageerror',e=>{errors.push(e);console.log('PAGE',e.stack.slice(0,400))});
   page.on('response',async r=>{if(r.url().includes('/api/duel')&&r.status()>=400&&r.status()!==409){failures.push(r.status()); console.log('SERVICE',r.status(),(await r.text()).slice(0,150))}});
   return page
  }
  const a=await mk(b,980,556),c=await mk(b2,390,844);
  const tap=(p,action,n='')=>p.locator('[data-action="'+action+'"]'+(n===''?'':'[data-id="'+n+'"]')+':visible').first().tap();
  const shot=async(p,n)=>{await p.waitForTimeout(250);await p.screenshot({path:'test-output/'+(live?'prod-':'')+n+'.jpg',quality:84})}
  const wait=async(p,fn,timeout=live?22000:10000)=>p.waitForFunction(fn,null,{timeout});
  await a.goto(base,{timeout:45000});await shot(a,'landing');
  await tap(a,'friends');await a.fill('#mpName','SKY');await tap(a,'mpTrack',1);await shot(a,'create');
  await tap(a,'mpCreate');await a.waitForSelector('#inviteURL');
  await tap(a,'mpCopy');
  const invite=await a.evaluate(()=>window.testInvite);assert.equal(invite,await a.inputValue('#inviteURL'));console.log('Room created and copy button passed',invite.startsWith(base),invite.endsWith(await a.evaluate(()=>duel.id)));
  await shot(a,'invite');
  await c.goto(invite,{timeout:45000});await c.waitForSelector('#mpName');
  await c.fill('#mpName','SUN');await tap(c,'mpCar',2);await shot(c,'join');await tap(c,'mpCreate');
  await a.waitForSelector('[data-action=mpReady]');await c.waitForSelector('[data-action=mpReady]');await shot(c,'ready');
  if(!live){
    const third=await mk(b,900,800);await third.goto(invite);await wait(third,()=>document.querySelector('#panel').textContent.includes('Both lanes'));
    await third.close();console.log('Third seat rejected');
    await c.reload();await c.waitForSelector('[data-action=mpReady]');console.log('Rejoined after reload');
  }
  await Promise.all([tap(a,'mpReady'),tap(c,'mpReady')]);
  await Promise.all([a,c].map(p=>wait(p,()=>mode==='racing')));
  console.log('Green delta, ms',await Promise.all([a,c].map(p=>p.evaluate(()=>[duel.snap.green,Math.round(duel.green-performance.now()),Math.round(duel.bestRTT)]))));
  await shot(c,'battle');
  const play=async(p,quick)=>{
   await wait(p,()=>t>=.122,15000);
   if(quick)await p.keyboard.press('Space');
   else{await p.waitForTimeout(620);await p.touchscreen.tap(150,774)}
   for(let j=0;j<6;j++){
    await wait(p,()=>mode!=='racing'||(rev(s)>.85&&s.cut<=0&&t-s.last>.4),7500);
    if(await p.evaluate(()=>mode!=='racing'))break;
    if(quick)await p.keyboard.press('Space');
    else {await p.waitForTimeout(55);await p.touchscreen.tap(150,774)}
    console.log('Driver',quick,await p.evaluate(()=>[t,s.rt,s.shifts.at(-1)?.label,s.gear]));
   }
  };
  await Promise.all([play(a,true),play(c,false),(async()=>{
   await wait(a,()=>t>6.8,18000);
   const data=await Promise.all([a,c].map(p=>p.evaluate(()=>[s.x,o.x,peer().name,peer().run?.shifts.length,localDriver().run?.shifts.length])));
   console.log('Cross-browser state',data);
   assert(data.every(row=>row[1]>0&&row[3]!==undefined));
   await shot(a,'live')
  })()]);
  const check=async()=>{for(let i=0;i<22;i++){let states=await Promise.all([a,c].map(p=>p.evaluate(()=>[mode,t,duel?.snap?.done,duel?.loading,duel?.timer,duel?.snap?.revision,document.querySelector('#dialogTitle')?.textContent])));if(i===21)console.log(states);if(states.every(e=>e[0]==='duelResult'))break;await a.waitForTimeout(1000)}
  const results=await Promise.all([a,c].map(p=>p.evaluate(()=>[duel.snap.round,localDriver().ms,peer().ms,document.querySelector('#dialogTitle').textContent])));
  console.log('Finish',results);
  assert(results[0][1]&&results[0][2]);assert.equal(results[0][1],results[1][2]);assert.equal(results[0][2],results[1][1])};
  await check();await shot(a,'won');await shot(c,'lost');
  if(!live){
    await tap(a,'mpAgain');await wait(c,()=>peer().again);await tap(c,'mpAgain');
    await Promise.all([a,c].map(p=>wait(p,()=>mode==='racing'&&duel.played===2)));
    await wait(a,()=>t>.2);await a.keyboard.press('Space');await c.touchscreen.tap(170,766);
    await wait(c,()=>t>2.1&&localDriver().run);await c.reload();await wait(c,()=>mode==='racing');console.log('Reconnected in active race',await c.evaluate(()=>[t,s.rt]));
    await check()
  }
  await tap(c,'mpLeave');await wait(a,()=>peer()?.left===true);
  await tap(a,'mpLeave');await shot(c,'phone');
  assert.equal(await a.evaluate(()=>[mode,eventType,car,track,runs].join('-')),'home-career-0-0-0');
  console.log('Failures:',errors.length,failures);assert.equal(errors.length+failures.length,0);
  console.log('PASS')
 }finally{await Promise.all([b.close(),b2.close()])}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
