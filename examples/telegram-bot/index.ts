// @ts-nocheck
function serverKey(){try{const k=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default;if(typeof k==="string"&&k.startsWith("sb_secret_"))return k;}catch{}return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";}
// Personal Telegram bot demo, one authorized owner; no external dependencies.
// Deploy with verify_jwt=false ONLY for this webhook; secret header is checked below.
const MENU = ["📅 Bugungi ish rejam","⚙️ Avtomatik xizmatlar","📝 Menga vazifa bering","➕ Yangi xizmat qo‘shish","💡 Qo‘shimcha ko‘rsatmalar","📋 Vazifalar tarixi","📚 Ertangi darslarga tayyorgarlik","📂 Dars jadvali va kitoblar","✅ Darslar tayyorligi","📝 Sinflar uchun testlar","👥 Sinf guruhlari nazorati","📊 Test natijalari"];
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
const keyboard = {keyboard:[[MENU[0],MENU[1]],[MENU[2],MENU[3]],[MENU[4],MENU[5]],[MENU[6]],[MENU[8]],[MENU[7]],[MENU[9]],[MENU[10]],[MENU[11]]],resize_keyboard:true};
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
 case "start":return "Assalomu alaykum, hurmatli ustoz! Men USTOZ AI yordamchi botining sinov namunasiman.\n\nSizga taqdim etiladigan avtomatik xizmatlar takliflarini menyudan ko‘ring. Agar boshqa xizmat kerak bo‘lsa, qo‘shing.\n\nMenga vazifa bering! Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!\n\n"+instructions+"\n\nSaytni bir marta bog‘lash: /web. Barcha qurilmalarni uzish: /revokeweb.\n\nDars jadvali va kitoblaringizni taqdim etish uchun 📂 Dars jadvali va kitoblar tugmasini bosing. Tayyor slaydlar, testlar va dars holati: ✅ Darslar tayyorligi yoki /readiness.\n\n📝 Sinflar uchun testlar — 6 ta sinfga 10 tadan testni Telegram guruhlariga yuborish. /testlar\n\n👥 Sinf guruhlari nazorati — bot qaysi sinflarga qo‘shilganini, adminligini va test holatini tekshirish. /guruhlar\n\n📊 Test natijalari — barcha sinflarning boshlagan va yakunlagan ishtirokchilari. /testnatija";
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
 const done=rows.filter(x=>x.state==="done"), avg=done.length?(done.reduce((s,x)=>s+x.score,0)/done.length).toFixed(1):"—";
 return "📊 Natijalar\nBoshlagan: "+rows.length+" | Yakunlagan: "+done.length+"\nO‘rtacha: "+avg+"/10"+(done.length?"\n10/10: "+done.filter(x=>x.score===10).length+" nafar":"");
}
function groupText(a,stats){
 const b=quizBank[a.class_code];
 return "📣 DIQQAT, AZIZ O‘QUVCHILAR!\n\n🎓 21-maktab informatika fani o‘qituvchisi Mirzaqulov Qobiljon ustozning "+b.label+" sinfi uchun testi tayyor!\n\n📚 Takrorlash uchun oxirgi 3 mavzu:\n"+b.topics.map(x=>"• "+x).join("\n")+"\n\n📝 10 ta oson savol, 4 ta javob varianti.\n⏱ Har biriga 60 soniya · Maksimal 10 ball.\n💪 Savollarni diqqat bilan o‘qing va mustaqil ishlang.\n\n▶️ Pastdagi tugmani bosing. Testni shaxsiy chatda ishlaysiz; guruhda umumiy natija chiqadi. Shaxsiy natijani xohlasangiz /ulash bilan guruhga yuborasiz.\n\n"+stats+"\n\nHavola 7 kun amal qiladi.";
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
 for(const m of t.matchAll(/(?:^|[^\p{L}\p{N}])([6789])[\s-]*(?:sinf[\s-]*)?([ab])(?=$|[^\p{L}\p{N}])/gu)){
  const code=m[1]+m[2];if(quizBank[code])found.add(code);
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
 const keys=Object.keys(quizBank);return {inline_keyboard:[keys.slice(0,2),keys.slice(2,4),keys.slice(4,6)].map(row=>row.map(key=>({text:quizBank[key].label+" sinf",callback_data:"quizclass:"+key})))};
}
function promotionText(row,admin){
 const cls=row.class_code?quizBank[row.class_code].label+" sinfi":"sinf";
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
 if(row.class_code&&isAdminStatus(status))await createAssignment(c,{chat},row.class_code,updateId,true);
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
  if(!chat||!GROUP_TYPES.includes(chat.type)||!quizBank[key]){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Bu tugma sinf guruhida ishlaydi.",show_alert:true}).catch(()=>{});return true;}
  if(!await groupAdmin(c,chat.id,cb.from?.id,null)){await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:"Sinfni faqat guruh administratori tanlaydi.",show_alert:true}).catch(()=>{});return true;}
  await tg(c,"answerCallbackQuery",{callback_query_id:cb.id,text:quizBank[key].label+" tanlandi."}).catch(()=>{});
  await createAssignment(c,{chat},key,u.update_id,false);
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
  const activeQuery="?chat_id=eq."+m.chat.id+"&class_code=eq."+code+"&expires_at=gt."+encodeURIComponent(now())+"&order=created_at.desc&limit=1";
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
  await table(c,QA,"?code=eq."+a.code,"PATCH",{message_id:post.message_id});
 }finally{await table(c,QG,gfilter(m.chat.id),"PATCH",{publishing:false,updated_at:now()});}
}
async function isMember(c,a,user){
 const member=await tg(c,"getChatMember",{chat_id:a.chat_id,user_id:user}).catch(()=>null);
 return ["creator","administrator","member"].includes(member?.status)||(member?.status==="restricted"&&member.is_member);
}
async function nextQuestion(c,a,s){
 if(s.idx>=10||s.state==="done")return;
 const filter=qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.new";
 const claim=(await table(c,QT,filter,"PATCH",{state:"sending",updated_at:now()}))[0];
 if(!claim)return;
 const [question,options,correct]=quizBank[a.class_code].q[s.idx];
 try{
  const p=await tg(c,"sendPoll",{chat_id:s.user_id,question:(s.idx+1)+"/10. "+question,options:options.map(text=>({text})),type:"quiz",is_anonymous:false,correct_option_ids:[correct],correct_option_id:correct,open_period:60,allows_multiple_answers:false});
  await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.sending","PATCH",{state:"waiting",poll_id:p.poll.id,poll_message_id:p.message_id,deadline:new Date((Number(p.date)||Math.floor(Date.now()/1000)+1)*1000+60000).toISOString(),updated_at:now()});
 }catch(e){
  await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.sending","PATCH",{state:"new",updated_at:now()});
  await qmsg(c,s.user_id,"Savol yuborilmadi. /davom orqali qayta urinib ko‘ring.").catch(()=>{});
 }
}
async function advance(c,a,s,correct){
 if(s.state!=="waiting")return;
 const idx=s.idx+1,score=s.score+(correct?1:0);
 const changed=(await table(c,QT,qsel(s.code,s.user_id)+"&idx=eq."+s.idx+"&state=eq.waiting","PATCH",{idx,score,state:idx===10?"done":"new",poll_id:null,poll_message_id:null,deadline:null,updated_at:now()}))[0];
 if(!changed)return;
 if(idx===10){
  await qmsg(c,s.user_id,"✅ Test yakunlandi!\n"+quizBank[a.class_code].label+" informatika\nNatija: "+score+"/10 ("+(score*10)+"%)\nGuruhda umumiy natija yangilanadi. Ismingiz bilan ballingizni guruhga chiqarishni istasangiz /ulash yuboring.").catch(()=>{});
  await updateGroup(c,a);
 }else await nextQuestion(c,a,changed);
}
async function resumeQuiz(c,a,s){
 if(s.state==="done"){await qmsg(c,s.user_id,"Bu testni ishlagansiz: "+s.score+"/10. /ulash — ixtiyoriy natijani guruhga chiqarish.");return;}
 if(s.state==="sending"&&Date.now()-Date.parse(s.updated_at)>90000){
  const fresh=(await table(c,QT,qsel(s.code,s.user_id)+"&state=eq.sending&idx=eq."+s.idx,"PATCH",{state:"new",updated_at:now()}))[0];if(fresh)await nextQuestion(c,a,fresh);return;
 }
 if(s.state==="new"){await nextQuestion(c,a,s);return;}
 if(s.state==="waiting"&&Date.now()>Date.parse(s.deadline)+5000){
  // If a Telegram close update was missed, recover a still-open poll if possible,
  // otherwise score the expired question as unanswered and continue.
  const p=await tg(c,"stopPoll",{chat_id:s.user_id,message_id:s.poll_message_id}).catch(()=>null);
  const correct=quizBank[a.class_code].q[s.idx][2];
  if(!p)await qmsg(c,s.user_id,"Oldingi savol vaqti tugagan; natijasi olinmagan bo‘lsa, javobsiz hisoblanadi.").catch(()=>{});
  await advance(c,a,s,!!p?.options?.[correct]?.voter_count);return;
 }
 await qmsg(c,s.user_id,"Test davom etmoqda. Oxirgi savolga javob bering yoki vaqt tugashini kuting.");
}
async function enterQuiz(c,m,code){
 const a=await assignment(c,code),user=m.from.id;
 if(!a||Date.parse(a.expires_at)<Date.now()){await qmsg(c,user,"Test havolasi eskirgan. Ustozdan yangi test so‘rang.");return;}
 if(!await isMember(c,a,user)){await qmsg(c,user,"Test faqat u berilgan sinf guruhi a’zolari uchun. Avval o‘sha guruhga kiring.");return;}
 let s=(await table(c,QT,qsel(code,user)))[0];
 if(s){await resumeQuiz(c,a,s);return;}
 s=(await table(c,QT,"?on_conflict=code,user_id","POST",{code,user_id:user},"resolution=ignore-duplicates,return=representation"))[0];
 if(!s)return;
 await qmsg(c,user,"📚 "+quizBank[a.class_code].label+" informatika testi\n10 savol, har biriga 60 soniya. Javobdan keyin yoki vaqt tugagach keyingi savol chiqadi. Guruhga umumiy natija yuboriladi.");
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
 let text="👥 SINF GURUHLARI NAZORATI\n\n"
 +"🏫 Sinflar: 6 ta\n"
 +"✅ Bot a’zo bo‘lgan sinflar: "+confirmedClasses.size+"/6\n"
 +"👑 Admin qilingan sinflar: "+adminClasses.size+"/6\n"
 +"📝 Faol testi e’lon qilingan sinflar: "+publishedClasses.size+"/6\n\n";
 for(const [key,b] of Object.entries(quizBank)){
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
  resultPages(c,QA,"?select=code,class_code,message_id&order=code.asc"),
  resultPages(c,QT,"?select=code,user_id,state,score&order=code.asc,user_id.asc")
 ]);
 const classes=new Map(Object.keys(quizBank).map(key=>[key,{posted:0,students:new Map()}]));
 const byCode=new Map();
 for(const a of assignments){
  const s=classes.get(a.class_code);if(!s)continue;
  byCode.set(a.code,a.class_code);if(a.message_id!=null)s.posted++;
 }
 // A repeated test from another group of the same class counts as one account.
 for(const a of attempts){
  const s=classes.get(byCode.get(a.code));if(!s)continue;
  const uid=String(a.user_id);
  let p=s.students.get(uid);if(!p){p={done:false,best:null};s.students.set(uid,p);}
  if(a.state==="done"){p.done=true;p.best=Math.max(p.best??0,Number(a.score)||0);}
 }
 let started=0,finished=0,full=0,published=0,body="";
 for(const [key,s] of classes){
  const students=[...s.students.values()],done=students.filter(x=>x.done);
  const max=done.filter(x=>x.best===10).length;
  const avg=done.length?(done.reduce((total,x)=>total+x.best,0)/done.length).toFixed(1):"—";
  started+=students.length;finished+=done.length;full+=max;published+=s.posted?1:0;
  body+=(done.length?"✅":students.length?"⏳":s.posted?"📝":"❌")+" "+quizBank[key].label+" sinf\n";
  if(!s.posted)body+="   Test e’lon qilinmagan.\n";
  body+="   Boshlagan: "+students.length+" | Yakunlagan: "+done.length+"\n"
  +"   Yakunlamagan: "+(students.length-done.length)+" | O‘rtacha: "+(done.length?avg+"/10":"—")+"\n"
  +"   10/10: "+max+" nafar\n\n";
 }
 const date=new Intl.DateTimeFormat("uz-UZ",{timeZone:"Asia/Tashkent",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date());
 return "📊 INFORMATIKA TEST NATIJALARI\n"+date+" (Toshkent vaqti)\n\n"
 +"🏫 Test e’lon qilingan sinflar: "+published+"/6\n"
 +"👥 Boshlagan: "+started+"\n"
 +"✅ Yakunlagan: "+finished+"\n"
 +"⏳ Yakunlamagan: "+(started-finished)+"\n"
 +"🏆 10/10 olgan: "+full+"\n\n"+body
 +"ℹ️ Barcha e’lon qilingan testlar bo‘yicha. Bir sinfda takroriy ishtirok bitta Telegram hisob sifatida sanaladi; ball eng yuqori yakunlangan natijadan olinadi.\n\n🔄 Yangilash: /testnatija";
}

