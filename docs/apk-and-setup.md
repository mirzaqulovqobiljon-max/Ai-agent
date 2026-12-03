# Android APK va bosqichma-bosqich sozlash — majburiy talab

Holat: texnik talab va yo‘riqnoma; Android kodi, APK build va reliz hali tayyor emas. Har bir o‘qituvchi o‘z nusxasi uchun shu tartibda yordam oladi.

## 1. APK majburiy
Android telefon va Android elektron doskaga o‘rnatiladigan haqiqiy .apk fayl chiqarilishi shart. PWA yoki sayt APK o‘rnini bosa olmaydi. Native Android yoki xavfsiz gibrid Android ilova tanlovi keyin kelishiladi. Windows doska uchun veb-sayt alohida muqobil, APK Windows'ga bevosita o‘rnatilmaydi.
- So‘rash: doska modeli, Android versiyasi, ekran o‘lchami, internet va ilova o‘rnatish ruxsati. Telefon va doskada sinash.
- Ilova Telegram va sayt bilan yagona Supabase profiliga ulanadi. Bugungi darslar, mavzu, tasdiqlangan taqdimot, test, ko‘rgazma, interaktiv mashqlar, sensorli va gorizontal to‘liq ekran rejimi.
- Google login yoki xavfsiz tasdiqlangan hisob orqali kirish. Ommaviy ekran rejimida shaxsiy ma’lumotlar, bildirishnomalar va boshqaruv sozlamalari ko‘rinmasin. Chiqish va sessiya qulfi.
- APK ichiga Gemini/OpenAI/Claude API kaliti, Telegram tokeni, Supabase secret/service_role, imzolash paroli kiritilmaydi. Faqat public project URL, publishable key va foydalanuvchi sessiyasi kabi mijoz uchun mo‘ljallangan qiymatlar; RLS va server ruxsat tekshiruvi majburiy.

## 2. APK tayyorlash va yuklab olish
Tavsiya: GitHub Actions orqali takrorlanadigan Android build, keyin versiyalangan GitHub Releases. Kod yozilgandan keyin CI workflow yaratiladi; hozir mavjud emas.
1. Shaxsiy repo, Android manba kodi, Gradle wrapper, JDK/SDK versiyalari va build sozlamalari tayyorlanadi. O‘qituvchiga aynan o‘z repo havolasi beriladi.
2. GitHub > Actions > tegishli Android build workflow > Run workflow (workflow_dispatch sozlangan bo‘lsa) > branch > Run workflow. Har qadam uchun ekran rasmi va natijani tekshirish.
3. Ishga tushgan run ochiladi; build va testlar muvaffaqiyatli tugashi tekshiriladi. Xato bo‘lsa logning maxfiy ma’lumotsiz tegishli qismini so‘rash, xatoni hal qilish va qayta sinash.
4. Sinov uchun run sahifasidagi Artifacts bo‘limidan APK arxivi yuklanadi, ZIP ochiladi. Artifact uchun GitHub login/oqish ruxsati va saqlanish muddati mavjud. Sinov APK debug imzosi bilan bo‘lsa, faqat test deb belgilanadi.
5. Tarqatish uchun barqaror imzolangan release APK tayyorlanadi. Keystore, alias va parollar alohida himoyalangan saqlanadi; yangilanishlar bir xil package ID va imzo bilan chiqadi. CI secrets faqat zarur bo‘lsa sozlanadi; repo ichiga keystore yoki parol commit qilinmaydi.
6. GitHub Releases yoki tasdiqlangan himoyalangan fayl hostingida haqiqiy APK asset joylashtiriladi. Versiya, fayl hajmi, SHA-256, mos Android versiyasi va yuklab olish havolasi tekshiriladi. Private repo bo‘lsa kirish huquqi kerakligini ayting. Tayyor bo‘lgach to‘g‘ridan-to‘g‘ri ishlaydigan yuklab olish linkini bering; linkni o‘ylab topmang.
7. Telefon/doskada APK yuklanadi, fayl ochiladi. Android so‘rasa faqat ishonchli manba ilovasi uchun vaqtincha o‘rnatish ruxsati beriladi; o‘rnatgandan keyin uni o‘chirish tavsiya qilinadi. Play Protect yoki maktab qurilmasi siyosatini chetlab o‘tmaslik. Qurilma boshqaruvchisi ruxsati kerak bo‘lsa murojaat qilish.
8. Ilovani ochish, hisobga kirish, botdagi vazifa bilan sayt va doskadagi natija bir xil ekanini tekshirish. Har qadamda skrinshot, yakunda versiya va sinov natijasi.

Muqobil: Android Studio > Open project > Gradle Sync > Build > Generate Bundle(s) / APK(s) > Generate APK(s). Tarqatish uchun Generate Signed Bundle / APK > APK > xavfsiz keystore > release. Build tugagach IDE ko‘rsatgan haqiqiy output yo‘li (odatda module/build/outputs/apk/) tekshiriladi. Menyu nomi versiyaga qarab farqlanishi mumkin. Kompyuteri yo‘q ustozga CI usuli afzal. Har ikkala usulda ham tayyor APK hosil bo‘lmaguncha "yuklab olishga tayyor" deyilmaydi.

