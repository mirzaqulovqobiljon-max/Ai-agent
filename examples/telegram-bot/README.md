# USTOZ AI — Telegram bot namunasi (v0.3)

Bu bir o‘qituvchiga mo‘ljallangan, Supabase Edge Functions va PostgreSQL orqali ishlaydigan kod namunasi. AI API yoki Netlify hozircha shart emas. Bitta yangi bot va bitta shaxsiy Supabase loyiha bilan boshlang. Hali jonli serverda deploy va Telegram end-to-end sinovi o‘tkazilmagan.

## Nima ishlashi ko‘zda tutilgan?
- /start: salomlashuv, asosiy tugmalar.
- Bugungi ish rejam: qo‘lda kiritilgan kunlik rejalar, Asia/Tashkent sanasi.
- Avtomatik xizmatlar: takliflar ro‘yxati (faol emas).
- Menga vazifa bering: oddiy matn yoki /task orqali vazifa saqlash.
- Yangi xizmat qo‘shish: /service matn.
- Qo‘shimcha ko‘rsatmalar: /rule matn.
- Vazifalar tarixi: so‘nggi 15 vazifa, /done ID bilan o‘qituvchi bajarilganini belgilaydi.
- Reja qo‘shish: /plan 08:30 — 7-A sinf darsi.
- Yozuvlar bazada saqlanadi; bir xil Telegram update qayta kelganda dublikat yaratilmaydi.
- Faqat sozlangan egasi bilan shaxsiy chatda ishlaydi.

**v0.2:** [Ertangi darslarga tayyorgarlik](LESSON-PREP.md) tugmasi, lesson-prep.sql, Gemini lesson-worker.ts va web/lessons.html qo‘shildi. Ularni alohida sozlash shart. Avtomatik Excel importi, APK, ovoz va fayl yuklash hali tayyor emas.

**v0.3:** [eMaktab va elektron kutubxona](LIBRARY.md) — dars jadvali va kitoblar tugmasi, library.sql, PDF/Excel import, mavzuga mos matn qidiruvi va mustaqil HTML dars yuklab olish. lesson-prep.sql dan keyin library.sql ham ishga tushiriladi. Jonli import va deploy hali sinovdan o‘tmagan.

## 1. Shaxsiy botni yaratish
Telegramda rasmiy @BotFather ga /newbot yuboring; nom va noyob username tanlang. Tokenni hech kimga yubormang. Yangi botga o‘zingiz /start yozing. Ushbu repo ZIP nusxasini yuklab oching. Kompyuterda Python 3.10+ mavjudligini tekshiring: python --version (Windowsda py --version ham mumkin). Terminalni examples/telegram-bot papkasida oching.

```sh
python setup_webhook.py prepare
```
Windowsda python o‘rniga py ishlatilishi mumkin. Skript tokenni yashirin so‘raydi, yagona /start yuborgan shaxsiy Telegram ID va kuchli webhook secret chiqaradi. Bu oynani skrinshot qilmang. Faqat o‘z yangi botingizda bajaring; boshqa bot webhookini o‘zgartirmang. Agar Python mavjud bo‘lmasa, o‘rnatish yo‘riqnomasini rasmiy https://www.python.org/downloads/ asosida oling.

## 2. Supabase ma’lumotlar bazasi
https://supabase.com/dashboard > yangi shaxsiy loyiha > SQL Editor > New query. schema.sql faylidagi SQLni to‘liq ko‘chirib Run bosing. Keyin lesson-prep.sql ni ham ishga tushiring; yangi bot tugmasi ushbu jadvallarga tayanadi. RLS yoqilgan va client uchun ruxsat berilmagan. Bu demo Auth bilan hali bog‘lanmagan; server faqat egasi ID bo‘yicha yozuvlarni ajratadi. Mavjud boshqa maktab bazasiga qo‘shmang. Success holati va loyiha nomi ko‘rinadigan, shaxsiy ma’lumotlarsiz skrinshot yuboring.

