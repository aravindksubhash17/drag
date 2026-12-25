import {env} from 'cloudflare:workers'
import {replay} from '../../../lib/sim.mjs'

export const dynamic='force-dynamic'
const lifetime=30*60_000
type Run={rt:number,shifts:number[]}
type Driver={key:string,name:string,car:number,ready:boolean,seen:number,run:Run|null,ms:number|null,perfect:number,speed:number,again:boolean,left:boolean}
type Room={round:number,track:number,green:number,done:boolean,closed:boolean,drivers:Driver[]}
type Row={revision:number,expires:number,state:string}
const json=(data:object,status=200)=>Response.json({...data,now:Date.now()},{status,headers:{'Cache-Control':'no-store'}})
const fail=(error:string,status=400)=>json({error},status)
const uuid=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v)
const pick=(n:number)=>Number.isInteger(n)&&n>=0&&n<=3
const seat=(key:string,name:string,car:number):Driver=>({key,name,car,ready:false,seen:Date.now(),run:null,ms:null,perfect:0,speed:0,again:false,left:false})

function advance(room:Room,now:number){
 if(!room.green){
   for(const d of room.drivers)if(now-d.seen>16000)d.ready=false
   if(room.drivers[1]&&now-room.drivers[1].seen>60000)room.drivers.pop()
   if(room.drivers.length===2&&room.drivers.every(d=>d.ready))room.green=now+5350
 }else if(!room.done){
   if(room.drivers.every(d=>d.ms!==null)||now>room.green+22000||room.drivers.some(d=>d.left))room.done=true
 }else if(room.drivers.every(d=>d.again&&!d.left)){
   room.drivers=room.drivers.map(d=>({...seat(d.key,d.name,d.car),ready:true}))
   room.round++
   room.done=false
   room.green=now+5350
 }
}

function view(r:Room,me:number,revision:number,expires:number){
 return json({me,revision,expires,track:r.track,round:r.round,green:r.green,done:r.done,
  drivers:r.drivers.map(d=>({name:d.name,car:d.car,ready:d.ready,seen:d.seen,run:d.run,ms:d.ms,perfect:d.perfect,speed:d.speed,again:d.again,left:d.left}))})
}

// A change is written only if the room is still at the revision we read.
// Concurrent ready signals, joins and gear changes are retried against the new state.
export async function POST(req:Request){
 if(req.headers.get('content-type')!=='application/json'||Number(req.headers.get('content-length'))>1800)return fail('Invalid request')
 const body=await req.text()
 if(body.length>1800)return fail('Invalid request')
 let data
 try{data=JSON.parse(body)}catch{return fail('Invalid request')}
 if(!data||!uuid(data.id)||!uuid(data.key)||data.key===data.id)return fail('Invalid invite')
 const {id,key,op,track,name,car,round}=data
 if(!['create','peek','join','sync','ready','input','again','leave'].includes(op))return fail('Invalid action')
 if((op==='create'||op==='join')&&(!pick(car)||typeof name!=='string'||!/^[A-Z0-9_-]{1,12}$/.test(name)))return fail('Choose a driver name and car')
 const db=env.DB!
 if(op==='create'){
   if(!pick(track))return fail('Choose a track')
   const room:Room={round:1,track,green:0,done:false,closed:false,drivers:[seat(key,name,car)]}
   const expires=Date.now()+lifetime
   const [insert]=await db.batch([
    db.prepare('INSERT OR IGNORE INTO duels (id,revision,expires,state) VALUES (?,1,?,?)').bind(id,expires,JSON.stringify(room)),
    db.prepare('DELETE FROM duels WHERE id IN (SELECT id FROM duels WHERE expires<? LIMIT 100)').bind(Date.now())
   ])
   if(insert.meta.changes)return view(room,0,1,expires)
 }
 for(let attempt=0;attempt<6;attempt++){
   const row=await db.prepare('SELECT revision,expires,state FROM duels WHERE id=?').bind(id).first<Row>()
   const now=Date.now()
   if(!row||row.expires<=now)return fail('This invite has expired. Ask for a fresh link.',410)
   const room:Room=JSON.parse(row.state)
   if(room.closed)return fail('This room has closed.',410)
   advance(room,now)
   let me=room.drivers.findIndex(p=>p.key===key)
   if(me<0){
     if(room.drivers.length===2)return fail('Both lanes are taken. Ask for a new invite.',409)
     if(op==='peek')return json({invite:true,track:room.track,host:room.drivers[0].name,car:room.drivers[0].car,expires:row.expires})
     if(op!=='join')return fail('Your seat expired. Open the invite again.',410)
     room.drivers.push(seat(key,name,car));me=1
   }
   const player=room.drivers[me]
   if(player.left)return fail('You left this race.',410)
   if(now-player.seen>3800||['ready','again','input'].includes(op))player.seen=now
   if(op==='leave'){
     if(!room.green){
       if(me===0)room.closed=true
       else{room.drivers.pop();room.drivers[0].ready=false}
     }else{player.left=true;room.done=true}
   }
   if(round===room.round){
     if(op==='ready'&&!room.green&&room.drivers.length===2)player.ready=data.value===true
     if(op==='again'&&room.done&&!room.drivers.some(d=>d.left))player.again=true
     if(op==='input'&&room.green&&!room.done&&player.ms===null){
       const {rt,shifts,finish}=data
       if(!Array.isArray(shifts)||shifts.length>6)return fail('Invalid input')
       const prior=player.run
       // Delayed packets may never replace an already accepted prefix of the run.
       if(!prior||(prior.rt===rt&&shifts.length>=prior.shifts.length&&prior.shifts.every((x,i)=>shifts[i]===x))){
         const elapsed=now-room.green
         if(Math.max(rt,...shifts)*1000/240>elapsed+480)return fail('Timing out of sync',425)
         let result
         try{result=replay({car:player.car,track:room.track,parts:[0,0,0],rt,shifts})}
         catch{return fail('Invalid run')}
         player.run={rt,shifts}
         if(finish===true&&result.time*1000<=elapsed+480){
           player.ms=Math.round(result.time*1000)
           player.speed=Math.round(result.speed)
           player.perfect=result.perfect
         }
       }
     }
   }
   advance(room,now)
   const next=JSON.stringify(room)
   if(next===row.state)return view(room,me,row.revision,row.expires)
   const expires=room.green&&row.expires<now+60000?now+lifetime:row.expires
   const updated=await db.prepare('UPDATE duels SET state=?,revision=revision+1,expires=? WHERE id=? AND revision=?').bind(next,expires,id,row.revision).run()
   if(updated.meta.changes)return view(room,me,row.revision+1,expires)
 }
 return fail('Sync interrupted. Retrying…',503)
}
