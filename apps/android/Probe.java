package app.crema.probe;

import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import java.io.*;
import java.net.URL;
import java.util.Arrays;
import javax.net.ssl.*;
import org.json.JSONObject;

public class Probe extends Activity {
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    LinearLayout box = new LinearLayout(this);
    box.setOrientation(LinearLayout.VERTICAL);
    EditText url = new EditText(this);
    url.setHint("https://…");
    Button test = new Button(this);
    test.setText("HTTPS /health 확인");
    TextView result = new TextView(this);
    ScrollView scroll = new ScrollView(this);
    scroll.addView(result);
    box.addView(url);
    box.addView(test);
    box.addView(scroll);
    setContentView(box);
    test.setOnClickListener(
        v -> {
          String base = url.getText().toString().trim();
          test.setEnabled(false);
          new Thread(
                  () -> {
                    StringBuilder log =
                        new StringBuilder("API " + android.os.Build.VERSION.SDK_INT);
                    try {
                      SSLSocket socket = (SSLSocket) SSLSocketFactory.getDefault().createSocket();
                      log.append("\n")
                          .append(Arrays.toString(socket.getEnabledProtocols()))
                          .append("\n")
                          .append(Arrays.toString(socket.getEnabledCipherSuites()));
                      socket.close();
                      HttpsURLConnection c =
                          (HttpsURLConnection) new URL(base + "/health").openConnection();
                      c.setConnectTimeout(8000);
                      c.setReadTimeout(8000);
                      c.setInstanceFollowRedirects(false);
                      BufferedReader reader =
                          new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
                      String line = reader.readLine();
                      reader.close();
                      if (!new JSONObject(line).getBoolean("ok")) throw new IOException();
                      log.insert(0, "성공 " + c.getCipherSuite() + " " + c.getPeerPrincipal() + "\n");
                      c.disconnect();
                    } catch (Exception e) {
                      log.insert(0, "실패 " + e + "\n");
                    }
                    runOnUiThread(
                        () -> {
                          result.setText(log);
                          test.setEnabled(true);
                        });
                  })
              .start();
        });
  }
}
