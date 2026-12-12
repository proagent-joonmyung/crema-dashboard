package app.crema.dashboard;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.net.*;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

public class Desk extends Activity {
  final Handler handler = new Handler();
  SharedPreferences prefs;
  View panel;
  JSONArray scene;
  String status = "";
  int generation;

  String clock(String pattern) {
    SimpleDateFormat fmt = new SimpleDateFormat(pattern, Locale.KOREAN);
    fmt.setTimeZone(TimeZone.getTimeZone("Asia/Seoul"));
    return fmt.format(new Date());
  }

  String base() {
    return prefs.getString("base", "");
  }

  boolean sleeping() {
    int h = Integer.parseInt(clock("H")),
        start = prefs.getInt("start", 0),
        end = prefs.getInt("end", 0);
    return start > end ? h >= start || h < end : h >= start && h < end;
  }

  boolean keep() {
    return prefs.getBoolean("keep", true) && !sleeping();
  }

  String device() {
    NetworkInfo wifi =
        ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE))
            .getNetworkInfo(ConnectivityManager.TYPE_WIFI);
    Intent b = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
    String level =
        b == null
            ? "—"
            : 100 * b.getIntExtra("level", 0) / Math.max(1, b.getIntExtra("scale", 100)) + "%";
    return "Wi-Fi "
        + (wifi != null && wifi.isConnected() ? "연결" : "꺼짐")
        + "   배터리 "
        + level
        + "   화면 "
        + (keep() ? "유지" : "자동")
        + "   "
        + status;
  }

  final Runnable tick =
      new Runnable() {
        public void run() {
          panel.setKeepScreenOn(keep());
          panel.invalidate(0, 0, panel.getWidth(), panel.getHeight() / 3);
          handler.postDelayed(this, 60000 - System.currentTimeMillis() % 60000);
        }
      };

  String read(String url, String key) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setInstanceFollowRedirects(false);
    if (!key.isEmpty()) {
      if (!url.startsWith("https://")) throw new IOException();
      c.setRequestProperty("Authorization", "Bearer " + key);
    }
    c.setConnectTimeout(6000);
    c.setReadTimeout(20000);
    try {
      if (c.getResponseCode() != 200) throw new IOException();
      Reader r = new InputStreamReader(c.getInputStream(), "UTF-8");
      char[] buf = new char[2048];
      StringBuilder s = new StringBuilder();
      int n;
      while ((n = r.read(buf)) != -1) {
        if (s.length() + n > 64000) throw new IOException();
        s.append(buf, 0, n);
      }
      return s.toString();
    } finally {
      c.disconnect();
    }
  }

  JSONArray parse(String json) throws Exception {
    JSONArray list = new JSONArray(json);
    if (list.length() < 1 || list.length() > 600) throw new IOException();
    for (int i = 0; i < list.length(); i++) {
      JSONArray m = list.getJSONArray(i);
      if (m.length() != 5 || m.getString(0).length() > 100) throw new IOException();
      for (int j = 1; j < 5; j++) if (Math.abs(m.getDouble(j)) > 2000) throw new IOException();
    }
    return list;
  }

  final Runnable fetch =
      new Runnable() {
        public void run() {
          handler.removeCallbacks(this);
          if (base().isEmpty()) return;
          if (sleeping()) {
            handler.postDelayed(this, 60000);
            return;
          }
          handler.postDelayed(this, prefs.getInt("interval", 30) * 60000L);
          final int g = ++generation;
          String key = prefs.getString("device", "");
          String url =
              base()
                  + "/api/v1/screen?city="
                  + (prefs.getBoolean("goyang", false) ? "goyang" : "seoul");
          status = "갱신 중";
          panel.invalidate();
          new Thread(
                  () -> {
                    try {
                      String json = read(url, key);
                      JSONArray next = parse(json);
                      handler.post(
                          () -> {
                            if (g != generation) return;
                            scene = next;
                            prefs.edit().putString("scene", json).apply();
                            status = "";
                            panel.invalidate();
                          });
                    } catch (Exception e) {
                      handler.post(
                          () -> {
                            if (g == generation) {
                              status = "연결 실패";
                              panel.invalidate();
                            }
                          });
                    }
                  })
              .start();
        }
      };

  protected void onResume() {
    super.onResume();
    tick.run();
    fetch.run();
  }

  protected void onPause() {
    handler.removeCallbacksAndMessages(null);
    generation++;
    super.onPause();
  }

  void loadSample() {
    try {
      BufferedReader reader = new BufferedReader(
          new InputStreamReader(getAssets().open("sample.json"), "UTF-8"));
      try {
        scene = parse(reader.readLine());
        status = "";
      } finally {
        reader.close();
      }
    } catch (Exception e) {
      scene = null;
      status = "샘플 읽기 실패";
    }
  }

  public void onCreate(Bundle b) {
    super.onCreate(b);
    prefs = getPreferences(0);
    try {
      scene = parse(prefs.getString("scene", "[]"));
      status = "저장 화면";
    } catch (Exception ignored) {
      scene = null;
    }
    if (base().isEmpty()) loadSample();
    panel =
        new View(this) {
          Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

          protected void onDraw(Canvas c) {
            c.drawColor(Color.WHITE);
            c.scale(getWidth() / 1448f, getHeight() / 1072f);
            p.setStrokeWidth(2.5f);
            if (scene == null) {
              p.setTextSize(42);
              c.drawText("Crema Dashboard     " + status, 60, 430, p);
              c.drawText("화면을 눌러 서버 주소 설정", 60, 520, p);
              return;
            }
            for (int i = 0; i < scene.length(); i++) {
              JSONArray m = scene.optJSONArray(i);
              String s = m.optString(0);
              float x = (float) m.optDouble(1),
                  y = (float) m.optDouble(2),
                  u = (float) m.optDouble(3),
                  v = (float) m.optDouble(4);
              if (s.isEmpty()) {
                c.drawLine(x, y, u, v, p);
                continue;
              }
              if (s.equals("@")) {
                p.setColor(Color.WHITE);
                c.drawCircle(x, y, u, p);
                p.setColor(Color.BLACK);
                p.setStyle(Paint.Style.STROKE);
                c.drawCircle(x, y, u, p);
                p.setStyle(Paint.Style.FILL);
                continue;
              }
              if (s.equals("$clock")) s = clock("HH:mm");
              if (s.equals("$date")) s = clock("yyyy년 M월 d일 EEEE");
              if (s.equals("$device")) s = device();
              p.setFakeBoldText(u >= 30);
              p.setTextSize(u);
              float width = p.measureText(s);
              if (width > v) p.setTextSize(u * v / width);
              c.drawText(s, x, y, p);
            }
          }
        };
    panel.setOnClickListener(v -> settings());
    panel.setOnTouchListener(
        (v, e) -> {
          if (e.getAction() == MotionEvent.ACTION_UP) {
            float x = e.getX() * 1448 / v.getWidth();
            if (!base().isEmpty() && scene != null && x >= 1100 && x < 1300 && e.getY() * 1072 / v.getHeight() < 90)
              fetch.run();
            else v.performClick();
          }
          return true;
        });
    setContentView(panel);
  }

  EditText field(LinearLayout box, String title, String value) {
    TextView label = new TextView(this);
    label.setText(title);
    box.addView(label);
    EditText t = new EditText(this);
    t.setSingleLine();
    t.setText(value);
    box.addView(t);
    return t;
  }

  void toast(String s) {
    Toast.makeText(this, s, Toast.LENGTH_LONG).show();
  }

  void settings() {
    LinearLayout box = new LinearLayout(this);
    box.setOrientation(LinearLayout.VERTICAL);
    ScrollView scroll = new ScrollView(this);
    scroll.addView(box);
    EditText url = field(box, "서버 URL (비우면 오프라인 예시)", base());
    EditText token = field(box, "일정 접근 키 (HTTPS 전용, 비워두면 기존 키 유지)", "");
    token.setInputType(
        android.text.InputType.TYPE_CLASS_TEXT
            | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
    CheckBox forget = new CheckBox(this);
    forget.setText("저장한 접근 키 및 일정 삭제");
    box.addView(forget);
    EditText interval = field(box, "갱신 간격 (5~1440분)", String.valueOf(prefs.getInt("interval", 30)));
    EditText night =
        field(
            box,
            "절전 시작-종료 (0~23시, 0-0 해제)",
            prefs.getInt("start", 0) + "-" + prefs.getInt("end", 0));
    CheckBox keep = new CheckBox(this);
    keep.setText("화면 유지");
    keep.setChecked(prefs.getBoolean("keep", true));
    box.addView(keep);
    CheckBox city = new CheckBox(this);
    city.setText("고양 (기본 서울)");
    city.setChecked(prefs.getBoolean("goyang", false));
    box.addView(city);
    AlertDialog d =
        new AlertDialog.Builder(this)
            .setView(scroll)
            .setNeutralButton("업데이트 확인", (dialog, which) -> checkUpdate())
            .setNegativeButton("취소", null)
            .setPositiveButton("저장", null)
            .create();
    d.show();
    d.getButton(-1)
        .setOnClickListener(
            v -> {
              try {
                String s = url.getText().toString().trim().replaceAll("/+$", "");
                URI u = new URI(s);
                if (!s.isEmpty() && (u.getHost() == null
                    || u.getUserInfo() != null
                    || u.getQuery() != null
                    || u.getFragment() != null
                    || !("https".equals(u.getScheme())
                        || ("http".equals(u.getScheme())
                            && u.getHost()
                                .matches(
                                    "(10[.][0-9]+|192[.]168|172[.](1[6-9]|2[0-9]|3[01]))[.][0-9]+[.][0-9]+")))))
                  throw new Exception();
                String key = token.getText().toString().trim();
                if (forget.isChecked()) key = "";
                else if (key.isEmpty() && s.equals(base())) key = prefs.getString("device", "");
                if (!key.isEmpty() && (!s.startsWith("https://") || key.length() < 32)) {
                  toast("HTTPS 주소와 32자 이상 접근 키가 필요합니다");
                  return;
                }
                int minutes = Integer.parseInt(interval.getText().toString());
                String[] range = night.getText().toString().split("-", -1);
                int a = Integer.parseInt(range[0]), b = Integer.parseInt(range[1]);
                if (range.length != 2
                    || a < 0
                    || a > 23
                    || b < 0
                    || b > 23
                    || minutes < 5
                    || minutes > 1440) throw new Exception();
                generation++;
                if (!base().equals(s)
                    || !key.equals(prefs.getString("device", ""))
                    || forget.isChecked()) {
                  scene = null;
                  prefs.edit().remove("scene").apply();
                }
                prefs
                    .edit()
                    .putString("base", s)
                    .putString("device", key)
                    .putInt("interval", minutes)
                    .putInt("start", a)
                    .putInt("end", b)
                    .putBoolean("keep", keep.isChecked())
                    .putBoolean("goyang", city.isChecked())
                    .apply();
                if (s.isEmpty()) loadSample();
                panel.setKeepScreenOn(keep());
                d.dismiss();
                fetch.run();
                panel.invalidate();
              } catch (Exception e) {
                toast("주소, 갱신 간격과 절전 시간을 확인하세요");
              }
            });
  }

  void checkUpdate() {
    String server = base();
    if (!server.startsWith("https://")) {
      toast("저장된 HTTPS 주소가 필요합니다");
      return;
    }
    new Thread(
            () -> {
              try {
                JSONObject release = new JSONObject(read(server + "/release.json", ""));
                int version = release.getInt("code");
                if (version
                    <= getPackageManager().getPackageInfo(getPackageName(), 0).versionCode) {
                  runOnUiThread(() -> toast("최신 버전입니다"));
                  return;
                }
                String sha = release.getString("sha256");
                String message = release.getString("version") + "\n" + release.getString("notes");
                runOnUiThread(
                    () -> {
                      if (isFinishing()) return;
                      new AlertDialog.Builder(this)
                          .setTitle("업데이트 설치")
                          .setMessage(message)
                          .setNegativeButton("취소", null)
                          .setPositiveButton("다운로드 및 설치", (d, k) -> install(server, version, sha))
                          .show();
                    });
              } catch (Exception e) {
                runOnUiThread(() -> toast("업데이트 확인 실패"));
              }
            })
        .start();
  }

  void install(String server, int version, String sha) {
    new Thread(
            () -> {
              try {
                File dir = getExternalFilesDir(null);
                if (dir == null) throw new IOException();
                File file = new File(dir, "Carta.apk");
                HttpURLConnection c =
                    (HttpURLConnection) new URL(server + "/Carta.apk").openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(20000);
                c.setInstanceFollowRedirects(false);
                java.security.MessageDigest digest =
                    java.security.MessageDigest.getInstance("SHA-256");
                try {
                  if (c.getResponseCode() != 200) throw new IOException();
                  InputStream in = c.getInputStream();
                  FileOutputStream out = new FileOutputStream(file);
                  try {
                    byte[] buf = new byte[4096];
                    int total = 0, n;
                    while ((n = in.read(buf)) != -1) {
                      if ((total += n) > 2000000) throw new IOException();
                      digest.update(buf, 0, n);
                      out.write(buf, 0, n);
                    }
                  } finally {
                    out.close();
                    in.close();
                  }
                } finally {
                  c.disconnect();
                }
                String hash =
                    String.format(Locale.US, "%064x", new java.math.BigInteger(1, digest.digest()));
                android.content.pm.PackageManager pm = getPackageManager();
                android.content.pm.PackageInfo apk = pm.getPackageArchiveInfo(file.getPath(), 64);
                if (!hash.equals(sha)
                    || apk == null
                    || apk.versionCode != version
                    || !getPackageName().equals(apk.packageName)
                    || apk.signatures == null
                    || !Arrays.equals(
                        apk.signatures, pm.getPackageInfo(getPackageName(), 64).signatures))
                  throw new IOException();
                runOnUiThread(
                    () -> {
                      try {
                        startActivity(
                            new Intent(Intent.ACTION_VIEW)
                                .setDataAndType(
                                    Uri.fromFile(file), "application/vnd.android.package-archive"));
                      } catch (Exception e) {
                        toast("설치 화면을 열 수 없습니다");
                      }
                    });
              } catch (Exception e) {
                runOnUiThread(() -> toast("다운로드 또는 서명 검증 실패"));
              }
            })
        .start();
  }
}
