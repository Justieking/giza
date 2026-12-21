package kz.giza;

import android.app.Activity;
import android.os.*;
import android.view.*;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView web;
    private int requestedRate = 120;

    private void requestDisplayRate() {
        Display display = web.getDisplay();
        if (display == null) return;
        Display.Mode current = display.getMode();
        WindowManager.LayoutParams params = getWindow().getAttributes();
        int modeId = 0;
        float target = requestedRate;
        float nearest = Float.MAX_VALUE;
        // Prefer a matching mode at the existing resolution. For a 30 fps cap
        // keep 60 Hz when supported, so the game can draw every other vsync.
        for (Display.Mode mode : display.getSupportedModes()) {
            if (mode.getPhysicalWidth() != current.getPhysicalWidth()
                    || mode.getPhysicalHeight() != current.getPhysicalHeight()) continue;
            float hz = mode.getRefreshRate();
            float error = Math.abs(hz - Math.max(60, requestedRate));
            if (error < nearest && hz >= requestedRate - 1) {
                target = hz;
                modeId = mode.getModeId();
                nearest = error;
            }
        }
        params.preferredDisplayModeId = modeId;
        params.preferredRefreshRate = target;
        getWindow().setAttributes(params);
        if (Build.VERSION.SDK_INT >= 35) web.setRequestedFrameRate(requestedRate);
    }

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
        @JavascriptInterface public String loadProgress() {
            return getSharedPreferences("campaign", MODE_PRIVATE).getString("progress", "{}");
        }
        @JavascriptInterface public boolean saveProgress(String data) {
            if (data == null || data.length() > 32768) return false;
            return getSharedPreferences("campaign", MODE_PRIVATE).edit().putString("progress", data).commit();
        }
        @JavascriptInterface public void legacy() {
            runOnUiThread(() -> {
                android.widget.LinearLayout form = new android.widget.LinearLayout(MainActivity.this);
                form.setOrientation(android.widget.LinearLayout.VERTICAL);
                form.setPadding(46, 0, 46, 0);
                android.widget.EditText[] fields = new android.widget.EditText[5];
                for(int i=0;i<5;i++){
                    android.widget.EditText input = new android.widget.EditText(MainActivity.this);
                    input.setHint("Уровень " + (i+1));
                    input.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
                    input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(7)});
                    fields[i]=input;
                    form.addView(input);
                }
                android.widget.ScrollView scroll = new android.widget.ScrollView(MainActivity.this);
                scroll.addView(form);
                new android.app.AlertDialog.Builder(MainActivity.this)
                    .setTitle("Рекорды из Giza 0.2")
                    .setMessage("Перепиши очки из выбора уровней старой игры. Непройденные оставь пустыми. Сохраним лучший результат.")
                    .setView(scroll)
                    .setNegativeButton("Отмена", null)
                    .setPositiveButton("Сохранить", (dialog, which) -> {
                        org.json.JSONArray scores = new org.json.JSONArray();
                        for(android.widget.EditText input : fields) {
                            int value=0;
                            try { value=Integer.parseInt(input.getText().toString()); }
                            catch(NumberFormatException ignored) {}
                            scores.put(value);
                        }
                        web.evaluateJavascript("restoreLegacy("+scores.toString()+")",null);
                    }).show();
            });
        }
        @JavascriptInterface public void buzz() {
            Vibrator vibrator = getSystemService(Vibrator.class);
            if (vibrator != null) vibrator.vibrate(VibrationEffect.createOneShot(24, -1));
        }
        @JavascriptInterface public void fps(int rate) {
            if (rate != 30 && rate != 60 && rate != 90 && rate != 120) return;
            runOnUiThread(() -> {
                requestedRate = rate;
                requestDisplayRate();
            });
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            getWindow().getDecorView().setSystemUiVisibility(5894);
            requestDisplayRate();
        }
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
