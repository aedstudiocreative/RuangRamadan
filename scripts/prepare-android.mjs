import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const android = join(root, 'android');
const javaDir = join(android, 'app/src/main/java/com/aedkacrut/ruangramadan');
const manifestPath = join(android, 'app/src/main/AndroidManifest.xml');
await mkdir(javaDir, { recursive: true });

await writeFile(join(javaDir, 'MainActivity.java'), `package com.aedkacrut.ruangramadan;

import android.app.AlertDialog;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private RamadanAlarmManager alarmManager;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        alarmManager = new RamadanAlarmManager(this);
        getBridge().getWebView().addJavascriptInterface(new NativeRamadanBridge(this, alarmManager), "NativeRamadan");
    }

    @Override
    public void onBackPressed() {
        new AlertDialog.Builder(this)
            .setTitle("Keluar dari Ruang Ramadan?")
            .setMessage("Notifikasi yang sudah dijadwalkan tetap tersimpan dan akan berjalan di latar belakang.")
            .setNegativeButton("Batal", null)
            .setPositiveButton("Keluar", (dialog, which) -> finishAndRemoveTask())
            .show();
    }
}
`);

await writeFile(join(javaDir, 'NativeRamadanBridge.java'), `package com.aedkacrut.ruangramadan;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.webkit.JavascriptInterface;
import androidx.core.app.ActivityCompat;
import org.json.JSONException;

public class NativeRamadanBridge {
    private static final int NOTIFICATION_REQUEST = 4107;
    private final Activity activity;
    private final RamadanAlarmManager alarms;

    public NativeRamadanBridge(Activity activity, RamadanAlarmManager alarms) {
        this.activity = activity;
        this.alarms = alarms;
    }

    @JavascriptInterface
    public boolean isAvailable() { return true; }

    @JavascriptInterface
    public boolean isEnabled() { return alarms.isEnabled(); }

    @JavascriptInterface
    public void setEnabled(boolean enabled) {
        if (enabled) {
            alarms.setEnabled(true);
            requestNotificationPermission();
            alarms.rescheduleStored();
        } else {
            alarms.setEnabled(false);
            alarms.cancelAll();
        }
    }

    @JavascriptInterface
    public void schedule(String json) {
        try {
            alarms.saveAndSchedule(json);
        } catch (JSONException ignored) {
            // Invalid data is rejected without affecting existing alarms.
        }
    }

    @JavascriptInterface
    public void cancel() {
        alarms.setEnabled(false);
        alarms.cancelAll();
    }

    @JavascriptInterface
    public void requestNotificationPermission() {
        if (android.os.Build.VERSION.SDK_INT >= 33 &&
            ActivityCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(activity, new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_REQUEST);
        }
    }
}
`);

