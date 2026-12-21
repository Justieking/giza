package kz.giza;

import android.app.Activity;
import android.os.*;
import android.view.*;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView web;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xff061928);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Device");
        setContentView(web);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets cut = insets.getInsets(WindowInsets.Type.displayCutout());
                v.setPadding(cut.left, cut.top, cut.right, cut.bottom);
            }
            return insets;
        });
        web.loadUrl("file:///android_asset/index.html");
    }

    public class Bridge {
        @JavascriptInterface public void buzz() {
            Vibrator vibrator = getSystemService(Vibrator.class);
            if (vibrator != null) vibrator.vibrate(VibrationEffect.createOneShot(24, -1));
        }
        @JavascriptInterface public void fps(int rate) {
            if (rate != 30 && rate != 60 && rate != 90 && rate != 120) return;
            runOnUiThread(() -> {
                WindowManager.LayoutParams params = getWindow().getAttributes();
                params.preferredRefreshRate = rate;
                getWindow().setAttributes(params);
            });
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(5894);
        else web.evaluateJavascript("window.pauseGame && pauseGame()", null);
    }
    @Override protected void onPause() {
        web.evaluateJavascript("window.pauseGame && pauseGame()", null);
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBack && goBack()", result -> {
            if (!"true".equals(result)) finish();
        });
    }
}
