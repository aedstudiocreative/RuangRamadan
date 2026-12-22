import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const appMain = path.join(androidDir, 'app', 'src', 'main');
const resDir = path.join(appMain, 'res');

if (!fs.existsSync(androidDir)) {
  console.error('Folder android/ belum ditemukan. Jalankan "npx cap add android" terlebih dahulu.');
  process.exit(1);
}

const ensureDir = (p) => fs.mkdirSync(p, {recursive: true});

// 1. Copy PWA-matched icons & splash screen into Android resources
const rawDir = path.join(resDir, 'raw');
ensureDir(rawDir);

const iconSrc = path.join(root, 'resources', 'icon.png');
const iconFgSrc = path.join(root, 'resources', 'icon-foreground.png');
const splashSrc = path.join(root, 'resources', 'splash.png');

if (fs.existsSync(iconSrc)) {
  const mipmaps = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
  for (const m of mipmaps) {
    const dir = path.join(resDir, m);
    ensureDir(dir);
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher.png'));
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_round.png'));
    fs.copyFileSync(fs.existsSync(iconFgSrc) ? iconFgSrc : iconSrc, path.join(dir, 'ic_launcher_foreground.png'));
  }
  const drawableDir = path.join(resDir, 'drawable');
  ensureDir(drawableDir);
  fs.copyFileSync(iconSrc, path.join(drawableDir, 'ic_stat_ramadan.png'));
}

if (fs.existsSync(splashSrc)) {
  // Remove any stale/conflicting splash.* files from all drawable* directories (especially *-night-*)
  for (const entry of fs.readdirSync(resDir, {withFileTypes: true})) {
    if (entry.isDirectory() && entry.name.startsWith('drawable')) {
      const fullDir = path.join(resDir, entry.name);
      for (const file of fs.readdirSync(fullDir)) {
        if (/^splash\.(png|jpg|jpeg|webp|xml)$/i.test(file)) {
          fs.rmSync(path.join(fullDir, file), {force: true});
        }
      }
    }
  }

  const drawableDirs = [
    'drawable',
    'drawable-nodpi',
    'drawable-port-mdpi',
    'drawable-port-hdpi',
    'drawable-port-xhdpi',
    'drawable-port-xxhdpi',
    'drawable-port-xxxhdpi',
    'drawable-land-mdpi',
    'drawable-land-hdpi',
    'drawable-land-xhdpi',
    'drawable-land-xxhdpi',
    'drawable-land-xxxhdpi',
  ];
  for (const d of drawableDirs) {
    const dir = path.join(resDir, d);
    ensureDir(dir);
    fs.copyFileSync(splashSrc, path.join(dir, 'splash.png'));
  }
}

// 2. Patch values/colors.xml & values/ic_launcher_background.xml WITHOUT duplicate resource names
const valuesDir = path.join(resDir, 'values');
ensureDir(valuesDir);

