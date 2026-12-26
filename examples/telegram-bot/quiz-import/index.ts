// @ts-nocheck
// Internal document importer for USTOZ AI. No file contents are sent to an external AI.
const MAX_BYTES=8*1024*1024, MAX_XML=6*1024*1024;
function fail(msg){throw new Error(msg);}
function xmlText(s){return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,x)=>{if(x[0]==="#"){const n=x[1].toLowerCase()==="x"?parseInt(x.slice(2),16):Number(x.slice(1));return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):"";}return {amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[x.toLowerCase()]||""});}
function attr(t,name){return xmlText(t.match(new RegExp("\\b"+name+"\\s*=\\s*(['\"])(.*?)\\1","i"))?.[2]||"");}
function boldTag(s){const tag=s.match(/<w:b(?=[\s/>])[^>]*>/i)?.[0];if(!tag)return undefined;return !/^(?:0|false|off|no)$/i.test(attr(tag,"w:val"));}
function styleMap(xml){
 const map=new Map();
 for(const m of xml.matchAll(/<w:style(?=[\s>])([^>]*)>([\s\S]*?)<\/w:style>/gi)){
  const id=attr(m[1],"w:styleId"), based=attr(m[2].match(/<w:basedOn(?=[\s/>])[^>]*>/i)?.[0]||"","w:val");
  const rp=m[2].match(/<w:rPr(?=[\s>])[^>]*>([\s\S]*?)<\/w:rPr>/i)?.[1]||"";
  if(id)map.set(id,{bold:boldTag(rp),based});
 }
 return id=>{const seen=new Set();for(let i=0;i<20&&id&&!seen.has(id);i++){seen.add(id);const style=map.get(id);if(!style)break;if(style.bold!==undefined)return style.bold;id=style.based;}return undefined;};
}
async function zipPart(bytes,name){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let e=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break;}
 if(e<0)fail("Word fayl ochilmadi. .docx formatini tekshiring.");
 const entries=dv.getUint16(e+10,true),off=dv.getUint32(e+16,true);if(entries>10000||off>=bytes.length)fail("Word fayl tuzilishi noto‘g‘ri.");
 let p=off;
 for(let j=0;j<entries;j++){
  if(p+46>bytes.length||dv.getUint32(p,true)!==0x02014b50)fail("Word arxivi shikastlangan.");
  const flags=dv.getUint16(p+8,true),method=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),us=dv.getUint32(p+24,true),fl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
  if(p+46+fl+xl+cl>bytes.length)fail("Word arxivi shikastlangan.");
  const fn=new TextDecoder().decode(bytes.subarray(p+46,p+46+fl));p+=46+fl+xl+cl;
  if(fn!==name)continue;
  if(flags&1)fail("Parolli Word fayli qo‘llanmaydi.");
  if(us>MAX_XML||cs>MAX_BYTES||lo+30>bytes.length||dv.getUint32(lo,true)!==0x04034b50)fail("Word matni juda katta yoki shikastlangan.");
  const start=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true);
  if(start+cs>bytes.length)fail("Word arxivi shikastlangan.");
  const chunk=bytes.subarray(start,start+cs);
  if(method===0)return new TextDecoder().decode(chunk);
  if(method!==8)fail("Bu Word arxiv turi qo‘llanmaydi.");
  const reader=new Blob([chunk]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const chunks=[];let n=0;
  while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX_XML){await reader.cancel();fail("Word matni juda katta.");}chunks.push(value);}
  const out=new Uint8Array(n);let pos=0;for(const z of chunks){out.set(z,pos);pos+=z.length;}
  return new TextDecoder().decode(out);
 }
 return null;
}
function docxLines(xml,styles=""){
 const getBold=styleMap(styles),lines=[];
 const all=xml.matchAll(/<w:p(?=[\s>])[^>]*>([\s\S]*?)<\/w:p>/gi);
 for(const a of all){
  const p=a[1],ppr=p.match(/<w:pPr(?=[\s>])[^>]*>([\s\S]*?)<\/w:pPr>/i)?.[1]||"";
  const pstyle=attr(ppr.match(/<w:pStyle(?=[\s/>])[^>]*>/i)?.[0]||"","w:val");
  const paraBold=boldTag(ppr)??getBold(pstyle)??false;
  let line={text:"",bold:[]};
  const flush=()=>{if(line.text.trim())lines.push(line);line={text:"",bold:[]};};
  for(const r of p.matchAll(/<w:r(?=[\s>])[^>]*>([\s\S]*?)<\/w:r>/gi)){
   const run=r[1],pr=run.match(/<w:rPr(?=[\s>])[^>]*>([\s\S]*?)<\/w:rPr>/i)?.[1]||"";
   const rs=attr(pr.match(/<w:rStyle(?=[\s/>])[^>]*>/i)?.[0]||"","w:val");
   const b=boldTag(pr)??getBold(rs)??paraBold;
   for(const token of run.matchAll(/<w:t(?=[\s>])[^>]*>([\s\S]*?)<\/w:t>|<w:(tab|br|cr)(?=[\s/>])[^>]*\/?>/gi)){
    if(token[2]==="br"||token[2]==="cr"){flush();continue;}
    const value=token[2]==="tab"?"\t":xmlText(token[1]||"");
    const start=line.text.length;line.text+=value;if(b&&value.length)line.bold.push([start,line.text.length]);
   }
  }
  flush();
 }
 return lines;
}
async function readDocx(bytes){const xml=await zipPart(bytes,"word/document.xml");if(!xml)fail("Bu haqiqiy .docx fayli emas.");const styles=await zipPart(bytes,"word/styles.xml");return docxLines(xml,styles||"");}
function fontBold(item,styles,page){
 const style=styles?.[item.fontName]||{};let font=null;
 try{font=page.commonObjs?.get(item.fontName);}catch{}
 const weight=Number(font?.fontWeight||style.fontWeight||0);
 return font?.bold===true||font?.black===true||weight>=600||/(?:bold|demi|semibold|heavy|black|(?:^|[-_])bd(?:$|[-_]))/i.test([font?.name,font?.loadedName,font?.fallbackName,font?.fontFamily,style.fontFamily,style.fontName,item.fontName].filter(Boolean).join(" "));
}
async function readPdf(bytes){
 const { getDocumentProxy }=await import("npm:unpdf@3.1.0");
 const pdf=await getDocumentProxy(bytes,{disableFontFace:true,isEvalSupported:false,useSystemFonts:false,extraFontProperties:true,enableXfa:false,stopAtErrors:false});
 try{
  if(pdf.numPages>25)fail("PDF 25 betdan oshmasin. Testni qismlarga ajrating.");
  const lines=[];
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i);
   const content=await page.getTextContent({disableNormalization:false});
   // PDF.js exposes internal font names after building the page operator list.
   // If that step cannot resolve fonts, explicit * markers still work; no guesses.
   try{await page.getOperatorList();}catch{}
   let line={text:"",bold:[]},lastY=null,lastEnd=null;
   const flush=()=>{if(line.text.trim())lines.push(line);line={text:"",bold:[]};lastY=null;lastEnd=null;};
   for(const it of content.items){
    if(typeof it.str!=="string")continue;
    const t=it.transform||[1,0,0,1,0,0],y=t[5],x=t[4],h=Math.max(1,Math.abs(it.height||t[3]||1));
    if(lastY!==null&&Math.abs(y-lastY)>Math.max(2,h*0.4))flush();
    if(line.text&&!/\s$/.test(line.text)&&!(/^\s/.test(it.str))&&lastEnd!==null&&x-lastEnd>Math.max(1,h*0.12))line.text+=" ";
    const start=line.text.length;line.text+=it.str;if(it.str&&fontBold(it,content.styles,page))line.bold.push([start,line.text.length]);
    lastY=y;lastEnd=x+Math.abs(it.width||0);
    if(it.hasEOL)flush();
   }
   flush();page.cleanup?.();
  }
  if(lines.map(x=>x.text).join("").trim().length<10)fail("PDF matni ajratilmadi. Skanerlangan rasmli PDF uchun matnli PDF yoki Word (.docx) yuboring.");
  return lines;
 }finally{try{await pdf.loadingTask?.destroy();}catch{}}
}
function response(body,status=200){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});}
Deno.serve(async req=>{
 if(req.method!=="POST")return response({error:"Method not allowed"},405);
 const secret=Deno.env.get("TELEGRAM_WEBHOOK_SECRET")||"";
 if(secret.length<32||req.headers.get("x-ustoz-import-secret")!==secret)return response({error:"Forbidden"},403);
 try{
  const len=Number(req.headers.get("content-length")||0);if(len>MAX_BYTES)return response({error:"Fayl 8 MB dan oshmasin."},413);
  const type=req.headers.get("x-quiz-file-type");
  if(!["docx","pdf"].includes(type))return response({error:"Faqat .docx yoki .pdf yuboring."},400);
  const bytes=new Uint8Array(await req.arrayBuffer());if(!bytes.length||bytes.length>MAX_BYTES)return response({error:"Fayl bo‘sh yoki 8 MB dan katta."},400);
  const lines=type==="docx"?await readDocx(bytes):await readPdf(bytes);
  if(!lines.length)return response({error:"Faylda matn topilmadi."},400);
  const total=lines.reduce((s,x)=>s+x.text.length,0);if(total>140000||lines.length>5000)return response({error:"Matn juda katta. Faylni kichik qismlarga ajrating."},400);
  return response({lines});
 }catch(e){
  const message=String(e?.message||"");
  // Only known, safe user-facing errors; never return filesystem paths or internal details.
  const safe=/^(Word|PDF|Bu |Parolli|Skanerlangan)/.test(message)&&message.length<220?message:"Faylni o‘qib bo‘lmadi. Matnli PDF yoki .docx formatida qayta saqlab yuboring.";
  return response({error:safe},422);
 }
});
