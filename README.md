# USTOZ AI — shaxsiy pedagogik agent uchun universal boshlang‘ich loyiha

Bu repozitoriy har bir o‘qituvchi o‘z faniga, maktabiga, ish rejasiga va dars jadvaliga mos AI yordamchi yaratishi uchun mo‘ljallangan. U bitta shaxsga bog‘lanmagan.

**Holat: 1-bosqich — o‘qituvchidan zarur ma’lumotlarni yig‘ish va tasdiqlash.** Bu hali ishga tushirilgan veb-ilova yoki avtomatik agent emas. Telegram botning v0.3 ishga tushirish namunasi kod shaklida mavjud, ammo jonli deploy sinovdan o‘tmagan. Keyingi funksiyalar alohida kelishiladi.

## Yagona agent — bot, sayt va ilova
Maqsad: o‘qituvchi uyda Telegram bot orqali topshiriq beradi; agent tayyorlagan dars materiallari yagona Supabase bazasiga saqlanadi; maktabda Android elektron doskaga o‘rnatiladigan APK ilovasidan ochib dars o‘tadi. Netlify sayti orqali materiallar va rejalarni boshqaradi. GitHub kodlarni saqlaydi, ChatGPT ruxsatli GitHub, Supabase va Netlify plaginlari orqali ishlab chiqishga yordam beradi. Hozir bular rejalashtirilgan maqsadlar, ishlaydigan integratsiya emas.

**Majburiy talab:** haqiqiy Android APK, tekshirilgan yuklab olish havolasi yoki har bir build/yuklash qadami; Supabase Secrets va barcha sozlash bosqichlari uchun skrinshot orqali individual tekshiruv. [APK va sozlash yo‘riqnomasi](docs/apk-and-setup.md). Hozircha APK chiqarilmagan.

## Shaxsiy xizmatlar va kunlik ish rejasi
Profil tasdiqlangach, o‘qituvchiga avtomatik xizmatlar taklifi, bugungi ish rejasi, “Menga vazifa bering”, “Yangi xizmat qo‘shish” va “Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing” bo‘limlari ko‘rsatiladi. Har bir xizmat o‘qituvchining ehtiyojiga moslashtiriladi; faollashtirish keyingi texnik bosqichda tasdiqlanadi. [Xizmatlar talablari](docs/teacher-services.md).

## Telegram bot namunasi — v0.3
[Bot kodi va bosqichma-bosqich o‘rnatish yo‘riqnomasi](examples/telegram-bot/README.md). Kunlik rejaga qo‘lda yozuv kiritish, xizmat takliflari, yangi vazifa, qo‘shimcha ko‘rsatmalar va vazifalar tarixi. Supabase Edge Functions + PostgreSQL, bitta shaxsiy egaga mo‘ljallangan. Ertangi darslarga tayyorgarlik tugmasi, tasdiqlangan jadval bo‘yicha Gemini worker va veb-viewer kodi qo‘shilgan. Jonli AI, Cron va Netlify integratsiyasi hali sinovdan o‘tmagan; APK hali yo‘q. [v0.3 sozlash yo‘riqnomasi](examples/telegram-bot/LESSON-PREP.md). Har bir ustoz o‘z yangi bot tokeni va Supabase loyihasini sozlaydi.

## eMaktab va elektron kutubxona
O‘qituvchidan eMaktab dars jadvali, sanasi ko‘rsatilgan mavzular, elektron darsliklar va metodik qo‘llanmalar so‘raladi. Tasdiqlangan Excel va PDF fayllarni private Supabase Storage hamda qidiruv indeksiga import qilish, dars mavzusi bo‘yicha kitob sahifalarini topish, slayd/test/metodlar bilan mustaqil HTML dars tayyorlash kodi qo‘shildi. [Kutubxona va HTML dars yo‘riqnomasi](examples/telegram-bot/LIBRARY.md). Jonli eMaktab API, skan OCR, bot ichida fayl qabul qilish va Android APK hali bajarilmagan; haqiqiy import va deploy sinovi kerak.

## USTOZ AI veb-sayti
[Sayt kodi va yo‘riqnomasi](examples/telegram-bot/web/README.md) — mobil va elektron doskaga mos bosh sahifa, namunaviy slaydlar/testlar, mahalliy kunlik reja va vazifalar, xizmatlar tanlovi, elektron kutubxona. Shaxsiy darslar uchun Supabase viewer alohida sozlanadi. Netlify uchun ildizdagi netlify.toml tayyor. Jonli deploy hali tasdiqlanmagan.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/mirzaqulovqobiljon-max/Ai-agent)

## O‘qituvchi qanday boshlaydi?
1. Repozitoriydan nusxa oling (Fork, ZIP yoki shaxsiy private repo).
2. ChatGPT, Claude yoki boshqa fayl o‘qiy oladigan AI yordamchida yangi loyiha/suhbat oching.
3. AGENTS.md va docs/onboarding.md fayllarini yuklang yoki repo havolasini AI’ga bering (AI repo mazmunini o‘qiy olishini tekshiring).
4. START.md dagi boshlash promptini yuboring.
5. AI sizdan bosqichma-bosqich ma’lumotlar va hujjatlarni so‘raydi. Yetishmagan hujjat bo‘lsa, keyinga qoldirish mumkin.
6. AI ajratgan ma’lumotlarni tekshiring va tasdiqlang. Yakunda shaxsiy profil va yetishmayotgan hujjatlar ro‘yxati hosil bo‘ladi.

## Asosiy hujjatlar
- [AGENTS.md](AGENTS.md) — barcha AI yordamchilar uchun doimiy ishlash qoidalari.
- [START.md](START.md) — ishga tushirish prompti.
- [docs/onboarding.md](docs/onboarding.md) — savolnoma, fayllar, tekshirish va yakuniy natija.
- [docs/apk-and-setup.md](docs/apk-and-setup.md) — APK yig‘ish, yuklash, o‘rnatish, Secrets va skrinshotli tekshiruv.
- [docs/integrations.md](docs/integrations.md) — hisoblarni ulash tavsiyalari, yagona arxitektura va elektron doska ssenariysi.
- [docs/teacher-services.md](docs/teacher-services.md) — xizmatlar katalogi, kunlik reja, yangi vazifalar va ko‘rsatmalar.
- [docs/roadmap.md](docs/roadmap.md) — bugungi muhokama asosidagi kelgusi imkoniyatlar; hozircha faollashtirilmaydi.

## Xavfsizlik
Ushbu repo ochiq. Shaxsiy ish rejasi, o‘quvchilar ro‘yxati, baholar, Gmail ma’lumotlari, API kalitlari va tokenlarni bu yerga commit qilmang. Hujjatlarni faqat vakolatli, shaxsiy va himoyalangan ish muhitida ishlating. Google hisobining paroli yoki tasdiqlash kodini hech qachon AI’ga yubormang. O‘quvchi ism-sharifi o‘rniga imkon qadar anonim identifikator ishlating.

Dastlabki sozlash tayyor bo‘lmaguncha agent avtomatik xabar yubormaydi, hisobot topshirmaydi va tashqi tizimlarga ulanmaydi.
## Bot, sayt va APK sinxronizatsiyasi — v0.4
[Sozlash va sinov yo‘riqnomasi](examples/telegram-bot/TASK-SYNC.md). Bot vazifalari bir Supabase jadvalidan autentifikatsiya orqali saytda va Android APKda o‘qiladi. 15 soniyalik yangilash, shaxsiy hisob bog‘lanishi, tayyor dars materiallari. Jonli deploy va end-to-end sinov hali tasdiqlanmagan.