## 3. Secrets
Edge Functions > Secrets bo‘limida quyidagilarni bittadan saqlang:
- TELEGRAM_BOT_TOKEN — BotFather tokeni.
- TELEGRAM_OWNER_ID — prepare skripti chiqargan o‘zingizning ID.
- TELEGRAM_WEBHOOK_SECRET — prepare skripti yaratgan maxfiy qiymat.
SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY odatda Edge Functions muhitida avtomatik beriladi; SUPABASE_ prefiksli secretlarni qo‘lda yaratishga urinmang. Agar loyiha legacy service_role env qiymatini bermasa, rasmiy Supabase server API key konfiguratsiyasiga mos kod o‘zgarishi talab etiladi. Bu namuna legacy service_role muhit qiymatiga tayangan.
Skrinshot faqat nomlar va maskalangan qiymatlarni ko‘rsatsin. Token, webhook secret, parol, QR yoki OTP ko‘rinmasin.

## 4. Edge Function
Edge Functions > Deploy a new function > Via Editor. Nomi: ustoz-telegram-bot. index.ts mazmunini editor ichiga joylang va Deploy function bosing. Faqat shu webhook funksiyasi uchun JWT tekshiruvini o‘chiring (function Details sozlamasi). Telegram Supabase JWT yubormaydi, kod esa maxfiy X-Telegram-Bot-Api-Secret-Token sarlavhasini tekshiradi. Boshqa funksiyalarda JWT tekshiruvini o‘chirmang. Endpoint URL manzilini dashboarddan oling, taxmin qilmang.
Skrinshotda deploy holati va JWT sozlamasi ko‘rinsin. URLga sir qo‘shmang.

## 5. Webhook
Mahalliy terminalda:
```sh
python setup_webhook.py register
```
Bot tokeni, dashboard bergan function URL va avval saqlangan webhook secretni kiriting. HA bilan tasdiqlang. Skript boshqa webhookni almashtirmaydi. Sozlash holatini tekshirish:
```sh
python setup_webhook.py status
```
Faqat maxfiy ma’lumotsiz holat ekranini yuboring.

## 6. Yakuniy sinov
- Telegram /start: 8 tugma va salomlashuv.
- /plan 08:30 — 7-A dars, keyin Bugungi ish rejam: yozuv chiqishi kerak.
- /task Ertangi darsga test kerak, keyin Vazifalar tarixi: yangi ID.
- /service Har juma hisobot, /rule Testlar 4 variantli, keyin tegishli menyular: yozuvlar saqlangan.
- /done ID (haqiqiy task ID): bajarildi holati.
- Ruxsatsiz boshqa hisobga hech qanday shaxsiy yozuv yuborilmasligi.
- JWT o‘chirilgan webhookga maxfiy sarlavhasiz POST yuborilganda 403 qaytishi.
- Baza ichidagi yozuvlar va function logs: maxfiy qiymatlar chiqmasin.
- Telegram retry bir xil update_id bilan yangi yozuv yaratmasligi (javob takror kelishi mumkin).
- Supabase RLS/permissions va Security Advisor tekshiruvi.
Har qadamni skrinshot orqali tasdiqlang. Nosozlik bo‘lsa keyingi qadamga o‘tmang; logdagi sirlarni yoping.

## Fayllar
- index.ts — Edge Function kodi
- schema.sql — bazani tayyorlash SQL
- setup_webhook.py — mahalliy xavfsiz sozlash yordamchisi

Rasmiy hujjatlar: https://supabase.com/docs/guides/functions/quickstart-dashboard ; https://supabase.com/docs/guides/functions/secrets ; https://supabase.com/docs/guides/functions/auth ; https://core.telegram.org/bots/api .

## v0.4 sinxronizatsiya
[task-sync.sql va sayt/APK sozlamalari](TASK-SYNC.md) — SQL skriptni schema.sql va lesson-prep.sql dan keyin bajaring. Botdagi vazifa va /done holati saytda va APKda bir xil ko‘rsatiladi; jonli tekshiruv kerak.