fs.writeFileSync(
  path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#071718</color>
</resources>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(valuesDir, 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#F2FAF6</color>
    <color name="colorPrimaryDark">#F2FAF6</color>
    <color name="colorAccent">#034D3C</color>
    <color name="splash_background">#071718</color>
</resources>
`,
  'utf8'
);

// Ensure AppTheme.NoActionBar uses transparent edge-to-edge system bars without grey contrast scrim
const stylesPath = path.join(valuesDir, 'styles.xml');
const barStyleItemsBase = `
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowBackground">#F2FAF6</item>`;
if (fs.existsSync(stylesPath)) {
  let stylesXml = fs.readFileSync(stylesPath, 'utf8');
  if (!stylesXml.includes('android:windowLightStatusBar')) {
    const noActionBarRegex = /(<style\s+name="AppTheme\.NoActionBar"[^>]*>)([\s\S]*?)(<\/style>)/;
    if (noActionBarRegex.test(stylesXml)) {
      stylesXml = stylesXml.replace(noActionBarRegex, (_m, open, body, close) => {
        const cleanedBody = body
          .replace(/<item\s+name="android:(statusBarColor|navigationBarColor|windowLightStatusBar|windowBackground)"[^>]*>[\s\S]*?<\/item>/g, '')
          .trimEnd();
        return `${open}${cleanedBody}${barStyleItemsBase}\n    ${close}`;
      });
      fs.writeFileSync(stylesPath, stylesXml, 'utf8');
      console.log('values/styles.xml dikonfigurasi dengan status bar transparan & ikon gelap.');
    }
  }
}

const valuesV29Dir = path.join(resDir, 'values-v29');
ensureDir(valuesV29Dir);
fs.writeFileSync(
  path.join(valuesV29Dir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowBackground">#071718</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
    </style>
</resources>
`,
  'utf8'
);

// Create crisp transparent-background vector logo for Android 12+ system splash
// (eliminates ugly square box on Samsung One UI / Android 12-16)
const drawableDir = path.join(resDir, 'drawable');
ensureDir(drawableDir);
fs.writeFileSync(
  path.join(drawableDir, 'ic_splash_logo.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="288dp"
    android:height="288dp"
    android:viewportWidth="288"
    android:viewportHeight="288">
    <!-- Glowing crescent moon (gold) -->
    <path
        android:fillColor="#E9D396"
        android:pathData="M158,92 C126,92 100,118 100,150 C100,182 126,208 158,208 C173,208 186,202 196,193 C190,196 183,197 175,197 C146,197 123,174 123,145 C123,121 139,101 162,95 C161,93 159,92 158,92 Z" />
    <!-- 8-point star -->
    <path
        android:fillColor="#FBF2D4"
        android:pathData="M180,108 L184,116 L193,116 L188,123 L192,131 L183,130 L179,138 L175,130 L166,131 L170,123 L165,116 L174,116 Z" />
    <!-- Subtle gold horizon bar -->
    <path
        android:fillColor="#CBB275"
        android:pathData="M104,216 L184,216 C186,216 188,217.5 188,219.5 C188,221.5 186,223 184,223 L104,223 C102,223 100,221.5 100,219.5 C100,217.5 102,216 104,216 Z" />
</vector>
`,
  'utf8'
);

// Android 12+ (API 31-36) full-screen emerald splash theme matching splash.png (#071718)
const v31StylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowBackground">#071718</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowSplashScreenBackground">#071718</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/ic_splash_logo</item>
        <item name="android:windowSplashScreenIconBackgroundColor">#071718</item>
        <item name="android:windowSplashScreenAnimationDuration">200</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
        <item name="android:windowBackground">#071718</item>
    </style>
</resources>
`;
for (const dirName of ['values-v31', 'values-night-v31']) {
  const dir = path.join(resDir, dirName);
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, 'styles.xml'), v31StylesXml, 'utf8');
}

// Ensure values-night & values-night-v29 also use the emerald full-screen splash (never dark grey #141414)
const valuesNightDir = path.join(resDir, 'values-night');
ensureDir(valuesNightDir);
fs.writeFileSync(
  path.join(valuesNightDir, 'styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowBackground">#071718</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">@drawable/splash</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
    </style>
</resources>
`,
  'utf8'
);

const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
ensureDir(anydpiDir);
const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

// 3. Create keep.xml so Android resource shrinker never strips adzan audio or icons
fs.writeFileSync(
  path.join(rawDir, 'keep.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@raw/adzan,@raw/adzan_subuh,@drawable/ic_stat_ramadan,@drawable/splash,@drawable/ic_splash_logo" />
`,
  'utf8'
);

// 4. Find MainActivity.java & resolve package name dynamically
function findMainActivity(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const javaDir = path.join(appMain, 'java');
const mainActivityPath = fs.existsSync(javaDir) ? findMainActivity(javaDir) : null;
let pkg = 'com.aedstudiocreative.ruangramadan';
let pkgDir = path.join(javaDir, ...pkg.split('.'));

if (mainActivityPath) {
  const existingJava = fs.readFileSync(mainActivityPath, 'utf8');
  const packageMatch = existingJava.match(/package\s+([\w.]+);/);
  if (packageMatch) {
    pkg = packageMatch[1];
  }
  pkgDir = path.dirname(mainActivityPath);
}
ensureDir(pkgDir);

// 5. Write AdzanStopReceiver.java (triggered by "Hentikan" button OR swipe left/right deleteIntent)
fs.writeFileSync(
  path.join(pkgDir, 'AdzanStopReceiver.java'),
  `package ${pkg};

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AdzanStopReceiver extends BroadcastReceiver {
    public static final String ACTION_STOP_ADZAN = "${pkg}.ACTION_STOP_ADZAN";

    @Override
    public void onReceive(Context context, Intent intent) {
        Intent stopIntent = new Intent(context, AdzanPlaybackService.class);
        try {
            context.stopService(stopIntent);
        } catch (Exception ignored) {}
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            int notifId = intent != null ? intent.getIntExtra("notifId", -1) : -1;
            if (notifId > 0) {
                nm.cancel(notifId);
            }
            nm.cancel(AdzanPlaybackService.DEFAULT_NOTIF_ID);
        }
    }
}
`,
  'utf8'
);

// 6. Write AdzanPlaybackService.java:
//    - Uses dedicated MediaPlayer (USAGE_ALARM, setLooping(true)) instead of SystemUI RingtonePlayer.
//    - Does NOT stop on volume button press (volume button adjusts alarm volume smoothly).
//    - Does NOT stop when pulling down/touching the notification bar.
//    - Starts foreground notification text AND MediaPlayer audio together instantaneously.
//    - ongoing=false + setDeleteIntent + "Hentikan" action button => stops ONLY when
//      user clicks "Hentikan" OR swipes the notification left or right.
fs.writeFileSync(
  path.join(pkgDir, 'AdzanPlaybackService.java'),
  `package ${pkg};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

public class AdzanPlaybackService extends Service {
    public static final String ACTION_START = "${pkg}.ACTION_START_ADZAN";
    public static final String ACTION_STOP = "${pkg}.ACTION_STOP_ADZAN";
    public static final String CHANNEL_ADZAN = "ruang_ramadan_adzan_v2";
    public static final String CHANNEL_SUBUH = "ruang_ramadan_adzan_subuh_v2";
    public static final int DEFAULT_NOTIF_ID = 77001;

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private int currentNotifId = DEFAULT_NOTIF_ID;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            stopAdzanAndSelf();
            return START_NOT_STICKY;
        }

        int notifId = intent != null ? intent.getIntExtra("notifId", DEFAULT_NOTIF_ID) : DEFAULT_NOTIF_ID;
        if (notifId <= 0) notifId = DEFAULT_NOTIF_ID;
        currentNotifId = notifId;

        String title = intent != null ? intent.getStringExtra("title") : null;
        if (title == null || title.trim().isEmpty()) {
            title = "Waktu Sholat Telah Tiba";
        }
        String body = intent != null ? intent.getStringExtra("body") : null;
        if (body == null || body.trim().isEmpty()) {
            body = "Ketuk Hentikan atau geser notifikasi untuk mematikan suara adzan.";
        }
        boolean isSubuh = intent != null && intent.getBooleanExtra("isSubuh", false);

        ensureSilentChannels();
        Notification notification = buildNotification(notifId, title, body, isSubuh);

        // Post notification & start MediaPlayer back-to-back inside the same frame (zero gap)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(notifId, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(notifId, notification);
        }

        startLoopingAdzan(isSubuh);
        return START_NOT_STICKY;
    }

    private void ensureSilentChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm == null) return;

            // Silent high-priority channels so SystemUI ringtone never interrupts MediaPlayer
            if (nm.getNotificationChannel(CHANNEL_ADZAN) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ADZAN,
                    "Adzan Waktu Sholat",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Notifikasi waktu sholat (suara diputar penuh hingga dihentikan)");
                ch.setSound(null, null);
                ch.enableVibration(true);
                ch.setBypassDnd(true);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }

            if (nm.getNotificationChannel(CHANNEL_SUBUH) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_SUBUH,
                    "Adzan Subuh",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Notifikasi waktu Subuh (suara diputar penuh hingga dihentikan)");
                ch.setSound(null, null);
                ch.enableVibration(true);
                ch.setBypassDnd(true);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private Notification buildNotification(int notifId, String title, String body, boolean isSubuh) {
        int smallIcon = getResources().getIdentifier("ic_stat_ramadan", "drawable", getPackageName());
        if (smallIcon == 0) {
            smallIcon = android.R.drawable.ic_lock_idle_alarm;
        }

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        Intent openApp = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (openApp != null) {
            openApp.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        }
        PendingIntent contentIntent = openApp != null
            ? PendingIntent.getActivity(this, notifId, openApp, piFlags)
            : null;

        Intent stopBroadcast = new Intent(this, AdzanStopReceiver.class);
        stopBroadcast.setAction(AdzanStopReceiver.ACTION_STOP_ADZAN);
        stopBroadcast.putExtra("notifId", notifId);

        PendingIntent stopActionIntent = PendingIntent.getBroadcast(this, notifId + 1, stopBroadcast, piFlags);
        PendingIntent swipeDeleteIntent = PendingIntent.getBroadcast(this, notifId + 2, stopBroadcast, piFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(
            this,
            isSubuh ? CHANNEL_SUBUH : CHANNEL_ADZAN
        )
            .setSmallIcon(smallIcon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(false)
            .setAutoCancel(false)
            .setSilent(false)
            .setSound(null)
            .setDeleteIntent(swipeDeleteIntent)
            .addAction(0, "Hentikan", stopActionIntent);

        if (contentIntent != null) {
            builder.setContentIntent(contentIntent);
        }

        return builder.build();
    }

    private void startLoopingAdzan(boolean isSubuh) {
        releasePlayer();
        acquireWakeLock();

        int resId = getResources().getIdentifier(isSubuh ? "adzan_subuh" : "adzan", "raw", getPackageName());
        if (resId == 0) {
            resId = getResources().getIdentifier("adzan", "raw", getPackageName());
        }
        if (resId == 0) {
            return;
        }

        try {
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build();

            AssetFileDescriptor afd = getResources().openRawResourceFd(resId);
            if (afd == null) {
                return;
            }
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(attrs);
            mediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            mediaPlayer.setLooping(true);
            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                stopAdzanAndSelf();
                return true;
            });
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception ignored) {
            stopAdzanAndSelf();
        }
    }

    private void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "${pkg}:AdzanWakeLock");
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(20 * 60 * 1000L);
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
    }

    private void stopAdzanAndSelf() {
        releasePlayer();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {}
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.cancel(currentNotifId);
            nm.cancel(DEFAULT_NOTIF_ID);
        }
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // Keep Adzan ringing even if the user closes the app from Recents;
        // only "Hentikan" button or swiping the notification stops it.
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }
}
`,
  'utf8'
);

// 7. Write MainActivity.java with:
//    - Non-blocking full-screen splash overlay (@drawable/splash, CENTER_CROP, guaranteed dismiss <= 1.5s)
//    - Edge-to-edge transparent themed status/navigation bars (no grey scrim on Android 10-16)
//    - Safe WindowInsets listener attached to android.R.id.content (NEVER DecorView!)
//    - Silent high-priority Adzan channels (v2) & AdzanJsBridge (stopAdzan, setSystemBarsTheme, hideSplash)
if (mainActivityPath) {
  const updatedJava = `package ${pkg};

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String PREFS_NAME = "ruang_ramadan_prefs";
    private static final String KEY_IS_DARK = "is_dark";
    private int lastTopDp = 0;
    private int lastBottomDp = 0;
    private ImageView splashOverlay;
    private boolean splashDismissed = false;
    private final Handler splashHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Set runtime theme before super.onCreate so post-splash background matches immediately
        super.onCreate(savedInstanceState);
        try {
            createAdzanNotificationChannels();
        } catch (Exception ignored) {}

        try {
            // Keep bars transparent edge-to-edge; light icons during dark emerald splash
            applySystemBars(true);
            attachFullscreenSplashOverlay();
            setupWindowInsetsBridge();
        } catch (Exception ignored) {}

        try {
            if (bridge != null && bridge.getWebView() != null) {
                WebView webView = bridge.getWebView();
                webView.addJavascriptInterface(new AdzanJsBridge(), "RuangRamadanAdzan");
                webView.postDelayed(() -> pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp), 350);
                webView.postDelayed(() -> pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp), 1200);
            }
        } catch (Exception ignored) {}

        // Hard failsafe: ALWAYS dismiss splash within 1.5s so app can never hang on launch
        splashHandler.postDelayed(this::dismissSplashOverlay, 1500);
    }

    private void attachFullscreenSplashOverlay() {
        ViewGroup content = findViewById(android.R.id.content);
        if (content == null) return;
        int splashRes = getResources().getIdentifier("splash", "drawable", getPackageName());
        if (splashRes == 0) return;

        splashOverlay = new ImageView(this);
        splashOverlay.setBackgroundColor(Color.parseColor("#071718"));
        splashOverlay.setImageResource(splashRes);
        splashOverlay.setScaleType(ImageView.ScaleType.CENTER_CROP);
        splashOverlay.setClickable(false);
        splashOverlay.setFocusable(false);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        );
        content.addView(splashOverlay, lp);
    }

    private void dismissSplashOverlay() {
        if (splashDismissed) return;
        splashDismissed = true;
        splashHandler.removeCallbacksAndMessages(null);

        try {
            applySystemBars(getSavedDarkMode());
            pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp);
        } catch (Exception ignored) {}

        final ImageView overlay = splashOverlay;
        splashOverlay = null;
        if (overlay == null) return;

        try {
            overlay.animate()
                .alpha(0f)
                .setDuration(280)
                .setListener(new AnimatorListenerAdapter() {
                    @Override
                    public void onAnimationEnd(Animator animation) {
                        removeOverlayView(overlay);
                    }

                    @Override
                    public void onAnimationCancel(Animator animation) {
                        removeOverlayView(overlay);
                    }
                })
                .start();
        } catch (Exception ignored) {
            removeOverlayView(overlay);
        }
    }

    private void removeOverlayView(ImageView overlay) {
        try {
            ViewGroup parent = (ViewGroup) overlay.getParent();
            if (parent != null) {
                parent.removeView(overlay);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        if (splashDismissed) {
            try {
                applySystemBars(getSavedDarkMode());
                pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp);
            } catch (Exception ignored) {}
        }
    }

    @Override
    public void onDestroy() {
        splashHandler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private boolean getSavedDarkMode() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        return prefs.getBoolean(KEY_IS_DARK, false);
    }

    private void applySystemBars(boolean isDark) {
        Window window = getWindow();
        if (window == null) return;

        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.clearFlags(
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS |
            WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
        );
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        int bgColor = isDark ? Color.parseColor("#071718") : Color.parseColor("#F2FAF6");
        window.getDecorView().setBackgroundColor(bgColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!isDark);
            controller.setAppearanceLightNavigationBars(!isDark);
        }
    }

    private void setupWindowInsetsBridge() {
        // Attach to android.R.id.content (NEVER DecorView!) so AndroidX SplashScreen is never disrupted
        View content = findViewById(android.R.id.content);
        if (content == null) return;
        float density = getResources().getDisplayMetrics().density;
        if (density <= 0f) density = 1f;
        final float scale = density;

        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            Insets bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            int topDp = Math.round(bars.top / scale);
            int bottomDp = Math.round(bars.bottom / scale);
            lastTopDp = topDp;
            lastBottomDp = bottomDp;
            pushSafeAreaInsetsToWeb(topDp, bottomDp);
            return insets;
        });
    }

    private void pushSafeAreaInsetsToWeb(int topDp, int bottomDp) {
        if (bridge == null || bridge.getWebView() == null) return;
        final WebView webView = bridge.getWebView();
        final String js =
            "document.documentElement.style.setProperty('--native-inset-top','" + topDp + "px');" +
            "document.documentElement.style.setProperty('--native-inset-bottom','" + bottomDp + "px');";
        webView.post(() -> {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Exception ignored) {}
        });
    }

    private class AdzanJsBridge {
        @JavascriptInterface
        public void stopAdzan() {
            AdzanStopReceiver receiver = new AdzanStopReceiver();
            android.content.Intent i = new android.content.Intent(AdzanStopReceiver.ACTION_STOP_ADZAN);
            receiver.onReceive(MainActivity.this, i);
        }

        @JavascriptInterface
        public void setSystemBarsTheme(boolean isDark) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            prefs.edit().putBoolean(KEY_IS_DARK, isDark).apply();
            if (splashDismissed) {
                runOnUiThread(() -> {
                    applySystemBars(isDark);
                    pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp);
                });
            }
        }

        @JavascriptInterface
        public void hideSplash() {
            runOnUiThread(MainActivity.this::dismissSplashOverlay);
        }
    }

    private void createAdzanNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager == null) return;

            NotificationChannel adzanChannel = new NotificationChannel(
                AdzanPlaybackService.CHANNEL_ADZAN,
                "Adzan Waktu Sholat",
                NotificationManager.IMPORTANCE_HIGH
            );
            adzanChannel.setDescription("Notifikasi waktu sholat dengan suara adzan penuh (MediaPlayer)");
            adzanChannel.setSound(null, null);
            adzanChannel.enableVibration(true);
            adzanChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            adzanChannel.setBypassDnd(true);
            manager.createNotificationChannel(adzanChannel);

            NotificationChannel subuhChannel = new NotificationChannel(
                AdzanPlaybackService.CHANNEL_SUBUH,
                "Adzan Subuh",
                NotificationManager.IMPORTANCE_HIGH
            );
            subuhChannel.setDescription("Notifikasi waktu Subuh dengan suara adzan Subuh penuh (MediaPlayer)");
            subuhChannel.setSound(null, null);
            subuhChannel.enableVibration(true);
            subuhChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            subuhChannel.setBypassDnd(true);
            manager.createNotificationChannel(subuhChannel);
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, updatedJava, 'utf8');
  console.log('MainActivity.java dikonfigurasi: fullscreen splash anti-stuck (failsafe 1.5s), edge-to-edge themed bars, content insets, silent channels v2.');
}