await writeFile(join(javaDir, 'RamadanAlarmManager.java'), `package com.aedkacrut.ruangramadan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

public class RamadanAlarmManager {
    private static final String PREFS = "ruang_ramadan_alarms";
    private static final String DATA = "schedule_json";
    private static final String ENABLED = "enabled";
    private static final String CODES = "request_codes";
    private final Context context;
    private final AlarmManager alarmManager;
    private final SharedPreferences prefs;

    public RamadanAlarmManager(Context context) {
        this.context = context.getApplicationContext();
        this.alarmManager = (AlarmManager) this.context.getSystemService(Context.ALARM_SERVICE);
        this.prefs = this.context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public boolean isEnabled() { return prefs.getBoolean(ENABLED, false); }
    public void setEnabled(boolean enabled) { prefs.edit().putBoolean(ENABLED, enabled).apply(); }

    public synchronized void saveAndSchedule(String json) throws JSONException {
        prefs.edit().putString(DATA, json).apply();
        if (isEnabled()) rescheduleStored();
    }

    public synchronized void rescheduleStored() {
        cancelAll();
        if (!isEnabled()) return;
        String raw = prefs.getString(DATA, null);
        if (raw == null) return;
        try {
            JSONObject root = new JSONObject(raw);
            JSONArray items = root.optJSONArray("alarms");
            if (items == null) return;
            List<Integer> codes = new ArrayList<>();
            long now = System.currentTimeMillis();
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;
                String date = item.optString("date", "");
                String time = item.optString("time", "");
                String label = item.optString("label", "Waktu salat");
                int offset = item.optInt("offsetMinutes", 420);
                long trigger = OffsetDateTime.parse(date + "T" + time + ":00" + offsetText(offset)).toInstant().toEpochMilli();
                if (trigger <= now + 15000) continue;
                int code = Math.abs((date + time + label).hashCode());
                Intent intent = new Intent(context, RamadanAlarmReceiver.class)
                    .putExtra("title", "Waktu " + label)
                    .putExtra("message", "Saatnya memperhatikan waktu " + label.toLowerCase() + ".");
                PendingIntent pi = PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                if (Build.VERSION.SDK_INT >= 31 && !alarmManager.canScheduleExactAlarms()) {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi);
                } else if (Build.VERSION.SDK_INT >= 23) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi);
                } else {
                    alarmManager.setExact(AlarmManager.RTC_WAKEUP, trigger, pi);
                }
                codes.add(code);
            }
            JSONArray saved = new JSONArray();
            for (Integer code : codes) saved.put(code);
            prefs.edit().putString(CODES, saved.toString()).apply();
        } catch (Exception ignored) {
            // Keep the app usable if a remote schedule is malformed.
        }
    }

    private String offsetText(int minutes) {
        int sign = minutes < 0 ? -1 : 1;
        int absolute = Math.abs(minutes);
        return String.format("%s%02d:%02d", sign < 0 ? "-" : "+", absolute / 60, absolute % 60);
    }

    public synchronized void cancelAll() {
        try {
            JSONArray codes = new JSONArray(prefs.getString(CODES, "[]"));
            for (int i = 0; i < codes.length(); i++) {
                int code = codes.optInt(i, -1);
                if (code < 0) continue;
                Intent intent = new Intent(context, RamadanAlarmReceiver.class);
                PendingIntent pi = PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                if (pi != null) { alarmManager.cancel(pi); pi.cancel(); }
            }
        } catch (JSONException ignored) {}
        prefs.edit().remove(CODES).apply();
    }
}
`);

await writeFile(join(javaDir, 'RamadanAlarmReceiver.java'), `package com.aedkacrut.ruangramadan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RamadanAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Intent service = new Intent(context, RamadanAlarmService.class)
            .putExtra("title", intent.getStringExtra("title"))
            .putExtra("message", intent.getStringExtra("message"));
        if (android.os.Build.VERSION.SDK_INT >= 26) context.startForegroundService(service);
        else context.startService(service);
    }
}
`);

await writeFile(join(javaDir, 'RamadanAlarmService.java'), `package com.aedkacrut.ruangramadan;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;

public class RamadanAlarmService extends Service {
    private static final String CHANNEL = "ramadan_prayer_times";
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String title = intent.getStringExtra("title");
        String message = intent.getStringExtra("message");
        createChannel();
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title == null ? "Ruang Ramadan" : title)
            .setContentText(message == null ? "Pengingat waktu salat." : message)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(open);
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        startForeground(9001, notification.build());
        manager.notify((int) System.currentTimeMillis(), notification.build());
        stopForeground(true);
        stopSelf(startId);
        return START_NOT_STICKY;
    }
    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Waktu salat", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Notifikasi waktu salat dari Ruang Ramadan");
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(channel);
        }
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}
`);

await writeFile(join(javaDir, 'RamadanBootReceiver.java'), `package com.aedkacrut.ruangramadan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RamadanBootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            new RamadanAlarmManager(context).rescheduleStored();
        }
    }
}
`);

let manifest = await readFile(manifestPath, 'utf8');
manifest = manifest.replace('<manifest ', '<manifest xmlns:android="http://schemas.android.com/apk/res/android" ' .replace('xmlns:android="http://schemas.android.com/apk/res/android" ', ''));
if (!manifest.includes('android.permission.POST_NOTIFICATIONS')) {
  manifest = manifest.replace('<application', '  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n  <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />\n  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n  <uses-permission android:name="android.permission.WAKE_LOCK" />\n\n    <application');
}
if (!manifest.includes('RamadanAlarmReceiver')) {
  manifest = manifest.replace('</application>', `        <receiver android:name=".RamadanAlarmReceiver" android:exported="false" />
        <receiver android:name=".RamadanBootReceiver" android:enabled="true" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
        <service android:name=".RamadanAlarmService" android:exported="false" />
    </application>`);
}
await writeFile(manifestPath, manifest);
console.log('Prepared native Android alarm service and back-confirmation integration.');
