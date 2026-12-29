// @ts-nocheck
function serverKey(){try{const k=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;if(typeof k==="string"&&k.startsWith("sb_secret_"))return k;}catch{}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";}
// Personal Telegram bot demo, one authorized owner; no external dependencies.
// Deploy with verify_jwt=false ONLY for this webhook; secret header is checked below.
const MENU = ["📅 Bugungi ish rejam","⚙️ Avtomatik xizmatlar","📝 Menga vazifa bering","➕ Yangi xizmat qo‘shish","💡 Qo‘shimcha ko‘rsatmalar","📋 Vazifalar tarixi","📚 Ertangi darslarga tayyorgarlik","📂 Dars jadvali va kitoblar","✅ Darslar tayyorligi","📝 Sinflar uchun testlar","👥 Sinf guruhlari nazorati","📊 Test natijalari","🧩 Test yaratish","📚 Testlarim","👨‍🏫 O‘qituvchilar"];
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
const keyboard = {keyboard:[[MENU[0],MENU[1]],[MENU[2],MENU[3]],[MENU[4],MENU[5]],[MENU[6]],[MENU[8]],[MENU[7]],[MENU[9]],[MENU[10]],[MENU[11]],[MENU[12],MENU[13]],[MENU[14]],["➕ Botni guruhga qo‘shish","❓ Yordam"]],resize_keyboard:true};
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
 case "start":return "Assalomu alaykum, hurmatli ustoz! Men USTOZ AI yordamchi botining sinov namunasiman.\n\nSizga taqdim etiladigan avtomatik xizmatlar takliflarini menyudan ko‘ring. Agar boshqa xizmat kerak bo‘lsa, qo‘shing.\n\nMenga vazifa bering! Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n\n"+instructions+"\n\nSaytni bir marta bog‘lash: /web. Barcha qurilmalarni uzish: /revokeweb.\n\nDars jadvali va kitoblaringizni taqdim etish uchun 📂 Dars jadvali va kitoblar tugmasini bosing. Tayyor slaydlar, testlar va dars holati: ✅ Darslar tayyorligi yoki /readiness.\n\n📝 Sinflar uchun testlar — 6 ta sinfga 10 tadan testni Telegram guruhlariga yuborish. /testlar\n\n👥 Sinf guruhlari nazorati — bot qaysi sinflarga qo‘shilganini, adminligini va test holatini tekshirish. /guruhlar\n\n📊 Test natijalari — barcha sinflarning boshlagan va yakunlagan ishtirokchilari. /testnatija\n\n🧩 Test yaratish — Word/PDF fayldan yoki matndan yangi test tuzish. /yangitest\n\n👨‍🏫 O‘qituvchilar — arizalarni tasdiqlash, ruxsatlarni boshqarish. /ustozlar";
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
// Class quizzes. All requests enter through the existing Telegram-secret-verified webhook.
const quizBank = {"6a":{"label":"6-A","topics":["Hujjatlarni auditoriya uchun moslash","Loyiha ishi. Amaliy mashg‘ulot","Tasvirni import qilish"],"q":[["Hujjat kim uchun tayyorlanayotganini bilish nima uchun kerak?",["Kompyuterni o‘chirish uchun","Hujjatni o‘quvchiga moslash uchun","Sichqonchani tozalash uchun","Fayl nomini o‘chirish uchun"],1],["Kichik yoshdagi bolalar uchun matn qanday bo‘lsa yaxshi?",["Faqat murakkab so‘zlardan iborat","Juda mayda","Oddiy va tushunarli","Tartibsiz"],2],["Hujjat sarlavhasi qanday ko‘rinishi ma’qul?",["Matndan yirikroq va aniq","Teskari yozilgan","Har doim juda uzun","Ko‘rinmaydigan"],0],["Loyiha ishini boshlashda avval nima qilinadi?",["Rasmni aylantirish","Faylni yopish","Natijani o‘chirish","Maqsadni aniqlash"],3],["Tayyor loyihani yo‘qotmaslik uchun nima qilamiz?",["Yopib tashlaymiz","O‘chiramiz","Saqlaymiz","Nomini unutamiz"],2],["Tasvirni import qilish nima?",["Hujjatni bosib chiqarish","Internetni o‘chirish","Matnni ovoz chiqarib o‘qish","Rasmni boshqa fayldan hujjatga olib kirish"],3],["Word dasturida rasm qo‘shish uchun qaysi bo‘limdan foydalaniladi?",["Insert (Qo‘shish)","View","File Close","Review"],0],["Hujjatga qo‘shiladigan tasvir qaysi fayl bo‘lishi mumkin?",["MP3","JPG","EXE","MP4"],1],["Loyihada rasm mavzuga qanday mos bo‘lishi kerak?",["Tasodifiy","Faqat katta","Majburiy qora rangda","Mazmuniga mos"],3],["Rasmning hajmini o‘zgartirish uchun ko‘pincha nimadan foydalanamiz?",["Rasm burchaklaridagi tutqichlardan","Printer kabelidan","Internet parolidan","Klaviaturani o‘chirishdan"],0]]},"7a":{"label":"7-A","topics":["Belgili ro‘yxat yaratish","Header va Footer","Matnni ustunlarga bo‘lish"],"q":[["Belgili ro‘yxat yaratish uchun qaysi buyruq ishlatiladi?",["Print","Zoom","Bullets","Save"],2],["Belgili ro‘yxat nimaga yordam beradi?",["Faylni yashirishga","Rasmni o‘chirishga","Bandlarni tartibli ko‘rsatishga","Kompyuterni yoqishga"],2],["Ro‘yxatda yangi band yaratish uchun qaysi tugma bosiladi?",["Esc","Ctrl","Shift","Enter"],3],["Header sahifaning qaysi qismida joylashgan?",["Chap chetida","Pastida","Markazida","Yuqorisida"],3],["Footer sahifaning qaysi qismida joylashgan?",["Yuqorisida","Faqat chapda","O‘rtasida","Pastida"],3],["Sahifa raqamini qayerga joylashtirish mumkin?",["Footer maydoniga","Faqat rasmdagi rangga","Sichqonchaga","Klaviaturaga"],0],["Matnni ustunlarga bo‘lish uchun qaysi buyruq kerak?",["Columns","Copy","Undo","Delete"],0],["Gazetaga o‘xshab matnni joylashtirishda nima ishlatiladi?",["Video","Ovoz","Parol","Ustunlar"],3],["Ikki ustun tanlansa, matn qanday joylashadi?",["Ikki ustunda","Faqat bitta harfda","Hujjatdan tashqarida","Faqat pastda"],0],["Header maydoniga odatda nima yozish mumkin?",["Internet paroli","Hujjat yoki tashkilot nomi","Kompyuterning vazni","Monitor narxi"],1]]},"7b":{"label":"7-B","topics":["Header va Footer","Matnni ustunlarga bo‘lish","Sahifani formatlash va Print Preview"],"q":[["Header sahifaning qaysi qismida?",["Yuqorisida","Pastida","O‘rtasida","Tashqarisida"],0],["Footer nima uchun ishlatilishi mumkin?",["Faylni siqish uchun","Sahifa raqamini joylash uchun","Internetga ulanish uchun","Ovoz yozish uchun"],1],["Word dasturida Header qo‘shish uchun qaysi bo‘lim kerak?",["Review","Insert","Home","View"],1],["Matnni ustunlarga bo‘lish buyrug‘i nima?",["Find","Columns","Save","Paste"],1],["Matnni uchta ustunga bo‘lishda qaysi son tanlanadi?",["5","3","0","1"],1],["Gazetalar matni ko‘pincha qanday joylashtiriladi?",["Ustunlarga bo‘lib","Bitta harfda","Faylsiz","Faqat rasmda"],0],["Print Preview qanday vazifani bajaradi?",["Matnni tarjima qiladi","Chop etishdan oldin ko‘rinishni ko‘rsatadi","Rasm chizadi","Kompyuterni o‘chiradi"],1],["Sahifa chetidagi bo‘sh joylar nima deb ataladi?",["Bullets","Header","Font","Margins (hoshiyalar)"],3],["Portrait sahifa yo‘nalishi qanday?",["Teskari","Yotiq","Doira","Tik"],3],["Landscape sahifa yo‘nalishi qanday?",["Tik","Kvadrat","Yotiq","Uchburchak"],2]]},"8a":{"label":"8-A","topics":["Sprayt bosilganda ochkoni oshirish","Shartli dasturlash va to‘qnashuvlar","Ma’lumotlar validatsiyasi"],"q":[["Scratch dasturida sprayt nima?",["Klaviatura","Internet manzili","Dasturdagi obyekt yoki qahramon","Printer"],2],["Sprayt bosilganda ochko oshishini boshlovchi hodisa qaysi?",["Sprayt bosilganda","Ovozni to‘xtatish","Kutish","Fon almashtirish"],0],["Ochko sonini saqlash uchun nima kerak?",["O‘zgaruvchi","Rasm","Kabel","Ovoz"],0],["Ochko 1 ga oshsa, 5 ochko nechaga aylanadi?",["6","5","10","4"],0],["Agar shart bajarilsa buyruq bajariladigan blok qaysi?",["move","if (agar)","wait","say"],1],["Scratchda spraytlar bir-biriga tegishini qaysi blok tekshiradi?",["touching? (tegib turibdimi?)","Rangni o‘zgartirish","Ovoz balandligi","Kutish"],0],["Ma’lumotlar validatsiyasi nima?",["Rasm chizish","Matnni o‘chirish","Kompyuterni o‘chirish","Kiritilgan ma’lumotning talabga mosligini tekshirish"],3],["Yosh so‘ralganda qaysi qiymat mantiqan to‘g‘ri?",["14","-1","-10","Olma"],0],["Scratchda foydalanuvchidan yoshini so‘rash uchun qaysi blok mos?",["hide","move 10","turn 15","ask ... and wait"],3],["Kiritilgan yosh noto‘g‘ri bo‘lsa dastur nima qilishi kerak?",["Barcha fayllarni o‘chirish","Qayta to‘g‘ri ma’lumot kiritishni so‘rash","Hech narsa tekshirmaslik","Kompyuterni o‘chirish"],1]]},"9a":{"label":"9-A","topics":["Mualliflik huquqi","Elektron xat va spam","Internet axborotining ishonchliligini baholash"],"q":[["Mualliflik huquqi nimani himoya qiladi?",["Kompyuter simini","Monitor rangini","Muallif yaratgan asarni","Internet tezligini"],2],["Boshqa muallifning matnidan foydalanganda nima qilish kerak?",["O‘ziniki deb ko‘rsatish","Matnni o‘chirish","Manbani ko‘rsatish va foydalanish qoidalariga amal qilish","Nomini yashirish"],2],["Elektron xat yuborish uchun nima kerak?",["Printer","Elektron pochta manzili","Televizor","Rasm albomi"],1],["Elektron xatning Subject qatori nimani bildiradi?",["Xat mavzusini","Xat rangini","Internet narxini","Monitor o‘lchamini"],0],["Spam nima?",["Word hujjati","Kerakli darslik","So‘ralmagan, keraksiz xabar","Oddiy parol"],2],["Noma’lum xatdagi shubhali havolaga nima qilish kerak?",["Parol yuborish","Bosmaslik va tekshirish","Hammani taklif qilish","Darhol bosish"],1],["Internetdan ma’lumot qidirishda qaysi vosita qulay?",["Qidiruv tizimi","Kalkulyator","Sichqonchani tozalash","Printer"],0],["Ishonchli axborotni aniqlashda nimani tekshirish kerak?",["Internet tezligini","Manba va muallifni","Faqat rasmlar sonini","Faqat rangini"],1],["Xabarning rostligini tekshirishning yaxshi usuli?",["Bir necha ishonchli manba bilan solishtirish","Darrov tarqatish","Havolani o‘chirish","Faqat izohlarini o‘qish"],0],["Eski yangilikni baholashda nimaga e’tibor beriladi?",["E’lon qilingan sanaga","Shrift rangiga","Kompyuter markasiga","Sichqoncha turiga"],0]]},"9b":{"label":"9-B","topics":["Auditoriyani huquqiy, ma’naviy, axloqiy va madaniy jihatdan baholash","Mualliflik huquqi","Elektron xat va spam"],"q":[["Internetda boshqa insonlarga qanday munosabatda bo‘lish kerak?",["Hurmat bilan","Tahdid bilan","Masxara bilan","Haqorat bilan"],0],["Axborotni auditoriyaga moslashda nima hisobga olinadi?",["Printer rangi","Auditoriyaning yoshi va ehtiyoji","Monitor narxi","Fayl hajmi xolos"],1],["Birovning shaxsiy suratini tarqatishdan oldin nima qilish kerak?",["Roziligini olish","O‘ziniki deb ko‘rsatish","Darhol joylash","Parolini so‘rash"],0],["Muallif kim?",["Internet foydalanuvchisi xolos","Printer ishlab chiqaruvchi","Sichqoncha egasi","Asarni yaratgan inson"],3],["Boshqa insonning asarini o‘ziniki deb ko‘rsatish to‘g‘rimi?",["Yo‘q","Faqat internetda mumkin","Ha","Doim mumkin"],0],["Boshqa manbadan rasm olishda nimaga e’tibor beriladi?",["Foydalanish litsenziyasi va muallifiga","Faqat rangiga","Faqat nomiga","Faqat hajmiga"],0],["Elektron pochta nimaga xizmat qiladi?",["Faqat o‘yin o‘ynashga","Rasmni devorga osishga","Elektron xat yuborish va olishga","Kompyuterni o‘chirishga"],2],["Xatga fayl qo‘shish nima deyiladi?",["Spam","Chop etish","Attachment (biriktirma)","Qidiruv"],2],["Keraksiz yoki so‘ralmagan elektron xabar nima?",["Columns","Header","Spam","Footer"],2],["Shubhali elektron xat kelganda nima qilish ma’qul?",["Parolni yozib yuborish","Hammaga jo‘natish","Havolani darhol bosish","Xatni ochishda ehtiyot bo‘lish va spam sifatida belgilash"],3]]}};
const QA="ustoz_quiz_assignments", QT="ustoz_quiz_attempts";
const qsel=(code,user)=>"?code=eq."+code+"&user_id=eq."+user;
const now=()=>new Date().toISOString();
async function tg(c,method,data={}){
 const r=await fetch("https://api.telegram.org/bot"+c.token+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 const j=await r.json();if(!r.ok||!j.ok)throw Error("quiz telegram "+method+" "+r.status);return j.result;
}
function qmsg(c,chat_id,text,extra={}){return tg(c,"sendMessage",{chat_id,text,...extra});}
function groupExtra(a){return a.thread_id?{message_thread_id:a.thread_id}:{};}
async function quizUpdates(c){
 const info=await tg(c,"getWebhookInfo");
 if(info.allowed_updates?.length && ["message","poll","poll_answer","my_chat_member","callback_query"].some(x=>!info.allowed_updates.includes(x))){
  if(!info.url||!info.url.startsWith("https://"))throw Error("quiz webhook unavailable");
  await tg(c,"setWebhook",{url:info.url,secret_token:c.secret,allowed_updates:[...new Set([...info.allowed_updates,"message","poll","poll_answer","my_chat_member","callback_query"])],max_connections:info.max_connections||40,drop_pending_updates:false});
 }
}
async function assignment(c,code){return (await table(c,QA,"?code=eq."+code+"&limit=1"))[0];}
async function summary(c,a){
 const rows=await table(c,QT,"?code=eq."+a.code+"&select=state,score");
 const n=quizTotal(a),done=rows.filter(x=>x.state==="done"),avg=done.length?(done.reduce((s,x)=>s+x.score,0)/done.length).toFixed(1):"—";
 return "📊 Natijalar\nBoshlagan: "+rows.length+" | Yakunlagan: "+done.length+"\nO‘rtacha: "+avg+"/"+n+(done.length?"\n"+n+"/"+n+": "+done.filter(x=>x.score===n).length+" nafar":"");
}
function groupText(a,stats){
 const b=quizFor(a),n=b.q.length;
 return "📣 DIQQAT, AZIZ O‘QUVCHILAR!\n\n🎓 21-maktab "+(a.teacher_subject?a.teacher_subject+" fani o‘qituvchisi ":a.teacher_name?"o‘qituvchisi ":"informatika fani o‘qituvchisi ")+(a.teacher_name||"Mirzaqulov Qobiljon")+" ustozning "+b.label+" sinfi uchun testi tayyor!\n\n📚 "+(a.quiz_draft_id?"Mavzu: "+b.title:"Takrorlash uchun oxirgi 3 mavzu:\n"+b.topics.map(x=>"• "+x).join("\n"))+"\n\n📝 "+n+" ta savol.\n⏱ Har biriga 60 soniya · Maksimal "+n+" ball.\n💪 Savollarni diqqat bilan o‘qing va mustaqil ishlang.\n\n▶️ Pastdagi tugmani bosing. Testni shaxsiy chatda ishlaysiz; guruhda umumiy natija chiqadi. Shaxsiy natijani xohlasangiz /ulash bilan guruhga yuborasiz.\n\n"+stats+(a.vacation_date?"\n\n🕓 Ta’til testi 14:00–18:00 oralig‘ida ochiq.":"\n\nHavola 7 kun amal qiladi.");
}
function mark(a,username){return {inline_keyboard:[[{text:"▶️ Testni boshlash",url:"https://t.me/"+username+"?start=q"+a.code}]]};}
async function updateGroup(c,a){
 if(!a.message_id)return;
 try{const bot=await tg(c,"getMe");await tg(c,"editMessageText",{chat_id:a.chat_id,message_id:a.message_id,text:groupText(a,await summary(c,a)),reply_markup:mark(a,bot.username)});}catch{/* group message may have been deleted; /natija can still report */}
}
const QG="ustoz_quiz_groups";
const GROUP_TYPES=["group","supergroup"];
const botPresent=x=>["member","administrator","creator","restricted"].includes(x?.status)&&!(x?.status==="restricted"&&!x.is_member);
const isAdminStatus=x=>["administrator","creator"].includes(x?.status);
const gfilter=chat=>"?chat_id=eq."+chat;
function classFromTitle(title){
 const t=String(title||"").normalize("NFKC").toLowerCase().replace(/[а]/g,"a").replace(/[б]/g,"b").replace(/[’‘'"“”«»]/g," ").replace(/[–—−]/g,"-");
 const found=new Set();
 for(const m of t.matchAll(/(?:^|[^\p{L}\p{N}])(1[01]|[1-9])[\s-]*(?:sinf[\s-]*)?([a-z])(?=$|[^\p{L}\p{N}])/gu)){
  const code=m[1]+m[2];if(validClassCode(code))found.add(code);
 }
 if(found.size===1)return [...found][0];
 if(found.size>1)return null;
 const grades=[...t.matchAll(/(?:^|[^\p{L}\p{N}])([68])[\s-]*sinf(?=$|[^\p{L}\p{N}])/gu)].map(m=>m[1]+"a");
 if(grades.length===1&&!/(?:^|[^\p{L}\p{N}])[79](?=$|[^\p{L}\p{N}])/u.test(t))return grades[0];
 return null;
}
async function groupRow(c,chat){
 let row=(await table(c,QG,gfilter(chat.id)+"&limit=1"))[0];
 if(!row)row=(await table(c,QG,"?on_conflict=chat_id","POST",{chat_id:chat.id,class_code:classFromTitle(chat.title)},"resolution=ignore-duplicates,return=representation"))[0]||(await table(c,QG,gfilter(chat.id)+"&limit=1"))[0];
 return row;
}
async function groupAdmin(c,chat,user,senderChat){
 if(String(user)===c.owner)return true;
 if(senderChat&&String(senderChat.id)===String(chat))return true;
 if(!Number.isSafeInteger(user))return false;
 const m=await tg(c,"getChatMember",{chat_id:chat,user_id:user}).catch(()=>null);
 if(isAdminStatus(m))return true;
 const admins=await tg(c,"getChatAdministrators",{chat_id:chat}).catch(()=>[]);
 return admins.some(x=>String(x.user?.id)===String(user));
}
function classPicker(){
 return {inline_keyboard:Array.from({length:11},(_,i)=>["a","b","c"].map(x=>{const key=String(i+1)+x;return {text:classLabel(key),callback_data:"quizclass:"+key};}))};
}
function promotionText(row,admin){
 const cls=row.class_code?classLabel(row.class_code)+" sinfi":"sinf";
 if(!quizBank[row.class_code])return "📣 USTOZ AI — sinf testlari\n\nAziz o‘quvchilar! O‘qituvchingiz test e’lon qilgach, «Testni boshlash» tugmasini bosing. Har savolga 60 soniya. Guruhda umumiy natijalar yangilanadi.\n\n"+(row.class_code?"✅ Sinf: "+cls+".":"👨‍🏫 Guruh administratori quyidan sinfni tanlang yoki /sinf 5a yozing.")+(!admin?"\n⚠️ Botni guruh administratori qiling.":"");
 return "📣 DIQQAT, AZIZ O‘QUVCHILAR!\n\n"
 +"🎓 Yozyovon tumani 21-maktab informatika fani o‘qituvchisi Mirzaqulov Qobiljon ustozning test sinovlariga tayyorlaning!\n\n"
 +"📚 "+cls+" uchun oxirgi 3 ta mavzuni takrorlang: darslik va daftarlaringizni ko‘rib chiqing.\n"
 +"📝 Test: 10 ta oson savol, 4 tadan javob varianti.\n"
 +"⏱ Har savolga 60 soniya. Maksimal natija — 10 ball.\n"
 +"💪 O‘z bilimingizni sinang, savollarni diqqat bilan o‘qing va mustaqil javob bering!\n\n"
 +"▶️ Test e’lon qilingach, «Testni boshlash» tugmasini bosing. Guruhda umumiy natijalar yangilanadi.\n\n"
 +(row.class_code?"✅ Sinf: "+cls+".":"👨‍🏫 Sinf rahbari yoki administrator: quyidan sinfni tanlang.")
 +(!admin?"\n⚠️ Test ishlashi uchun botni guruh administratoriga aylantiring.": "");
}
async function sendPromotion(c,chat,row,admin){
 if(row.welcome_state==="sent")return;
 if(row.welcome_state==="sending"&&Date.now()-Date.parse(row.updated_at)>120000)
  row=(await table(c,QG,gfilter(chat.id)+"&welcome_state=eq.sending","PATCH",{welcome_state:"new",updated_at:now()}))[0]||row;
 const claim=(await table(c,QG,gfilter(chat.id)+"&welcome_state=eq.new","PATCH",{welcome_state:"sending",updated_at:now()}))[0];if(!claim)return;
 try{
  const post=await qmsg(c,chat.id,promotionText(row,admin),{reply_markup:classPicker()});
  await table(c,QG,gfilter(chat.id),"PATCH",{welcome_state:"sent",welcome_message_id:post.message_id,updated_at:now()});
 }catch(e){await table(c,QG,gfilter(chat.id),"PATCH",{welcome_state:"new",updated_at:now()});throw e;}
}
async function onboarding(c,chat,updateId,botStatus){
 if(!GROUP_TYPES.includes(chat.type))return;
 await quizUpdates(c).catch(()=>{});
 const row=await groupRow(c,chat);
 let status=botStatus;
 if(!status){const bot=await tg(c,"getMe");status=await tg(c,"getChatMember",{chat_id:chat.id,user_id:bot.id}).catch(()=>null);}
 await sendPromotion(c,chat,row,isAdminStatus(status));
 if(quizBank[row.class_code]&&isAdminStatus(status))await createAssignment(c,{chat},row.class_code,updateId,true);
}
async function configureGroupClass(c,chat,key,updateId){
 if(!validClassCode(key)){await qmsg(c,chat.id,"Sinfni /sinf 5a shaklida belgilang.",{reply_markup:classPicker()});return;}
 if(quizBank[key]){await createAssignment(c,{chat},key,updateId,false);return;}
 await groupRow(c,chat);
 await table(c,QG,gfilter(chat.id),"PATCH",{class_code:key,updated_at:now()});
 await qmsg(c,chat.id,"✅ "+classLabel(key)+" sinfi biriktirildi. Tasdiqlangan o‘qituvchi shaxsiy chatda test yaratib shu guruhga yuborishi mumkin.");
}
async function quizGroupEvents(c,u){
 const ev=u.my_chat_member;
 if(ev&&GROUP_TYPES.includes(ev.chat?.type)){
  if(botPresent(ev.new_chat_member)){
   // Called when the bot is added, and again when elevated to administrator.
   if(!botPresent(ev.old_chat_member)||isAdminStatus(ev.new_chat_member)&&!isAdminStatus(ev.old_chat_member))
    await onboarding(c,ev.chat,u.update_id,ev.new_chat_member);
  }else if(botPresent(ev.old_chat_member)){
   await table(c,QG,gfilter(ev.chat.id),"PATCH",{welcome_state:"new",welcome_message_id:null,publishing:false,updated_at:now()});
  }
  return true;
 }
 const m=u.message;
 if(m&&GROUP_TYPES.includes(m.chat?.type)&&Array.isArray(m.new_chat_members)&&m.new_chat_members.some(x=>x.is_bot)){
  const bot=await tg(c,"getMe");
  if(m.new_chat_members.some(x=>String(x.id)===String(bot.id)))await onboarding(c,m.chat,u.update_id);
  return true;
 }
 const cb=u.callback_query;
 if(cb&&typeof cb.data==="string"&&cb.data.startsWith("quizclass:")){
  const chat=cb.message?.chat,key=cb.data.slice(10);
  if(!chat||!GROUP_TYPES.includes(chat.type)||!validClassCode(key)){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Bu tugma sinf guruhida ishlaydi.",show_alert:true}).catch(()=>{});return true;}
  if(!await groupAdmin(c,chat.id,cb.from?.id,null)){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Sinfni faqat guruh administratori tanlaydi.",show_alert:true}).catch(()=>{});return true;}
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:classLabel(key)+" tanlandi."}).catch(()=>{});
  await configureGroupClass(c,chat,key,u.update_id);
  return true;
 }
 return false;
}
async function createAssignment(c,m,code,updateId,automatic=false){
 const b=quizBank[code];if(!b){await qmsg(c,m.chat.id,"👨‍🏫 Sinfni tanlang. Test faqat shu sinf guruhiga yuboriladi.",{reply_markup:classPicker()});return;}
 await quizUpdates(c).catch(()=>{});
 let row=await groupRow(c,m.chat);
 if(row.class_code!==code){row=(await table(c,QG,gfilter(m.chat.id),"PATCH",{class_code:code,updated_at:now()}))[0]||row;}
 const bot=await tg(c,"getMe");
 const member=await tg(c,"getChatMember",{chat_id:m.chat.id,user_id:bot.id}).catch(()=>null);
 if(!isAdminStatus(member)){
  if(!automatic)await qmsg(c,m.chat.id,"✅ "+b.label+" sinfi tanlandi! Botni administrator qiling. Shundan keyin test avtomatik e’lon qilinadi. Agar chiqmasa /test "+code+" yozing.");
  return;
 }
 if(row.publishing&&Date.now()-Date.parse(row.updated_at)>120000)
  row=(await table(c,QG,gfilter(m.chat.id)+"&publishing=eq.true","PATCH",{publishing:false,updated_at:now()}))[0]||row;
 const lock=(await table(c,QG,gfilter(m.chat.id)+"&publishing=eq.false","PATCH",{publishing:true,updated_at:now()}))[0];
 if(!lock)return;
 try{
  const activeQuery="?chat_id=eq."+m.chat.id+"&class_code=eq."+code+"&quiz_draft_id=is.null&expires_at=gt."+encodeURIComponent(now())+"&order=created_at.desc&limit=1";
  let a=(await table(c,QA,activeQuery))[0];
  if(a?.message_id){
   if(!automatic)await qmsg(c,m.chat.id,"📚 "+b.label+" sinfi testi allaqachon faol. Aziz o‘quvchilar, Mirzaqulov Qobiljon ustozning testini ishlashni unutmang!",{...groupExtra(a),reply_markup:mark(a,bot.username)});
   return;
  }
  if(!a)a=(await table(c,QA,"?source_update_id=eq."+updateId+"&limit=1"))[0];
  if(!a){
   const insert={code:crypto.randomUUID().replace(/-/g,""),class_code:code,chat_id:m.chat.id,thread_id:m.is_topic_message?m.message_thread_id:null,source_update_id:updateId};
   a=(await table(c,QA,"?on_conflict=source_update_id","POST",insert,"resolution=ignore-duplicates,return=representation"))[0]||(await table(c,QA,"?source_update_id=eq."+updateId+"&limit=1"))[0];
  }
  if(!a||String(a.chat_id)!==String(m.chat.id)||a.class_code!==code||a.message_id)return;
  const post=await qmsg(c,a.chat_id,groupText(a,await summary(c,a)),{...groupExtra(a),reply_markup:mark(a,bot.username)});
  await table(c,QA,"?code=eq."+a.code,"PATCH",{message_id:post.message_id,published_at:publicationTime(post)});
 }finally{await table(c,QG,gfilter(m.chat.id),"PATCH",{publishing:false,updated_at:now()});}
}
async function isMember(c,a,user){
 const member=await tg(c,"getChatMember",{chat_id:a.chat_id,user_id:user}).catch(()=>null);
 return ["creator","administrator","member"].includes(member?.status)||(member?.status==="restricted"&&member.is_member);
}
async function nextQuestion(c,a,s){
 const remaining=a.vacation_date?Math.floor((Date.parse(a.expires_at)-Date.now())/1000):60;
 if(a.vacation_date&&remaining<5){await qmsg(c,s.user_id,"🕗 Bugungi test uchun vaqt tugadi (18:00).").catch(()=>{});return;}
 const period=Math.min(60,remaining);
 const n=quizTotal(a);if(s.idx>=n||s.state==="done")return;
 const filter=qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.new";
 const claim=(await table(c,QT,filter,"PATCH",{state:"sending",updated_at:now()}))[0];
 if(!claim)return;
 const [question,options,correct]=quizFor(a).q[s.idx];
 try{
  const p=await tg(c,"sendPoll",{chat_id:s.user_id,question:(s.idx+1)+"/"+n+". "+question,options:options.map(text=>({text})),type:"quiz",is_anonymous:false,correct_option_ids:[correct],correct_option_id:correct,open_period:period,allows_multiple_answers:false});
  await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.sending","PATCH",{state:"waiting",poll_id:p.poll.id,poll_message_id:p.message_id,deadline:new Date((Number(p.date)||Math.floor(Date.now()/1000)+1)*1000+period*1000).toISOString(),updated_at:now()});
 }catch(e){
  await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.sending","PATCH",{state:"new",updated_at:now()});
  await qmsg(c,s.user_id,"Savol yuborilmadi. /davom orqali qayta urinib ko‘ring.").catch(()=>{});
 }
}
async function advance(c,a,s,correct){
 if(s.state!=="waiting"||a.vacation_date&&Date.now()>=Date.parse(a.expires_at))return;
 const n=quizTotal(a),idx=s.idx+1,score=s.score+(correct?1:0);
 const changed=(await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.waiting","PATCH",{idx,score,state:idx===n?"done":"new",poll_id:null,poll_message_id:null,deadline:null,updated_at:now()}))[0];
 if(!changed)return;
 if(idx===n){
  await qmsg(c,s.user_id,"✅ Test yakunlandi!\n"+quizFor(a).label+" · "+quizFor(a).title+"\nNatija: "+score+"/"+n+" ("+quizPct(score,n)+"%)\nGuruhda umumiy natija yangilanadi. Ismingiz bilan ballingizni guruhga chiqarishni istasangiz /ulash yuboring.").catch(()=>{});
  await updateGroup(c,a);
 }else await nextQuestion(c,a,changed);
}
async function resumeQuiz(c,a,s){
 if(s.state==="done"){await qmsg(c,s.user_id,"Bu testni ishlagansiz: "+s.score+"/"+quizTotal(a)+". /ulash — ixtiyoriy natijani guruhga chiqarish.");return;}
 if(a.vacation_date&&Date.now()>=Date.parse(a.expires_at)){await qmsg(c,s.user_id,"🕗 Bugungi test 18:00 da yopildi.");return;}
 if(s.state==="sending"&&Date.now()-Date.parse(s.updated_at)>90000){
  const fresh=(await table(c,QT,qsel(s.code,s.user_id)+"&state=eq.sending&idx=eq."+s.idx,"PATCH",{state:"new",updated_at:now()}))[0];if(fresh)await nextQuestion(c,a,fresh);return;
 }
 if(s.state==="new"){await nextQuestion(c,a,s);return;}
 if(s.state==="waiting"&&Date.now()>Date.parse(s.deadline)+5000){
  // If a Telegram close update was missed, recover a still-open poll if possible,
  // otherwise score the expired question as unanswered and continue.
  const p=await tg(c,"stopPoll",{chat_id:s.user_id,message_id:s.poll_message_id}).catch(()=>null);
  const correct=quizFor(a).q[s.idx][2];
  if(!p)await qmsg(c,s.user_id,"Oldingi savol vaqti tugagan; natijasi olinmagan bo‘lsa, javobsiz hisoblanadi.").catch(()=>{});
  await advance(c,a,s,!!p?.options?.[correct]?.voter_count);return;
 }
 await qmsg(c,s.user_id,"Test davom etmoqda. Oxirgi savolga javob bering yoki vaqt tugashini kuting.");
}
async function enterQuiz(c,m,code){
 const a=await assignment(c,code),user=m.from.id;
 if(!a||Date.parse(a.expires_at)<=Date.now()){await qmsg(c,user,"Test havolasi eskirgan. Ustozdan yangi test so‘rang.");return;}
 if(!await isMember(c,a,user)){await qmsg(c,user,"Test faqat u berilgan sinf guruhi a’zolari uchun. Avval o‘sha guruhga kiring.");return;}
 let s=(await table(c,QT,qsel(code,user)))[0];
 if(s){await resumeQuiz(c,a,s);return;}
 s=(await table(c,QT,"?on_conflict=code,user_id","POST",{code,user_id:user},"resolution=ignore-duplicates,return=representation"))[0];
 if(!s)return;
 await qmsg(c,user,"📚 "+quizFor(a).label+" · "+quizFor(a).title+"\n"+quizTotal(a)+" savol, har biriga 60 soniya. Javobdan keyin yoki vaqt tugagach keyingi savol chiqadi. Guruhga umumiy natija yuboriladi.");
 await nextQuestion(c,a,s);
 await updateGroup(c,a);
}

async function groupStatusReport(c){
 const groups=await table(c,QG,"?select=chat_id,class_code,welcome_state,updated_at&order=updated_at.desc&limit=100");
 const assignments=await table(c,QA,"?select=chat_id,class_code,message_id,expires_at&message_id=not.is.null&expires_at=gt."+encodeURIComponent(now())+"&limit=500");
 const bot=await tg(c,"getMe");
 const checked=[];
 // Check known chats in small batches. An API failure must not be reported as removal.
 for(let i=0;i<groups.length;i+=5){
  const batch=await Promise.all(groups.slice(i,i+5).map(async g=>{
   const [member,chat]=await Promise.all([
    tg(c,"getChatMember",{chat_id:g.chat_id,user_id:bot.id}).catch(()=>null),
    tg(c,"getChat",{chat_id:g.chat_id}).catch(()=>null)
   ]);
   const status=isAdminStatus(member)?"admin":botPresent(member)?"member":member&&["left","kicked"].includes(member.status)?"left":"unknown";
   const classCode=g.class_code||classFromTitle(chat?.title);
   const active=assignments.some(a=>String(a.chat_id)===String(g.chat_id)&&a.class_code===classCode);
   const title=String(chat?.title||("Guruh "+g.chat_id)).replace(/[\r\n]/g," ").slice(0,75);
   return {...g,classCode,status,title,active};
  }));
  checked.push(...batch);
 }
 const present=checked.filter(g=>g.status==="admin"||g.status==="member");
 const confirmedClasses=new Set(present.map(g=>g.classCode).filter(Boolean));
 const adminClasses=new Set(present.filter(g=>g.status==="admin").map(g=>g.classCode).filter(Boolean));
 const publishedClasses=new Set(present.filter(g=>g.active).map(g=>g.classCode).filter(Boolean));
 const statusLabel=g=>g.status==="admin"?"✅ Admin":g.status==="member"?"🟡 A’zo, admin emas":g.status==="left"?"🔴 Guruhdan chiqqan":"⚪ Tekshirilmadi";
 const expected=sortedClassCodes([...Object.keys(quizBank),...checked.map(g=>g.classCode)]);
 let text="👥 SINF GURUHLARI NAZORATI\n\n"
 +"🏫 Sinflar: "+expected.length+" ta\n"
 +"✅ Bot a’zo bo‘lgan sinflar: "+confirmedClasses.size+"/"+expected.length+"\n"
 +"👑 Admin qilingan sinflar: "+adminClasses.size+"/"+expected.length+"\n"
 +"📝 Faol testi e’lon qilingan sinflar: "+publishedClasses.size+"/"+expected.length+"\n\n";
 for(const key of expected){const b={label:classLabel(key)};
  const found=checked.filter(g=>g.classCode===key);
  if(!found.length){text+="❌ "+b.label+" — guruh qayd etilmagan\n\n";continue;}
  const a=found.some(g=>g.status==="admin"),m=found.some(g=>g.status==="member"),u=found.some(g=>g.status==="unknown");
  text+=(a?"✅":m?"🟡":u?"⚪":"🔴")+" "+b.label+" — "+(a?"admin":m?"a’zo":u?"holat aniqlanmadi":"guruhdan chiqqan")+(found.length>1?" ("+found.length+" guruh)":"")+"\n";
  for(const g of found.slice(0,3))text+="  • "+g.title+" — "+statusLabel(g)+" | "+(g.active?"📝 Test e’lon qilingan":"Test e’lon qilinmagan")+"\n";
  if(found.length>3)text+="  • Yana "+(found.length-3)+" ta guruh\n";
  text+="\n";
 }
 const unknown=checked.filter(g=>!g.classCode);
 if(unknown.length){
  text+="⚠️ Sinfi aniqlanmagan guruhlar ("+unknown.length+"):\n";
  for(const g of unknown.slice(0,5))text+="• "+g.title+" — "+statusLabel(g)+"\n";
  if(unknown.length>5)text+="• Yana "+(unknown.length-5)+" ta guruh\n";
  text+="\n";
 }
 if(groups.length===100)text+="⚠️ Hisobotda so‘nggi 100 ta qayd tekshirildi.\n";
 text+="ℹ️ Qayd etilmagan sinfda bot oldindan qo‘shilgan bo‘lsa, guruh administratori /start yozsin. Tekshirilmadi degani bot albatta chiqarilgan degani emas.\n\n🔄 Yangilash: /guruhlar";
 return text;
}


async function resultPages(c,name,query){
 const out=[];
 // Stable paging avoids the Data API row cap. Stop rather than silently undercount.
 for(let offset=0;offset<100000;offset+=500){
  const page=await table(c,name,query+"&limit=500&offset="+offset);
  out.push(...page);
  if(page.length<500)return out;
 }
 throw Error("quiz report limit reached");
}
async function allQuizResults(c){
 const [assignments,attempts]=await Promise.all([
  resultPages(c,QA,"?select=code,class_code,message_id,quiz_draft_id,questions,quiz_title&order=code.asc"),
  resultPages(c,QT,"?select=code,user_id,state,score&order=code.asc,user_id.asc")
 ]);
 const classes=new Map(sortedClassCodes([...Object.keys(quizBank),...assignments.map(a=>a.class_code)]).map(key=>[key,{posted:0,students:new Map()}]));
 const byCode=new Map();
 for(const a of assignments){
  const s=classes.get(a.class_code);if(!s)continue;
  byCode.set(a.code,{key:a.class_code,total:quizTotal(a)});if(a.message_id!=null)s.posted++;
 }
 // A repeated test from another group of the same class counts as one account.
 for(const a of attempts){
  const info=byCode.get(a.code),s=classes.get(info?.key);if(!s)continue;
  const uid=String(a.user_id);
  let p=s.students.get(uid);if(!p){p={done:false,best:null};s.students.set(uid,p);}
  if(a.state==="done"){p.done=true;p.best=Math.max(p.best??0,(Number(a.score)||0)*10/info.total);}
 }
 let started=0,finished=0,full=0,published=0,body="";
 for(const [key,s] of classes){
  const students=[...s.students.values()],done=students.filter(x=>x.done);
  const max=done.filter(x=>x.best===10).length;
  const avg=done.length?(done.reduce((total,x)=>total+x.best,0)/done.length).toFixed(1):"—";
  started+=students.length;finished+=done.length;full+=max;published+=s.posted?1:0;
  body+=(done.length?"✅":students.length?"⏳":s.posted?"📝":"❌")+" "+classLabel(key)+" sinf\n";
  if(!s.posted)body+="   Test e’lon qilinmagan.\n";
  body+="   Boshlagan: "+students.length+" | Yakunlagan: "+done.length+"\n"
  +"   Yakunlamagan: "+(students.length-done.length)+" | O‘rtacha: "+(done.length?avg+"/10":"—")+"\n"
  +"   10/10: "+max+" nafar\n\n";
 }
 const date=new Intl.DateTimeFormat("uz-UZ",{timeZone:"Asia/Tashkent",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date());
 return "📊 TEST NATIJALARI\n"+date+" (Toshkent vaqti)\n\n"
 +"🏫 Test e’lon qilingan sinflar: "+published+"/"+classes.size+"\n"
 +"👥 Boshlagan: "+started+"\n"
 +"✅ Yakunlagan: "+finished+"\n"
 +"⏳ Yakunlamagan: "+(started-finished)+"\n"
 +"🏆 10/10 olgan: "+full+"\n\n"+body
 +"ℹ️ Barcha e’lon qilingan testlar bo‘yicha. Bir sinfda takroriy ishtirok bitta Telegram hisob sifatida sanaladi; ball eng yuqori yakunlangan natijadan olinadi va 10 ballik tizimga keltiriladi.\n\n🔄 Yangilash: /testnatija";
}


// Custom quiz import. Each question is [question, options, correctIndex|null].
const QD="ustoz_quiz_drafts", LETTERS="ABCDEF";
function clipLine(line,start,end){return {text:line.text.slice(start,end),bold:(line.bold||[]).map(([a,b])=>[Math.max(a,start)-start,Math.min(b,end)-start]).filter(([a,b])=>b>a)};}
function trimLine(line){const s=line.text.search(/\S/);return s<0?{text:"",bold:[]}:clipLine(line,s,line.text.trimEnd().length);}
function textLines(text,entities=[],start=0){
 const result=[],bold=entities.filter(e=>e.type==="bold").map(e=>[e.offset,e.offset+e.length]);let pos=start;
 for(const part of text.slice(start).split("\n")){const end=pos+part.length;result.push({text:part.replace(/\r$/,""),bold:bold.map(([a,b])=>[Math.max(a,pos)-pos,Math.min(b,end)-pos]).filter(([a,b])=>b>a)});pos=end+1;}return result;
}
function splitOptions(line){
 const matches=[...line.text.matchAll(/(?:^|[\s;])(\*+\s*)?([A-Fa-f])\s*[\)\.:\-](?=\s|\*|[^\s])/g)];
 if(matches.length<2||matches.some((m,i)=>i>0&&LETTERS.indexOf(m[2].toUpperCase())!==LETTERS.indexOf(matches[i-1][2].toUpperCase())+1))return [line];
 const at=matches.map(m=>m.index+(m[0].match(/^[\s;]/)?.[0].length||0)),out=[];
 if(at[0]>0&&line.text.slice(0,at[0]).trim())out.push(trimLine(clipLine(line,0,at[0])));
 for(let i=0;i<at.length;i++)out.push(trimLine(clipLine(line,at[i],at[i+1]??line.text.length)));return out;
}
function answerOption(line){
 const m=line.text.match(/^\s*(\*+\s*)?([A-Fa-f])\s*[\)\.:\-]\s*(.*)$/);if(!m)return null;
 const tail=m[3],offset=line.text.length-tail.length,star=!!m[1]||/^\s*\*+/.test(tail)||/\*+\s*$/.test(tail);
 const cleaned=tail.replace(/^\s*\*+\s*/,"").replace(/\s*\*+\s*$/,"").trim();
 let total=0,bold=0;for(let i=offset;i<line.text.length;i++)if(!/[\s*]/.test(line.text[i])){total++;if((line.bold||[]).some(([a,b])=>i>=a&&i<b))bold++;}
 return {letter:m[2].toUpperCase(),text:cleaned,star,bold:total>0&&bold/total>=0.55};
}
function parseQuizLines(raw,titleFallback="Yangi test"){
 const lines=raw.map(x=>trimLine({text:String(x?.text||""),bold:Array.isArray(x?.bold)?x.bold:[]})).filter(x=>x.text).flatMap(splitOptions);
 const questions=[],issues=[];let current=null,title=titleFallback;
 const qprefix=/^(?:savol\s*)?(\d{1,3})\s*[\.\)\-:]\s*(.+)$/i;
 const answerKey=/^(?:to[‘’ʻ']?g[‘’ʻ']?ri\s+javob|javob|answer)\s*[:\-]\s*([A-F])[\.\)]?$/i;
 const firstNumber=lines.findIndex(x=>qprefix.test(x.text));
 function push(){
  if(!current)return;const opts=current.options,number=current.number||questions.length+1;
  if(!current.text.trim()||opts.length<2||opts.length>6||opts.some((o,i)=>o.letter!==LETTERS[i]))issues.push("Savol "+number+": kamida 2 ta, ketma-ket A), B), C)... javob varianti bo‘lishi kerak.");
  else if(current.text.length>280||opts.some(o=>!o.text||o.text.length>100))issues.push("Savol "+number+": savol 280, javob 100 belgidan oshmasin va bo‘sh bo‘lmasin.");
  else if(new Set(opts.map(o=>o.text.toLowerCase())).size!==opts.length)issues.push("Savol "+number+": javob variantlari takrorlangan.");
  else{
   const stars=opts.map((o,i)=>o.star?i:-1).filter(i=>i>=0),bold=opts.map((o,i)=>o.bold?i:-1).filter(i=>i>=0);let correct=null;
   if(current.keys.length){const keys=[...new Set(current.keys.map(x=>LETTERS.indexOf(x)))];if(keys.length===1&&keys[0]<opts.length&&(!stars.length||(stars.length===1&&stars[0]===keys[0])))correct=keys[0];}
   else if(stars.length===1)correct=stars[0];else if(!stars.length&&bold.length===1)correct=bold[0];
   if(questions.length<50)questions.push([current.text.trim(),opts.map(o=>o.text),correct]);else if(!issues.includes("50 tadan ortiq savol. Faylni qismlarga ajrating."))issues.push("50 tadan ortiq savol. Faylni qismlarga ajrating.");
  }current=null;
 }
 for(let i=0;i<lines.length;i++){
  const line=lines[i],t=line.text;
  if(/^(?:mavzu|test nomi|sarlavha|title)\s*:/i.test(t)&&!current){title=t.replace(/^[^:]+:\s*/,"").trim().slice(0,160)||title;continue;}
  const qm=t.match(qprefix);if(qm){push();current={number:qm[1],text:qm[2],options:[],keys:[]};continue;}
  if(!current&&firstNumber>=0&&i<firstNumber)continue;
  const key=t.match(answerKey);if(key&&current){current.keys.push(key[1].toUpperCase());continue;}
  const opt=answerOption(line);if(opt){if(!current)issues.push("Savolsiz javob: "+t.slice(0,70));else current.options.push(opt);continue;}
  if(/^\d{1,3}$/.test(t)&&current?.options.length)continue;
  const next=lines[i+1]&&answerOption(lines[i+1]);
  if(!current){current={number:0,text:t,options:[],keys:[]};continue;}
  if(current.options.length>=2&&next?.letter==="A"){push();current={number:0,text:t,options:[],keys:[]};continue;}
  if(!current.options.length)current.text+=" "+t;
  else{const last=current.options[current.options.length-1];last.text+=" "+t.replace(/^\*+\s*|\s*\*+$/g,"");if(/^\*|\*$/.test(t))last.star=true;}
 }
 push();return {title:String(title||"Yangi test").trim().slice(0,160)||"Yangi test",questions,issues:issues.slice(0,25)};
}
function validCustom(questions){return Array.isArray(questions)&&questions.length>=1&&questions.length<=50&&questions.every(q=>Array.isArray(q)&&typeof q[0]==="string"&&q[0].length>0&&q[0].length<=280&&Array.isArray(q[1])&&q[1].length>=2&&q[1].length<=6&&q[1].every(o=>typeof o==="string"&&o.length>0&&o.length<=100)&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length);}
const draftReady=d=>d&&(!d.issues?.length)&&validCustom(d.questions);
function quizFor(a){const b=quizBank[a.class_code];if(a.quiz_draft_id||a.questions){if(!validCustom(a.questions))throw Error("Invalid saved custom quiz");return {label:classLabel(a.class_code),title:a.quiz_title||"Yangi test",q:a.questions,topics:[]};}if(!b)throw Error("Unknown standard quiz");return {...b,title:"Informatika testi"};}
function quizTotal(a){return quizFor(a).q.length;}
function quizPct(score,n){return Math.round(score*100/Math.max(n,1));}
async function downloadQuizFile(c,doc){
 const name=String(doc.file_name||"test").slice(0,180),ext=name.toLowerCase().match(/\.(docx|pdf)$/)?.[1];
 if(!ext)throw Error("Faqat Word .docx yoki PDF .pdf formatini yuboring. Eski .doc faylni .docx qilib saqlang.");
 if(Number(doc.file_size||0)>8*1024*1024)throw Error("Fayl 8 MB dan oshmasin.");
 const file=await tg(c,"getFile",{file_id:doc.file_id});if(!file?.file_path||Number(file.file_size||0)>8*1024*1024||file.file_path.includes(".."))throw Error("Telegram faylni yuklab bo‘lmadi yoki fayl katta.");
 const data=await fetch("https://api.telegram.org/file/bot"+c.token+"/"+file.file_path,{signal:AbortSignal.timeout(25000)});
 if(!data.ok||Number(data.headers.get("content-length")||0)>8*1024*1024)throw Error("Faylni yuklab bo‘lmadi yoki hajmi katta.");
 const bytes=await data.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>8*1024*1024)throw Error("Fayl bo‘sh yoki 8 MB dan katta.");
 const r=await fetch(c.url+"/functions/v1/ustoz-quiz-import",{method:"POST",headers:{"Content-Type":"application/octet-stream","x-ustoz-import-secret":c.secret,"x-quiz-file-type":ext,apikey:c.key},body:bytes,signal:AbortSignal.timeout(60000)});
 let json;try{json=await r.json();}catch{}
 if(!r.ok||!Array.isArray(json?.lines))throw Error(typeof json?.error==="string"?json.error.slice(0,220):"Faylni o‘qib bo‘lmadi. Word yoki matnli PDF yuboring.");
 return {lines:json.lines,title:name.replace(/\.(docx|pdf)$/i,"").trim().slice(0,160)||"Yangi test"};
}
async function getDraft(c,id){if(!/^[a-f0-9]{32}$/.test(String(id)))return null;return (await table(c,QD,"?id=eq."+id+"&owner_id=eq."+c.owner+"&limit=1"))[0]||null;}
async function latestDraft(c){return (await table(c,QD,"?owner_id=eq."+c.owner+"&order=updated_at.desc&limit=1"))[0]||null;}
async function draftPreview(c,d){
 const missing=d.questions.filter(q=>q[2]===null).length;
 let intro="🧩 TEST LOYIHASI\n📚 "+d.title+"\n\nSavollar: "+d.questions.length+"\n✅ Javobi aniqlangan: "+(d.questions.length-missing)+"\n⚠️ Javobi aniqlanmagan: "+missing;
 if(d.issues?.length)intro+="\n\n❗ Tuzilishi xato:\n"+d.issues.map(x=>"• "+x).join("\n")+"\n\nFaylni tuzatib qayta yuboring.";
 await qmsg(c,Number(c.owner),intro.slice(0,3900));
 let part="";
 for(let i=0;i<d.questions.length;i++){
  const [q,opts,correct]=d.questions[i],block=(i+1)+". "+q+"\n"+opts.map((x,j)=>(correct===j?"✅ ":"")+LETTERS[j]+") "+x).join("\n")+(correct===null?"\n⚠️ Javobni belgilang: /javob "+(i+1)+" B":"")+"\n\n";
  if(part.length+block.length>3400){await qmsg(c,Number(c.owner),part);part="";}part+=block;
 }
 if(part)await qmsg(c,Number(c.owner),part);
 const btns=[];
 if(draftReady(d))btns.push([{text:"✅ Sinfni tanlash va yuborish",callback_data:"qchoose:"+d.id}]);
 else if(missing&&!d.issues?.length){const ix=d.questions.findIndex(q=>q[2]===null);btns.push(d.questions[ix][1].map((_,j)=>({text:(ix+1)+"-"+LETTERS[j],callback_data:"qans:"+d.id+":"+ix+":"+j})));}
 if(!d.issues?.length)btns.push([{text:"✏️ Javoblarni tahrirlash",callback_data:"qeditlist:"+d.id+":0"}]);
 btns.push([{text:"📊 Ushbu test natijalari",callback_data:"qreport:"+d.id}],[{text:"📚 Testlarim",callback_data:"qlist"}],[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]);
 await qmsg(c,Number(c.owner),draftReady(d)?"✅ To‘g‘ri javoblar aniqlandi. Guruhga yuborishdan oldin tekshirib oling.":"⚠️ Test hali e’lon qilinmaydi. /javob savol_raqami A/B/C/D orqali to‘g‘rilang.",{reply_markup:{inline_keyboard:btns}});
}
async function makeDraft(c,lines,title,updateId){
 const prior=(await table(c,QD,"?owner_id=eq."+c.owner+"&source_update_id=eq."+updateId+"&limit=1"))[0];if(prior)return draftPreview(c,prior);
 const parsed=parseQuizLines(lines,title);
 if(!parsed.questions.length){await qmsg(c,Number(c.owner),"❌ Test savollari aniqlanmadi.\n1. Kompyuter nima?\nA) Printer\n*B) Hisoblash qurilmasi\nC) Klaviatura\nD) Monitor"+(parsed.issues.length?"\n\n"+parsed.issues.slice(0,5).join("\n"):""));return;}
 const row={id:crypto.randomUUID().replace(/-/g,""),owner_id:Number(c.owner),source_update_id:updateId,title:parsed.title,questions:parsed.questions,issues:parsed.issues};
 const result=(await table(c,QD,"?on_conflict=owner_id,source_update_id","POST",row,"resolution=ignore-duplicates,return=representation"))[0]||(await table(c,QD,"?owner_id=eq."+c.owner+"&source_update_id=eq."+updateId+"&limit=1"))[0];
 if(result)await draftPreview(c,result);
}
async function setDraftAnswer(c,d,index,opt){
 if(!d||!Number.isInteger(index)||index<0||index>=d.questions.length||!Number.isInteger(opt)||opt<0||opt>=d.questions[index][1].length){await qmsg(c,Number(c.owner),"Savol raqami yoki javob varianti noto‘g‘ri. Masalan: /javob 3 B");return;}
 const published=(await table(c,QA,"?quiz_draft_id=eq."+d.id+"&message_id=not.is.null&select=code&limit=1"))[0];
 if(published){await qmsg(c,Number(c.owner),"Bu test e’lon qilingan. Eski natijalarni saqlash uchun tuzatishlarni yangi fayl sifatida import qiling.");return;}
 const questions=d.questions.map((q,i)=>i===index?[q[0],q[1],opt]:q),changed=(await table(c,QD,"?id=eq."+d.id+"&owner_id=eq."+c.owner,"PATCH",{questions,updated_at:now()}))[0];if(!changed)return;
 const missing=questions.findIndex(q=>q[2]===null),msg="✅ "+(index+1)+"-savol javobi "+LETTERS[opt]+" qilib belgilandi.";
 if(draftReady(changed))await qmsg(c,Number(c.owner),msg+"\nTest tayyor.",{reply_markup:{inline_keyboard:[[{text:"✅ Sinfni tanlash va yuborish",callback_data:"qchoose:"+d.id}],[{text:"🔎 Testni ko‘rish",callback_data:"qview:"+d.id}]]}});
 else if(missing>=0&&!changed.issues?.length)await qmsg(c,Number(c.owner),msg+"\n\n"+(missing+1)+". "+questions[missing][0]+"\n"+questions[missing][1].map((x,j)=>LETTERS[j]+") "+x).join("\n"),{reply_markup:{inline_keyboard:[questions[missing][1].map((_,j)=>({text:LETTERS[j],callback_data:"qans:"+d.id+":"+missing+":"+j}))]}});
 else await qmsg(c,Number(c.owner),msg+"\nTuzilishi xato savollar bor; faylni tuzatish kerak.");
}
async function draftReport(c,d){
 const rows=await table(c,QA,"?quiz_draft_id=eq."+d.id+"&message_id=not.is.null&order=created_at.desc&limit=100");
 if(!rows.length){await qmsg(c,Number(c.owner),"Bu test hali guruhga e’lon qilinmagan.");return;}
 let body="📊 "+d.title+"\n"+d.questions.length+" savol\n\n";
 for(const a of rows){
  const group=await tg(c,"getChat",{chat_id:a.chat_id}).catch(()=>null);
  body+="🏫 "+classLabel(a.class_code)+" · "+String(group?.title||"Sinf guruhi").slice(0,70)+"\n📅 "+(a.published_at?"":"≈ ")+reportDate(a.published_at||a.created_at)+"\n"+await summary(c,a)+"\n\n";
  if(body.length>3400){await qmsg(c,Number(c.owner),body.slice(0,3900));body="";}
 }
 if(body)await qmsg(c,Number(c.owner),body);
}

async function draftList(c){
 const rows=await table(c,QD,"?owner_id=eq."+c.owner+"&order=created_at.desc&limit=20");
 if(!rows.length){await qmsg(c,Number(c.owner),"📚 Hali test yaratmagansiz. .docx yoki .pdf yuboring yoki /testmatn buyrug‘idan foydalaning.");return;}
 await qmsg(c,Number(c.owner),"📚 SIZ YARATGAN TESTLAR\nSo‘nggi "+rows.length+" ta loyiha:",{reply_markup:{inline_keyboard:rows.map(d=>[{text:(draftReady(d)?"✅ ":"⚠️ ")+d.title.slice(0,45)+" · "+d.questions.length+" savol",callback_data:"qview:"+d.id}])}});
}
async function pickDraftClass(c,d){
 if(!draftReady(d)){await qmsg(c,Number(c.owner),"Javoblar yoki savol tuzilishida xato bor. Avval testni tuzating.");return;}
 const groups=await table(c,QG,"?select=class_code&class_code=not.is.null&limit=100"),keys=sortedClassCodes(groups.map(x=>x.class_code));
 if(!keys.length){await qmsg(c,Number(c.owner),"Sinf guruhlari topilmadi. Botni guruhga administrator qilib qo‘shing. Guruh administratori /sinf 5a kabi buyruq orqali sinfni belgilang.");return;}
 const rows=[];for(let i=0;i<keys.length;i+=3)rows.push(keys.slice(i,i+3).map(k=>({text:classLabel(k),callback_data:"qclass:"+d.id+":"+k})));
 await qmsg(c,Number(c.owner),"📚 "+d.title+"\nQaysi sinf guruhiga yuboramiz?",{reply_markup:{inline_keyboard:rows}});
}
async function pickDraftGroup(c,d,key){
 if(!draftReady(d)||!validClassCode(key))return;
 const groups=await table(c,QG,"?class_code=eq."+key+"&order=updated_at.desc&limit=20"),me=await tg(c,"getMe"),options=[];
 for(const g of groups){
  const member=await tg(c,"getChatMember",{chat_id:g.chat_id,user_id:me.id}).catch(()=>null);if(!isAdminStatus(member)||!await teacherCanPublish(c,g))continue;
  const chat=await tg(c,"getChat",{chat_id:g.chat_id}).catch(()=>null);
  options.push([{text:"📤 "+String(chat?.title||classLabel(key)+" guruhi").slice(0,48),callback_data:"qpublish:"+d.id+":"+g.chat_id}]);
 }
 if(!options.length){await qmsg(c,Number(c.owner),"⚠️ "+classLabel(key)+" sinfi uchun mos guruh topilmadi. Bot administrator bo‘lishi"+(c.isTeacher?", siz esa guruhga a’zo bo‘lishingiz":"")+" kerak.");return;}
 await qmsg(c,Number(c.owner),"Tasdiqlang: "+d.title+" · "+d.questions.length+" savol.\nQaysi guruhga yuboramiz?",{reply_markup:{inline_keyboard:options}});
}
async function publishDraft(c,d,chatId,updateId){
 if(!draftReady(d)||!/^-\d{1,16}$/.test(String(chatId)))return;
 const g=(await table(c,QG,"?chat_id=eq."+chatId+"&limit=1"))[0];if(!g||!validClassCode(g.class_code)){await qmsg(c,Number(c.owner),"Guruh yoki sinf aniqlanmadi.");return;}
 const bot=await tg(c,"getMe"),member=await tg(c,"getChatMember",{chat_id:Number(chatId),user_id:bot.id}).catch(()=>null);if(!isAdminStatus(member)){await qmsg(c,Number(c.owner),"Bot ushbu guruhda administrator emas.");return;}
 if(!await teacherCanPublish(c,g)){await qmsg(c,Number(c.owner),"Test yuborish uchun ushbu guruhga a’zo bo‘lishingiz kerak.");return;}
 const filter="?quiz_draft_id=eq."+d.id+"&chat_id=eq."+chatId+"&limit=1";let a=(await table(c,QA,filter))[0];
 if(a?.message_id){await qmsg(c,Number(c.owner),"Bu test ushbu guruhga avval yuborilgan.");return;}
 if(!a){const row={code:crypto.randomUUID().replace(/-/g,""),class_code:g.class_code,chat_id:Number(chatId),source_update_id:updateId,quiz_draft_id:d.id,quiz_title:d.title,questions:d.questions,teacher_name:c.teacherName||"Mirzaqulov Qobiljon",teacher_subject:c.teacherSubject||null};try{a=(await table(c,QA,"","POST",row))[0];}catch{a=(await table(c,QA,filter))[0];}}
 if(!a||a.message_id){await qmsg(c,Number(c.owner),"Test allaqachon yuborilgan yoki saqlanmadi.");return;}
 const lock=(await table(c,QG,gfilter(chatId)+"&publishing=eq.false","PATCH",{publishing:true,updated_at:now()}))[0];
 if(!lock){await qmsg(c,Number(c.owner),"Guruhda test yuborilmoqda. Bir ozdan keyin qayta tekshiring.");return;}
 try{a=(await table(c,QA,filter))[0];if(a.message_id)return;
  const post=await qmsg(c,a.chat_id,groupText(a,await summary(c,a)),{reply_markup:mark(a,bot.username)});
  await table(c,QA,"?code=eq."+a.code,"PATCH",{message_id:post.message_id,published_at:publicationTime(post)});
  await qmsg(c,Number(c.owner),"✅ "+classLabel(g.class_code)+" sinf guruhiga "+d.title+" ("+d.questions.length+" savol) yuborildi.");
 }finally{await table(c,QG,gfilter(chatId),"PATCH",{publishing:false,updated_at:now()});}
}
function importHelp(){return "🧩 YANGI TEST YARATISH\n\n📎 Word (.docx) yoki matnli PDF (.pdf) faylini shu botga yuboring (8 MB gacha, PDF 25 betgacha).\n\nYoki savollarni shu chatga matn ko‘rinishida yuboring (masalan /testmatn bilan):\n\n/testmatn\nMavzu: Informatika\n1. Kompyuter nima?\nA) Printer\n*B) Hisoblash qurilmasi\nC) Monitor\nD) Sichqoncha\n\nTo‘g‘ri javobni * yulduzcha bilan yoki Word/PDFda butun javob matnini qalin qilib belgilang. Javob: B ko‘rinishi ham ishlaydi.\n\n1–50 savol, har birida 2–6 variant, 60 soniya.\n\n❗ Noaniq javob uchun /javob 3 B yozing. Testni avval ko‘rib chiqasiz, keyin sinfni tanlab yuborasiz.\n📚 Saqlangan testlar: /testlarim";}
async function customQuizRoute(c,u){
 const cb=u.callback_query;
 if(cb&&typeof cb.data==="string"&&/^(?:qchoose:|qclass:|qpublish:|qview:|qans:|qreport:|qedit:|qeditlist:|qlist$|qfile$|qtext$|qmenu$|qguide$|qcreate$|qgroup$)/.test(cb.data)){
  if(String(cb.from?.id)!==c.owner||cb.message?.chat?.type!=="private"||String(cb.message?.chat?.id)!==c.owner){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Bu amal faqat ustozga tegishli.",show_alert:true}).catch(()=>{});return true;}
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id}).catch(()=>{});
  if(cb.data==="qlist"){await draftList(c);return true;}
  if(cb.data==="qmenu"){await quizHome(c);return true;}
  if(cb.data==="qguide"){await teacherGuide(c);return true;}
  if(cb.data==="qcreate"){await quizCreateMenu(c);return true;}
  if(cb.data==="qgroup"){await quizGroupLink(c);return true;}
  if(cb.data==="qfile"){await qmsg(c,Number(c.owner),"📎 Word (.docx) yoki matnli PDF (.pdf) test faylini shu chatga yuboring. Hajmi 8 MB gacha. To‘g‘ri javoblarni qalin yoki * bilan belgilang.",{reply_markup:{inline_keyboard:[[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]]}});return true;}
  if(cb.data==="qtext"){await qmsg(c,Number(c.owner),"✍️ Savollarni quyidagi namuna kabi nusxalab, shu chatga yuboring. Buyruq kerak emas.\n\nMavzu: Informatika\n1. Kompyuter nima?\nA) Printer\n*B) Hisoblash qurilmasi\nC) Monitor\nD) Sichqoncha\n\n2. ...\n\nTo‘g‘ri javobni * bilan belgilang.",{reply_markup:{inline_keyboard:[[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]]}});return true;}
  const [action,id,arg,second]=cb.data.split(":"),d=await getDraft(c,id);
  if(!d){await qmsg(c,Number(c.owner),"Test loyihasi topilmadi.");return true;}
  if(action==="qview")await draftPreview(c,d);else if(action==="qreport")await draftReport(c,d);else if(action==="qchoose")await pickDraftClass(c,d);else if(action==="qclass")await pickDraftGroup(c,d,arg);else if(action==="qpublish")await publishDraft(c,d,arg,u.update_id);else if(action==="qans")await setDraftAnswer(c,d,Number(arg),Number(second));else if(action==="qeditlist")await answerPicker(c,d,Number(arg));else if(action==="qedit")await editAnswerMenu(c,d,Number(arg));return true;
 }
 const m=u.message;if(!m||m.chat?.type!=="private"||String(m.from?.id)!==c.owner||String(m.chat?.id)!==c.owner)return false;
 if(m.document){
  await qmsg(c,Number(c.owner),"⏳ Fayl tekshirilmoqda, savollar va to‘g‘ri javoblar ajratilmoqda...");
  try{const d=await downloadQuizFile(c,m.document);await makeDraft(c,d.lines,d.title,u.update_id);}
  catch(e){const msg=String(e?.message||"");await qmsg(c,Number(c.owner),"❌ "+(/^(?:Faqat|Fayl|Telegram|Word|PDF|Bu |Parolli|Skanerlangan)/.test(msg)&&msg.length<250?msg:"Fayl importida xatolik. Faylni qayta yuboring yoki /testmatn orqali matn kiriting."));}
  return true;
 }
 const t=typeof m.text==="string"?m.text:"";
 if(t.trim()===MENU[12]||/^\/yangitest(?:@\w+)?\s*$/i.test(t)){await quizCreateMenu(c);return true;}
 if(t.trim()===B_GROUP){await quizGroupLink(c);return true;}
 if(t.trim()===B_HELP||t.trim()===B_GUIDE){await teacherGuide(c);return true;}
 if(t.trim()===MENU[13]||/^\/testlarim(?:@\w+)?\s*$/i.test(t)){await draftList(c);return true;}
 const manual=t.match(/^\/testmatn(?:@\w+)?(?:\s+|$)/i);
 if(manual){if(!t.slice(manual[0].length).trim()){await sendQuizMenu(c,Number(c.owner),importHelp());return true;}await makeDraft(c,textLines(t,m.entities||[],manual[0].length),"Yangi test",u.update_id);return true;}
 if(/(?:^|\n)\s*(?:savol\s*)?\d{1,3}\s*[.)\-:]/i.test(t)&&/(?:^|\n)\s*\*?\s*A\s*[.)\-:]/i.test(t)&&/(?:^|\n)\s*\*?\s*B\s*[.)\-:]/i.test(t)){await makeDraft(c,textLines(t,m.entities||[]),"Yangi test",u.update_id);return true;}
 const answer=t.trim().match(/^\/javob(?:@\w+)?\s+(\d{1,2})\s+([A-F])$/i);
 if(answer){await setDraftAnswer(c,await latestDraft(c),Number(answer[1])-1,LETTERS.indexOf(answer[2].toUpperCase()));return true;}
 return false;
}


