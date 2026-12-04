# Loyiha yo‘l xaritasi — 2026-12-03

## Maqsad
Chatdan shaxsiy AI yordamchiga o‘tish: o‘qituvchi vaqtini asosan ta’lim va tarbiyaga ajratadi, takroriy ishlar AI yordamida yengillashadi. Yakuniy pedagogik qaror va rasmiy tasdiq ustozda qoladi.

Yagona ekotizim maqsadi: uyda Telegram botdan vazifa berish, veb-saytdan boshqarish, maktabda elektron doska ilovasida tayyor darsni ochish. Uch interfeys bir xil shaxsiy ma’lumotlar, fayllar va vazifalar holatidan foydalanadi. ChatGPT GitHub, Supabase va Netlify plaginlari orqali ruxsatli ishlab chiqish yordamchisi sifatida ishlatiladi. [Ulanish tavsiyalari va arxitektura](integrations.md).

## 1-bosqich — joriy
- Universal, boshqa o‘qituvchilar nusxalashi mumkin bo‘lgan onboarding.
- Ma’lumotlarni yig‘ish, tasdiqlash va yetishmayotganlarini aniqlash.
- Seminar uchun namoyish: bir o‘qituvchi o‘z AI loyihasiga ko‘rsatmalarni yuklaydi, agent navbat bilan savol beradi.
- Holat: repo hujjatlari va Telegram bot v0.1 manba kodi; jonli deploy va integratsiya hali bajarilmagan.

## Telegram bot v0.1 — boshlang‘ich kod
[Yo‘riqnoma va kod](../examples/telegram-bot/README.md): shaxsiy bot webhook, Supabase SQL, vazifalarni va rejalarni saqlash, xizmatlar taklifi va qo‘shimcha ko‘rsatmalar. Bu bot namunasi avtomatik AI xizmatlari emas; real serverda sinov keyin.

## 2-bosqich — keyin kelishiladi
Quyidagilar faqat oldingi suhbatlarda muhokama qilingan g‘oyalar, tasdiqlangan funksiyalar yoki ishga tushirilgan xizmatlar emas:
- Dars ishlanmasi, test, taqdimot, ko‘rgazma, HTML o‘yinlar.
- BSB/CHSB tayyorgarligi, kunlik/haftalik reja, hisobot, attestatsiya.
- Davomat va o‘zlashtirish tahlili, Telegram/Gmail bildirishnomalari.
- Har bir o‘qituvchi uchun mustaqil agent va umumiy darsliklar katalogi.
- Aniq vazifalar, qoidalar, vaqt, ruxsatlar va test mezonlari keyin yoziladi.

## O‘qituvchi uchun shaxsiy boshqaruv
- Majburiy ekranlar: bugungi ish rejam, avtomatik xizmatlar, menga vazifa bering, yangi xizmat qo‘shish, qo‘shimcha ko‘rsatmalar, vazifalar tarixi.
- Xizmatlar tanlanadi, tahrirlanadi va to‘xtatiladi; har birining holati ko‘rsatiladi. Kunlik reja faqat tasdiqlangan manbalardan tuziladi.
- [Batafsil xizmatlar va muloqot matnlari](teacher-services.md). Hozircha funksional talablar, dastur hali yaratilmagan.

## v0.2 — ertangi darslar
Bot tugmasi, tasdiqlangan darslar navbati, Gemini orqali slayd/test/metod/dars rejasi, yakuniy Telegram hisoboti va Google loginli veb-viewer kodi. [Sozlash va testlar](../examples/telegram-bot/LESSON-PREP.md). Jonli deploy, Excel importi va APK integratsiyasi hali bajarilmagan.

## v0.3 — eMaktab, kutubxona va HTML dars
Dars jadvali, eMaktab sanali mavzulari, PDF kitoblar va metodik qo‘llanmalarni yig‘ish; tasdiqlangan Excel/PDF uchun private Storage import, sahifa indekslari va fan/sinf/mavzu bo‘yicha qidiruv; mustaqil HTML slayd/test/metodlar va sayt orqali yuklash kodi. [Kutubxona yo‘riqnomasi](../examples/telegram-bot/LIBRARY.md). Jonli eMaktab API, to‘liq OCR, semantik qidiruv, haqiqiy Supabase deploy va APK keyin.

## Texnik yo‘nalish (taklif)
- Supabase Auth: Google OAuth; Database: profil, jadval, rejalar, agent sozlamalari; Storage: private fayllar; RLS va saqlash siyosatlari.
- Edge Functions: server tomonda AI API chaqiruvi; Cron: tasdiqlangan takroriy ishlar (keyin).
- Gemini/OpenAI/Claude API: model tanlovi keyin. Kalitlar faqat server secrets ichida.
- Netlify: veb-boshqaruv paneli; Telegram Bot API: uyda topshiriq berish va natijalar; elektron doska: dars rejimiga ega haqiqiy Android APK majburiy; Windows uchun sayt muqobil. Uch interfeys yagona backend va Auth profiliga ulanadi. Aniq texnik variant keyin tasdiqlanadi.
- Kitoblar: PDF matn ajratish, kerak bo‘lsa OCR, qismlarga bo‘lish, sahifa metama’lumoti, RAG va pgvector; fayl va vektor xotirasi alohida limitlanadi. Joriy tariflarni ishga tushirishdan oldin tekshirish kerak.
- Gmail/Drive/Calendar: har biri uchun alohida zarur OAuth ruxsati, rozilikni qaytarib olish imkoniyati.
- Ma’lumotlar eksporti va o‘chirish, anonimlashtirish, foydalanuvchilarni ajratish, xatolar tarixi va tasdiqlash mexanizmi.

Bu bosqichda Supabase, Netlify yoki AI API resurslari yaratilmaydi. Ochiq repoda shaxsiy hujjatlar saqlanmaydi.

## APK va sozlash talablari
- Android telefon va elektron doska uchun install qilinadigan APK; GitHub Actions orqali build va tekshirilgan release havolasi yoki bosqichma-bosqich yuklash.
- Supabase Secrets qiymatlarini foydalanuvchi xavfsiz Dashboard ichida kiritadi; har bir nom va xizmat sinovi tekshiriladi.
- Har sozlash bosqichida maxfiy ma’lumotlar yopilgan skrinshot yuborish va tekshirish, zarur bo‘lsa Skrinshotuzdan foydalanish.
- [Batafsil APK va sozlash talablari](apk-and-setup.md). Dastur, build workflow, APK va real ulanishlar hali tayyor emas.

## Seminar
90 daqiqalik namunaviy mashg‘ulot: chat va agent farqi; to‘g‘ri prompt; shaxsiy loyiha; hujjatlarni yuklash va tekshirish; xavfsizlik; mustaqil sozlash. Yakuniy natija: har bir ustozning shaxsiy profili va hujjatlar ro‘yxati. Keyingi seminarda avtomatlashtirish amalda sozlanadi.