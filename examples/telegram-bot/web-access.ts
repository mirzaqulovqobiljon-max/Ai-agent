// @ts-nocheck
// Owner device credentials are random, hashed, short-lived for pairing and revocable.
function serverKey(){try{const k=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;if(typeof k==="string"&&k.startsWith("sb_secret_"))return k;}catch{}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";}
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const valid=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
Deno.serve(async req=>{
 const origin=req.headers.get("origin");
 let site;try{site=new URL(Deno.env.get("USTOZ_SITE_URL")||"");if(site.protocol!=="https:")throw Error();}catch{return new Response("Not configured",{status:503});}
 if(origin!==site.origin)return new Response("Forbidden",{status:403});
 const headers={"Access-Control-Allow-Origin":site.origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type,x-ustoz-device","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
 const reply=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 const owner=Deno.env.get("TELEGRAM_OWNER_ID")||"",url=Deno.env.get("SUPABASE_URL")||"",key=serverKey();
 if(!/^\d+$/.test(owner)||!url||!key)return reply({error:"configuration"},503);
 async function db(table,q="",method="GET",body){
  const r=await fetch(url+"/rest/v1/"+table+q,{method,headers:{apikey:key,...(key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+key}),"Content-Type":"application/json",Prefer:"return=representation"},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error("db");return r.status===204?[]:await r.json();
 }
 try{
  const length=Number(req.headers.get("content-length")||0);if(length>4096)return reply({error:"size"},413);
  const raw=await req.text();if(raw.length>4096)return reply({error:"size"},413);
  const b=JSON.parse(raw),action=b.action,now=new Date().toISOString();
  const scope="&owner_id=eq."+owner+"&revoked=eq.false";
  if(action==="pair"){
   if(!valid(b.code))return reply({error:"invalid_code"},401);
   const token=random(),session_expires=new Date(Date.now()+30*86400000).toISOString();
   const rows=await db("ustoz_web_devices","?code_hash=eq."+await hash(b.code)+scope+"&session_hash=is.null&code_expires=gt."+encodeURIComponent(now),"PATCH",{session_hash:await hash(token),session_expires});
   return rows.length===1?reply({token,expires:session_expires}):reply({error:"invalid_or_used_code"},401);
  }
  const token=req.headers.get("x-ustoz-device");
  if(!valid(token))return reply({error:"device_required"},401);
  const filter="?session_hash=eq."+await hash(token)+scope+"&session_expires=gt."+encodeURIComponent(now);
  const devices=await db("ustoz_web_devices",filter+"&select=owner_id&limit=1");
  if(devices.length!==1)return reply({error:"device_expired"},401);
  if(action==="logout"){await db("ustoz_web_devices",filter,"PATCH",{revoked:true});return reply({ok:true});}
  if(action==="tasks"){const rows=await db("ustoz_bot_items","?owner_id=eq."+owner+"&select=id,kind,body,status,plan_date,created_at,task_state,task_error,task_result&order=id.desc&limit=100");const linked=rows.filter(x=>x.task_state==="running"&&x.task_result?.kind==="lesson_ref");for(const x of linked){const r=x.task_result;if(!Number.isSafeInteger(r.lesson_id))continue;const jobs=await db("ustoz_lesson_jobs","?owner_id=eq."+owner+"&lesson_id=eq."+r.lesson_id+"&select=status,generation_state,generation_error&limit=1");const j=jobs[0];if(j){x.task_state=j.status==="queued"&&!j.generation_state?"queued":j.status==="error"?"error":"running";x.task_error=j.generation_error;}}return reply({data:rows.map(({task_result,...x})=>x)});}
  if(action==="submitTask"){
   const body=typeof b.body==="string"?b.body.trim().replace(/^\/task\s+/i,""):"";
   if(!body||body.length>1000||!Number.isSafeInteger(b.requestId)||b.requestId>=0)return reply({error:"task"},400);
   const existing=await db("ustoz_bot_items","?owner_id=eq."+owner+"&source_update_id=eq."+b.requestId+"&select=id&limit=1");
   if(existing.length)return reply({ok:true,id:existing[0].id});
   const rows=await db("ustoz_bot_items","","POST",{owner_id:Number(owner),source_update_id:b.requestId,kind:"task",body,task_state:"queued",task_updated_at:now});
   return reply({ok:true,id:rows[0].id});
  }
  if(action==="retryTask"||action==="taskResult"){
   if(!Number.isSafeInteger(b.id)||b.id<=0)return reply({error:"id"},400);
   const q="?owner_id=eq."+owner+"&id=eq."+b.id+"&kind=eq.task";
   if(action==="retryTask"){const rows=await db("ustoz_bot_items",q+"&status=eq.pending&or=(task_state.is.null,task_state.eq.error)","PATCH",{task_state:"queued",task_attempts:0,task_error:null,task_updated_at:now});return reply({ok:rows.length===1});}
   const rows=await db("ustoz_bot_items",q+"&task_state=eq.ready&select=task_result&limit=1");
   if(!rows.length)return reply({error:"not_ready"},404);const r=rows[0].task_result;if(r?.kind==="lesson_ref"){const j=await db("ustoz_lesson_jobs","?owner_id=eq."+owner+"&lesson_date=eq."+r.lesson_date+"&lesson_id=eq."+r.lesson_id+"&status=eq.ready&select=input,materials&limit=1");return j.length?reply({data:{kind:"lesson",...j[0]}}):reply({error:"not_ready"},404);}return reply({data:r});
  }
  if(action==="prepareLesson"){
   if(typeof b.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isSafeInteger(b.id)||b.id<=0)return reply({error:"lesson"},400);
   const result=await db("rpc/ustoz_web_prepare_lesson","","POST",{p_owner:Number(owner),p_date:b.date,p_lesson:b.id});return reply({data:result});
  }
  if(action==="lessons"){
   if(typeof b.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(b.date))return reply({error:"date"},400);
   const lessons=await db("ustoz_lessons","?owner_id=eq."+owner+"&lesson_date=eq."+b.date+"&select=id,period,class_name,subject,topic&order=period.asc&limit=12");
   const jobs=await db("ustoz_lesson_jobs","?owner_id=eq."+owner+"&lesson_date=eq."+b.date+"&select=lesson_id,input,status,materials,generation_error,generation_state&order=lesson_id&limit=12");
   const days=await db("ustoz_lesson_days","?owner_id=eq."+owner+"&lesson_date=eq."+b.date+"&confirmed=eq.true&select=confirmed");
   const rows=days.length?lessons.map(l=>{const j=jobs.find(x=>x.lesson_id===l.id);return j?{...j,status:j.status==="queued"&&j.generation_state?"running":j.status,generation_state:undefined}:{lesson_id:l.id,input:l,status:"new",materials:null};}):[];
   return reply({data:rows.map(x=>({...x,input:{period:x.input.period,class_name:x.input.class_name,subject:x.input.subject,topic:x.input.topic}}))});
  }
  return reply({error:"action"},400);
 }catch{return reply({error:"request_failed"},500);}
});