const QTEACH="ustoz_quiz_teachers";
const TEACH_REPORT="📊 Mening test natijalarim";
const B_REGISTER="👨‍🏫 O‘qituvchi bo‘lib kirish",B_STUDENT="🎓 O‘quvchiman",B_STATUS="🔄 Ariza holati",B_CANCEL="❌ Bekor qilish",B_GROUP="➕ Botni guruhga qo‘shish",B_HELP="❓ Yordam",B_RESUME="▶️ Testni davom ettirish",B_SHARE="📤 Natijamni ulashish";
const QSIGN="ustoz_quiz_teacher_signup";
const B_GUIDE="📖 Test bo‘yicha yo‘riqnoma";
const teacherKeyboard={keyboard:[[MENU[12],MENU[13]],[TEACH_REPORT],[B_GROUP],[B_GUIDE]],resize_keyboard:true};
const entryKeyboard={inline_keyboard:[[{text:B_REGISTER,callback_data:"t_entry:teacher"}],[{text:B_STUDENT,callback_data:"t_entry:student"},{text:B_HELP,callback_data:"t_entry:help"}]]};
const pendingKeyboard={keyboard:[[B_STATUS],[B_STUDENT,B_HELP]],resize_keyboard:true};
const signupKeyboard={keyboard:[[B_CANCEL]],resize_keyboard:true};
const studentKeyboard={keyboard:[[B_RESUME],[B_SHARE],[B_REGISTER,B_HELP]],resize_keyboard:true};
const subjects=["Informatika","Matematika","Ona tili va adabiyot","Ingliz tili","Rus tili","Tarix","Geografiya","Biologiya","Kimyo","Fizika","Boshlang‘ich ta’lim","Jismoniy tarbiya","Texnologiya","Tarbiya","Musiqa","Tasviriy san’at"];
function validClassCode(code){return /^(?:1[01]|[1-9])[a-z]$/.test(String(code||""));}
function classLabel(code){const m=String(code||"").match(/^(\d+)([a-z])$/);return m?m[1]+"-"+m[2].toUpperCase():"Sinf";}
function sortedClassCodes(values){return [...new Set(values.filter(validClassCode))].sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b));}
function normalizeClassCode(input){const s=String(input||"").toLowerCase().replace(/[\s-]/g,"").replace(/а/g,"a").replace(/б/g,"b");return validClassCode(s)?s:null;}
async function teacherRow(c,id){
 if(!/^\d{1,16}$/.test(String(id)))return null;
 return (await table(c,QTEACH,"?user_id=eq."+id+"&limit=1"))[0]||null;
}
function teacherCtx(c,row){
 return {...c,rootOwner:c.owner,owner:String(row.user_id),teacherName:row.display_name,teacherSubject:row.subject||"",isTeacher:true};
}
function ownerQuizCtx(c){return {...c,rootOwner:c.owner,teacherName:"Mirzaqulov Qobiljon",teacherSubject:"Informatika",isTeacher:false};}
async function sendQuizMenu(c,chat,text){
 if(c.isTeacher)return qmsg(c,chat,text.slice(0,3900),{reply_markup:teacherKeyboard});
 return send(c,chat,text);
}
async function teacherWelcome(c,row){
 await sendQuizMenu(teacherCtx(c,row),Number(row.user_id),"Assalomu alaykum, "+row.display_name+" ustoz!\n\n✅ O‘qituvchi ruxsatingiz faol.\n\n🧩 Word/PDF yoki matndan test yarating, javoblarni tekshiring, sinf guruhiga yuboring.\n📚 Faqat o‘z testlaringizni ko‘rasiz.\n📊 Natijalarni alohida kuzatasiz.\n\nTest yuboriladigan guruhga o‘zingiz a’zo, bot esa administrator bo‘lishi kerak.\n\n📖 «Test bo‘yicha yo‘riqnoma» tugmasi orqali tayyorlash va yuborish tartibini ko‘ring.");
 await teacherGuide(teacherCtx(c,row));
}
async function teacherRequest(c,m,args){
 const uid=m.from.id,existing=await teacherRow(c,uid);
 if(existing?.status==="approved"){await teacherWelcome(c,existing);return;}
 if(existing?.status==="pending"){await showTeacherStatus(c,uid,existing);return;}
 if(existing?.status==="blocked"){await qmsg(c,uid,"O‘qituvchi ruxsati berilmagan yoki bekor qilingan. Administratorga murojaat qiling.");return;}
 if(!args){await qmsg(c,uid,"👨‍🏫 O‘qituvchi sifatida ariza yuboring:\n/ustoz Ism Familiya | Fan\n\nMisol: /ustoz Aliyev Ali | Matematika\nIsm-sharifingiz test e’lonida ko‘rsatiladi. Administrator tasdiqlagach test yaratishingiz mumkin.");return;}
 const [namePart,...subjectParts]=args.split("|"),display_name=namePart.trim().replace(/\s+/g," ").slice(0,120),subject=subjectParts.join("|").trim().replace(/\s+/g," ").slice(0,80);
 if(display_name.length<3||!/\p{L}/u.test(display_name)||display_name.split(" ").length<2){await qmsg(c,uid,"Ism va familiyangizni to‘liq yozing. /ustoz Ism Familiya | Fan");return;}
 const row=(await table(c,QTEACH,"?on_conflict=user_id","POST",{user_id:uid,display_name,subject,status:"pending"},"resolution=ignore-duplicates,return=representation"))[0];
 await qmsg(c,uid,"✅ Arizangiz qabul qilindi. Administrator tasdiqlashini kuting.",{reply_markup:pendingKeyboard});
 if(row)await qmsg(c,Number(c.owner),"👨‍🏫 YANGI O‘QITUVCHI ARIZASI\n\nIsm: "+display_name+(subject?"\nFan: "+subject:"")+"\nTelegram ID: "+uid+"\n\nTest yaratish huquqini berasizmi?",{reply_markup:{inline_keyboard:[[{text:"✅ Tasdiqlash",callback_data:"teacherok:"+uid},{text:"❌ Rad etish",callback_data:"teacherblock:"+uid}]]}}).catch(()=>{});
}
async function teacherList(c){
 const rows=await table(c,QTEACH,"?select=user_id,display_name,subject,status&order=created_at.desc&limit=100");
 if(!rows.length){await qmsg(c,Number(c.owner),"👨‍🏫 Hozircha o‘qituvchilar arizasi yo‘q.\nUlarga botga /ustoz Ism Familiya | Fan yozishni ayting.");return;}
 const pending=rows.filter(x=>x.status==="pending").length,approved=rows.filter(x=>x.status==="approved").length;
 const buttons=rows.map(x=>[{text:(x.status==="approved"?"✅ ":x.status==="pending"?"⏳ ":"🚫 ")+x.display_name.slice(0,45)+(x.subject?" · "+x.subject.slice(0,15):""),callback_data:"teacherinfo:"+x.user_id}]);
 await qmsg(c,Number(c.owner),"👨‍🏫 O‘QITUVCHILAR NAZORATI\n\n✅ Tasdiqlangan: "+approved+"\n⏳ Kutilmoqda: "+pending+"\n🚫 Ruxsatsiz: "+(rows.length-approved-pending)+"\n\nO‘qituvchini tanlab ruxsatini boshqaring.",{reply_markup:{inline_keyboard:buttons}});
}
async function teacherInfo(c,id){
 const row=await teacherRow(c,id);if(!row){await qmsg(c,Number(c.owner),"O‘qituvchi topilmadi.");return;}
 const status=row.status==="approved"?"✅ Tasdiqlangan":row.status==="pending"?"⏳ Kutilmoqda":"🚫 Ruxsat yo‘q";
 const buttons=[];
 if(row.status!=="approved")buttons.push([{text:"✅ Tasdiqlash",callback_data:"teacherok:"+id}]);
 if(row.status!=="blocked")buttons.push([{text:"🚫 Ruxsatni bekor qilish / rad etish",callback_data:"teacherblock:"+id}]);
 buttons.push([{text:"📊 O‘qituvchi hisoboti",callback_data:"qrpt:a:d:"+id+":0:all:0"}]);
 buttons.push([{text:"⬅️ O‘qituvchilar",callback_data:"teacherlist"}]);
 await qmsg(c,Number(c.owner),row.display_name+(row.subject?"\nFan: "+row.subject:"")+"\nTelegram ID: "+row.user_id+"\n"+status,{reply_markup:{inline_keyboard:buttons}});
}
async function teacherDecision(c,id,approve){
 const row=await teacherRow(c,id);if(!row){await qmsg(c,Number(c.owner),"O‘qituvchi topilmadi.");return;}
 const status=approve?"approved":"blocked";
 const change=(await table(c,QTEACH,"?user_id=eq."+id,"PATCH",{status,updated_at:now(),approved_at:approve?now():null}))[0];
 if(!change)return;
 await qmsg(c,Number(c.owner),(approve?"✅ Ruxsat berildi: ":"🚫 Ruxsat bekor qilindi: ")+row.display_name);
 if(approve)await teacherWelcome(c,change).catch(()=>{});
 else await qmsg(c,Number(id),"O‘qituvchi test yaratish ruxsatingiz bekor qilindi. O‘quvchi sifatida berilgan testlarni ishlashingiz mumkin.").catch(()=>{});
}
async function ownTeacherResults(c){
 const rows=await table(c,QD,"?owner_id=eq."+c.owner+"&order=created_at.desc&limit=20");
 if(!rows.length){await qmsg(c,Number(c.owner),"Hali yaratgan testlaringiz yo‘q.");return;}
 await qmsg(c,Number(c.owner),"📊 MENING TEST NATIJALARIM\nNatijalarini ko‘rish uchun testni tanlang:",{reply_markup:{inline_keyboard:rows.map(d=>[{text:d.title.slice(0,50)+" · "+d.questions.length+" savol",callback_data:"qreport:"+d.id}])}});
}

