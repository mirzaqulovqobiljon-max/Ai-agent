# USTOZ AI — veb-sayt namunasi

Sayt: index.html (bosh sahifa, kunlik reja, darslar, vazifalar, ko‘rsatmalar, avtomatik xizmatlar, kutubxona va sozlamalar). lessons.html — ilgari qo‘shilgan Supabase Auth va RLS asosidagi shaxsiy dars viewer. Bosh sahifa offline demo: darslar namunaviy, yozuvlar localStorage orqali qurilmada saqlanadi. Haqiqiy dars tayyorlash, Telegram va APK sinxronizatsiyasi hali jonli sozlanmagan. Shaxsiy dars viewer faqat tegishli Supabase URL, publishable key, Google Auth, library/lesson SQL va owner mapping sozlangandan keyin ishlaydi.

## Netlify
1. https://app.netlify.com/start/deploy?repository=https://github.com/mirzaqulovqobiljon-max/Ai-agent ni oching yoki Netlify > Add new project > Import existing project > GitHub ni tanlang.
2. O‘z hisobingizga ruxsat bering va o‘z repo nusxangizni tanlang. Branch: main; publish directory: examples/telegram-bot/web; build command: bo‘sh. Repo ildizidagi netlify.toml bu publish directoryni belgilaydi.
3. Deploy muvaffaqiyatli bo‘lgach haqiqiy HTTPS sayt manzilini tekshiring. Har qadamda maxfiy ma’lumotlarsiz skrinshot yuboring. .netlify state katalogini Gitga commit qilmang (.gitignore qo‘shilgan).
4. Bosh sahifada namunaviy dars, slaydlar, testlar, metodlar, HTML yuklash, reja/vazifalar va mobil dizaynni sinang.
5. Real ma’lumotlar uchun [LESSON-PREP.md](../LESSON-PREP.md) va [LIBRARY.md](../LIBRARY.md) ni bajaring. Netlify sayti URLini USTOZ_SITE_URL secret sifatida sozlang, OAuth redirectni tekshiring. Hech qachon service_role, AI API kaliti yoki bot tokenini saytga kiritmang.

Saytning jonli deployi hali tasdiqlanmagan. Saytni local tekshirish uchun index.html faylini yuklab brauzerda oching. lessons.html shaxsiy viewer uchun ikki faylni bir papkada saqlash va HTTPS hosting talab etiladi.

## Bot vazifalari
[task-sync.sql va Auth mapping](../TASK-SYNC.md) sozlangach lessons.html da bot topshiriqlari, /done holati va xizmatlar 15 soniyada yangilanadi. Demo vazifalar bundan alohida. Jonli ulanish tekshirilmagan.
