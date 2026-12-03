// @ts-nocheck
// Personal Telegram bot demo, one authorized owner; no external dependencies.
// Deploy with verify_jwt=false ONLY for this webhook; secret header is checked below.
const MENU = ["📅 Bugungi ish rejam","⚙️ Avtomatik xizmatlar","📝 Menga vazifa bering","➕ Yangi xizmat qo‘shish","💡 Qo‘shimcha ko‘rsatmalar","📋 Vazifalar tarixi"];
function parse(text){
 const t=text.trim();
 const labels=["📅 Bugungi ish rejam","⚙️ Avtomatik xizmatlar","📝 Menga vazifa bering","➕ Yangi xizmat qo‘shish","💡 Qo‘shimcha ko‘rsatmalar","📋 Vazifalar tarixi"];
 const actions=["today","services","taskhelp","servicehelp","rules","tasks"];
 if(labels.includes(t)) return {action:actions[labels.indexOf(t)]};
 if(!t)return {action:"help"};
 if(!t.startsWith("/"))return {action:"add",kind:"task",body:t};
 const m=t.match(/^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i);
 if(!m)return {action:"help"};
 const cmd=m[1].toLowerCase(), body=(m[2]||"").trim();
 const kinds={task:"task",plan:"plan",service:"service",rule:"rule"};
 if(Object.hasOwn(kinds,cmd))return body?{action:"add",kind:kinds[cmd],body}:{action:cmd+"help"};
 if(cmd==="done")return /^\d{1,15}$/.test(body)?{action:"done",id:body}:{action:"donehelp"};
 if(["start","help","today","services","rules","tasks"].includes(cmd))return {action:cmd};
 return {action:"help"};
}
const catalog = ["Kunlik ish rejasi", "Ertangi darslarni tayyorlash", "Test va taqdimot", "BSB/CHSB eslatmalari", "Haftalik hisobot", "Attestatsiya mashg‘ulotlari"];
const keyboard = {keyboard:[[MENU[0],MENU[1]],[MENU[2],MENU[3]],[MENU[4],MENU[5]]],resize_keyboard:true};
const instructions = "Vazifa yozing yoki /task matn yuboring. /plan matn — bugungi rejaga qo‘shish. /service matn — yangi xizmat taklifi. /rule matn — qo‘shimcha ko‘rsatma. /done ID — vazifa/reja bajarildi. /today /tasks /services /rules — ro‘yxatlar.";
function day(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tashkent",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
function config(){
 const token=Deno.env.get("TELEGRAM_BOT_TOKEN")||"";
 const owner=Deno.env.get("TELEGRAM_OWNER_ID")||"";
 const secret=Deno.env.get("TELEGRAM_WEBHOOK_SECRET")||"";
 const url=Deno.env.get("SUPABASE_URL")||"";
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(!token||!/^\d+$/.test(owner)||!/^[-_A-Za-z0-9]{32,256}$/.test(secret)||!url||!key) return null;
 return {token,owner,secret,url,key};
}
async function db(c,query="",method="GET",body,prefer="return=representation"){
 const r=await fetch(c.url+"/rest/v1/ustoz_bot_items"+query,{method,headers:{apikey:c.key,Authorization:"Bearer "+c.key,"Content-Type":"application/json",Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok)throw Error("database "+r.status);
 return r.status===204?[]:await r.json();
}
async function send(c,chat,text){
 const r=await fetch("https://api.telegram.org/bot"+c.token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text:text.slice(0,3900),reply_markup:keyboard})});
 if(!r.ok)throw Error("telegram "+r.status);
 const data=await r.json();if(!data.ok)throw Error("telegram response");
}
function rowsText(rows){
 return rows.length?rows.map(x=>"#"+x.id+" "+(x.status==="done"?"✅ ":"⏳ ")+x.body.slice(0,180)+(x.body.length>180?"…":"")).join("\n"):"Hozircha yozuv yo‘q.";
}
async function list(c,kind,extra=""){
 return db(c,"?owner_id=eq."+c.owner+"&kind=eq."+kind+extra+"&select=id,body,status&order=id.desc&limit=15");
}
async function reply(c,p,update){
 switch(p.action){
 case "start":return "Assalomu alaykum, hurmatli ustoz! Men USTOZ AI yordamchi botining sinov namunasiman.\n\nSizga taqdim etiladigan avtomatik xizmatlar takliflarini menyudan ko‘ring. Agar boshqa xizmat kerak bo‘lsa, qo‘shing.\n\nMenga vazifa bering! Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n\n"+instructions+"\n\nAvtomatik AI bajarish hali ulanmagan.";
 case "today":return "📅 Bugungi ish rejam — "+day()+"\n"+rowsText(await list(c,"plan","&plan_date=eq."+day()))+"\n\n/plan 08:30 — 7-A dars kabi yozing. Hozir jadvaldan avtomatik olinmaydi.";
 case "services":return "⚙️ Sizga taqdim etiladigan avtomatik xizmatlar (taklif, faol emas):\n"+catalog.map(x=>"• "+x).join("\n")+"\n\nSiz qo‘shgan takliflar:\n"+rowsText(await list(c,"service"))+"\n\nYangi xizmat: /service matn";
 case "tasks":return "📋 So‘nggi 15 vazifa:\n"+rowsText(await list(c,"task"))+"\n\n/done ID — bajarilganini belgilang.";
 case "rules":return "💡 Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n"+rowsText(await list(c,"rule"))+"\n\n/rule matn";
 case "taskhelp":return "Menga vazifa bering! Matnni yozing yoki /task matn yuboring. Vazifa ro‘yxatga olinadi.";
 case "planhelp":return "Bugungi reja uchun /plan 08:30 — dars mavzusi deb yozing.";
 case "servicehelp":return "Yangi xizmat qo‘shish uchun /service har juma hisobot tayyorlash kabi yozing. Bu taklif, avtomatik ishga tushmaydi.";
 case "rulehelp":return "Qo‘shimcha ko‘rsatma uchun /rule barcha testlar 4 variantli bo‘lsin kabi yozing.";
 case "donehelp":return "Masalan /done 12 — 12 raqamli vazifa yoki rejani bajarildi deb belgilang.";
 case "add":{
 if(p.body.length>1000)return "Matn 1000 belgidan oshmasin. Qisqartirib qayta yuboring.";
 const row={owner_id:Number(c.owner),source_update_id:update,kind:p.kind,body:p.body,plan_date:p.kind==="plan"?day():null};
 const saved=await db(c,"?on_conflict=owner_id,source_update_id","POST",row,"resolution=ignore-duplicates,return=representation");
 if(!saved.length)return "Bu topshiriq avval saqlangan.";
 const labels={task:"Vazifa qabul qilindi (hali bajarilmagan)",plan:"Bugungi rejaga qo‘shildi",service:"Xizmat taklifi saqlandi (faol emas)",rule:"Ko‘rsatma saqlandi (AI integratsiyasi hali yo‘q)"};
 return "✅ "+labels[p.kind]+". #"+saved[0].id;
 }
 case "done":{
 const updated=await db(c,"?owner_id=eq."+c.owner+"&id=eq."+p.id+"&kind=in.(task,plan)","PATCH",{status:"done"});
 return updated.length?"✅ #"+p.id+" bajarildi deb belgilandi.":"Bunday vazifa yoki reja topilmadi.";
 }
 default:return instructions;
 }
}
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const c=config();
 if(!c)return new Response("Configuration missing",{status:503});
 if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==c.secret)return new Response("Forbidden",{status:403});
 try{
 const u=await req.json();const m=u.message;
 if(!m||m.chat?.type!=="private"||String(m.from?.id)!==c.owner||String(m.chat?.id)!==c.owner)return new Response("OK");
 if(!Number.isSafeInteger(u.update_id))return new Response("Bad update",{status:400});
 const text=typeof m.text==="string"?m.text:"";
 await send(c,m.chat.id,await reply(c,parse(text),u.update_id));
 return new Response("OK");
 }catch{
 // Do not log request bodies, tokens or URLs containing tokens.
 console.error("USTOZ bot update failed");
 return new Response("Retry",{status:500});
 }
});
