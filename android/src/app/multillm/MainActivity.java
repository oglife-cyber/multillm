package app.multillm;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

/** Opens your own MultiLLM server full screen. */
public class MainActivity extends Activity {
  private WebView web;
  private ValueCallback<Uri[]> fileCallback;
  private AlertDialog dialog;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    setContentView(web);
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setAllowFileAccess(false);
    web.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri target = request.getUrl();
        String host = Uri.parse(server()).getHost();
        if (host != null && host.equals(target.getHost())) return false;
        // Links to other sites (for example "get a key") open in the browser.
        try { startActivity(new Intent(Intent.ACTION_VIEW, target)); } catch (Exception ignored) { }
        return true;
      }

      @Override
      public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
        if (request.isForMainFrame()) menu("Could not reach your server");
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override
      public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        fileCallback = callback;
        try {
          startActivityForResult(params.createIntent(), 1);
        } catch (Exception e) {
          fileCallback = null;
          return false;
        }
        return true;
      }
    });
    if (server().isEmpty()) askServer();
    else web.loadUrl(server());
  }

  private String server() {
    return getPreferences(MODE_PRIVATE).getString("server", "");
  }

  private void askServer() {
    final EditText input = new EditText(this);
    input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
    input.setHint("your-app.example.com");
    input.setText(server());
    show(new AlertDialog.Builder(this)
        .setTitle("Your MultiLLM address")
        .setView(input)
        .setCancelable(false)
        .setPositiveButton("Connect", (d, w) -> {
          String url = input.getText().toString().trim();
          if (url.isEmpty()) { askServer(); return; }
          if (!url.contains("://")) url = "https://" + url;
          getPreferences(MODE_PRIVATE).edit().putString("server", url).apply();
          web.loadUrl(url);
        }));
  }

  private void menu(String title) {
    show(new AlertDialog.Builder(this)
        .setTitle(title)
        .setPositiveButton("Reload", (d, w) -> web.loadUrl(server()))
        .setNeutralButton("Change address", (d, w) -> askServer())
        .setNegativeButton("Exit", (d, w) -> finish()));
  }

  private void show(AlertDialog.Builder builder) {
    if (isFinishing()) return;
    if (dialog != null) dialog.dismiss();
    dialog = builder.show();
  }

  @Override
  protected void onActivityResult(int request, int result, Intent data) {
    if (request == 1 && fileCallback != null) {
      fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
      fileCallback = null;
    }
  }

  @Override
  public void onBackPressed() {
    if (web.canGoBack()) web.goBack();
    else menu("MultiLLM");
  }
}
