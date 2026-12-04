# 1-bosqich: o‘qituvchi profilini shakllantirish

## A. Shaxsiy profil
Majburiy: F.I.Sh., Gmail manzili (faqat shaxsiy himoyalangan muhitda), viloyat, tuman, maktab, fan(lar), lavozim, dars beradigan sinflar, o‘quv yili, ta’lim tili. Agent nomi o‘qituvchi tomonidan tanlanadi.
Ixtiyoriy: malaka toifasi, ish staji, sinf rahbarligi, metod birlashma, qo‘shimcha lavozimlar, to‘garaklar, attestatsiya maqsadi.
Google akkauntiga haqiqiy ulanish keyingi bosqichda OAuth orqali qilinadi.

## B. Hujjatlarni navbat bilan so‘rash
| Hujjat | Format | Zarur ustunlar / ma’lumotlar |
|---|---|---|
| eMaktab dars jadvali | Excel yoki foto; Word/PDF ham mumkin | Hafta kuni, dars raqami, boshlanish/tugash, sinf, fan, smena |
| Ish rejasi | Excel | Oylik, choraklik, mavjud bo‘lsa yillik; vazifa, muddat, davriylik, natija mezoni |
| Dars beradigan sinflar ro‘yxati | Excel yoki Word | Sinf, guruh, fan, o‘quvchilar soni; ism-sharif odatda kerak emas |
| eMaktab dars mavzulari va taqvim-mavzu reja | Excel | Sinf, fan, chorak, dars raqami, sana, mavzu, soat, dars turi |
| BSB/CHSB rejasi | Excel yoki taqvim-mavzu reja tarkibida | Sinf, fan, nazorat turi, sana, mavzular, maksimal ball |
| Darsliklar | PDF | Fan, sinf, nashr yili, til, kitob nomi |
| Metodik qo‘llanmalar | PDF/Word | Fan, mavzu, manba |
| Baholash mezonlari | Excel/PDF/Word | BSB/CHSB, ball va mezon |
| Hujjat namunalari | Word/Excel | Bo‘sh, shaxsiy ma’lumotsiz hisobot va ish reja namunalari |

Dars jadvali, ish rejasi, sinflar ro‘yxati va taqvim-mavzu reja asosiy manbalar. BSB/CHSB qo‘llanilmasa “tatbiq etilmaydi” belgisi qo‘yiladi. Qolganlarini mavjudligiga qarab yig‘ish mumkin. Fayllarni ommaviy GitHub'ga yuklamang.

## C. Ish tartibi
So‘rang: smena; ish kunlari; dam olish kunlari; qo‘ng‘iroq jadvali; chorak va ta’til sanalari; hisobot topshirish muddatlari; to‘garak va boshqa majburiyatlar; vaqt mintaqasi (O‘zbekiston uchun Asia/Tashkent, tasdiqlatish); bildirishnoma kanali va vaqti (ixtiyoriy); hujjat tili va kerakli format; foydalanadigan pedagogik usullar; shaxsiy maqsadlar.
O‘qituvchi ko‘p fan yoki sinfda ishlasa, har birini alohida yozing.

## C.1. Texnik tayyorgarlik
O‘qituvchidan so‘rang: GitHub akkaunti va agent repozitoriysi bormi; Supabase va Netlify akkaunti/loyihasi bormi; ChatGPT'da tegishli plaginlar ko‘rinadimi va ruxsat berilganmi; Telegram akkaunti va shaxsiy bot mavjudmi; elektron doska Android, Windows yoki boshqa tizimdami; brauzer, sensorli ekran, internet va o‘rnatish ruxsati bormi; dars materiallarini offline ishlatish kerakmi. Ulanishlar uchun docs/integrations.md dan foydalaning. Hisob bo‘lmasa yaratish bo‘yicha tavsiya bering, maxfiy kalit/parolni chat orqali so‘ramang. Bu bosqichda faqat tayyorgarlik holatini qayd eting.

Android APK uchun doska modeli va Android versiyasi, ilova o‘rnatish ruxsati va GitHub Actions'dan foydalanish imkoniyatini ham so‘rang. APK majburiy, Windows uchun veb-sayt muqobil. Texnik sozlash bosqichida docs/apk-and-setup.md bo‘yicha har qadamda maxfiy qiymatlari yopilgan skrinshotni tekshiring. Hozircha texnik tayyorgarlikni qayd etish bilan cheklaning.

## C.2. Elektron kutubxona
O‘qituvchidan barcha fan va sinflar uchun elektron darsliklar va mavjud metodik darsliklarini taqdim etishini so‘rang. eMaktabdagi sanali mavzular va haftalik jadvalni tasdiqlangan Excelga moslashtiring. [v0.3 kutubxona yo‘riqnomasi](../examples/telegram-bot/LIBRARY.md) bo‘yicha shaxsiy Supabase private Storage va matn indeksiga import qilinadi. O‘qilmagan sahifalarni belgilash, OCR kerakligini aytish va manbalarni tekshirish shart. eMaktab login/paroli so‘ralmaydi.

## D. Tekshirish
- Suratdagi matnni o‘qiganda noaniq kataklarni belgilash.
- Dars jadvali bilan taqvim-mavzu reja mosligini tekshirish: fan, sinf, sana, dars raqami, smena.
- BSB/CHSB muddatlari va choraklar mosligini tekshirish; o‘zboshimchalik bilan ko‘chirmaslik.
- Takroriy yoki ziddiyatli yozuvlarni ko‘rsatish, tasdiq olmasdan almashtirmaslik.
- Ish rejalarini oylik/choraklik/yillik darajada ajratish; asl hujjat va versiyani belgilash.
- Darsliklar katalogini tuzish; skanerlangan sahifalar uchun OCR zarurligini bildirish.
- O‘quvchilar ro‘yxati shart emas, sinf va o‘quvchi soni bilan boshlash mumkin; shaxsiy o‘quvchi ma’lumotlarini faqat zarur va vakolatli ishlarda foydalanish.

## E. Bosqich yakuni
O‘qituvchiga quyidagilarni taqdim eting:
1. Tasdiqlangan o‘qituvchi profili.
2. Sinflar, fanlar va haftalik dars jadvali.
3. Oylik/choraklik/yillik ish rejalarining katalogi.
4. Dars mavzulari va sanalari, BSB/CHSB taqvimi.
5. Kitoblar va metodik manbalar katalogi.
6. Yetishmayotgan hujjatlar, ziddiyatlar va aniqlashtirishlar.
7. Keyingi bosqichni belgilash uchun tayyorlik holati.

Har bir bo‘limga kutilmoqda/yuklandi/tekshirish kerak/tasdiqlandi/mavjud emas/tatbiq etilmaydi holati qo‘yiladi. Barcha hujjatlarni yig‘ish shart bo‘lmasa ham, yetishmayotganlarini aniq qayd etish shart. Hozircha avtomatik vazifalar yoqilmaydi.

## F. Shaxsiy xizmatlarni tanlash
Profil tasdiqlangandan keyin [xizmatlar katalogi](teacher-services.md) asosida avtomatik xizmatlar taklifini va mavjud manbalardan bugungi ish rejasini ko‘rsating. O‘qituvchidan qo‘shimcha xizmat, bir martalik vazifa va doimiy ko‘rsatmalarini yozishni so‘rang. Tanlovlar hali ishga tushirilmaganini ko‘rsating; avtomatik bajarish keyingi bosqichda sozlanadi.
