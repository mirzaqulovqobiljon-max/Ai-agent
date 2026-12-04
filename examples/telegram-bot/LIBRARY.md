# v0.3 — eMaktab, elektron darsliklar, metodik qo‘llanmalar va HTML dars

## Agentning o‘qituvchiga murojaati
Hurmatli ustoz! Sizga dars jadvalingiz va mavzularingiz asosida avtomatik yordam berishim uchun:
1. eMaktabdagi dars jadvalingizni Excel, PDF yoki foto shaklida;
2. eMaktabdagi o‘tiladigan dars mavzularini aniq sanasi, sinfi va dars soati bilan Excel shaklida;
3. Elektron darsliklaringizni fan va sinf kesimida PDF shaklida;
4. Metodik darsliklaringiz yoki o‘qituvchi qo‘llanmalaringiz bo‘lsa, ularni ham PDF shaklida;
5. Taqvim-mavzu rejasi, BSB/CHSB sanalari, oylik/choraklik/yillik ish rejalarini mavjud bo‘lsa taqdim qiling.

Men ma’lumotlarni o‘qib, moslashtirib, sizga tekshirtiraman. Tasdiqlangan materiallarni shaxsiy Supabase kutubxonasiga yuklash va indekslashda yordam beraman. Dars jadvali bo‘yicha kerakli mavzuni kitobdan topib, slaydlar, test va pedagogik metodlar bilan mustaqil HTML dars tayyorlayman.

## 1. Ma’lumotlarni olish va tekshirish
eMaktab login, parol, SMS kodi, sessiya cookie yoki tokenni so‘ramang. O‘qituvchi o‘z hisobida ruxsatli eksportni ishlatadi yoki jadval/mavzularni qo‘lda Excelga ko‘chiradi; aniq eksport mavjudligini uning interfeysi asosida tekshiring. Hozir jonli eMaktab API integratsiyasi yo‘q.
Dars jadvali (hafta kuni/soat/sinf/fan) bilan sanali mavzularni birlashtiring. Sanani, sinfni, fan va soatni solishtiring; dam olish, ta’til, ko‘chirilgan dars, BSB/CHSB va ziddiyatlarni tekshiring. Har bir sana uchun to‘liq ro‘yxatni o‘qituvchi tasdiqlaydi. O‘quvchilarning ism-sharifi, bahosi, telefonlari va boshqa shaxsiy ma’lumotlarini ushbu fayllardan olib tashlang. Asl hujjatlar faqat huquq va rozilik bo‘lsa arxivlanadi; GitHubga yuklanmaydi.
ChatGPT'da mavjud hujjatlar o‘qiladi; o‘qilmagan sahifalarni yashirmang. Foto va DOCX kitoblar PDFga aylantiriladi (asl matn va sahifa tartibini saqlash). Skanerlangan PDF uchun OCR kerak; matnsiz sahifalar ro‘yxati tekshirilsin. Grafik/rasmlarni faqat matn ajratish bilan to‘liq o‘rganib bo‘lmaydi.

## 2. Import uchun standart Excel
Birinchi varaqda aynan quyidagi sarlavhalar bo‘lsin:

| date | period | class_name | subject | topic |
|---|---|---|---|---|
| 2026-12-04 | 1 | 7-A | Informatika | Axborot xavfsizligi |
| 2026-12-04 | 2 | 7-B | Informatika | Axborot xavfsizligi |

Yuqoridagi qatorlar namuna, haqiqiy jadval emas. date — ISO yoki Excel sana; period — 1–12 butun son; fan nomi kitob metadata bilan bir xil. Bir kunning barcha darslari kiritilsin. Tasdiqlangan dam olish kunlari ustoz_lesson_days jadvalida expected_count=0, confirmed=true sifatida alohida saqlanadi. Importer hozir mavjud sana ustiga yozmaydi; jadval o‘zgarishi alohida tekshiriladi. Avtomatik eMaktab import va murakkab Excel strukturalarini avtomatik moslashtirish hali yo‘q.

## 3. Supabase kutubxonasini sozlash
Avval schema.sql va lesson-prep.sql, keyin library.sql ni shaxsiy Supabase SQL Editor'da ishga tushiring. Storage > New bucket: ustoz-library, Public o‘chiq. Server uchun xizmat kaliti kerak, uni faqat ishonchli mahalliy terminalda yashirin kiritish mumkin. Hech qachon brauzer, APK, GitHub, ChatGPT chat yoki skrinshotga qo‘ymang. RLS yoqilgan; library va chunk jadvallarini anon/authenticated o‘qimaydi. Maxfiy Storage ham mijozga ochilmaydi. Kutubxona har bir owner bo‘yicha ajratiladi. Fayllar uchun tarif, hajm va uzatish limitlarini tekshiring. Katta fayllar uchun resumable upload kerak bo‘lishi mumkin; joriy skript 50 MB dan kattasini qabul qilmaydi.
Rasmiy manba: https://supabase.com/docs/guides/storage/security/access-control

## 4. Mahalliy import
Repo nusxasidagi examples/telegram-bot papkasini terminalda oching. Python 3.10+ kerak.

    python -m pip install -r requirements-library.txt

library-manifest.example.json nusxasini shaxsiy manifest.json qilib oling. Kitob nomi, fan, sinf, kind (textbook/methodology) va lokal fayl yo‘lini yozing. archives faqat shaxsiy ma’lumotlardan tozalangan, yuklashga ruxsat berilgan fayllar. manifest va kitoblarni ochiq GitHubga commit qilmang.

    python import_library.py manifest.json

