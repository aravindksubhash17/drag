import { env } from "cloudflare:workers";
import { replay } from "../../../lib/sim.mjs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const valid=(x:number)=>Number.isInteger(x)&&x>=0&&x<=3;
function driver(r:Request){
 return r.headers.get("cookie")?.match(/(?:^|; *)msdriver=([a-f0-9-]{36})(?:;|$)/)?.[1]||crypto.randomUUID()
}
export async function GET(r:Request){
 const track=Number(new URL(r.url).searchParams.get("track"));
 if(!valid(track))return new Response(null,{status:400});
 const {results}=await env.DB!.prepare("SELECT alias,car,ms,speed,driver=? as mine FROM scores WHERE track=? ORDER BY ms,stamp LIMIT 50").bind(driver(r),track).all();
 return Response.json(results,{headers})
}
export async function POST(r:Request){
 if(r.headers.get("content-type")!=="application/json"||Number(r.headers.get("content-length"))>1024)return new Response(null,{status:400});
 const data=await r.json().catch(()=>null) as any;
 if(!data||typeof data.alias!=="string"||!/^[A-Z0-9_-]{2,12}$/.test(data.alias)||!valid(data.track)||!valid(data.car))return new Response(null,{status:400});
 let score;
 try{score=replay(data)}catch{return new Response(null,{status:400})}
 const id=driver(r);
 const result=await env.DB!.prepare("INSERT INTO scores (driver,track,alias,car,ms,speed,stamp) VALUES (?,?,?,?,?,?,?) ON CONFLICT(driver,track) DO UPDATE SET alias=excluded.alias,car=excluded.car,ms=excluded.ms,speed=excluded.speed,stamp=excluded.stamp WHERE excluded.ms<scores.ms")
 .bind(id,data.track,data.alias,data.car,Math.round(score.time*1000),Math.round(score.speed),Date.now()).run();
 return Response.json({improved:!!result.meta.changes},{headers:{...headers,"Set-Cookie":"msdriver="+id+"; Path=/api; Max-Age=31536000; HttpOnly; SameSite=Lax"+(r.url.startsWith("https")?"; Secure":"")}})
}