async function quizRoute(c,u){
 if(await quizGroupEvents(c,u))return true;
 const p=u.poll,answer=u.poll_answer;
 if(p||answer){
  const pollId=String(p?.id||answer?.poll_id||"");if(!/^[A-Za-z0-9_-]{1,128}$/.test(pollId))return true;
  if(p&&!p.is_closed&&!(p.total_voter_count>0))return true;
  const s=(await table(c,QT,"?poll_id=eq."+pollId+"&state=eq.waiting&limit=1"))[0];
  if(!s)return true;
  const a=await assignment(c,s.code);if(!a)return true;
  const correct=quizBank[a.class_code].q[s.idx][2];
  if(answer){
   if(String(answer.user?.id)!==String(s.user_id)||!answer.option_ids?.length)return true;
   await advance(c,a,s,answer.option_ids.includes(correct));
  }else await advance(c,a,s,!!p.options?.[correct]?.voter_count);
  return true;
 }
 const m=u.message;if(!m||typeof m.text!=="string")return false;
 const owner=String(m.from?.id)===c.owner;
 const entered=m.text.trim();
 const t=owner&&m.chat.type==="private"?(entered===MENU[9]?"/testlar":entered===MENU[10]?"/guruhlar":entered===MENU[11]?"/testnatija":entered):entered;
 const cmd=t.match(/^\/(start|test|testlar|natija|davom|ulash|guruhlar|testnatija)(?:@\w+)?(?:\s+([\w-]+))?$/i);if(!cmd)return false;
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
   try{await qmsg(c,a.chat_id,"🎓 "+name+" — "+quizBank[a.class_code].label+" testi: "+s.score+"/10 ("+(s.score*10)+"%).",{...groupExtra(a)});await qmsg(c,user,"Natijangiz guruhga yuborildi.");}
   catch{await table(c,QT,qsel(s.code,user),"PATCH",{shared:false});await qmsg(c,user,"Guruhga yuborilmadi. Keyinroq /ulash ni qayta yuboring.").catch(()=>{});}
   return true;
  }
  return false;
 }
 if(!GROUP_TYPES.includes(m.chat.type))return false;
 if(what==="test"||what==="start"){
  if(!await groupAdmin(c,m.chat.id,m.from?.id,m.sender_chat))return true;
  if(what==="start"&&!arg){await onboarding(c,m.chat,u.update_id);return true;}
  if(what==="start"&&!/^quiz[6789][ab]$/.test(arg))return true;
  const row=await groupRow(c,m.chat);
  const code=what==="test"?(arg?arg.replace("-",""):row.class_code||classFromTitle(m.chat.title)):arg.slice(4);
  await createAssignment(c,m,code,u.update_id);return true;
 }
 if(what==="natija"){
  if(!await groupAdmin(c,m.chat.id,m.from?.id,m.sender_chat))return true;
  const a=(await table(c,QA,"?chat_id=eq."+m.chat.id+"&order=created_at.desc&limit=1"))[0];
  await qmsg(c,m.chat.id,a?quizBank[a.class_code].label+" • "+await summary(c,a):"Bu guruhda hali test yo‘q.",m.is_topic_message?{message_thread_id:m.message_thread_id}:{});return true;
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
