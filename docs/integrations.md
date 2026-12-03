# USTOZ AI — yagona agent, uchta interfeys

## Maqsad
O‘qituvchi uyida Telegram botga topshiriq beradi, agent dars materiallarini tayyorlaydi va yagona shaxsiy bazaga saqlaydi. Ertasi kuni maktabda elektron doskada o‘sha materiallar ochiladi. Veb-sayt, Telegram bot va ilova bir-biridan mustaqil agentlar emas: bitta profil, bilimlar bazasi, vazifalar tarixi va fayllardan foydalanadi. O‘qituvchi yakuniy nazoratni saqlab qoladi.

## O‘qituvchi uchun ulanish tavsiyalari
1. Gmail/Google akkaunti: GitHub, Supabase va Netlify hisoblarini o‘z nomingizga oching; ikki bosqichli himoyani yoqing. Parol va kodlarni chatga yubormang.
2. GitHub: https://github.com/mirzaqulovqobiljon-max/Ai-agent dan nusxa oling. Ochiq nusxaga shaxsiy hujjat yoki maxfiy kalit qo‘ymang. Shaxsiy dastur uchun private repo tavsiya qilinadi.
3. ChatGPT: Settings > Plugins bo‘limida GitHub ni toping, kerak bo‘lsa o‘rnating va Connect orqali faqat o‘z agentingiz reposiga ruxsat bering. Supabase va Netlify uchun ham shu tartibda mos plagin mavjudligini tekshiring; o‘z hisobingiz va kerakli loyiha bilan cheklangan ruxsat bering. Mavjudlik tarif, hudud, ish muhiti va ruxsatlarga bog‘liq. Plagin mavjud bo‘lmasa, tegishli xizmat dashboardidan foydalaning. Har bir ulanishni alohida tekshiring. ChatGPT plaginlari ishlab turgan agentning runtime API ulanishi o‘rnini bosmaydi.
4. Supabase: https://supabase.com/dashboard da yangi shaxsiy loyiha yarating (yoki tasdiqlangan mavjud loyihani tanlang). Auth orqali Google loginni sozlash, Database va private Storage yaratish, RLS, Edge Functions va server Secrets qo‘shish keyingi dasturlash bosqichida bajariladi. Xavfsizlik qoidalarisiz real ma’lumot yuklamang.
5. Netlify: https://app.netlify.com da Add new project > Import a Git repository orqali shaxsiy GitHub repo bilan bog‘lang. Bu amal faqat sayt kodi, build va publish katalogi tayyor bo‘lgach ishlatiladi; hozirgi repo hujjatlardan iborat. Maxfiy kalitlarni frontend buildga kiritmang.
6. Telegram: @BotFather orqali shaxsiy bot yarating. Bot tokenini faqat server secrets ichiga kiriting. Telegram foydalanuvchisini Supabase Auth profiliga bir martalik, qisqa muddatli bog‘lash kodi orqali ulang. Webhook maxfiy sarlavhasi tekshirilsin; takroriy update_id qayta vazifa yaratmasin.
7. AI modeli: Gemini/OpenAI/Claude API modelini va xarajat limitini tanlang. API kaliti server secrets ichida bo‘ladi. ChatGPT hisobini ulash API krediti yoki obunasi mavjudligini anglatmaydi.
8. Elektron doska: avval uning tizimini aniqlang (Android, Windows yoki brauzer). Majburiy: Android telefon va Android doska uchun sensorli, to‘liq ekranli haqiqiy APK. Windows uchun sayt muqobil; PWA APK o‘rnini bosmaydi. Android versiyasi va moslikni amalda tekshiring.

Ulanish holatlari: ulanmagan / ruxsat kutilmoqda / ulangan va tekshirilgan / xato / tatbiq etilmaydi. Hozir faqat reja va tavsiyalar; haqiqiy hisoblar, kalitlar va deploylar yaratilmagan.

