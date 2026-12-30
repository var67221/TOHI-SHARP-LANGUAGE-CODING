package tohi.app;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
public class MainActivity extends Activity {
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    WebView view=new WebView(this);
    setContentView(view);
    WebSettings prefs=view.getSettings();
    prefs.setJavaScriptEnabled(true);
    prefs.setAllowFileAccess(false);
    prefs.setAllowContentAccess(false);
    prefs.setBlockNetworkLoads(true);
    view.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return true;}
    });
    try(InputStream in=getAssets().open("index.html")){
      ByteArrayOutputStream out=new ByteArrayOutputStream();
      byte[] buf=new byte[8192];
      int n;
      while((n=in.read(buf))!=-1)out.write(buf,0,n);
      view.loadDataWithBaseURL("https://local.invalid/",out.toString("UTF-8"),"text/html","UTF-8",null);
    }catch(IOException ex){finish();}
  }
}
