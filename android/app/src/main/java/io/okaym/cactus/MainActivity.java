package io.okaym.cactus;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.net.*;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.WebViewAssetLoader;
import java.io.OutputStream;

public class MainActivity extends Activity {
  static final String HOST = "mehrabmasahi-hue.github.io";
  WebView web, off;
  ValueCallback<Uri[]> picker;
  boolean failed;
  ConnectivityManager net;
  ConnectivityManager.NetworkCallback watcher;

  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    FrameLayout root = new FrameLayout(this);
    web = new WebView(this);
    off = new WebView(this);
    root.addView(web);
    root.addView(off);
    setContentView(root);
    off.loadUrl("file:///android_asset/offline.html");

    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(this, "Native");

    WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
        .setDomain(HOST)
        .addPathHandler("/AVFwalkietalkie/", new WebViewAssetLoader.AssetsPathHandler(this))
        .build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        return assets.shouldInterceptRequest(r.getUrl());
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost()) || !r.isForMainFrame()) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) {}
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) {
        v.evaluateJavascript("document.addEventListener('click',async e=>{const a=e.target.closest('a[download]');"
            + "if(!a||!/^(blob|data):/.test(a.href))return;e.preventDefault();const b=await(await fetch(a.href)).blob();"
            + "const f=new FileReader();f.onload=()=>Native.save(a.download||'file',f.result);f.readAsDataURL(b)},true)", null);
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) {
        if (HOST.equals(r.getOrigin().getHost())) r.grant(r.getResources());
        else r.deny();
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = cb;
        try { startActivityForResult(p.createIntent(), 2); }
        catch (Exception e) { picker = null; return false; }
        return true;
      }
    });

    requestPermissions(new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO,
        Manifest.permission.POST_NOTIFICATIONS}, 1);

    net = getSystemService(ConnectivityManager.class);
    boolean online = net.getActiveNetwork() != null;
    failed = !online;
    off.setVisibility(online ? View.GONE : View.VISIBLE);
    watcher = new ConnectivityManager.NetworkCallback() {
      @Override public void onAvailable(Network n) {
        runOnUiThread(() -> {
          off.setVisibility(View.GONE);
          if (failed) { failed = false; web.reload(); }
        });
      }
      @Override public void onLost(Network n) {
        runOnUiThread(() -> off.setVisibility(View.VISIBLE));
      }
    };
    net.registerDefaultNetworkCallback(watcher);
    web.loadUrl("https://" + HOST + "/AVFwalkietalkie/index.html");
  }

  @JavascriptInterface public void save(String name, String dataUrl) {
    String msg = "فایل در پوشهٔ Downloads ذخیره شد";
    try {
      int i = dataUrl.indexOf(',');
      ContentValues v = new ContentValues();
      v.put(MediaStore.Downloads.DISPLAY_NAME, name);
      Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
      try (OutputStream o = getContentResolver().openOutputStream(u)) {
        o.write(Base64.decode(dataUrl.substring(i + 1), Base64.DEFAULT));
      }
    } catch (Exception e) { msg = "ذخیره نشد"; }
    final String m = msg;
    runOnUiThread(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show());
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req == 2 && picker != null) {
      picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
      picker = null;
    }
  }

  @Override public void onBackPressed() { moveTaskToBack(true); }

  @Override protected void onDestroy() {
    net.unregisterNetworkCallback(watcher);
    web.destroy();
    off.destroy();
    super.onDestroy();
  }
}
