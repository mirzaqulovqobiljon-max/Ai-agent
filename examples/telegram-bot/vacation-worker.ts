
const START="2026-12-29",END="2027-01-11";
const PLAN="ustoz_vacation_quiz_plan",DEL="ustoz_vacation_quiz_delivery",QA="ustoz_quiz_assignments",QT="ustoz_quiz_attempts",QG="ustoz_quiz_groups";
const env=k=>Deno.env.get(k)||"";
function serverKey(){try{const k=JSON.parse(env("SUPABASE_SECRET_KEYS")||"{}").default;if(typeof k==="string"&&k.startsWith("sb_secret_"))return k;}catch{}return env("SUPABASE_SERVICE_ROLE_KEY");}
function config(){return {token:env("TELEGRAM_BOT_TOKEN"),owner:env("TELEGRAM_OWNER_ID"),url:env("SUPABASE_URL"),key:serverKey()};}
const now=()=>new Date().toISOString(),esc=encodeURIComponent;
function local(instant=new Date()){const d=new Date(instant.getTime()+5*3600000);return {date:d.toISOString().slice(0,10),hour:d.getUTCHours(),minute:d.getUTCMinutes()};}
function label(code){return code.slice(0,-1)+"-"+code.slice(-1).toUpperCase();}
const dateLabel=d=>d.split("-").reverse().join(".");
const admin=m=>["administrator","creator"].includes(m?.status);
function titleMatches(code,title){const t=String(title||"").normalize("NFKC").toLowerCase().replace(/а/g,"a").replace(/б/g,"b").replace(/[–—−]/g,"-");const m=t.match(/(?:^|[^\p{L}\p{N}])(1[01]|[1-9])[\s\-"'“”«»]*(?:([a-z])[\s\-"'“”«»]*)?sinf\b/u);return !m||m[1]===code.slice(0,-1)&&(!m[2]||m[2]===code.slice(-1));}
async function db(c,name,q="",method="GET",body,prefer="return=representation"){
 const r=await fetch(c.url+"/rest/v1/"+name+q,{method,headers:{apikey:c.key,...(c.key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+c.key}),"Content-Type":"application/json",Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("database "+r.status);if(r.status===204||prefer.includes("return=minimal"))return [];return r.json();
}
async function tg(c,method,data={}){
 const r=await fetch("https://api.telegram.org/bot"+c.token+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
 let j;try{j=await r.json();}catch{throw Error("Telegram response uncertain");}
 if(!r.ok||!j.ok){const e=Error("Telegram "+method+" "+r.status);e.definite=true;throw e;}return j.result;
}
async function pages(c,name,q){
 const rows=[];for(let offset=0;offset<100000;offset+=500){const batch=await db(c,name,q+"&limit=500&offset="+offset);rows.push(...batch);if(batch.length<500)return rows;}throw Error("report too large");
}
const filter=(date,slot,chat)=>"?test_date=eq."+date+"&slot=eq."+slot+"&chat_id=eq."+chat;
async function claim(c,date,slot,chat,cls,code){
 const f=filter(date,slot,chat),row=(await db(c,DEL,"?on_conflict=test_date,slot,chat_id","POST",{test_date:date,slot,chat_id:Number(chat),class_code:cls||null,assignment_code:code||null,state:"sending",updated_at:now()},"resolution=ignore-duplicates,return=representation"))[0];
 if(row)return true;
 const retry=await db(c,DEL,f+"&state=eq.failed","PATCH",{state:"sending",updated_at:now()});return !!retry[0];
}
async function tgDocument(c,chat,filename,base64,caption){
 const bytes=Uint8Array.from(atob(base64),x=>x.charCodeAt(0)),form=new FormData();
 form.append("chat_id",String(chat));form.append("caption",caption.slice(0,1000));form.append("document",new Blob([bytes],{type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"}),filename);
 const r=await fetch("https://api.telegram.org/bot"+c.token+"/sendDocument",{method:"POST",body:form,signal:AbortSignal.timeout(45000)});
 let j;try{j=await r.json();}catch{throw Error("Telegram document response uncertain");}
 if(!r.ok||!j.ok){const e=Error("Telegram sendDocument "+r.status);e.definite=true;throw e;}return j.result;
}
async function deliver(c,date,slot,chat,cls,code,text,markup,after,document){
 if(!await claim(c,date,slot,chat,cls,code))return false;
 const f=filter(date,slot,chat);let sent;
 try{
  sent=document?await tgDocument(c,chat,document.filename,document.base64,text):await tg(c,"sendMessage",{chat_id:Number(chat),text:text.slice(0,3900),...(markup?{reply_markup:markup}:{})});
 }catch(e){await db(c,DEL,f,"PATCH",{state:e.definite?"failed":"uncertain",updated_at:now()}).catch(()=>{});return false;}
 try{
  if(after)await after(sent);
  await db(c,DEL,f,"PATCH",{state:"sent",message_id:sent.message_id,updated_at:now()});
 }catch{await db(c,DEL,f,"PATCH",{state:"uncertain",message_id:sent.message_id,updated_at:now()}).catch(()=>{});}
 return true;
}
function button(a,username){return {inline_keyboard:[[{text:"▶️ Testni boshlash",url:"https://t.me/"+username+"?start=q"+a.code}]]};}
async function attempts(c,a){return pages(c,QT,"?code=eq."+a.code+"&select=user_id,state,score&order=user_id.asc");}
function stats(rows){let done=0,total=0,perfect=0;for(const p of rows){if(p.state==="done"){done++;total+=Number(p.score)||0;if(p.score===10)perfect++;}}return {started:rows.length,done,avg:done?(total/done).toFixed(1):"—",perfect};}
function statText(st){return "👥 Boshlagan: "+st.started+" nafar\n✅ Yakunlagan: "+st.done+" nafar\n⏳ Yakunlamagan: "+(st.started-st.done)+" nafar\n📊 O‘rtacha: "+st.avg+"/10\n🏆 10/10: "+st.perfect+" nafar";}
async function groupInfo(c,g,bot){
 const [member,chat,owner]=await Promise.all([tg(c,"getChatMember",{chat_id:g.chat_id,user_id:bot.id}).catch(()=>null),tg(c,"getChat",{chat_id:g.chat_id}).catch(()=>null),tg(c,"getChatMember",{chat_id:g.chat_id,user_id:Number(c.owner)}).catch(()=>null)]);
 return {...g,title:chat?.title||null,bot_status:member?.status||"unknown",owner_status:owner?.status||"unknown",admin:admin(member)};
}
async function inspect(c){
 const bot=await tg(c,"getMe"),groups=await pages(c,QG,"?select=chat_id,class_code&order=chat_id.asc"),out=[];
 for(const g of groups)out.push(await groupInfo(c,g,bot));
 return {groups:out};
}

function topic(p){return p.title.replace(/^Ta’til takrorlash \d{4}-\d{2}-\d{2} — /,"");}
async function deliverSlide(c,date,p,g,late=false){
 if(!p.slide_b64||!p.slide_filename||!p.source_reference)return false;
 const f=filter(date,9,g.chat_id);
 const prior=(await db(c,DEL,f+"&limit=1"))[0];if(prior?.state==="sent"||prior?.message_id)return true;
 const text="📚 TA’TILDA MAVZUNI TAKRORLAYMIZ\n\n👨‍🏫 Mirzaqulov Qobiljon ustoz · Informatika\n🏫 "+label(p.class_code)+" sinf · "+dateLabel(date)+"\n📖 Mavzu: "+topic(p)+"\n\nIlovadagi 5 slaydni diqqat bilan o‘qing va mustaqil mashqni bajaring.\n\n🕓 "+(late?"Bugungi test 16:00–20:00 oralig‘ida ochiq bo‘ladi.":"Bugun soat 16:00 da aynan shu mavzudan 10 savollik test yuboriladi.")+"\n⏱ Test 20:00 gacha ochiq. Har savolga 60 soniya.\n\nManba: "+p.source_reference;
 await deliver(c,date,9,g.chat_id,p.class_code,null,text,null,null,{filename:p.slide_filename,base64:p.slide_b64});
 const after=(await db(c,DEL,f+"&limit=1"))[0];return after?.state==="sent"||!!after?.message_id;
}
async function sendReviewSlides(c,date,plans){
 const bot=await tg(c,"getMe");
 for(const p of plans){
  const groups=await pages(c,QG,"?class_code=eq."+p.class_code+"&select=chat_id,class_code&order=chat_id.asc");
  for(const g of groups){
   const info=await groupInfo(c,g,bot);if(!info.admin||!titleMatches(p.class_code,info.title))continue;
   await deliverSlide(c,date,p,g);
  }
 }
}

async function publish(c,date,plans){
 const bot=await tg(c,"getMe");
 for(const p of plans){
  const groups=await pages(c,QG,"?class_code=eq."+p.class_code+"&select=chat_id,class_code&order=chat_id.asc");
  for(const g of groups){
   const info=await groupInfo(c,g,bot);if(!info.admin||!titleMatches(p.class_code,info.title))continue;
   if(!await deliverSlide(c,date,p,g,true))continue;
   // An administrator-selected class code is required; never send to unregistered chats.
   const a0=await db(c,"rpc/ustoz_vacation_prepare","","POST",{p_owner:Number(c.owner),p_date:date,p_class:p.class_code,p_chat:Number(g.chat_id)});
   const a=Array.isArray(a0)?a0[0]:a0;if(!a?.code||a.message_id!=null)continue;
   const text="📚 TA’TIL DAVRIDA BILIMNI MUSTAHKAMLASH\n\n👨‍🏫 Mirzaqulov Qobiljon ustoz · Informatika\n🏫 "+label(p.class_code)+" sinf · "+dateLabel(date)+"\n\n"+p.title.replace(/^Ta’til takrorlash \d{4}-\d{2}-\d{2} — /,"")+"\n\n📝 Ertalabgi slayd mavzusidan 10 ta savol.\n⏱ Har savolga 60 soniya.\n🕓 16:00–20:00: 4 soat davomida ishlash mumkin.\n\nAziz o‘quvchilar, bilimlaringizni sinab ko‘ring! Quyidagi tugma orqali testni mustaqil ishlang.\n\n"+statText(stats([]));
   await deliver(c,date,16,g.chat_id,p.class_code,a.code,text,button(a,bot.username),async post=>{
    await db(c,QA,"?code=eq."+a.code,"PATCH",{message_id:post.message_id,published_at:Number.isFinite(post.date)?new Date(post.date*1000).toISOString():now()});
   });
  }
 }
}
async function updates(c,date,hour,plans){
 const assignments=await pages(c,QA,"?vacation_date=eq."+date+"&message_id=not.is.null&select=code,chat_id,class_code,quiz_title,message_id&order=code.asc");
 const bot=hour<20?await tg(c,"getMe"):null,all=[];
 for(const a of assignments){
  const rows=await attempts(c,a),st=stats(rows);all.push({a,rows,st});
  const text=(hour===20?"🏁 BUGUNGI YAKUNIY TEST HISOBOTI":"📊 TA’TIL TESTI — SOATLIK HISOBOT")+"\n"+dateLabel(date)+" · "+String(hour).padStart(2,"0")+":00 · "+label(a.class_code)+" sinf\n👨‍🏫 Mirzaqulov Qobiljon ustoz\n📖 "+topic({title:a.quiz_title})+"\n\n"+statText(st)+(hour<20?"\n\nHali ishlamagan o‘quvchilar, testni 20:00 gacha yakunlang!":"\n\nIshtirokingiz uchun rahmat! Natijalar 20:00 holatiga.");
  await deliver(c,date,hour,a.chat_id,a.class_code,a.code,text,hour<20?button(a,bot.username):null);
  if(hour===20)await tg(c,"editMessageReplyMarkup",{chat_id:a.chat_id,message_id:a.message_id,reply_markup:{inline_keyboard:[]}}).catch(()=>{});
 }
 if(hour!==20)return;
 const students=new Set(),finished=new Set();let startedAttempts=0,finishedAttempts=0,body="";
 for(const p of plans){
  const matching=all.filter(x=>x.a.class_code===p.class_code),st=new Set(),done=new Set();let count=0,finishedCount=0;
  for(const m of matching)for(const x of m.rows){const uid=String(x.user_id);st.add(uid);students.add(uid);count++;if(x.state==="done"){done.add(uid);finished.add(uid);finishedCount++;}}
  startedAttempts+=count;finishedAttempts+=finishedCount;
  body+=label(p.class_code)+" · "+topic(p)+"\n   "+(matching.length?matching.length+" guruhda e’lon qilindi\n   Boshlagan: "+st.size+" | Yakunlagan: "+done.size:"⚠️ E’lon qilinmadi (guruh/admin holatini tekshiring)")+"\n";
 }
 const text="🏁 TA’TIL TESTLARI — KUN YAKUNI\n"+dateLabel(date)+" · 20:00 (Toshkent vaqti)\n\n"+body+"\n📤 E’lonlar: "+assignments.length+"\n👥 Noyob boshlaganlar: "+students.size+"\n✅ Noyob yakunlaganlar: "+finished.size+"\n📝 Boshlangan test ishlashlar: "+startedAttempts+"\n🏁 Yakunlangan test ishlashlar: "+finishedAttempts+"\n\nNatijalar soat 20:00 holatiga.";
 await deliver(c,date,20,Number(c.owner),null,null,text,null);
}
async function tick(c,clock=local()){
 if(clock.date<START||clock.date>END||["2026-12-31","2027-01-01","2027-01-02"].includes(clock.date)||![9,16,17,18,19,20].includes(clock.hour)||clock.minute>14)return {skipped:true};
 const plans=await db(c,PLAN,"?test_date=eq."+clock.date+"&enabled=eq.true&order=class_code.asc");
 if(!plans.length)return {skipped:true};
 if(clock.hour===9)await sendReviewSlides(c,clock.date,plans);else if(clock.hour===16)await publish(c,clock.date,plans);else await updates(c,clock.date,clock.hour,plans);
 return {ok:true,date:clock.date,hour:clock.hour,classes:plans.map(x=>x.class_code)};
}
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const c=config();if(!c.token||!/^[0-9]+$/.test(c.owner)||!c.url||!c.key)return new Response("Configuration missing",{status:503});
 const secret=req.headers.get("x-ustoz-scheduler")||"";
 const hash=/^[a-f0-9]{64}$/.test(secret)?Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret))),b=>b.toString(16).padStart(2,"0")).join(""):"";
 if(hash!=="96726939083876d9f5908e6617e69f840907a3efc55e577ab3d027ee7a8a8d4b")return new Response("Forbidden",{status:403});
 try{
  const body=await req.json().catch(()=>({}));const result=body.mode==="inspect"?await inspect(c):await tick(c);
  return Response.json(result);
 }catch(e){console.error("Vacation quiz worker failed");return new Response("Retry",{status:500});}
});