Bu faqat oldindan ko‘rish: har sana va mavzu, kitob qismlari, matnsiz sahifalar soni. Ekrandagi ma’lumotlarni tekshiring. Kitob sahifalarini o‘qish jarayoni AI fakt tekshiruvi emas, matn ekstraksiyasidir. PDFning har sahifasidan matn ajratiladi, kichik qismlarga bo‘linadi, sahifa raqami saqlanadi. Agar skan sahifalari bor bo‘lsa OCR qilingan PDFni qayta yuklang. Shundan keyingina:

    python import_library.py manifest.json --upload

Tasdiqdan keyin shaxsiy Supabase URL, xizmat kaliti va tasdiqlangan Telegram owner ID so‘raladi. Kalitni terminalga yashirin kiritish; terminalning maxfiy qiymatlar qismi skrinshot qilinmaydi. Skript asl fayllarni private Storagega, tasdiqlangan jadvalni lesson jadvallariga, PDF matn qismlarini ustoz_books va ustoz_book_chunksga yuklaydi. Har kitob faqat barcha qismlar muvaffaqiyatli yuborilgach indexed=true bo‘ladi. Xato yuz bersa ma’lumot qisman yuklangan bo‘lishi mumkin; dashboarddan tekshirib, tasdiqlanmagan sana yozuvini xavfsiz tuzatish kerak. Mavjud tasdiqlangan dars yoki ishlarni o‘chirib yubormang.

## 5. Darsga tayyorgarlik
Botda 📂 Dars jadvali va kitoblar (/library) so‘rovni ko‘rsatadi; faylni botning o‘zi qabul qilmaydi. O‘qituvchi shaxsiy AI suhbatida materiallarni tayyorlaydi va import qiladi. 📚 Ertangi darslarga tayyorgarlik (/prepare) tasdiqlangan barcha darslarni navbatga qo‘yadi. lesson-worker.ts kitob bo‘limlarini owner, fan, sinf va mavzu bo‘yicha full-text qidiradi; 4 tagacha darslik, 2 tagacha metodik parcha. Bu boshlang‘ich kalit so‘zli RAG, semantik qidiruv yoki barcha grafiklarni tushunish hali yo‘q. Mavzu uchun mos darslik topilmasa yoki Gemini yetarli manba yo‘qligini bildirsa dars xato holatiga o‘tadi. Oldindan tasdiqlangan qo‘lda manba bo‘lsa alohida ko‘rsatiladi. AI ishlatishi uchun faqat tegishli matn qismlari yuboriladi, shaxsiy o‘quvchi ma’lumoti emas.
Har darsga 5–12 slayd, 10 ta to‘rt variantli interaktiv test (javob va izoh), kamida 2 metod, dars rejasi va manbalar nomi/PDF sahifalari. AI mazmunini darsdan oldin tekshirish majburiy. Manba ro‘yxati — ishlatilgan qidiruv parchalari, AI barcha faktlarini mustaqil tasdiqlamaydi.

## 6. Tayyor HTML
Worker modeldan HTML yoki bajariladigan kodni qabul qilmaydi. Strukturali JSON tekshiriladi; server o‘zining xavfsiz shablonida matnlarni HTML-escape qilib standalone HTML hosil qiladi. Slayd navigatsiyasi, to‘liq ekran, test javoblari, metodlar va manbalar bitta faylda; internet talab qilmaydi. HTML DB material JSON ichida saqlanadi. web/lessons.html authenticated RLS orqali materialni ko‘rsatadi va “Tayyor HTML darsni yuklab olish” tugmasi orqali .html faylni yuklaydi. Maxfiy ma’lumotni HTMLga kiritmang; yuklangan fayl mahalliy qurilmada qoladi, umumiy doskada ehtiyot bo‘ling.
Sayt va worker yangilanishi uchun [LESSON-PREP.md](LESSON-PREP.md) bo‘yicha Secrets, Cron, Google login va Netlify deployni sozlang. APK kelajakda aynan shu ma’lumotlar kontraktidan foydalanadi; haqiqiy Android ilova hali yo‘q. Bot barcha darslar ready bo‘lgandagina to‘liq tayyorlik hisoboti beradi.

## 7. Tekshirish
- O‘qituvchi yuborgan asl dars jadvali va sanali mavzu ro‘yxati mosligi.
- Fayl private Storage'da va owner katalogida; indekslangan PDF sahifalari/bo‘sh sahifalar tekshirilgan.
- SQL Editor'da ustoz_find_sources funksiyasiga haqiqiy owner, grade, subject va topic bilan test; natija to‘g‘ri sinf/fan/kitob sahifasi bo‘lsin. Foydalanuvchi ma’lumotlarini ekranga chiqarmang.
- Mavzu topilmasa soxta tayyorlik yo‘q; boshqa egadan manba kelmaydi.
- HTML slayd, test, to‘liq ekran, offline ochilish, source citation; HTML maxfiy kodlarni bajarmasligi.
- Barcha sozlash qadamlarida maxfiy ma’lumotlar yopilgan skrinshot yuboriladi. Jonli Supabase, Gemini, Netlify va APK testlarini bajarilmagan deb belgilang.

**Holat:** v0.3 manba kodi va yo‘riqnoma. Haqiqiy o‘qituvchi fayllari hali berilmagan, Supabasega real yuklash/deploy o‘tkazilmagan.