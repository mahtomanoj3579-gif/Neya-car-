package com.bypassgaming.racing;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.database.Cursor;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONObject;
import android.app.Dialog;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Hosts the whole Car racing lobby (Loading -> Splash -> Home -> Game Mode -> Lobby)
 * which lives in app/src/main/assets/index.html.
 * Landscape + fullscreen immersive are locked here and in AndroidManifest.xml.
 */
public class MainActivity extends Activity {
    private android.webkit.PermissionRequest pendingPerm;
    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == 77 && pendingPerm != null) {
            try { if (res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) pendingPerm.grant(pendingPerm.getResources()); else pendingPerm.deny(); } catch (Exception e) {}
            pendingPerm = null;
        }
    }


    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http://") || u.startsWith("https://") || u.startsWith("market:") || u.startsWith("intent:")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) { }
                    return true;
                }
                return false;
            }
        });
        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final android.webkit.PermissionRequest req) {
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                            pendingPerm = req; requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 77);
                        } else { req.grant(req.getResources()); }
                    } catch (Exception e) { try { req.deny(); } catch (Exception x) {} }
                } });
            }
        });
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);

        webView.loadUrl("file:///android_asset/index.html");
    }

    /** Backup of the player's save in Downloads/CarRacing_backup.json so it survives uninstall. */
    public class Bridge {
        @JavascriptInterface
        public void saveBackup(String json) {
            try {
                if (Build.VERSION.SDK_INT < 29) return;
                ContentResolver cr = getContentResolver();
                Uri coll = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                Uri target = null;
                Cursor c = cr.query(coll, new String[]{MediaStore.Downloads._ID}, MediaStore.Downloads.DISPLAY_NAME + "=?", new String[]{"CarRacing_backup.json"}, null);
                if (c != null) { if (c.moveToFirst()) target = Uri.withAppendedPath(coll, String.valueOf(c.getLong(0))); c.close(); }
                if (target == null) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, "CarRacing_backup.json");
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    target = cr.insert(coll, v);
                }
                if (target == null) return;
                OutputStream os = cr.openOutputStream(target, "wt");
                if (os != null) { os.write(json.getBytes("UTF-8")); os.close(); }
            } catch (Exception e) { }
        }

        /** GET the store API natively (no CORS). Result goes to window.__storeResult(status, body). */
        @JavascriptInterface
        public void storeGet(final String url, final String key) {
            new Thread(() -> {
                int code = 0; String body = "";
                try {
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(10000);
                    c.setRequestProperty("X-API-Key", key);
                    c.setRequestProperty("Accept", "application/json");
                    code = c.getResponseCode();
                    InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (is != null) { ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = is.read(b)) > 0) bo.write(b, 0, n); is.close(); body = bo.toString("UTF-8"); }
                } catch (Exception e) { code = 0; }
                final String js = "window.__storeResult&&window.__storeResult(" + code + "," + JSONObject.quote(body) + ")";
                if (webView != null) webView.post(() -> webView.evaluateJavascript(js, null));
            }).start();
        }

        @JavascriptInterface
        public void showAd() { runOnUiThread(() -> openAd()); }

        @JavascriptInterface
        public void pickBackup() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                startActivityForResult(i, 77);
            });
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 77 && res == RESULT_OK && data != null && data.getData() != null) {
            try {
                InputStream is = getContentResolver().openInputStream(data.getData());
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] b = new byte[8192]; int n;
                while ((n = is.read(b)) > 0) bo.write(b, 0, n);
                is.close();
                final String js = "window.__restore(" + JSONObject.quote(bo.toString("UTF-8")) + ")";
                webView.post(() -> webView.evaluateJavascript(js, null));
            } catch (Exception e) { }
        }
    }


    /* ---------------- rewarded ad in a small dialog ---------------- */
    private static final String AD_BASE = "https://darkrootstore.vercel.app/";
    private static final String AD_HTML =
        "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
        + "<body style='margin:0;background:#05100c;color:#fff;font-family:sans-serif;text-align:center'>"
        + "<div id='t' style='box-sizing:border-box;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;font-size:22px;font-weight:bold;color:#00ff88'>Loading ad...</div>"
        + "<script data-cfasync='false' src='https://afders.org/1/7ab4ca15624ab4cd9468751c37f9a631'></script>"
        + "<script>(function(){var s=false;function sig(){if(!s){s=true;try{AdBridge.started();}catch(e){}}}"
        + "function chk(){var h=document.documentElement.children;for(var j=0;j<h.length;j++){if(h[j].tagName!=='HEAD'&&h[j].tagName!=='BODY'){sig();}}var c=document.body.children;for(var i=0;i<c.length;i++){var n=c[i];if(n.id!=='t'&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'){sig();}}}"
        + "chk();new MutationObserver(function(){chk();}).observe(document.documentElement,{childList:true,subtree:true});"
        + "var wo=window.open;window.open=function(){sig();return wo.apply(window,arguments);};"
        + "setTimeout(function(){var t=document.getElementById('t');if(!s&&t){t.innerHTML='TAP HERE if the ad does not start';}},8000);setInterval(chk,700);})();</script></body></html>";
    private Dialog adDialog;
    private FrameLayout adBox;
    private TextView adHead;
    private boolean adStarted, adEnded, adFinished;
    private TextView adClose;
    private int adLeft;
    private final Handler adH = new Handler(Looper.getMainLooper());

    private void adResult(String r) {
        if (adEnded) return;
        adEnded = true;
        adH.removeCallbacksAndMessages(null);
        try { if (adDialog != null) adDialog.dismiss(); } catch (Exception e) { }
        adDialog = null;
        if (adBox != null) {
            for (int i = 0; i < adBox.getChildCount(); i++) { View c = adBox.getChildAt(i); if (c instanceof WebView) { ((WebView) c).stopLoading(); ((WebView) c).destroy(); } }
            adBox.removeAllViews();
            adBox = null;
        }
        final String js = "window.__adResult&&window.__adResult('" + r + "')";
        if (webView != null) webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void adMarkStarted() {
        runOnUiThread(() -> {
            if (adStarted || adEnded) return;
            adStarted = true;
            adLeft = 30;
            adH.post(new Runnable() {
                @Override public void run() {
                    if (adEnded) return;
                    if (adLeft <= 0) { adFinished = true; adHead.setText("AD DONE - tap CANCEL to claim reward"); if (adClose != null) { adClose.setVisibility(View.VISIBLE); adClose.setAlpha(1f); adClose.setText("  X CANCEL  "); } return; }
                    adHead.setText("AD PLAYING... " + adLeft + "s  (CANCEL button appears after 30s)");
                    adLeft--;
                    adH.postDelayed(this, 1000);
                }
            });
        });
    }

    private WebView adMakeWebView() {
        WebView w = new WebView(this);
        WebSettings st = w.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setSupportMultipleWindows(true);
        st.setJavaScriptCanOpenWindowsAutomatically(true);
        st.setMediaPlaybackRequiresUserGesture(false);
        st.setTextZoom(100);
        w.setBackgroundColor(Color.parseColor("#05100c"));
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http://") || u.startsWith("https://")) {
                    if (!u.startsWith(AD_BASE)) adMarkStarted();
                    return false;
                }
                return true;
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                if (adBox == null) return false;
                WebView child = adMakeWebView();
                adBox.addView(child, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                WebView.WebViewTransport t = (WebView.WebViewTransport) resultMsg.obj;
                t.setWebView(child);
                resultMsg.sendToTarget();
                adMarkStarted();
                return true;
            }
            @Override
            public void onCloseWindow(WebView window) {
                if (adBox != null) adBox.removeView(window);
            }
        });
        return w;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openAd() {
        if (adDialog != null) return;
        adStarted = false; adEnded = false; adFinished = false;
        adDialog = new Dialog(this);
        adDialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        adDialog.setCancelable(false);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#05100c"));
        bg.setStroke(4, Color.parseColor("#00ff88"));
        bg.setCornerRadius(24);
        root.setBackground(bg);
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(24, 12, 24, 12);
        adHead = new TextView(this);
        adHead.setText("ADVERTISEMENT - loading...");
        adHead.setTextColor(Color.parseColor("#00ff88"));
        adHead.setTextSize(15);
        bar.addView(adHead, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView close = new TextView(this);
        close.setText("  X CLOSE  ");
        close.setTextColor(Color.parseColor("#ff6b86"));
        close.setTextSize(15);
        close.setAlpha(1f); close.setVisibility(View.INVISIBLE);
        adClose = close;
        close.setOnClickListener(v -> { if (adFinished) adResult("ok"); });
        bar.addView(close);
        root.addView(bar);
        adBox = new FrameLayout(this);
        root.addView(adBox, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        WebView w = adMakeWebView();
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface public void started() { adMarkStarted(); }
        }, "AdBridge");
        adBox.addView(w, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        adDialog.setContentView(root);
        adDialog.show();
        DisplayMetrics dm = getResources().getDisplayMetrics();
        adDialog.getWindow().setLayout((int) (dm.widthPixels * 0.72), (int) (dm.heightPixels * 0.82));
        adDialog.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        w.loadDataWithBaseURL(AD_BASE, AD_HTML, "text/html", "UTF-8", null);
        adH.postDelayed(() -> { if (!adStarted) adResult("fail"); }, 20000);
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Keep the game alive: send the app to background instead of closing it.
        moveTaskToBack(true);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        hideSystemUi();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
