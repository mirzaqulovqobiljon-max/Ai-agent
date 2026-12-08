// @ts-nocheck
function serverKey(){try{const k=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;if(typeof k==="string"&&k.startsWith("sb_secret_"))return k;}catch{}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";}
// Personal Telegram bot demo, one authorized owner; no external dependencies.
// Deploy with verify_jwt=false ONLY for this webhook; secret header is checked below.
const MENU = ["📅 Bugungi ish rejam","⚙️ Avtomatik xizmatlar","📝 Menga vazifa bering","➕ Yangi xizmat qo‘shish","💡 Qo‘shimcha ko‘rsatmalar","📋 Vazifalar tarixi","📚 Ertangi darslarga tayyorgarlik","📂 Dars jadvali va kitoblar","✅ Darslar tayyorligi"];
function parse(text){
 const t=text.trim();
 const labels=MENU;
 const actions=["today","services","taskhelp","servicehelp","rules","tasks","prepare","library","readiness"];
 if(labels.includes(t)) return {action:actions[labels.indexOf(t)]};
 if(!t)return {action:"help"};
 if(!t.startsWith("/"))return {action:"add",kind:"task",body:t};
 const m=t.match(/^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i);
 if(!m)return {action:"help"};
 const cmd=m[1].toLowerCase(), body=(m[2]||"").trim();
 const kinds={task:"task",plan:"plan",service:"service",rule:"rule"};
 if(Object.hasOwn(kinds,cmd))return body?{action:"add",kind:kinds[cmd],body}:{action:cmd+"help"};
 if(cmd==="retry")return /^\d{1,15}$/.test(body)?{action:"retry",id:body}:{action:"retryhelp"};
 if(cmd==="done")return /^\d{1,15}$/.test(body)?{action:"done",id:body}:{action:"donehelp"};
 if(["start","help","today","services","rules","tasks","prepare","library","web","revokeweb","readiness"].includes(cmd))return {action:cmd};
 return {action:"help"};
}
const catalog = ["Kunlik ish rejasi", "Ertangi darslarni tayyorlash", "Test va taqdimot", "BSB/CHSB eslatmalari", "Haftalik hisobot", "Attestatsiya mashg‘ulotlari"];
const keyboard = {keyboard:[[MENU[0],MENU[1]],[MENU[2],MENU[3]],[MENU[4],MENU[5]],[MENU[6]],[MENU[8]],[MENU[7]]],resize_keyboard:true};
const instructions = "Vazifa yozing yoki /task matn yuboring. /plan matn — bugungi rejaga qo‘shish. /service matn — yangi xizmat taklifi. /rule matn — qo‘shimcha ko‘rsatma. /done ID — vazifa/reja bajarildi. /today /tasks /services /rules — ro‘yxatlar.";
function day(){const p=Object.fromEntries(new Intl.DateTimeFormat("en",{timeZone:"Asia/Tashkent",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;}
function tomorrow(){
 const d=new Date(day()+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
async function table(c,name,query="",method="GET",body,prefer="return=representation"){
 const r=await fetch(c.url+"/rest/v1/"+name+query,{method,headers:{apikey:c.key,...(c.key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+c.key}),"Content-Type":"application/json",Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok)throw Error("lesson database "+r.status);
 return r.status===204||prefer.includes("return=minimal")?[]:await r.json();
}
async function lessonStatus(c,date=tomorrow()){
 const f="?owner_id=eq."+c.owner+"&lesson_date=eq."+date;
 const days=await table(c,"ustoz_lesson_days",f+"&select=confirmed,expected_count");
 const lessons=await table(c,"ustoz_lessons",f+"&select=id,period,class_name,subject,topic&order=period.asc");
 const jobs=await table(c,"ustoz_lesson_jobs",f+"&select=lesson_id,status,materials,generation_error,generation_state");
 if(!days[0]?.confirmed||lessons.length!==days[0].expected_count)return "📚 "+date+" — dars rejasi hali to‘liq tasdiqlanmagan.";
 if(!lessons.length)return "📚 "+date+" — tasdiqlangan rejada dars yo‘q.";
 const counts=m=>({slides:Array.isArray(m?.slides)?m.slides.length:0,tests:Array.isArray(m?.tests)?m.tests.length:0,methods:Array.isArray(m?.methods)?m.methods.length:0,plan:typeof m?.lesson_plan==="string"&&m.lesson_plan.trim().length>0,html:typeof m?.html==="string"&&m.html.length>0});
 const prepared=j=>{const n=counts(j?.materials);return j?.status==="ready"&&n.slides>=5&&[5,10].includes(n.tests)&&n.methods>=2&&n.plan&&n.html};
 const ready=lessons.filter(l=>prepared(jobs.find(j=>j.lesson_id===l.id))).length;
 const lines=lessons.map(l=>{const j=jobs.find(x=>x.lesson_id===l.id),n=counts(j?.materials);const label=prepared(j)?"✅ Tayyor":j?.status==="error"?"⚠️ Xatolik":j?.status==="running"?"⏳ Tayyorlanmoqda":j?.status==="queued"?(j.generation_state?"⏳ Tayyorlanmoqda":"⏳ Navbatda"):j?.status==="ready"?"⚠️ Material to‘liq emas":"◻️ Hali boshlanmagan";return label+" | "+l.period+"-soat • "+l.class_name+" • "+l.subject+"\nMavzu: "+l.topic+(prepared(j)?"\n📊 "+n.slides+" slayd | 📝 "+n.tests+" test | "+n.methods+" metod\n📋 Dars rejasi va interaktiv HTML tayyor.":"");});
 let link="";try{const u=new URL(Deno.env.get("USTOZ_SITE_URL")||"");if(u.protocol==="https:"&&!u.username&&!u.password)link="\n\n🌐 Darsni saytda oching: "+u.origin+"/lessons.html?date="+date;}catch{}
 return (ready===lessons.length?"✅ Darslarga tayyorgarlik bajarildi!":"📚 Darslarga tayyorgarlik holati")+"\nSana: "+date+"\nTayyor: "+ready+"/"+lessons.length+"\n\n"+lines.join("\n\n")+link+"\n\nAI materialini darsdan oldin tekshirib chiqing.";
}
async function prepare(c){
 const date=tomorrow(), filter="?owner_id=eq."+c.owner+"&lesson_date=eq."+date;
 const days=await table(c,"ustoz_lesson_days",filter+"&select=confirmed,expected_count");
 if(!days[0]?.confirmed)return "Ertangi ("+date+") dars jadvali va taqvim-mavzu reja hali to‘liq tasdiqlanmagan. Avval rejangizni kiriting va tasdiqlang.";
 const lessons=await table(c,"ustoz_lessons",filter+"&order=period.asc&limit=13");
 if(lessons.length!==days[0].expected_count)return "Darslar soni tasdiqlangan rejaga mos emas. Rejani tekshiring.";
 if(!lessons.length)return "Ertaga tasdiqlangan reja bo‘yicha dars yo‘q.";
 if(lessons.some(l=>!l.topic.trim()))return "Kamida bitta darsning mavzusi yetishmaydi. Avval to‘ldiring.";
 const rules=await list(c,"rule");
 const jobs=lessons.map(l=>({owner_id:Number(c.owner),lesson_date:date,lesson_id:l.id,input:{period:l.period,class_name:l.class_name,subject:l.subject,topic:l.topic,source_excerpt:l.source_excerpt,rules:rules.map(x=>x.body)}}));
 await table(c,"ustoz_lesson_jobs","?on_conflict=owner_id,lesson_date,lesson_id","POST",jobs,"resolution=ignore-duplicates,return=minimal");
 return await lessonStatus(c,date);
}
function config(){
 const token=Deno.env.get("TELEGRAM_BOT_TOKEN")||"";
 const owner=Deno.env.get("TELEGRAM_OWNER_ID")||"";
 const secret=Deno.env.get("TELEGRAM_WEBHOOK_SECRET")||"";
 const url=Deno.env.get("SUPABASE_URL")||"";
 const key=serverKey();
 if(!token||!/^\d+$/.test(owner)||!/^[-_A-Za-z0-9]{32,256}$/.test(secret)||!url||!key) return null;
 return {token,owner,secret,url,key};
}
async function db(c,query="",method="GET",body,prefer="return=representation"){
 const r=await fetch(c.url+"/rest/v1/ustoz_bot_items"+query,{method,headers:{apikey:c.key,...(c.key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+c.key}),"Content-Type":"application/json",Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!r.ok)throw Error("database "+r.status);
 return r.status===204?[]:await r.json();
}
async function send(c,chat,text){
 const r=await fetch("https://api.telegram.org/bot"+c.token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text:text.slice(0,3900),reply_markup:keyboard})});
 if(!r.ok)throw Error("telegram "+r.status);
 const data=await r.json();if(!data.ok)throw Error("telegram response");
}
function rowsText(rows){
 return rows.length?rows.map(x=>"#"+x.id+" "+(x.status==="done"?"✅ Tayyor: ":x.task_state==="error"?"⚠️ Xato: ":x.task_state==="running"?"⚙️ Tayyorlanmoqda: ":"⏳ Navbatda: ")+x.body.slice(0,180)+(x.body.length>180?"…":"")+(x.task_state==="error"&&x.task_error?"\n   "+x.task_error:"")).join("\n"):"Hozircha yozuv yo‘q.";
}
async function list(c,kind,extra=""){
 const rows=await db(c,"?owner_id=eq."+c.owner+"&kind=eq."+kind+extra+"&select=id,body,status,task_state,task_error,task_result&order=id.desc&limit=15");
 if(kind==="task"){const linked=rows.filter(x=>x.task_state==="running"&&x.task_result?.kind==="lesson_ref");for(const x of linked){const r=x.task_result;if(!Number.isSafeInteger(r.lesson_id))continue;const jobs=await table(c,"ustoz_lesson_jobs","?owner_id=eq."+c.owner+"&lesson_id=eq."+r.lesson_id+"&select=status,generation_state,generation_error&limit=1");const j=jobs[0];if(j){x.task_state=j.status==="queued"&&!j.generation_state?"queued":j.status==="error"?"error":"running";x.task_error=j.generation_error;}}}return rows;
}
async function reply(c,p,update){
 switch(p.action){
 case "start":return "Assalomu alaykum, hurmatli ustoz! Men USTOZ AI yordamchi botining sinov namunasiman.\n\nSizga taqdim etiladigan avtomatik xizmatlar takliflarini menyudan ko‘ring. Agar boshqa xizmat kerak bo‘lsa, qo‘shing.\n\nMenga vazifa bering! Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n\n"+instructions+"\n\nSaytni bir marta bog‘lash: /web. Barcha qurilmalarni uzish: /revokeweb.\n\nDars jadvali va kitoblaringizni taqdim etish uchun 📂 Dars jadvali va kitoblar tugmasini bosing. Tayyor slaydlar, testlar va dars holati: ✅ Darslar tayyorligi yoki /readiness.";
 case "web":{
 const site=new URL(Deno.env.get("USTOZ_SITE_URL")||"");if(site.protocol!=="https:")return "Sayt manzili sozlanmagan.";
 const code=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code))),b=>b.toString(16).padStart(2,"0")).join("");
 await table(c,"ustoz_web_devices","","POST",{owner_id:Number(c.owner),code_hash:digest,code_expires:new Date(Date.now()+5*60000).toISOString()},"return=minimal");
 return "🔐 Shaxsiy saytni ushbu qurilmada bir marta bog‘lang:\n"+site.origin+"/lessons.html#pair="+code+"\nHavola 5 daqiqa amal qiladi, faqat bir marta ishlatiladi. Boshqalarga yubormang. Qurilmalarni uzish: /revokeweb";
 }
 case "revokeweb":{
 await table(c,"ustoz_web_devices","?owner_id=eq."+c.owner+"&revoked=eq.false","PATCH",{revoked:true},"return=minimal");
 return "Barcha sayt qurilmalari uzildi. Qayta ulash: /web";
 }
 case "library":return "Hurmatli ustoz! Iltimos, eMaktabdagi dars jadvalingizni (Excel, PDF yoki foto), dars mavzularini sanalari va sinflari bilan (Excel), elektron darsliklaringizni hamda metodik qo‘llanmalaringiz bo‘lsa, ularni PDF shaklida menga taqdim qiling. Shaxsiy yordamchingizning himoyalangan ChatGPT suhbatida fayllarni tekshirtiring. Agent tasdiqlangan jadval va kitoblarni Supabase kutubxonasiga import qilishda yordam beradi.\n\nYo‘riqnoma: https://github.com/mirzaqulovqobiljon-max/Ai-agent/blob/main/examples/telegram-bot/LIBRARY.md\n\nBotning o‘ziga fayl yuborish hali qo‘shilmagan. eMaktab login/parolini yubormang.";
 case "prepare":return await prepare(c);
 case "readiness":return await lessonStatus(c);
 case "today":return "📅 Bugungi ish rejam — "+day()+"\n"+rowsText(await list(c,"plan","&plan_date=eq."+day()))+"\n\n/plan 08:30 — 7-A dars kabi yozing. Hozir jadvaldan avtomatik olinmaydi.";
 case "services":return "⚙️ Sizga taqdim etiladigan avtomatik xizmatlar (taklif, faol emas):\n"+catalog.map(x=>"• "+x).join("\n")+"\n\nSiz qo‘shgan takliflar:\n"+rowsText(await list(c,"service"))+"\n\nYangi xizmat: /service matn";
 case "tasks":return "📋 So‘nggi 15 vazifa:\n"+rowsText(await list(c,"task"))+"\n\n/done ID — bajarilganini belgilang.";
 case "rules":return "💡 Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n"+rowsText(await list(c,"rule"))+"\n\n/rule matn";
 case "taskhelp":return "Menga vazifa bering! Matnni yozing yoki /task matn yuboring. Darsga oid vazifa avtomatik bajariladi. Natija sayt va Telegramda ko‘rinadi. Masalan: /task 7-sinf informatika: slaydga o‘tish effektlarini o‘rnatish mavzusiga tayyorlan.";
 case "planhelp":return "Bugungi reja uchun /plan 08:30 — dars mavzusi deb yozing.";
 case "servicehelp":return "Yangi xizmat qo‘shish uchun /service har juma hisobot tayyorlash kabi yozing. Bu taklif, avtomatik ishga tushmaydi.";
 case "rulehelp":return "Qo‘shimcha ko‘rsatma uchun /rule barcha testlar 4 variantli bo‘lsin kabi yozing.";
 case "donehelp":return "Masalan /done 12 — 12 raqamli vazifa yoki rejani bajarildi deb belgilang.";
 case "add":{
 if(p.body.length>1000)return "Matn 1000 belgidan oshmasin. Qisqartirib qayta yuboring.";
 const row={owner_id:Number(c.owner),source_update_id:update,kind:p.kind,body:p.body,plan_date:p.kind==="plan"?day():null,...(p.kind==="task"?{task_state:"queued",task_updated_at:new Date().toISOString()}: {})};
 const saved=await db(c,"?on_conflict=owner_id,source_update_id","POST",row,"resolution=ignore-duplicates,return=representation");
 if(!saved.length)return "Bu topshiriq avval saqlangan.";
 if(p.kind==="task")return "⏳ #"+saved[0].id+" vazifa bajarish navbatiga qo‘shildi. Natija tayyor bo‘lganda Telegram orqali xabar beriladi va saytda ochiladi.";
 const labels={task:"Vazifa qabul qilindi (hali bajarilmagan)",plan:"Bugungi rejaga qo‘shildi",service:"Xizmat taklifi saqlandi (faol emas)",rule:"Ko‘rsatma saqlandi (AI integratsiyasi hali yo‘q)"};
 return "✅ "+labels[p.kind]+". #"+saved[0].id;
 }
 case "retryhelp":return "Masalan /retry 3 — bajarilmagan vazifani qayta navbatga qo‘yish.";
 case "retry":{
 const q="?owner_id=eq."+c.owner+"&id=eq."+p.id+"&kind=eq.task&status=eq.pending&or=(task_state.is.null,task_state.eq.error)";
 const rows=await db(c,q,"PATCH",{task_state:"queued",task_attempts:0,task_error:null,task_updated_at:new Date().toISOString()});
 return rows.length?"⏳ #"+p.id+" vazifa navbatga qaytarildi.":"Vazifa topilmadi yoki allaqachon navbatda/bajarilgan.";
 }
 case "done":{
 const updated=await db(c,"?owner_id=eq."+c.owner+"&id=eq."+p.id+"&kind=in.(task,plan)&or=(task_state.is.null,task_state.eq.error)","PATCH",{status:"done"});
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
