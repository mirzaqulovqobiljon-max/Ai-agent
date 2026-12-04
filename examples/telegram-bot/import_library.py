"""Local trusted import helper. Python 3.10+, no secrets in files or logs.
Read confirmed normalized Excel, index PDF pages, store originals in private Supabase.
Never run against an unrelated school database.
"""
import argparse
import datetime as dt
import getpass
import hashlib
import json
import mimetypes
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from collections import defaultdict

def chunks(text, size=1800, overlap=180):
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []
    out = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            cut = text.rfind(" ", start + size // 2, end)
            if cut > start:
                end = cut
        out.append(text[start:end].strip())
        if end == len(text):
            break
        start = max(start + 1, end - overlap)
    return out

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def read_schedule(path):
    from openpyxl import load_workbook
    wb = load_workbook(path, read_only=True, data_only=True)
    rows = wb.active.iter_rows(values_only=True)
    headers = [str(x or "").strip().lower() for x in next(rows)]
    needed = ["date", "period", "class_name", "subject", "topic"]
    if not all(x in headers for x in needed):
        raise ValueError("Excel sarlavhalari: " + ", ".join(needed))
    days = defaultdict(list)
    seen = set()
    for num, row in enumerate(rows, 2):
        if not any(x is not None for x in row):
            continue
        d, p, c, s, t = [row[headers.index(x)] for x in needed]
        date = d.date().isoformat() if isinstance(d, dt.datetime) else d.isoformat() if isinstance(d, dt.date) else dt.date.fromisoformat(str(d).strip()).isoformat()
        if isinstance(p, bool) or str(p).strip() not in [str(i) for i in range(1, 13)]:
            raise ValueError(f"{num}-qator: period 1–12 butun son bo‘lsin")
        p = int(p)
        c, s, t = [str(x or "").strip() for x in (c, s, t)]
        if not re.match(r"^(?:1[01]|[1-9])(?:[^0-9]|$)", c) or not s or not t:
            raise ValueError(f"{num}-qator: sinf, fan yoki mavzu noto‘g‘ri")
        if (date, p) in seen:
            raise ValueError(f"{num}-qator: sana/soat takrorlangan")
        seen.add((date,p))
        days[date].append({"lesson_date":date,"period":p,"class_name":c,"subject":s,"topic":t,"source_excerpt":""})
    wb.close()
    if not days:
        raise ValueError("Excel bo‘sh")
    return dict(days)

def read_pdf(path):
    from pypdf import PdfReader
    doc = PdfReader(path)
    result, blank = [], []
    for i, page in enumerate(doc.pages, 1):
        parts = chunks(page.extract_text() or "")
        if not parts:
            blank.append(i)
        result.extend({"page_no":i,"chunk_no":j,"body":v} for j,v in enumerate(parts,1))
    if not result:
        raise ValueError(f"{path.name}: matn ajratilmadi, OCR qilingan PDF kerak")
    return result, blank

class API:
    def __init__(self,url,key):
        if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co",url):
            raise ValueError("Supabase standart loyiha URL manzili kerak")
        self.url,self.key=url,key
    def request(self,path,method="GET",data=None,content_type="application/json",extra=None):
        if data is not None and not isinstance(data,bytes):
            data=json.dumps(data,ensure_ascii=False).encode()
        headers={"apikey":self.key,"Authorization":"Bearer "+self.key,"Content-Type":content_type,**(extra or {})}
        req=urllib.request.Request(self.url+path,data=data,headers=headers,method=method)
        try:
            with urllib.request.urlopen(req,timeout=120) as r:
                raw=r.read()
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"Supabase so‘rovi rad etildi (HTTP {e.code}); dashboard/logni tekshiring.") from None
        except (urllib.error.URLError,TimeoutError):
            raise RuntimeError("Supabase bilan aloqa uzildi.") from None
    def rest(self,table,query="",method="GET",data=None,prefer="return=representation"):
        return self.request("/rest/v1/"+table+query,method,data,extra={"Prefer":prefer})
    def upload(self,path,owner):
        ident=digest(path)
        suffix=path.suffix.lower()
        target=f"{owner}/{ident}{suffix}"
        if path.stat().st_size>50_000_000:
            raise ValueError("50 MB dan katta fayl: tarif va resumable upload yo‘riqnomasini tekshiring")
        self.request("/storage/v1/object/ustoz-library/"+urllib.parse.quote(target,safe="/"),"POST",path.read_bytes(),mimetypes.guess_type(path.name)[0] or "application/octet-stream",{"x-upsert":"true"})
        return target

