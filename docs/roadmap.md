# Loyiha yo‘l xaritasi — 2026-12-03

## Maqsad
Chatdan shaxsiy AI yordamchiga o‘tish: o‘qituvchi vaqtini asosan ta’lim va tarbiyaga ajratadi, takroriy ishlar AI yordamida yengillashadi. Yakuniy pedagogik qaror va rasmiy tasdiq ustozda qoladi.

## 1-bosqich — joriy
- Universal, boshqa o‘qituvchilar nusxalashi mumkin bo‘lgan onboarding.
- Ma’lumotlarni yig‘ish, tasdiqlash va yetishmayotganlarini aniqlash.
- Seminar uchun namoyish: bir o‘qituvchi o‘z AI loyihasiga ko‘rsatmalarni yuklaydi, agent navbat bilan savol beradi.
- Holat: repo hujjatlari; dasturiy integratsiya hali bajarilmagan.

## 2-bosqich — keyin kelishiladi
Quyidagilar faqat oldingi suhbatlarda muhokama qilingan g‘oyalar, tasdiqlangan funksiyalar yoki ishga tushirilgan xizmatlar emas:
- Dars ishlanmasi, test, taqdimot, ko‘rgazma, HTML o‘yinlar.
- BSB/CHSB tayyorgarligi, kunlik/haftalik reja, hisobot, attestatsiya.
- Davomat va o‘zlashtirish tahlili, Telegram/Gmail bildirishnomalari.
- Har bir o‘qituvchi uchun mustaqil agent va umumiy darsliklar katalogi.
- Aniq vazifalar, qoidalar, vaqt, ruxsatlar va test mezonlari keyin yoziladi.

## Texnik yo‘nalish (taklif)
- Supabase Auth: Google OAuth; Database: profil, jadval, rejalar, agent sozlamalari; Storage: private fayllar; RLS va saqlash siyosatlari.
- Edge Functions: server tomonda AI API chaqiruvi; Cron: tasdiqlangan takroriy ishlar (keyin).
- Gemini/OpenAI/Claude API: model tanlovi keyin. Kalitlar faqat server secrets ichida.
- Netlify: ixtiyoriy veb-interfeys; Telegram Bot API: ixtiyoriy boshqaruv va xabarlar.
- Kitoblar: PDF matn ajratish, kerak bo‘lsa OCR, qismlarga bo‘lish, sahifa metama’lumoti, RAG va pgvector; fayl va vektor xotirasi alohida limitlanadi. Joriy tariflarni ishga tushirishdan oldin tekshirish kerak.
- Gmail/Drive/Calendar: har biri uchun alohida zarur OAuth ruxsati, rozilikni qaytarib olish imkoniyati.
- Ma’lumotlar eksporti va o‘chirish, anonimlashtirish, foydalanuvchilarni ajratish, xatolar tarixi va tasdiqlash mexanizmi.

Bu bosqichda Supabase, Netlify yoki AI API resurslari yaratilmaydi. Ochiq repoda shaxsiy hujjatlar saqlanmaydi.

## Seminar
90 daqiqalik namunaviy mashg‘ulot: chat va agent farqi; to‘g‘ri prompt; shaxsiy loyiha; hujjatlarni yuklash va tekshirish; xavfsizlik; mustaqil sozlash. Yakuniy natija: har bir ustozning shaxsiy profili va hujjatlar ro‘yxati. Keyingi seminarda avtomatlashtirish amalda sozlanadi.