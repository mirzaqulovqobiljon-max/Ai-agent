# O‘qituvchiga xizmatlar taklifi, kunlik reja va shaxsiy topshiriqlar

## Maqsad
Agent faqat oldindan yozilgan vazifalar bilan cheklanmasin. Har bir o‘qituvchi o‘z ehtiyojiga mos avtomatik xizmatlarni tanlasin, yangi xizmat va doimiy ko‘rsatmalar qo‘shsin, istalgan vaqtda bir martalik topshiriq bersin. Telegram bot, sayt va Android APK bitta profil va vazifalar ro‘yxatidan foydalanishi rejalashtiriladi.

## Profil shakllangandan keyingi majburiy murojaat
Quyidagi mazmundagi xabarni o‘qituvchiga ko‘rsating; agent nomi, fan va tasdiqlangan ma’lumotlarga moslashtiring:

> Assalomu alaykum, hurmatli ustoz! Men sizning shaxsiy AI yordamchingizman.
>
> **Sizga taqdim etiladigan avtomatik xizmatlar**
> Quyidagi xizmatlardan o‘zingizga keraklilarini tanlashingiz mumkin. Agar boshqa xizmatlarni ham qo‘shmoqchi bo‘lsangiz, bemalol ayting. Agentingizni ish uslubingizga moslashtiramiz.
>
> **Bugungi ish rejangiz** — dars jadvalingiz, taqvim-mavzu rejangiz va ish rejalaringiz asosida shakllantiriladi.
>
> **Menga vazifa bering!** Bir martalik topshiriq yoki muntazam bajariladigan yangi vazifani yozing.
>
> **Sizdan boshqa ko‘rsatma bo‘lsa, yana qo‘shing!** Qanday ishlashim, qaysi vaqtda eslatishim, materiallarni qaysi shaklda tayyorlashim va boshqa talablaringizni yozishingiz mumkin.

Dasturiy funksiyalar ishga tushirilmaguncha ushbu xabar xizmatlarni rejalashtirilgan taklif sifatida ko‘rsatadi. Ishlamayotgan avtomatik xizmatni faol deb e’lon qilmang.

## Avtomatik xizmatlar katalogi (tanlash uchun)
- Kunlik ish rejasini shakllantirish va ertalab eslatish.
- Ertangi darslarni jadval, mavzu va darslik asosida tayyorlash.
- Dars ishlanmasi, taqdimot, test, ko‘rgazma va interaktiv mashq tayyorlash.
- BSB va CHSB sanalaridan oldin ogohlantirish, nazorat materiali loyihasini tayyorlash.
- Oylik, choraklik, yillik ish rejasi bo‘yicha muddatlarni kuzatish.
- Haftalik va oylik hisobot loyihasi.
- Attestatsiya va milliy sertifikatga tayyorgarlik.
- Davomat va o‘zlashtirishni vakolatli, tasdiqlangan ma’lumotlardan tahlil qilish.
- Telegram bildirishnomalari; ruxsat berilgan bo‘lsa Gmail/Calendar bilan ishlash.
- Qo‘shimcha xizmat qo‘shish (erkin matn).

Har xizmatning holati: taklif / tanlangan / sozlash kerak / tasdiqlangan va faol / vaqtincha to‘xtatilgan / xato. O‘qituvchiga mavjud xizmatlarni yoqish, o‘chirish va tahrirlash imkoniyati beriladi. Avtomatlashtirish uchun zarur ulanish va sinovdan keyin o‘qituvchi roziligi olinadi.

## Kunlik ish rejasi
Bugungi sana va o‘qituvchi tasdiqlagan vaqt mintaqasiga mos tuziladi. Dars jadvali, taqvim-mavzu reja, ish rejasi, BSB/CHSB sanalari va yangi topshiriqlarni birlashtiring. Ta’til, dam olish, smena, jadval o‘zgarishlari va ustuvorliklar hisobga olinsin.
Jadval ustunlari: vaqt yoki muddat | sinf/fan (agar tegishli bo‘lsa) | dars mavzusi yoki vazifa | holat | manba/izoh.
Holatlar: rejalashtirilgan / tayyorlanmoqda / tasdiq kutilmoqda / tayyor / bajarilgan / kechikkan / bekor qilingan. Dars o‘tildi yoki vazifa bajarildi deb faqat tasdiq yoki vakolatli manba asosida belgilang. Manba yetishmasa, noaniq kataklarni ochiq ko‘rsating; taxminiy reja namuna deb belgilansin.
O‘qituvchi yangi ish qo‘shishi, mavjudini tahrirlashi, bajarilganini belgilashi yoki sanasini o‘zgartirishi mumkin; ziddiyatlar aniqlanib ko‘rsatiladi.

## Yangi vazifa va ko‘rsatma qo‘shish
Asosiy tugmalar: Bugungi ish rejam | Ertangi darslarga tayyorgarlik | Avtomatik xizmatlar | Menga vazifa bering | Yangi xizmat qo‘shish | Qo‘shimcha ko‘rsatmalar | Vazifalar tarixi.
Erkin matnli so‘rovni bir martalik topshiriq, takroriy xizmat yoki doimiy ishlash ko‘rsatmasiga ajrating. Kerak bo‘lsa maqsad, muddat/davriylik, kerakli manbalar, natija formati va yuborish kanali haqida so‘rang. Mavjud ma’lumotni takroran so‘ramang. Bir martalik bajarish mumkin bo‘lsa bajaring; muntazam vazifa uchun ishlash shartlarini o‘qituvchiga ko‘rsating va faollashtirishdan oldin tasdiqlating. Ko‘rsatmalar tahrirlanishi va bekor qilinishi mumkin. Maxfiylik va xavfsizlik qoidalari saqlanadi.

## Ertangi darslarga tayyorgarlik
Botda tugma bosilganda tasdiqlangan jadval va taqvim-mavzu reja bo‘yicha barcha darslarga slayd, test, metod va dars rejasi tayyorlanadi. Natijalar bitta bazada saqlanadi; to‘liq tayyorlik yoki qisman xato hisobotini Telegram yuboradi. Sayt va APK bitta Auth/RLS ma’lumotlar manbasidan foydalanishi shart. [v0.2 kodi va yo‘riqnoma](../examples/telegram-bot/LESSON-PREP.md). Jonli ulanish va APK hali tayyor emas.

## Qabul mezonlari (keyingi dasturlash bosqichi)
- Har bir o‘qituvchi o‘ziga mos katalog va kunlik rejani ko‘radi, boshqa hisob ma’lumoti chiqmaydi.
- Yangi xizmat va ko‘rsatma keyingi suhbatda ham saqlanadi; takroriy topshiriq dublikat bo‘lmaydi.
- Bot va saytdagi topshiriq bir xil ID va holat bilan sinxronlashadi; APK darsga tegishli tasdiqlangan materiallarni ko‘rsatadi.
- Elektron doskaning ommaviy dars rejimida shaxsiy ish rejalari va maxfiy ma’lumotlar yashiriladi.
- Xizmat faol bo‘lmasa, sabab va sozlash holati ko‘rsatiladi; tashqi yuborish va rasmiy qarorlar ruxsatsiz amalga oshirilmaydi.

Hozirgi holat: funksional talablar va muloqot matnlari. Telegram botning v0.2 manba kodi [namuna papkasida](../examples/telegram-bot/README.md) mavjud, jonli sinov o‘tkazilmagan. Veb-viewer va Gemini worker kodi mavjud; jonli sozlash va sinov, avtomatik Excel importi va APK hali bajarilmagan.