def prepare(manifest_path):
    manifest=json.loads(manifest_path.read_text(encoding="utf-8"))
    root=manifest_path.parent
    schedule=root/manifest["schedule"]
    days=read_schedule(schedule)
    books=[]
    for item in manifest["books"]:
        path=root/item["file"]
        grade=int(item["grade"])
        title,subject,kind=[str(item[k]).strip() for k in ("title","subject","kind")]
        if path.suffix.lower()!=".pdf" or not title or not subject or not 1<=grade<=11 or kind not in ("textbook","methodology"):
            raise ValueError("Kitob metadata yoki format noto‘g‘ri")
        pages,blank=read_pdf(path)
        ident=hashlib.sha256((digest(path)+"|"+title+"|"+subject+"|"+str(grade)+"|"+kind).encode()).hexdigest()
        books.append((path,{"book_id":ident,"title":title,"subject":subject,"grade":grade,"kind":kind},pages,blank))
    if not books:
        raise ValueError("Kamida bitta PDF manba kerak")
    archives=[root/p for p in manifest.get("archives",[])]
    if any(not p.is_file() for p in [schedule,*archives]):
        raise ValueError("Arxiv fayli topilmadi")
    return schedule,days,books,archives

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("manifest",type=Path)
    ap.add_argument("--upload",action="store_true",help="Tasdiqlangandan keyin Supabasega yuborish")
    args=ap.parse_args()
    schedule,days,books,archives=prepare(args.manifest)
    for date,rows in sorted(days.items()):
        print(date,len(rows),"dars")
        for r in sorted(rows,key=lambda x:x["period"]):
            print(" ",r["period"],r["class_name"],r["subject"],r["topic"])
    for path,meta,parts,blank in books:
        print(meta["title"],meta["grade"],meta["subject"],len(parts),"matn qismi; matnsiz sahifalar:",blank)
    if not args.upload:
        print("Faqat ko‘rib chiqish. Hech narsa yuklanmadi.")
        return
    if any(b[3] for b in books):
        print("Matnsiz sahifalar bo‘lsa OCR yoki bo‘sh sahifaligini tekshiring.")
    if input("Jadval va kitoblarni tekshirdingizmi, yuklashga rozimisiz? HA: ").strip()!="HA":
        return
    url=input("Shaxsiy Supabase loyiha URL: ").strip().rstrip("/")
    key=getpass.getpass("Server service_role kaliti (chatga yubormang): ").strip()
    owner=int(input("Tasdiqlangan TELEGRAM_OWNER_ID: ").strip())
    if owner<=0 or not key:
        raise ValueError("Owner ID yoki server kaliti noto‘g‘ri")
    api=API(url,key)
    # Reject attempts to replace a confirmed/imported date. Preserve existing jobs.
    for date in days:
        q=f"?owner_id=eq.{owner}&lesson_date=eq.{date}&select=confirmed"
        if api.rest("ustoz_lesson_days",q):
            raise ValueError(f"{date} allaqachon bazada. Mavjud rejani o‘zboshimchalik bilan almashtirmang.")
    api.upload(schedule,owner)
    for path in archives:
        api.upload(path,owner)
    for path,meta,parts,blank in books:
        obj=api.upload(path,owner)
        base={"owner_id":owner,**meta,"storage_path":obj,"indexed":False}
        api.rest("ustoz_books","?on_conflict=owner_id,book_id","POST",base,"resolution=merge-duplicates,return=minimal")
        for i in range(0,len(parts),100):
            batch=[{"owner_id":owner,"book_id":meta["book_id"],**x} for x in parts[i:i+100]]
            api.rest("ustoz_book_chunks","?on_conflict=owner_id,book_id,page_no,chunk_no","POST",batch,"resolution=merge-duplicates,return=minimal")
        api.rest("ustoz_books",f"?owner_id=eq.{owner}&book_id=eq.{meta['book_id']}","PATCH",{"indexed":True},"return=minimal")
        print("Indekslandi:",meta["title"])
    for date,rows in sorted(days.items()):
        api.rest("ustoz_lesson_days","","POST",{"owner_id":owner,"lesson_date":date,"expected_count":len(rows),"confirmed":False},"return=minimal")
        api.rest("ustoz_lessons","","POST",[{"owner_id":owner,**r} for r in rows],"return=minimal")
        api.rest("ustoz_lesson_days",f"?owner_id=eq.{owner}&lesson_date=eq.{date}","PATCH",{"confirmed":True},"return=minimal")
        print("Tasdiqlangan sana saqlandi:",date)
    print("Import yakunlandi. Dashboardda yozuvlar soni va qidiruvni tekshiring.")

if __name__=="__main__":
    try:
        main()
    except (ValueError,RuntimeError,KeyError,FileNotFoundError,ModuleNotFoundError,KeyboardInterrupt) as e:
        print("Import to‘xtatildi:",str(e) if not isinstance(e,KeyboardInterrupt) else "bekor qilindi",file=sys.stderr)
        sys.exit(1)
