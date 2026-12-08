from pathlib import Path
import sys
src=Path(sys.argv[1]); dest=Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True)
s=(src/'lessons.html').read_text()
def rep(old,new):
 global s
 if old not in s: raise RuntimeError('Missing anchor: '+old[:100])
 s=s.replace(old,new,1)
rep('<a class="link" href="index.html">← Bosh sahifa</a>','<span class="tag">Android · USTOZ AI</span>')
rep('<button id="copyCommand">/web ni nusxalash</button>','<button id="copyCommand">/web ni nusxalash</button><form id="androidPair" style="margin-top:12px"><label for="pairValue">Bot yuborgan /web havolasini shu yerga qo‘ying</label><input id="pairValue" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required placeholder="Maxfiy bog‘lash havolasi" style="width:100%;margin:8px 0"><button type="submit" class="primary">Qurilmani bog‘lash</button></form>')
rep('function closeLesson(){current=null;', 'function closeLesson(){UstozAndroid.boardMode(false);current=null;')
rep('if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})','UstozAndroid.boardMode(on)')
rep('const url=URL.createObjectURL(new Blob([current.materials.html],{type:"text/html;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="ustoz-dars-"+el("date").value+"-"+current.input.period+".html";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)','UstozAndroid.saveHtml(current.materials.html,"ustoz-dars-"+el("date").value+"-"+current.input.period+".html")')
rep('navigator.clipboard.writeText(r.text)','UstozAndroid.copy(r.text)')
rep('await navigator.clipboard.writeText("/web")','UstozAndroid.copy("/web")')
rep('}start();','''}el("androidPair").onsubmit=ev=>{ev.preventDefault();const v=el("pairValue").value.trim();let code="";try{const u=new URL(v);if(u.origin==="https://aiustoz21.netlify.app"&&u.pathname==="/lessons.html")code=new URLSearchParams(u.hash.slice(1)).get("pair")||"";}catch{}if(/^[a-f0-9]{64}$/.test(v))code=v;if(!/^[a-f0-9]{64}$/.test(code)){status("Bot yuborgan yangi /web havolasini to‘liq nusxalang.");return;}el("pairValue").value="";location.replace("https://aiustoz21.netlify.app/lessons.html#pair="+code);location.reload();};start();''')
# Use only packaged scripts and the restricted API. No dynamic external libraries.
(dest/'lessons.html').write_text(s)
(dest/'index.html').write_text('<!doctype html><html lang="uz"><meta charset="utf-8"><title>USTOZ AI</title><a href="/lessons.html">Darslarni ochish</a></html>')