## Arxitektura (rejalashtirilgan)
```mermaid
flowchart TD
    T[Telegram bot] --> E[Supabase Edge Functions]
    W[Netlify veb-sayt] --> E
    P[Android APK elektron doska] --> E
    E --> A[AI model API]
    E --> D[Supabase Database va Auth]
    E --> S[Private Storage]
    C[Supabase Cron] --> E
    G[GitHub kod va hujjatlar] --> W
    H[ChatGPT ishlab chiqish yordamchisi] -. ruxsatli plagin .-> G
    H -. ruxsatli plagin .-> D
    H -. ruxsatli plagin .-> W
```
Bot va ilova o‘rtasidagi sinxronizatsiya agent backend orqali; GitHub o‘qituvchi shaxsiy ma’lumotlar bazasi emas. Foydalanuvchi sessiyasi va ruxsati serverda tekshiriladi. RLS ownership siyosatlari, private bucket, qisqa muddatli signed URL, o‘qituvchi bo‘yicha ajratilgan vazifalar va fayllar; secret/service_role kalit faqat serverda. Rate limit, xarajat limiti, vazifa logi va qayta urinishni xavfsiz tashkil qilish kerak.

## Namunaviy ish jarayoni (hali ishlab chiqilmagan)
- 20:00, uyda: ustoz botga “Ertangi 7-sinf informatika darsim uchun taqdimot, test va interaktiv mashq tayyorla” deb yozadi (matn/ovoz ixtiyoriy).
- Agent tasdiqlangan jadval, taqvim-mavzu reja va darslikdan mavzuni aniqlaydi. Noaniq bo‘lsa tasdiq so‘raydi.
- Vazifa ID orqali navbatga olinadi; holat: qabul qilindi / ishlanmoqda / tekshirish kerak / tayyor / xato. Fayllar yaratilgach o‘qituvchi tekshiradi; bot tayyor natija havolasini beradi.
- Maktabda: o‘qituvchi o‘z hisobiga kirib, elektron doskada “Bugungi darslar” bo‘limidan tegishli sinf va darsni ochadi. Material, taqdimot, test va interaktiv mashq to‘liq ekran rejimida ishlaydi.
- Veb-saytda jadval, kutubxona, fayllar va topshiriqlar tarixini boshqaradi. Yangilangan material barcha interfeyslarda bir xil ID va versiya bilan ko‘rinadi.
- Dars rejimida o‘quvchilar ismi, bahosi, shaxsiy xabarlar yoki admin sozlamalari namoyish qilinmaydi. Umumiy doskada sessiyadan chiqish va vaqt tugaganda qulflash imkoniyati bo‘ladi. Internet uzilishi uchun o‘qituvchi oldindan tasdiqlagan ommaviy dars materialini offline saqlash variantini keyin sinash kerak.

## Birinchi sinov mezonlari (keyin)
Bitta o‘qituvchi, bitta sinf, bitta test topshirig‘i: botdagi topshiriq va doskadagi material bir xil ID bilan ochilsin; sayt holatni ko‘rsatsin; boshqa hisob materialga kira olmasin; takroriy webhook dublikat yaratmasin; maxfiy ma’lumot doskada chiqmasin; xatoda soxta “tayyor” holati ko‘rsatilmasin.

## Majburiy APK va skrinshotli sozlash
Har bir o‘qituvchiga APK build, yuklash va o‘rnatish bosqichlari yoki tekshirilgan tayyor havola beriladi. Supabase Secrets va boshqa ulanishlar bitta-bitta tushuntiriladi; har qadamda maxfiy qiymatlari maskalangan skrinshot tekshiriladi. [APK va sozlash yo‘riqnomasi](apk-and-setup.md). Hozircha faqat talablar.

## Rasmiy qo‘llanmalar
- ChatGPT GitHub: https://help.openai.com/en/articles/11145903-connecting-github-to-chatgpt
- ChatGPT plaginlar: https://help.openai.com/en/articles/20001256-plugins-in-chatgpt
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase Edge Functions xavfsizligi: https://supabase.com/docs/guides/functions/auth
- Netlify GitHub deploy: https://docs.netlify.com/start/quickstarts/deploy-from-repository/
- Telegram bot: https://core.telegram.org/bots/api

Maqsadlar tasdiqlangan, lekin batafsil funksiyalar, texnik variantlar, xarajatlar va ishga tushirish keyingi bosqichda kelishiladi.