## 3. Supabase Secrets — qadamma-qadam
Rasmiy manba: https://supabase.com/docs/guides/functions/secrets
1. https://supabase.com/dashboard ga o‘z hisobingiz bilan kiring. Agentga tegishli loyihani tanlang; loyiha nomi/ref to‘g‘ri ekanini skrinshotdan tekshiramiz.
2. Chap menyuda Edge Functions > Secrets bo‘limini oching. UI o‘zgargan bo‘lsa rasmiy hujjat va foydalanuvchi skrinshoti asosida yo‘l ko‘rsating.
3. Add/New secret (yoki mavjud qo‘shish formasi) orqali Name va Value maydonlarini oching. Avval faqat nomini yozing. Qiymat olinadigan rasmiy manbani tushuntiring.
4. Tanlangan model va funksiyalarga muvofiq zarur qiymatlarni o‘qituvchi o‘zi Dashboard ichida kiritadi. Chatga yoki GitHubga yubormaydi. Save/Add tugmasi bilan saqlaydi. Har bir nomni birma-bir tekshiring.
5. Skrinshot faqat secret NOMLARI, maskalangan qiymatlar yoki saqlangan holatni ko‘rsatsin. Value, token, QR, OTP, parol, API key, authorization header ko‘rinmasligi shart. Skrinshotuz bilan qirqish/maskalash mumkin; skrinshotning o‘zi majburiy, dastur tanlovi erkin.
6. Edge Function kodidagi env nomlari bilan saqlangan nomlarni solishtiring. Supabase integratsiyasi orqali maxfiy qiymatni xavfsiz Dashboard formasida so‘rash imkoni mavjud bo‘lsa shundan foydalaning. Hech qachon qiymatni oddiy chat orqali so‘ramang.
7. Funksiya tayyor bo‘lgach test chaqiruvi, HTTP status, log va natijani tekshiring. Test javobida secret qiymatlarini chiqarmang. Secret ro‘yxatida nom borligi API haqiqatan ishlashini isbotlamaydi. Telegram webhook va AI model chaqiruvini alohida sinang.

### Rejalashtirilgan secret nomlari (kod tayyorlangach aniqlashtiriladi)
| Nom | Qayerdan olinadi | Qachon kerak |
|---|---|---|
| GEMINI_API_KEY | https://aistudio.google.com/apikey | Gemini tanlansa |
| OPENAI_API_KEY | https://platform.openai.com/api-keys | OpenAI tanlansa |
| ANTHROPIC_API_KEY | https://console.anthropic.com/ | Claude tanlansa |
| TELEGRAM_BOT_TOKEN | Telegram @BotFather | Bot yaratilganda |
| TELEGRAM_WEBHOOK_SECRET | Tasodifiy kuchli qiymat, Telegram secret_token talabiga mos | Webhook sozlanganda |
| CRON_SECRET | Tasodifiy kuchli qiymat | Maxsus himoyalangan cron endpoint zarur bo‘lsa |

AI providerlardan faqat tanlangani uchun kalit kerak. SUPABASE_URL va loyiha publishable key maxfiy server kalitidan farq qiladi. Supabase'ning avtomatik env qiymatlari va reserved SUPABASE_ prefiksli nomlarini qo‘lda qayta yaratishga majbur qilmang; joriy hujjatni tekshiring. Google OAuth client secret tegishli Auth provider sozlamasiga kiritiladi, foydalanuvchi paroli so‘ralmaydi. API xarajat limitlari tekshirilsin.

## 4. AI yordamchining majburiy mentorlik qoidasi
- Har javobda bitta bajariladigan bosqich: maqsad, aniq havola, menyu/tugma, nima yozish, kutilgan natija, qanday skrinshot kerakligini yoz.
- O‘qituvchi yuborgan skrinshotni tekshir. Holat: kutilmoqda / tasdiqlash kerak / tasdiqlandi / xato. To‘g‘ri bo‘lsa navbatdagi bosqichga o‘t, xato bo‘lsa shu bosqichda tuzat. Skrinshot yo‘q bo‘lsa tekshirilmagan deb belgilagin; maxfiy qiymat ko‘rinadigan ekran rasmini talab qilma.
- Ulangan plaginlar orqali bajarilishi mumkin bo‘lgan amallarni ruxsat asosida amalga oshir; qayta tekshirish natijasini ko‘rsat. Foydalanuvchi bajaradigan qadamlarni alohida tushuntir. Ishni bajarmasdan bajarildi demagin.
- O‘qituvchiga GitHub, Supabase, Netlify, Telegram, AI API, APK build, o‘rnatish va yakuniy sinov uchun shu tartibda individual yo‘riqnoma ber. Hamma sozlamani bir paytning o‘zida talab qilma.
- Tasodifan maxfiy qiymat yuborilsa, uni takrorlama; tegishli xizmatda bekor qilib yangisini yaratishni tavsiya qil. Maxfiy ma’lumotlarni log va repoga yozma.
- Har tasdiqlangan qadamni shaxsiy ish ro‘yxatida qayd et. O‘qituvchining keyingi suhbatida mavjud tasdiqlangan holatdan davom et.

## Rasmiy manbalar
- Android APK build: https://developer.android.com/build/build-for-release
- Android imzolash: https://developer.android.com/studio/publish/app-signing
- GitHub Actions artifacts: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts
- Supabase Secrets: https://supabase.com/docs/guides/functions/secrets

Bu yo‘riqnoma APK hali yaratilmaganini yashirmaydi. Qolgan funksiyalar, texnologiya tanlovi, build konfiguratsiyasi va haqiqiy deployment keyingi dasturlash bosqichida amalga oshiriladi.