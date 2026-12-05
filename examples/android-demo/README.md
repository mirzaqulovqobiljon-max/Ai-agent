# USTOZ AI Android Demo v0.1
Haqiqiy Android loyihasi: WebView ichida offline namunaviy darslar, slayd navigatsiyasi, 9 test savoli, 6 metod, mahalliy vazifa saqlash. Android 6.0+ (API 23), telefon va Android elektron doska uchun moslashuvchan ekran. Hech qanday internet ruxsati yoki real o‘qituvchi ma’lumoti yo‘q. Bu sinov APK; Supabase, Gemini, Telegram va eMaktab ulanmagan. 
## Build
GitHub Actions > USTOZ AI Android Demo > Run workflow > main > Run workflow. Muvaffaqiyatli run sahifasida Artifacts > ustoz-ai-demo-apk ZIP faylini yuklab oling, oching va ustoz-ai-demo.apk ni sinov qurilmasiga o‘rnating. Debug imzo faqat test uchun. Boshqa o‘qituvchining real APKsi uchun alohida xavfsiz release imzosi kerak. Android Studio orqali ham papkani ochib Gradle 8.9/JDK 17/SDK35 bilan build qilish mumkin. 
Brauzerda demo: app/src/main/assets/index.html faylini oching. Darslar va sonlar namunaviy.
## v0.2 sync-demo
[Botdagi vazifalar va tayyor darslar](../telegram-bot/TASK-SYNC.md) uchun native Android ekran qo‘shildi. Build vaqtida faqat public USTOZ_SUPABASE_URL va USTOZ_SUPABASE_PUBLIC_KEY o‘rnatilsa internet orqali ishlaydi; email OTP va Auth mapping kerak. Offline dars demo saqlangan. Jonli sinov bajarilmagan.
