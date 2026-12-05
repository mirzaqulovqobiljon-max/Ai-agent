package uz.ustozai.demo;
import android.app.Activity;
import android.content.Intent;
import android.widget.LinearLayout;
import android.widget.Button;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.view.WindowManager;
public class MainActivity extends Activity {
 private WebView web;
 @Override public void onCreate(Bundle saved) {
  super.onCreate(saved);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  web = new WebView(this);
  WebSettings s = web.getSettings();
  s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
  s.setAllowContentAccess(false); s.setAllowFileAccess(false);
  s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
  s.setBlockNetworkLoads(true);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){return true;}
   @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return true;}
  });
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
  Button sync=new Button(this);sync.setText("Botdagi vazifalar va tayyor darslar");
  sync.setOnClickListener(v->startActivity(new Intent(this,SyncActivity.class)));
  layout.addView(sync);layout.addView(web,new LinearLayout.LayoutParams(-1,0,1f));setContentView(layout);
  web.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onBackPressed(){web.evaluateJavascript("if(!document.getElementById('lesson').hidden){document.getElementById('back').click();}else{document.body.classList.remove('focus');}",null);}
 @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}