package uz.ustozai.teacher;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.view.WindowManager;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;

public final class MainActivity extends Activity {
 private static final String SITE="https://aiustoz21.netlify.app";
 private static final String API="jnmytmxmufdmypszovbp.supabase.co";
 private WebView web;
 private String pendingHtml;
 private boolean board=false;
 private static final int SAVE_HTML=101;
 private boolean local(Uri u){return u!=null&&"https".equals(u.getScheme())&&"aiustoz21.netlify.app".equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null&&("/lessons.html".equals(u.getPath())||"/index.html".equals(u.getPath())||"/".equals(u.getPath()));}
 private boolean api(Uri u){return u!=null&&"https".equals(u.getScheme())&&API.equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null&&"/functions/v1/ustoz-web-access".equals(u.getPath());}
 private WebResourceResponse blocked(){return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));}
 private WebResourceResponse asset(Uri u){try{
   String name="/lessons.html".equals(u.getPath())?"lessons.html":"index.html";
   HashMap<String,String> headers=new HashMap<>();
   headers.put("Cache-Control","no-store");
   headers.put("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src https://"+API+"; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'");
   return new WebResourceResponse("text/html","UTF-8",200,"OK",headers,getAssets().open(name));
 }catch(IOException e){return blocked();}}
 @Override public void onCreate(Bundle state){super.onCreate(state);
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
   web=new WebView(this);web.setBackgroundColor(0xffeaf3f7);
   WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportMultipleWindows(false);s.setJavaScriptCanOpenWindowsAutomatically(false);
   if(android.os.Build.VERSION.SDK_INT>=26)s.setSafeBrowsingEnabled(true);
   WebView.setWebContentsDebuggingEnabled(false);
   CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
   web.addJavascriptInterface(new Bridge(),"UstozAndroid");
   web.setWebChromeClient(new WebChromeClient());
   web.setWebViewClient(new WebViewClient(){
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){Uri u=req.getUrl();if(local(u)&&"GET".equals(req.getMethod()))return asset(u);if(api(u)&&!req.isForMainFrame())return null;return blocked();}
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return !req.isForMainFrame()||!local(req.getUrl());}
    @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return !local(Uri.parse(url));}
    @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError error){if(req.isForMainFrame())Toast.makeText(MainActivity.this,"Sahifani ochib bo‘lmadi.",Toast.LENGTH_SHORT).show();}
   });
   setContentView(web);web.loadUrl(SITE+"/lessons.html");
 }
 private void fullscreen(boolean enabled){board=enabled;getWindow().getDecorView().setSystemUiVisibility(enabled?(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE):0);}
 private final class Bridge {
  @JavascriptInterface public void boardMode(boolean enabled){runOnUiThread(()->fullscreen(enabled));}
  @JavascriptInterface public void notice(String text){if(text!=null&&text.length()<500)runOnUiThread(()->Toast.makeText(MainActivity.this,text,Toast.LENGTH_SHORT).show());}
  @JavascriptInterface public void copy(String text){if(text==null||text.length()>100000)return;runOnUiThread(()->{((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("USTOZ AI",text));Toast.makeText(MainActivity.this,"Nusxalandi",Toast.LENGTH_SHORT).show();});}
  @JavascriptInterface public void saveHtml(String text,String name){if(text==null||text.length()>2000000)return;runOnUiThread(()->{if(pendingHtml!=null)return;pendingHtml=text;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("text/html");i.putExtra(Intent.EXTRA_TITLE,name!=null&&name.matches("[a-zA-Z0-9._-]{1,100}")?name:"ustoz-dars.html");try{startActivityForResult(i,SAVE_HTML);}catch(Exception e){pendingHtml=null;Toast.makeText(MainActivity.this,"Fayl saqlash dasturi mavjud emas",Toast.LENGTH_LONG).show();}});}
 }
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request!=SAVE_HTML)return;String html=pendingHtml;pendingHtml=null;if(result!=RESULT_OK||data==null||html==null)return;try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"w")){if(out==null)throw new IOException();out.write(html.getBytes(StandardCharsets.UTF_8));Toast.makeText(this,"Dars saqlandi",Toast.LENGTH_SHORT).show();}catch(Exception e){Toast.makeText(this,"Saqlashda xato",Toast.LENGTH_LONG).show();}}
 @Override public void onBackPressed(){if(web==null)return;if(board){web.evaluateJavascript("document.getElementById('board').click()",null);fullscreen(false);return;}web.evaluateJavascript("(()=>{const p=document.getElementById('presentation');if(p&&!p.hidden){document.getElementById('close').click();return true;}return false;})()",v->{if(!"true".equals(v)){if(web.canGoBack())web.goBack();else new AlertDialog.Builder(this).setMessage("Ilovadan chiqasizmi?").setNegativeButton("Yo‘q",null).setPositiveButton("Ha",(d,w)->finish()).show();}});}
 @Override public boolean onKeyDown(int key,android.view.KeyEvent e){if(board&&(key==android.view.KeyEvent.KEYCODE_DPAD_RIGHT||key==android.view.KeyEvent.KEYCODE_DPAD_LEFT||key==android.view.KeyEvent.KEYCODE_PAGE_DOWN||key==android.view.KeyEvent.KEYCODE_PAGE_UP)){web.evaluateJavascript("document.getElementById('"+((key==android.view.KeyEvent.KEYCODE_DPAD_RIGHT||key==android.view.KeyEvent.KEYCODE_PAGE_DOWN)?"next":"prev")+"').click()",null);return true;}return super.onKeyDown(key,e);}
 @Override protected void onDestroy(){pendingHtml=null;if(web!=null){web.removeJavascriptInterface("UstozAndroid");web.destroy();web=null;}super.onDestroy();}
}