package uz.ustozai.demo;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.widget.*;
import android.text.InputType;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

public final class SyncActivity extends Activity {
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private final Handler ui=new Handler(Looper.getMainLooper());
 private LinearLayout root,rows;
 private EditText email,code;
 private TextView status;
 private Button send,verify,refresh,logout;
 private String jwt="", pendingEmail="";
 private int epoch=0;
 private boolean busy=false, active=false;
 private AlertDialog lessonDialog;
 private final Runnable poll=new Runnable(){public void run(){if(active){if(!jwt.isEmpty())load();ui.postDelayed(this,15000);}}};

 private String request(String path,String method,JSONObject body,String token) throws Exception {
  String origin=BuildConfig.SUPABASE_URL,key=BuildConfig.SUPABASE_PUBLIC_KEY;
  if(!origin.matches("https://[a-z0-9]+\\.supabase\\.co")||!key.startsWith("sb_publishable_"))throw new IOException("configuration");
  HttpURLConnection c=(HttpURLConnection)new URL(origin+path).openConnection();
  try{
   c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(15000);
   c.setRequestMethod(method);c.setRequestProperty("apikey",key);
   if(!token.isEmpty())c.setRequestProperty("Authorization","Bearer "+token);
   c.setRequestProperty("Accept","application/json");
   if(body!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");try(OutputStream o=c.getOutputStream()){o.write(body.toString().getBytes(StandardCharsets.UTF_8));}}
   int rc=c.getResponseCode();if(rc<200||rc>=300)throw new IOException("HTTP "+rc);
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1){if(out.size()+n>8_000_000)throw new IOException("too large");out.write(buf,0,n);}return new String(out.toByteArray(),StandardCharsets.UTF_8);}
  }finally{c.disconnect();}
 }
 private TextView text(LinearLayout parent,String value,int size){TextView v=new TextView(this);v.setText(value);v.setTextSize(size);v.setTextColor(0xffeaf4ff);v.setPadding(8,10,8,10);parent.addView(v);return v;}
 private Button button(String label,Runnable action){Button b=new Button(this);b.setText(label);root.addView(b);b.setOnClickListener(v->action.run());return b;}
 private void state(String msg){status.setText(msg);send.setEnabled(!busy&&jwt.isEmpty()&&!BuildConfig.SUPABASE_URL.isEmpty()&&!BuildConfig.SUPABASE_PUBLIC_KEY.isEmpty());verify.setEnabled(!busy&&jwt.isEmpty()&&!pendingEmail.isEmpty());refresh.setEnabled(!busy&&!jwt.isEmpty());logout.setEnabled(!jwt.isEmpty());}
 private void reset(){if(lessonDialog!=null){lessonDialog.dismiss();lessonDialog=null;}epoch++;jwt="";pendingEmail="";busy=false;code.setText("");email.setText("");rows.removeAllViews();state("Hisobga kiring. Telegram bilan bog‘langan email kerak.");}
 @Override public void onCreate(Bundle b){super.onCreate(b);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(22,22,22,22);root.setBackgroundColor(0xff0b1422);scroll.addView(root);setContentView(scroll);
  text(root,"USTOZ AI • Botdagi vazifalar",24);
  text(root,"Faqat o‘zingizning bog‘langan hisobingiz. Kodni hech kimga yubormang.",16);
  email=new EditText(this);email.setHint("Email");email.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);email.setTextColor(0xffeaf4ff);email.setHintTextColor(0xff9bb2c6);root.addView(email);
  send=button("Kirish kodini yuborish",this::sendOtp);
  code=new EditText(this);code.setHint("Emailga kelgan bir martalik kod");code.setInputType(InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_VARIATION_PASSWORD);code.setTextColor(0xffeaf4ff);code.setHintTextColor(0xff9bb2c6);root.addView(code);
  verify=button("Kirish",this::verifyOtp);refresh=button("Yangilash",this::load);logout=button("Hisobdan chiqish",this::reset);
  button("Offline darslarga qaytish",this::finish);
  status=text(root,"",15);rows=new LinearLayout(this);rows.setOrientation(LinearLayout.VERTICAL);root.addView(rows);reset();
  if(BuildConfig.SUPABASE_URL.isEmpty()||BuildConfig.SUPABASE_PUBLIC_KEY.isEmpty()){state("APK sinov nusxasi. Shaxsiy Supabase URL va publishable key bilan qayta yig‘ish kerak.");send.setEnabled(false);}
 }
 private void sendOtp(){
  if(busy)return;String e=email.getText().toString().trim();if(!e.contains("@")){state("Emailni tekshiring.");return;}
  busy=true;int n=epoch;state("Kod so‘ralmoqda...");
  io.execute(()->{try{request("/auth/v1/otp","POST",new JSONObject().put("email",e).put("create_user",false),"");
    ui.post(()->{if(n!=epoch)return;busy=false;pendingEmail=e;state("Emailni tekshiring. Kod yuborilishi email sozlamalariga bog‘liq.");});
   }catch(Exception ex){ui.post(()->{if(n!=epoch)return;busy=false;state("Kod yuborilmadi. Email Auth va APK sozlamalarini tekshiring.");});}});
 }
 private void verifyOtp(){
  if(busy||pendingEmail.isEmpty())return;String c=code.getText().toString().trim(),e=pendingEmail;if(!c.matches("[0-9]{6,10}")){state("Emaildagi kodni kiriting.");return;}
  busy=true;int n=epoch;state("Hisob tekshirilmoqda...");
  io.execute(()->{try{JSONObject s=new JSONObject(request("/auth/v1/verify","POST",new JSONObject().put("email",e).put("token",c).put("type","email"),""));String token=s.getString("access_token");if(token.isEmpty())throw new IOException();
    ui.post(()->{if(n!=epoch)return;busy=false;jwt=token;pendingEmail="";code.setText("");email.setText("");load();});
   }catch(Exception ex){ui.post(()->{if(n!=epoch)return;busy=false;code.setText("");state("Kirish muvaffaqiyatsiz. Kodni tekshiring yoki yangisini so‘rang.");});}});
 }
 private void load(){
  if(busy||jwt.isEmpty())return;busy=true;int n=epoch;String token=jwt;state("Supabase yangilanmoqda...");
  io.execute(()->{try{
   JSONArray a=new JSONArray(request("/rest/v1/ustoz_lesson_accounts?select=owner_id","GET",null,token));
   if(a.length()!=1){ui.post(()->{if(n!=epoch)return;busy=false;rows.removeAllViews();state("Telegram hisobi bog‘lanmagan.");});return;}
   JSONArray items=new JSONArray(request("/rest/v1/ustoz_bot_items?select=id,kind,body,status,plan_date,created_at&order=id.desc&limit=100","GET",null,token));
   JSONArray jobs=new JSONArray(request("/rest/v1/ustoz_lesson_jobs?select=lesson_date,lesson_id,input,status,materials&order=lesson_date.desc,lesson_id.asc&limit=24","GET",null,token));
   ui.post(()->{if(n!=epoch)return;busy=false;render(items,jobs);state("Yangilandi • "+items.length()+" ta yozuv. Har 15 soniyada tekshiriladi.");});
  }catch(Exception ex){ui.post(()->{if(n!=epoch)return;busy=false;if("HTTP 401".equals(ex.getMessage())){reset();state("Sessiya tugadi. Qayta kiring.");}else{rows.removeAllViews();state("Ma’lumot olinmadi. Internet yoki RLS sozlamalarini tekshiring.");}});}});
 }
 private void render(JSONArray items,JSONArray jobs){
  rows.removeAllViews();text(rows,"Telegram topshiriqlari",20);
  if(items.length()==0)text(rows,"Hozircha yozuv yo‘q.",16);
  for(int i=0;i<items.length();i++){JSONObject x=items.optJSONObject(i);if(x==null)continue;String kind=x.optString("kind"),label=kind.equals("task")?"Vazifa":kind.equals("plan")?"Reja":kind.equals("service")?"Xizmat taklifi":"Ko‘rsatma";
   String state=kind.equals("service")?"Taklif (faol emas)":kind.equals("rule")?"Saqlandi":x.optString("status").equals("done")?"Bajarildi":"Qabul qilindi";
   text(rows,"#"+x.optString("id")+" • "+label+" • "+state+"\n"+x.optString("body")+(kind.equals("plan")?"\n"+x.optString("plan_date"):""),17);
  }
  text(rows,"Darslarga tayyorgarlik",20);
  for(int i=0;i<jobs.length();i++){JSONObject x=jobs.optJSONObject(i);if(x==null)continue;JSONObject input=x.optJSONObject("input");if(input==null)continue;
   String s=x.optString("status"),uz=s.equals("ready")?"Material tayyor":s.equals("running")?"Tayyorlanmoqda":s.equals("error")?"Xato":"Navbatda";
   text(rows,x.optString("lesson_date")+" • "+input.optString("class_name")+" • "+input.optString("topic")+"\n"+uz,17);
   JSONObject material=x.optJSONObject("materials");if(s.equals("ready")&&material!=null){Button b=new Button(this);b.setText("Slayd, test va metodlarni ochish");rows.addView(b);b.setOnClickListener(v->lesson(material,input.optString("topic")));}
  }
 }
 private void lesson(JSONObject m,String title){
  LinearLayout content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);content.setPadding(16,12,16,12);ScrollView sc=new ScrollView(this);sc.addView(content);
  JSONArray slides=m.optJSONArray("slides");if(slides!=null){for(int i=0;i<slides.length();i++){JSONObject x=slides.optJSONObject(i);if(x!=null){TextView t=new TextView(this);t.setTextSize(20);t.setText((i+1)+". "+x.optString("title")+"\n"+x.optString("body"));t.setPadding(0,12,0,12);content.addView(t);}}}
  JSONArray tests=m.optJSONArray("tests");if(tests!=null){for(int i=0;i<tests.length();i++){JSONObject q=tests.optJSONObject(i);if(q==null)continue;TextView question=new TextView(this);question.setTextSize(18);question.setText(q.optString("question"));content.addView(question);JSONArray opts=q.optJSONArray("options");if(opts==null)continue;TextView f=new TextView(this);for(int k=0;k<opts.length();k++){final int choice=k;Button b=new Button(this);b.setText(opts.optString(k));content.addView(b);b.setOnClickListener(v->f.setText(choice==q.optInt("answer",-1)?"To‘g‘ri! "+q.optString("explanation"):"Qayta urinib ko‘ring."));}content.addView(f);}}
  JSONArray methods=m.optJSONArray("methods");if(methods!=null)for(int i=0;i<methods.length();i++){JSONObject x=methods.optJSONObject(i);if(x!=null){TextView t=new TextView(this);t.setText(x.optString("name")+"\n"+x.optString("instructions"));content.addView(t);}}
  lessonDialog=new AlertDialog.Builder(this).setTitle(title+" • Ustoz tekshiruvi kerak").setView(sc).setPositiveButton("Yopish",null).show();
 }
 @Override protected void onStart(){super.onStart();active=true;ui.removeCallbacks(poll);ui.postDelayed(poll,15000);}
 @Override protected void onStop(){active=false;ui.removeCallbacks(poll);if(!jwt.isEmpty()||busy)reset();super.onStop();}
 @Override protected void onDestroy(){epoch++;ui.removeCallbacksAndMessages(null);io.shutdownNow();super.onDestroy();}
}