// 8. Patch AndroidManifest.xml with permissions, AdzanPlaybackService & AdzanStopReceiver
const manifestPath = path.join(appMain, 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  const requiredPermissions = [
    'android.permission.INTERNET',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  ];

  const missingTags = requiredPermissions
    .filter((perm) => !manifest.includes(`android:name="${perm}"`))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);

  if (missingTags.length > 0) {
    manifest = manifest.replace('<application', `${missingTags.join('\n')}\n\n    <application`);
  }

  if (!manifest.includes('android:name=".AdzanPlaybackService"')) {
    manifest = manifest.replace(
      '</application>',
      `        <service
            android:name=".AdzanPlaybackService"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback" />
        <receiver
            android:name=".AdzanStopReceiver"
            android:exported="false">
            <intent-filter>
                <action android:name="${pkg}.ACTION_STOP_ADZAN" />
            </intent-filter>
        </receiver>
    </application>`
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('AndroidManifest.xml dikonfigurasi dengan AdzanPlaybackService (mediaPlayback) & AdzanStopReceiver.');
}

// 9. Patch Capacitor 9 Kotlin plugin files to delegate ruang_ramadan_adzan* directly
//    to AdzanPlaybackService (cross-module via explicit setClassName — zero Gradle dependency cycle!)
const capPluginDir = path.join(
  root,
  'node_modules',
  '@capacitor',
  'local-notifications',
  'android',
  'src',
  'main',
  'kotlin',
  'com',
  'capacitorjs',
  'plugins',
  'localnotifications'
);

const timedPubPath = path.join(capPluginDir, 'TimedNotificationPublisher.kt');
if (fs.existsSync(timedPubPath)) {
  let kt = fs.readFileSync(timedPubPath, 'utf8');
  if (!kt.includes('AdzanPlaybackService')) {
    const anchor = 'notificationManager.notify(id, notification)';
    if (kt.includes(anchor)) {
      kt = kt.replace(
        anchor,
        `val chId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) notification.channelId ?: "" else ""
        if (chId.startsWith("ruang_ramadan_adzan")) {
            val adzanTitle = notificationJson?.getString("title") ?: notification.extras?.getString(Notification.EXTRA_TITLE) ?: "Waktu Sholat Telah Tiba"
            val adzanBody = notificationJson?.getString("body") ?: notification.extras?.getString(Notification.EXTRA_TEXT) ?: "Ketuk Hentikan atau geser notifikasi untuk mematikan suara adzan."
            val isSubuh = chId.contains("subuh")
            val svcIntent = Intent()
            svcIntent.setClassName(context.packageName, "${pkg}.AdzanPlaybackService")
            svcIntent.action = "${pkg}.ACTION_START_ADZAN"
            svcIntent.putExtra("notifId", id)
            svcIntent.putExtra("title", adzanTitle)
            svcIntent.putExtra("body", adzanBody)
            svcIntent.putExtra("isSubuh", isSubuh)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svcIntent)
            } else {
                context.startService(svcIntent)
            }
        } else {
            notificationManager.notify(id, notification)
        }`
      );
      fs.writeFileSync(timedPubPath, kt, 'utf8');
      console.log('TimedNotificationPublisher.kt dipatch: alarm background langsung menjalankan AdzanPlaybackService.');
    }
  }
}

const capNotifManagerPath = path.join(capPluginDir, 'LocalNotificationManager.kt');
if (fs.existsSync(capNotifManagerPath)) {
  let kt = fs.readFileSync(capNotifManagerPath, 'utf8');
  if (!kt.includes('AdzanPlaybackService')) {
    const anchor = 'localNotification.id?.let { notificationManager.notify(it, buildNotification) }';
    if (kt.includes(anchor)) {
      kt = kt.replace(
        anchor,
        `if (channelId.startsWith("ruang_ramadan_adzan")) {
                val svcIntent = Intent()
                svcIntent.setClassName(context.packageName, "${pkg}.AdzanPlaybackService")
                svcIntent.action = "${pkg}.ACTION_START_ADZAN"
                svcIntent.putExtra("notifId", localNotification.id ?: 77001)
                svcIntent.putExtra("title", localNotification.title ?: "Waktu Sholat Telah Tiba")
                svcIntent.putExtra("body", localNotification.body ?: "Ketuk Hentikan atau geser notifikasi untuk mematikan suara adzan.")
                svcIntent.putExtra("isSubuh", channelId.contains("subuh"))
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(svcIntent)
                } else {
                    context.startService(svcIntent)
                }
            } else {
                localNotification.id?.let { notificationManager.notify(it, buildNotification) }
            }`
      );
      fs.writeFileSync(capNotifManagerPath, kt, 'utf8');
      console.log('LocalNotificationManager.kt dipatch: notifikasi langsung menjalankan AdzanPlaybackService.');
    }
  }
}

const dismissPath = path.join(capPluginDir, 'NotificationDismissReceiver.kt');
if (fs.existsSync(dismissPath)) {
  let kt = fs.readFileSync(dismissPath, 'utf8');
  if (!kt.includes('ACTION_STOP_ADZAN')) {
    const anchor = 'val storage = NotificationStorage(context)';
    if (kt.includes(anchor)) {
      kt = kt.replace(
        anchor,
        `val stopIntent = Intent("${pkg}.ACTION_STOP_ADZAN")
        stopIntent.setPackage(context.packageName)
        stopIntent.putExtra("notifId", intExtra)
        context.sendBroadcast(stopIntent)
        val storage = NotificationStorage(context)`
      );
      fs.writeFileSync(dismissPath, kt, 'utf8');
      console.log('NotificationDismissReceiver.kt dipatch: swipe notifikasi otomatis menghentikan Adzan.');
    }
  }
}

// 10. Sanity-check: ensure no duplicate <color name="..."> across res/values/*.xml
const seenColors = new Map();
for (const file of fs.readdirSync(valuesDir).filter((f) => f.endsWith('.xml'))) {
  const xml = fs.readFileSync(path.join(valuesDir, file), 'utf8');
  for (const m of xml.matchAll(/<color\s+name="([^"]+)"/g)) {
    const name = m[1];
    if (seenColors.has(name)) {
      console.error(`ERROR: Duplicate color resource "${name}" in ${seenColors.get(name)} and ${file}`);
      process.exit(1);
    }
    seenColors.set(name, file);
  }
}

console.log('Konfigurasi Android Ruang Ramadan selesai (AdzanPlaybackService + MediaPlayer + Swipe/Hentikan).');
