"""Local setup utility. Python 3.10+, standard library only.
Run locally, never paste bot token into chat or a browser URL.
"""
import argparse
import getpass
import json
import re
import secrets
import sys
import urllib.request
import urllib.error

def call(token, method, payload=None):
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/{method}",
        data=json.dumps(payload or {}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=35) as r:
            data = json.load(r)
    except (urllib.error.URLError, TimeoutError, ValueError):
        # Exception text can contain secrets; do not print it.
        raise RuntimeError("Telegram so‘rovi bajarilmadi. Token, internet yoki webhook holatini tekshiring.") from None
    if not data.get("ok"):
        raise RuntimeError("Telegram API so‘rovi rad etildi.")
    return data["result"]

def main():
    p = argparse.ArgumentParser()
    p.add_argument("mode", choices=["prepare", "register", "status"])
    args = p.parse_args()
    token = getpass.getpass("BotFather tokeni (ekranda ko‘rinmaydi): ").strip()
    if not re.fullmatch(r"\d+:[A-Za-z0-9_-]+", token):
        raise RuntimeError("Token shakli noto‘g‘ri.")
    info = call(token, "getWebhookInfo")
    if args.mode == "status":
        print("Webhook sozlangan:", bool(info.get("url")))
        print("Kutilayotgan yangilanishlar:", info.get("pending_update_count", 0))
        print("Oxirgi webhook xatosi mavjud:", bool(info.get("last_error_date")))
        return
    if args.mode == "prepare":
        if info.get("url"):
            raise RuntimeError("Bu botda webhook mavjud. Yangi shaxsiy bot yarating; mavjud xizmatni o‘zgartirmang.")
        updates = call(token, "getUpdates", {"timeout": 0, "allowed_updates": ["message"]})
        ids = set()
        for u in updates:
            m = u.get("message", {})
            chat, sender = m.get("chat", {}), m.get("from", {})
            if chat.get("type") == "private" and sender.get("id") == chat.get("id") and m.get("text", "").split(" ", 1)[0].split("@", 1)[0] == "/start":
                ids.add(chat["id"])
        if len(ids) != 1:
            raise RuntimeError("Yangi botga faqat o‘zingiz /start yuboring va qayta urinib ko‘ring. Yagona ID aniqlanmadi.")
        print("TELEGRAM_OWNER_ID =", ids.pop())
        print("TELEGRAM_WEBHOOK_SECRET =", secrets.token_urlsafe(32))
        print("Qiymatlarni faqat Supabase Secrets ichiga kiriting; bu oynani skrinshot qilmang.")
        return
    url = input("Supabase function HTTPS URL: ").strip()
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co/functions/v1/ustoz-telegram-bot/?", url):
        raise RuntimeError("Standart Supabase ustoz-telegram-bot URL manzili kerak.")
    if info.get("url") and info["url"].rstrip("/") != url.rstrip("/"):
        raise RuntimeError("Boshqa webhook mavjud. Uni almashtirmaymiz.")
    secret = getpass.getpass("Supabase dagi TELEGRAM_WEBHOOK_SECRET: ").strip()
    if not re.fullmatch(r"[-_A-Za-z0-9]{32,256}", secret):
        raise RuntimeError("Webhook secret shakli noto‘g‘ri.")
    if input("Webhookni ulash uchun HA yozing: ").strip() != "HA":
        print("Bekor qilindi.")
        return
    call(token, "setWebhook", {"url": url, "secret_token": secret, "allowed_updates": ["message"], "max_connections": 1, "drop_pending_updates": False})
    verified = call(token, "getWebhookInfo")
    print("Webhook URL tasdiqlandi:", verified.get("url", "").rstrip("/") == url.rstrip("/"))
    print("Endi Telegramda /start yuboring va javobni tekshiring.")

if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, KeyboardInterrupt, EOFError) as exc:
        print(str(exc) if isinstance(exc, RuntimeError) else "Bekor qilindi.", file=sys.stderr)
        sys.exit(1)