async function entryMenu(c,id,text="Assalomu alaykum! USTOZ AI 21-maktab test botiga xush kelibsiz. Quyidan o‘zingizga mos bo‘limni tanlang."){
 return qmsg(c,id,text,{reply_markup:entryKeyboard});
}
async function showTeacherStatus(c,id,row){
 if(row?.status==="approved")return teacherWelcome(c,row);
 if(row?.status==="pending")return qmsg(c,id,"⏳ Arizangiz tasdiqlanishi kutilmoqda. Administrator tasdiqlagach test yaratish menyusi ochiladi.",{reply_markup:pendingKeyboard});
 if(row?.status==="blocked")return entryMenu(c,id,"🚫 O‘qituvchi ruxsati bekor qilingan. Administratorga murojaat qiling. O‘quvchi sifatida test ishlashingiz mumkin.");
 return entryMenu(c,id,"Hali o‘qituvchi arizangiz yo‘q. «O‘qituvchi bo‘lib kirish» tugmasini bosing.");
}
async function signupRow(c,id){
 return (await table(c,QSIGN,"?user_id=eq."+id+"&limit=1"))[0]||null;
}
async function signupClear(c,id){
 await table(c,QSIGN,"?user_id=eq."+id,"DELETE",undefined,"return=minimal");
}
function subjectButtons(){
 const rows=[];for(let i=0;i<subjects.length;i+=2)rows.push(subjects.slice(i,i+2).map((subject,j)=>({text:subject,callback_data:"t_subject:"+(i+j)})));
 rows.push([{text:"✏️ Boshqa fan",callback_data:"t_subject:other"},{text:"❌ Bekor qilish",callback_data:"t_cancel"}]);
 return {inline_keyboard:rows};
}
async function askSubject(c,id,name){
 await qmsg(c,id,"✅ "+name+"\n\nQaysi fandan dars berasiz? Fanni tugmadan tanlang yoki fan nomini yozib yuboring.",{reply_markup:subjectButtons()});
}
async function startSignup(c,m,row){
 const id=m.from.id;
 if(row)return showTeacherStatus(c,id,row);
 let flow=await signupRow(c,id);
 if(!flow)flow=(await table(c,QSIGN,"?on_conflict=user_id","POST",{user_id:id,display_name:null,updated_at:now()},"resolution=ignore-duplicates,return=representation"))[0]||await signupRow(c,id);
 if(flow?.display_name)return askSubject(c,id,flow.display_name);
 await qmsg(c,id,"👨‍🏫 O‘qituvchi sifatida ro‘yxatdan o‘tish\n\n1-qadam: ism-familiyangizni to‘liq yozing.\nMisol: Aliyev Ali Akmalovich",{reply_markup:signupKeyboard});
}
async function completeSignup(c,m,name,subject){
 const id=m.from.id,clean=String(subject||"").trim().replace(/\s+/g," ");
 if(clean.length<2||clean.length>80||!/[\p{L}]/u.test(clean)||clean.includes("|")||clean.startsWith("/")){
  await qmsg(c,id,"Fan nomini to‘g‘ri yozing yoki ro‘yxatdan tanlang.",{reply_markup:subjectButtons()});return;
 }
 await teacherRequest(c,m,name+" | "+clean);
 if(await teacherRow(c,id))await signupClear(c,id);
}
async function signupText(c,m,row,t){
 const id=m.from.id;
 if(t===B_REGISTER){await startSignup(c,m,row);return true;}
 if(t===B_STATUS){await showTeacherStatus(c,id,row);return true;}
 if(t===B_CANCEL){await signupClear(c,id);await showTeacherStatus(c,id,row);return true;}
 if(t===B_STUDENT){await signupClear(c,id);await qmsg(c,id,"🎓 Sinf guruhiga yuborilgan «Testni boshlash» tugmasi orqali testni ishlang. Har savolga 60 soniya. Davom ettirish va natijani ulashish tugmalari shu yerda.",{reply_markup:studentKeyboard});return true;}
 if(t===B_HELP&&row?.status!=="approved"){await entryMenu(c,id,"O‘qituvchi bo‘lsangiz ariza yuboring. O‘quvchi bo‘lsangiz sinf guruhidagi test havolasini oching.");return true;}
 if(row)return false;
 const flow=await signupRow(c,id);
 if(!flow||!t||t.startsWith("/"))return false;
 if(!flow.display_name){
  const name=t.replace(/\s+/g," ").trim();
  if(name.length<3||name.length>120||name.includes("|")||name.split(" ").length<2||!/^[-\p{L}\p{M} .ʻʼ’‘']+$/u.test(name)){
   await qmsg(c,id,"Ism va familiyangizni to‘liq yozing. Masalan: Aliyev Ali.",{reply_markup:signupKeyboard});return true;}
  await table(c,QSIGN,"?user_id=eq."+id,"PATCH",{display_name:name,updated_at:now()});
  await askSubject(c,id,name);return true;
 }
 await completeSignup(c,m,flow.display_name,t);return true;
}
async function signupCallback(c,cb){
 if(!/^(?:t_subject:(?:\d+|other)|t_cancel|t_entry:(?:teacher|student|help))$/.test(cb.data))return false;
 const id=cb.from?.id;
 if(cb.message?.chat?.type!=="private"||String(cb.message?.chat?.id)!==String(id)){
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Shaxsiy chatda foydalaning.",show_alert:true}).catch(()=>{});return true;}
 await tg(c,"answerCallbackQuery",{callback_query_id:cb.id}).catch(()=>{});
 const row=await teacherRow(c,id);
 if(cb.data.startsWith("t_entry:")){
  const mode=cb.data.split(":")[1];
  if(mode==="teacher")await startSignup(c,{from:cb.from},row);
  else if(mode==="student")await signupText(c,{from:cb.from},row,B_STUDENT);
  else if(row?.status==="approved")await teacherGuide(teacherCtx(c,row));
  else await entryMenu(c,id,"O‘qituvchi bo‘lsangiz ro‘yxatdan o‘ting. O‘quvchi bo‘lsangiz sinf guruhidagi test tugmasini bosing.");
  return true;
 }
 if(cb.data==="t_cancel"){await signupClear(c,id);await showTeacherStatus(c,id,row);return true;}
 if(row){await showTeacherStatus(c,id,row);return true;}
 const flow=await signupRow(c,id);if(!flow?.display_name){await entryMenu(c,id,"Avval ro‘yxatdan o‘tish tugmasini bosing.");return true;}
 const arg=cb.data.split(":")[1];
 if(arg==="other"){await qmsg(c,id,"✏️ Fan nomini yozib yuboring.",{reply_markup:signupKeyboard});return true;}
 if(subjects[Number(arg)])await completeSignup(c,{from:cb.from},flow.display_name,subjects[Number(arg)]);
 return true;
}
async function quizCreateMenu(c){
 await qmsg(c,Number(c.owner),"🧩 Test qanday tayyorlanadi? Quyidan usulni tanlang.",{reply_markup:{inline_keyboard:[[{text:"📄 Word yoki PDF yuklash",callback_data:"qfile"}],[{text:"✍️ Matndan test tuzish",callback_data:"qtext"}],[{text:"📚 Testlarim",callback_data:"qlist"}],[{text:"📖 Yo‘riqnoma",callback_data:"qguide"}],[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]]}});
}
async function quizGroupLink(c){
 const bot=await tg(c,"getMe");
 await qmsg(c,Number(c.owner),"👥 Botni sinf Telegram guruhiga qo‘shing va administrator qiling. Siz ham o‘sha guruhga a’zo bo‘ling. Guruh administratori bot yuborgan tugmalardan sinfni tanlaydi.",{reply_markup:{inline_keyboard:[[{text:"➕ Sinf guruhiga qo‘shish",url:"https://t.me/"+bot.username+"?startgroup=add"}],[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]]}});
}
async function quizHome(c){
 await sendQuizMenu(c,Number(c.owner),"🏠 Bosh menyu\nQuyidagi tugmalardan foydalaning.");
}
async function answerPicker(c,d,page=0){
 const total=d.questions.length,pages=Math.ceil(total/20);page=Math.max(0,Math.min(pages-1,page||0));
 const rows=[];for(let i=page*20;i<Math.min(total,page*20+20);i+=5)rows.push(d.questions.slice(i,Math.min(i+5,total)).map((q,j)=>({text:(i+j+1)+(q[2]===null?" ⚠️":""),callback_data:"qedit:"+d.id+":"+(i+j)})));
 const nav=[];if(page>0)nav.push({text:"⬅️ Oldingi",callback_data:"qeditlist:"+d.id+":"+(page-1)});if(page<pages-1)nav.push({text:"Keyingi ➡️",callback_data:"qeditlist:"+d.id+":"+(page+1)});if(nav.length)rows.push(nav);
 rows.push([{text:"⬅️ Testga qaytish",callback_data:"qview:"+d.id}]);
 await qmsg(c,Number(c.owner),"✏️ Javobini o‘zgartiradigan savol raqamini tanlang.",{reply_markup:{inline_keyboard:rows}});
}
async function editAnswerMenu(c,d,index){
 if(!Number.isInteger(index)||index<0||index>=d.questions.length)return;
 const q=d.questions[index];
 await qmsg(c,Number(c.owner),(index+1)+". "+q[0]+"\n\n"+q[1].map((x,j)=>(j===q[2]?"✅ ":"")+LETTERS[j]+") "+x).join("\n")+"\n\nTo‘g‘ri javobni tanlang.",{reply_markup:{inline_keyboard:[q[1].map((_,j)=>({text:LETTERS[j],callback_data:"qans:"+d.id+":"+index+":"+j})),[{text:"⬅️ Savollar",callback_data:"qeditlist:"+d.id+":"+Math.floor(index/20)}]]}});
}


const REPORT_PERIOD={all:"Barcha vaqt",today:"Bugun",w:"Oxirgi 7 kun",m:"Oxirgi 30 kun"};
function reportSince(period){
 if(period==="all")return null;
 const tz=5*3600000,d=new Date(Date.now()+tz);d.setUTCHours(0,0,0,0);
 d.setUTCDate(d.getUTCDate()-(period==="w"?6:period==="m"?29:0));
 return new Date(d.getTime()-tz).toISOString();
}
function reportDate(value){
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return "—";
 return new Intl.DateTimeFormat("uz-UZ",{timeZone:"Asia/Tashkent",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(date);
}
function publicationTime(post){return Number.isFinite(post?.date)?new Date(post.date*1000).toISOString():now();}
function reportBtn(text,scope,mode,teacher,cls,period,page=0){
 return {text,callback_data:["qrpt",scope,mode,teacher||"0",cls||"0",period,page].join(":")};
}
async function reportData(c,teacher,cls,period,mode,page=0,limit=6){
 const result=await table(c,"rpc/ustoz_quiz_activity_report","","POST",{p_owner:Number(c.owner),p_teacher:teacher?Number(teacher):null,p_class:cls||null,p_from:reportSince(period),p_mode:mode,p_offset:page*limit,p_limit:limit});
 const data=Array.isArray(result)?result[0]:result;
 if(!data?.summary)throw Error("quiz report unavailable");
 return data;
}
function reportSummary(s,cls){
 return (cls?"":"🧩 Yaratilgan test loyihalari: "+s.created+"\n")+
 "📚 E’lon qilingan turli testlar: "+s.tests+"\n"+
 "📤 Guruhlarga yuborilgan: "+s.publications+" marta"+(s.standard_posts?" (shundan "+s.standard_posts+" ta tayyor test e’loni)":"")+"\n"+
 "👥 Boshlagan noyob o‘quvchilar: "+s.students+"\n"+
 "✅ Yakunlagan noyob o‘quvchilar: "+s.finished_students+"\n"+
 "📝 Boshlangan test ishlashlar: "+s.started_attempts+"\n"+
 "🏁 Yakunlangan test ishlashlar: "+s.finished_attempts;
}
function reportPeriodRows(scope,mode,teacher,cls,period){
 return [[["all","Barcha"],["today","Bugun"]],[["w","7 kun"],["m","30 kun"]]].map(row=>row.map(([p,label])=>reportBtn((p===period?"✅ ":"")+label,scope,mode,teacher,cls,p,0)));
}
function reportNav(scope,mode,teacher,cls,period,page,total,limit){
 const nav=[];if(page>0)nav.push(reportBtn("⬅️ Oldingi",scope,mode,teacher,cls,period,page-1));
 if((page+1)*limit<total)nav.push(reportBtn("Keyingi ➡️",scope,mode,teacher,cls,period,page+1));return nav;
}
async function reportHome(c,id,scope,period="all"){
 const teacher=scope==="m"?String(id):null;
 const r=await reportData(c,teacher,null,period,"overview");
 const rows=[];
 if(scope==="a")rows.push([reportBtn("👨‍🏫 O‘qituvchilar bo‘yicha",scope,"t",null,null,period)],[reportBtn("🏫 Sinflar bo‘yicha",scope,"c",null,null,period)]);
 else rows.push([reportBtn("🏫 Sinflarim bo‘yicha",scope,"c",teacher,null,period)],[{text:"📚 Testlarim",callback_data:"qlist"}]);
 rows.push([reportBtn("📅 Testlar va sanalar",scope,"d",teacher,null,period)],...reportPeriodRows(scope,"h",teacher,null,period));
 await qmsg(c,id,(scope==="a"?"📊 MAKTAB TEST HISOBOTI":"📊 MENING TEST HISOBOTIM")+"\n🗓 "+REPORT_PERIOD[period]+"\n\n"+reportSummary(r.summary,null)+"\n\nO‘quvchilar noyob Telegram hisoblari bo‘yicha sanaladi. Test ishlashlar sonida takroriy testlar alohida hisoblanadi.",{reply_markup:{inline_keyboard:rows}});
}
async function reportTeachers(c,id,scope,teacher,cls,period,page){
 const limit=8,r=await reportData(c,teacher,cls,period,"teachers",page,limit),rows=[];
 let text="👨‍🏫 O‘QITUVCHILAR HISOBOTI"+(cls?" · "+classLabel(cls):"")+"\n🗓 "+REPORT_PERIOD[period]+"\n\n";
 for(const [i,t] of r.teachers.entries()){
  text+=(page*limit+i+1)+". "+t.name+(t.subject?" · "+t.subject:"")+"\n"+(cls?"":"   Yaratgan: "+t.created+" | ")+"Yuborgan: "+t.publications+"\n   Ishlagan: "+t.students+" | Yakunlagan: "+t.finished_students+" (noyob)\n   Yakunlangan testlar: "+t.finished_attempts+"\n\n";
  rows.push([reportBtn("👨‍🏫 "+t.name.slice(0,42)+" · "+t.publications+" e’lon",scope,"d",String(t.id),cls,period)]);
 }
 if(!r.teachers.length)text+="O‘qituvchi topilmadi.\n";
 const nav=reportNav(scope,"t",teacher,cls,period,page,r.teacher_total,limit);if(nav.length)rows.push(nav);
 rows.push(...reportPeriodRows(scope,"t",teacher,cls,period),[reportBtn("⬅️ Hisobot bosh menyusi",scope,"h",null,null,period)]);
 await qmsg(c,id,text,{reply_markup:{inline_keyboard:rows}});
}
async function reportClasses(c,id,scope,teacher,period,page){
 const limit=12,r=await reportData(c,teacher,null,period,"classes",page,limit),rows=[];
 let text="🏫 SINFLAR BO‘YICHA HISOBOT\n🗓 "+REPORT_PERIOD[period]+"\n\n";
 for(const a of r.classes){text+=classLabel(a.class_code)+" · "+a.publications+" e’lon · "+a.students+" ishlagan · "+a.finished_students+" yakunlagan\n";rows.push([reportBtn("📊 "+classLabel(a.class_code)+" · "+a.publications+" test e’loni",scope,"d",teacher,a.class_code,period)]);}
 if(!r.classes.length)text+="Bu davrda sinfga test yuborilmagan yoki sinf guruhlari qayd etilmagan.";
 const nav=reportNav(scope,"c",teacher,null,period,page,r.class_total,limit);if(nav.length)rows.push(nav);
 rows.push(...reportPeriodRows(scope,"c",teacher,null,period),[reportBtn("⬅️ Hisobot bosh menyusi",scope,"h",null,null,period)]);
 await qmsg(c,id,text,{reply_markup:{inline_keyboard:rows}});
}
async function reportDetails(c,id,scope,teacher,cls,period,page){
 const limit=6,r=await reportData(c,teacher,cls,period,"assignments",page,limit);
 let who="";
 if(teacher){if(String(teacher)===c.owner)who="Mirzaqulov Qobiljon · Informatika";else{const t=await teacherRow(c,teacher);who=t?t.display_name+(t.subject?" · "+t.subject:""):"O‘qituvchi";}}
 let text="📅 TESTLAR VA SANALAR\n"+(who?who+"\n":"")+(cls?"🏫 "+classLabel(cls)+" sinf\n":"")+"🗓 "+REPORT_PERIOD[period]+"\n\n"+reportSummary(r.summary,cls)+"\n\n";
 for(const [i,a] of r.assignments.entries()){
  text+=(page*limit+i+1)+". "+(a.historical?"≈ ":"")+reportDate(a.sent_at)+" · "+classLabel(a.class_code)+"\n👨‍🏫 "+a.teacher_name+(a.teacher_subject?" · "+a.teacher_subject:"")+"\n📚 "+String(a.title).slice(0,150)+" ("+a.question_count+" savol)\n👥 Ishlashni boshlagan: "+a.started+" | ✅ Yakunlagan: "+a.finished+"\n📊 O‘rtacha: "+(a.avg_score==null?"—":a.avg_score+"/"+a.question_count)+"\n\n";
 }
 if(!r.assignments.length)text+="Bu tanlov bo‘yicha e’lon qilingan test yo‘q.\n";
 if(r.assignments.some(a=>a.historical))text+="≈ Eski e’lonlar uchun bazada qayd etilgan sana; yangi e’lonlarda aniq Telegram vaqti.\n";
 const rows=[];
 const nav=reportNav(scope,"d",teacher,cls,period,page,r.summary.publications,limit);if(nav.length)rows.push(nav);
 if(teacher&&!cls)rows.push([reportBtn("🏫 Sinfni tanlash",scope,"c",teacher,null,period)]);
 if(cls&&!teacher&&scope==="a")rows.push([reportBtn("👨‍🏫 O‘qituvchini tanlash",scope,"t",null,cls,period)]);
 rows.push(...reportPeriodRows(scope,"d",teacher,cls,period),[reportBtn("⬅️ Hisobot bosh menyusi",scope,"h",null,null,period)]);
 await qmsg(c,id,text,{reply_markup:{inline_keyboard:rows}});
}
async function reportCallback(c,cb){
 if(!String(cb.data||"").startsWith("qrpt:"))return false;
 const m=cb.data.match(/^qrpt:([am]):([htcd]):(0|\d{1,16}):(0|(?:1[01]|[1-9])[a-z]):(all|today|w|m):(\d{1,5})$/),id=cb.from?.id;
 if(!m||!id||cb.message?.chat?.type!=="private"||String(cb.message?.chat?.id)!==String(id)){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Shaxsiy chatda foydalaning.",show_alert:true}).catch(()=>{});return true;}
 const [,scope,mode,tid,key,period,p]=m;
 if(scope==="a"&&String(id)!==c.owner||scope==="m"&&String(id)!==c.owner&&(await teacherRow(c,id))?.status!=="approved"){
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Bu hisobot uchun ruxsat yo‘q.",show_alert:true}).catch(()=>{});return true;}
 // Self-service scope can never be changed by editing a callback.
 const teacher=scope==="m"?String(id):tid==="0"?null:tid,cls=key==="0"?null:key,page=Number(p);
 if(scope==="m"&&mode==="t"){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Faqat o‘z hisobotingiz mavjud.",show_alert:true}).catch(()=>{});return true;}
 await tg(c,"answerCallbackQuery",{callback_query_id:cb.id}).catch(()=>{});
 if(mode==="h")await reportHome(c,id,scope,period);
 else if(mode==="t")await reportTeachers(c,id,scope,teacher,cls,period,page);
 else if(mode==="c")await reportClasses(c,id,scope,teacher,period,page);
 else await reportDetails(c,id,scope,teacher,cls,period,page);return true;
}
async function teacherGuide(c){
 await qmsg(c,Number(c.owner),"📖 TEST YARATISH VA SINFGA YUBORISH YO‘RIQNOMASI\n\n1️⃣ «🧩 Test yaratish» tugmasini bosing. Word (.docx) yoki matnli PDF (.pdf) yuklash, yoki matndan test tuzishni tanlang.\n\n2️⃣ Har savolni raqamlang, A), B), C), D) variantlarini yozing. Word/PDFda to‘g‘ri javobning butun matnini qalin qiling yoki oldiga * qo‘ying. Namuna:\nMavzu: Matematika\n1. 2 + 2 nechaga teng?\nA) 3\n*B) 4\nC) 5\nD) 6\n\n3️⃣ Bot ajratgan javoblarni tekshiring. Xato bo‘lsa «Javoblarni tahrirlash» → savol raqami → to‘g‘ri variant. 1–50 savol, har biriga 60 soniya.\n\n4️⃣ «Sinfni tanlash va yuborish» tugmasini bosing. Sinfni, keyin tegishli Telegram guruhini tanlang. Botni avval guruhga administrator qilib qo‘shing, o‘zingiz ham guruh a’zosi bo‘ling. Guruh administratori botning sinf tanlash tugmasini bosishi kerak.\n\n5️⃣ O‘quvchilar guruhdagi «Testni boshlash» tugmasini bosib ishlaydi. Guruhdagi umumiy natija avtomatik yangilanadi. «Mening test natijalarim» orqali sanalar, sinflar va yakunlaganlar sonini kuzating.",{reply_markup:{inline_keyboard:[[{text:"➕ Botni guruhga qo‘shish",callback_data:"qgroup"}],[{text:"🧩 Test yaratish",callback_data:"qcreate"}],[{text:"⬅️ Bosh menyu",callback_data:"qmenu"}]]}});
}

async function teacherGateway(c,u){
 const cb=u.callback_query;
 if(cb&&typeof cb.data==="string"){
  if(await reportCallback(c,cb))return true;
  if(await signupCallback(c,cb))return true;
  const admin=cb.data.match(/^(teacherinfo|teacherok|teacherblock):(\d{1,16})$/),list=cb.data==="teacherlist";
  if(admin||list){
   if(String(cb.from?.id)!==c.owner||String(cb.message?.chat?.id)!==c.owner||cb.message?.chat?.type!=="private"){
    await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Faqat bot administratori.",show_alert:true}).catch(()=>{});return true;
   }
   await tg(c,"answerCallbackQuery",{callback_query_id:cb.id}).catch(()=>{});
   if(list)await teacherList(c);else if(admin[1]==="teacherinfo")await teacherInfo(c,admin[2]);else await teacherDecision(c,admin[2],admin[1]==="teacherok");return true;
  }
  if(!/^(?:qchoose:|qclass:|qpublish:|qview:|qans:|qreport:|qedit:|qeditlist:|qlist$|qfile$|qtext$|qmenu$|qguide$|qcreate$|qgroup$)/.test(cb.data))return false;
  if(cb.message?.chat?.type!=="private"||String(cb.message?.chat?.id)!==String(cb.from?.id))return false;
  if(String(cb.from.id)===c.owner)return customQuizRoute(ownerQuizCtx(c),u);
  const row=await teacherRow(c,cb.from.id);
  if(row?.status==="approved")return customQuizRoute(teacherCtx(c,row),u);
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"O‘qituvchi ruxsati mavjud emas.",show_alert:true}).catch(()=>{});return true;
 }
 const m=u.message;
 if(!m||m.chat?.type!=="private"||String(m.chat?.id)!==String(m.from?.id))return false;
 const t=typeof m.text==="string"?m.text.trim():"",owner=String(m.from.id)===c.owner;
 if(owner){
  if(t===MENU[11]||/^\/(?:testnatija|natija|hisobot)(?:@\w+)?$/i.test(t)){await reportHome(c,m.from.id,"a");return true;}
  if(t===MENU[14]||/^\/ustozlar(?:@\w+)?$/i.test(t)){await teacherList(c);return true;}
  return customQuizRoute(ownerQuizCtx(c),u);
 }
 const registration=t.match(/^\/ustoz(?:@\w+)?(?:\s+([\s\S]+))?$/i);
 if(registration){await teacherRequest(c,m,registration[1]||"");return true;}
 if(/^\/start(?:@\w+)?\s+q[a-f0-9]{32}$/i.test(t)||/^\/(?:davom|ulash)(?:@\w+)?$/i.test(t)||t===B_RESUME||t===B_SHARE)return false;
 const row=await teacherRow(c,m.from.id);
 if(/^\/start(?:@\w+)?\s+teacher$/i.test(t)){await startSignup(c,m,row);return true;}
 if(/^\/start(?:@\w+)?(?:\s+[\w-]+)?$/i.test(t)||/^\/(?:menu|help)(?:@\w+)?$/i.test(t)||/^(?:start|boshlash|старт|меню|menu)$/i.test(t)){
  if(row)await showTeacherStatus(c,m.from.id,row);
  else await entryMenu(c,m.from.id);
  return true;
 }
 if(await signupText(c,m,row,t))return true;
 if(row?.status==="approved"){
  const tc=teacherCtx(c,row);
  if(t===TEACH_REPORT||/^\/(?:testnatija|natija|meningnatijam)(?:@\w+)?$/i.test(t)){await reportHome(c,m.from.id,"m");return true;}
  if(await customQuizRoute(tc,u))return true;
  if(t){await sendQuizMenu(tc,m.from.id,"🏠 Bosh menyu. Quyidagi tugmalardan foydalaning.");return true;}
  return false;
 }
 if(m.document||t===MENU[12]||t===MENU[13]||/^\/(?:yangitest|testmatn|testlarim|javob)(?:\s|$)/i.test(t)){
  await showTeacherStatus(c,m.from.id,row);return true;
 }
 if(t){if(row)await showTeacherStatus(c,m.from.id,row);else await entryMenu(c,m.from.id);return true;}
 return false;
}
async function teacherCanPublish(c,group){
 if(!c.isTeacher)return true;
 // Recheck current group membership instead of trusting any chosen group ID.
 return await isMember(c,{chat_id:group.chat_id},Number(c.owner));
}

async function quizRoute(c,u){
 if(await teacherGateway(c,u))return true;
 if(await quizGroupEvents(c,u))return true;
 const p=u.poll,answer=u.poll_answer;
 if(p||answer){
  const pollId=String(p?.id||answer?.poll_id||"");if(!/^[A-Za-z0-9_-]{1,128}$/.test(pollId))return true;
  if(p&&!p.is_closed&&!(p.total_voter_count>0))return true;
  const s=(await table(c,QT,"?poll_id=eq."+pollId+"&state=eq.waiting&limit=1"))[0];
  if(!s)return true;
  const a=await assignment(c,s.code);if(!a)return true;
  const correct=quizFor(a).q[s.idx][2];
  if(answer){
   if(String(answer.user?.id)!==String(s.user_id)||!answer.option_ids?.length)return true;
   await advance(c,a,s,answer.option_ids.includes(correct));
  }else await advance(c,a,s,!!p.options?.[correct]?.voter_count);
  return true;
 }
 const m=u.message;if(!m||typeof m.text!=="string")return false;
 const owner=String(m.from?.id)===c.owner;
 const entered=m.text.trim();
 const t=m.chat.type==="private"?(entered===B_RESUME?"/davom":entered===B_SHARE?"/ulash":owner?(entered===MENU[9]?"/testlar":entered===MENU[10]?"/guruhlar":entered===MENU[11]?"/testnatija":entered):entered):entered;
 const cmd=t.match(/^\/(start|test|testlar|natija|davom|ulash|guruhlar|testnatija|sinf)(?:@\w+)?(?:\s+([\w-]+))?$/i);if(!cmd)return false;
 const what=cmd[1].toLowerCase(),arg=(cmd[2]||"").toLowerCase();
 if(m.chat.type==="private"){
  const user=m.from.id;if(String(m.chat.id)!==String(user))return true;
  if(what==="start"&&/^q[a-f0-9]{32}$/.test(arg)){await enterQuiz(c,m,arg.slice(1));return true;}
  if(what==="start"&&owner&&!arg){await quizUpdates(c).catch(()=>{});return false;}
  if((what==="testnatija"||what==="natija")&&owner){await send(c,user,await allQuizResults(c));return true;}
  if(what==="guruhlar"&&owner){await send(c,user,await groupStatusReport(c));return true;}
  if(what==="testlar"&&owner){
   await quizUpdates(c);const bot=await tg(c,"getMe");
   const rows=Object.entries(quizBank).map(([key,b])=>[{text:b.label+" • Testni guruhga yuborish",url:"https://t.me/"+bot.username+"?startgroup=quiz"+key}]);
   await qmsg(c,user,"📚 6 ta sinf uchun 10 tadan test tayyor.\nSinfni tanlang, tegishli guruhni oching. Botni guruhga qo‘shing va administrator qiling. Sinf nomi aniqlansa test avtomatik e’lon qilinadi, aks holda guruh administratori sinfni tanlaydi."+(!bot.can_join_groups?"\n⚠️ BotFather orqali /setjoingroups ni yoqing.":""),{reply_markup:{inline_keyboard:rows}});return true;
  }
  if(what==="davom"||what==="ulash"){
   const s=(await table(c,QT,"?user_id=eq."+user+"&state="+(what==="ulash"?"eq.done":"neq.done")+"&order=updated_at.desc&limit=1"))[0];
   if(!s){await qmsg(c,user,"Mos test topilmadi. Sinf guruhidagi test havolasini oching.");return true;}
   const a=await assignment(c,s.code);if(!a)return true;
   if(what==="davom"){await resumeQuiz(c,a,s);return true;}
   if(!await isMember(c,a,user)){await qmsg(c,user,"Natijani yuborish uchun sinf guruhiga a’zo bo‘ling.");return true;}
   if(s.shared){await qmsg(c,user,"Natijangiz avval guruhga yuborilgan.");return true;}
   const claim=(await table(c,QT,qsel(s.code,user)+"&shared=eq.false","PATCH",{shared:true}))[0];if(!claim)return true;
   const name=[m.from.first_name,m.from.last_name].filter(Boolean).join(" ").slice(0,100);
   try{await qmsg(c,a.chat_id,"🎓 "+name+" — "+quizFor(a).label+" · "+quizFor(a).title+": "+s.score+"/"+quizTotal(a)+" ("+quizPct(s.score,quizTotal(a))+"%).",{...groupExtra(a)});await qmsg(c,user,"Natijangiz guruhga yuborildi.");}
   catch{await table(c,QT,qsel(s.code,user),"PATCH",{shared:false});await qmsg(c,user,"Guruhga yuborilmadi. Keyinroq /ulash ni qayta yuboring.").catch(()=>{});}
   return true;
  }
  return false;
 }
 if(!GROUP_TYPES.includes(m.chat.type))return false;
 if(what==="sinf"){if(!await groupAdmin(c,m.chat.id,m.from?.id,m.sender_chat))return true;await configureGroupClass(c,m.chat,normalizeClassCode(arg),u.update_id);return true;}
 if(what==="test"||what==="start"){
  if(!await groupAdmin(c,m.chat.id,m.from?.id,m.sender_chat))return true;
  if(what==="start"&&!arg){await onboarding(c,m.chat,u.update_id);return true;}
  if(what==="start"&&!/^quiz[6789][ab]$/.test(arg))return true;
  const row=await groupRow(c,m.chat);
  const code=what==="test"?(arg?arg.replace("-",""):row.class_code||classFromTitle(m.chat.title)):arg.slice(4);
  if(validClassCode(code)&&!quizBank[code])await configureGroupClass(c,m.chat,code,u.update_id);else await createAssignment(c,m,code,u.update_id);return true;
 }
 if(what==="natija"){
  if(!await groupAdmin(c,m.chat.id,m.from?.id,m.sender_chat))return true;
  const a=(await table(c,QA,"?chat_id=eq."+m.chat.id+"&order=created_at.desc&limit=1"))[0];
  await qmsg(c,m.chat.id,a?classLabel(a.class_code)+" • "+await summary(c,a):"Bu guruhda hali test yo‘q.",m.is_topic_message?{message_thread_id:m.message_thread_id}:{});return true;
 }
 return false;
}

Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const c=config();
 if(!c)return new Response("Configuration missing",{status:503});
 if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==c.secret)return new Response("Forbidden",{status:403});
 try{
 const u=await req.json();if(!Number.isSafeInteger(u.update_id))return new Response("Bad update",{status:400});if(await quizRoute(c,u))return new Response("OK");const m=u.message;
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
