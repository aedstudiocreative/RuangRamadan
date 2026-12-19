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

// 1. Copy PWA-matched icons & splash screen fallbacks
const ensureDir = (p) => fs.mkdirSync(p, {recursive: true});

const rawDir = path.join(resDir, 'raw');
ensureDir(rawDir);

const iconSrc = path.join(root, 'resources', 'icon.png');
const splashSrc = path.join(root, 'resources', 'splash.png');

if (fs.existsSync(iconSrc)) {
  const mipmaps = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
  for (const m of mipmaps) {
    const dir = path.join(resDir, m);
    ensureDir(dir);
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher.png'));
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_round.png'));
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_foreground.png'));
  }
  const drawableDir = path.join(resDir, 'drawable');
  ensureDir(drawableDir);
  fs.copyFileSync(iconSrc, path.join(drawableDir, 'ic_stat_ramadan.png'));
}

if (fs.existsSync(splashSrc)) {
  const drawableDirs = [
    'drawable',
    'drawable-port-mdpi',
    'drawable-port-hdpi',
    'drawable-port-xhdpi',
    'drawable-port-xxhdpi',
    'drawable-port-xxxhdpi',
  ];
  for (const d of drawableDirs) {
    const dir = path.join(resDir, d);
    ensureDir(dir);
    fs.copyFileSync(splashSrc, path.join(dir, 'splash.png'));
  }
}

// 2. Patch values/colors.xml to match Ruang Ramadan dark emerald theme (#071718)
const valuesDir = path.join(resDir, 'values');
ensureDir(valuesDir);
const colorsXmlPath = path.join(valuesDir, 'colors.xml');
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#071718</color>
    <color name="colorPrimaryDark">#071718</color>
    <color name="colorAccent">#93E5CE</color>
    <color name="ic_launcher_background">#071718</color>
    <color name="splash_background">#071718</color>
</resources>
`;
fs.writeFileSync(colorsXmlPath, colorsXml, 'utf8');

// 3. Patch AndroidManifest.xml with exact alarm, notification, boot, wake lock & location permissions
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
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  ];

  const missingTags = requiredPermissions
    .filter((perm) => !manifest.includes(`android:name="${perm}"`))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);

  if (missingTags.length > 0) {
    manifest = manifest.replace(
      '<application',
      `${missingTags.join('\n')}\n\n    <application`
    );
  }

  // Ensure default notification icon & channel metadata exist inside <application>
  const notifMeta = [
    {
      name: 'com.google.firebase.messaging.default_notification_icon',
      attr: 'android:resource="@drawable/ic_stat_ramadan"',
    },
    {
      name: 'com.google.firebase.messaging.default_notification_color',
      attr: 'android:resource="@color/colorAccent"',
    },
  ];
  for (const meta of notifMeta) {
    if (!manifest.includes(meta.name)) {
      manifest = manifest.replace(
        '</application>',
        `        <meta-data android:name="${meta.name}" ${meta.attr} />\n    </application>`
      );
    }
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('AndroidManifest.xml berhasil dikonfigurasi dengan izin alarm adzan penuh.');
}

// 4. Create keep.xml so Android resource shrinker does not strip adzan.mp3 / adzan_subuh.mp3
fs.writeFileSync(
  path.join(rawDir, 'keep.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@raw/adzan,@raw/adzan_subuh" />
`,
  'utf8'
);

// 5. Patch MainActivity.java to create high-priority Adzan NotificationChannels (full sound!)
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

if (mainActivityPath) {
  let java = fs.readFileSync(mainActivityPath, 'utf8');
  if (!java.includes('createAdzanNotificationChannels')) {
    const packageMatch = java.match(/package\s+([\w.]+);/);
    const pkg = packageMatch ? packageMatch[1] : 'com.aedstudiocreative.ruangramadan';
    const updatedJava = `package ${pkg};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createAdzanNotificationChannels();
    }

    private void createAdzanNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager == null) return;

            AudioAttributes alarmAttrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();

            // Full Adzan channel (Dzuhur, Ashar, Maghrib, Isya, Imsak)
            int adzanRes = getResources().getIdentifier("adzan", "raw", getPackageName());
            NotificationChannel adzanChannel = new NotificationChannel(
                "ruang_ramadan_adzan",
                "Adzan Waktu Sholat",
                NotificationManager.IMPORTANCE_HIGH
            );
            adzanChannel.setDescription("Notifikasi waktu sholat dengan suara adzan penuh");
            adzanChannel.enableVibration(true);
            adzanChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            adzanChannel.setBypassDnd(true);
            if (adzanRes != 0) {
                Uri adzanUri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + getPackageName() + "/" + adzanRes);
                adzanChannel.setSound(adzanUri, alarmAttrs);
            }
            manager.createNotificationChannel(adzanChannel);

            // Subuh Adzan channel (with special Fajr recitation)
            int subuhRes = getResources().getIdentifier("adzan_subuh", "raw", getPackageName());
            NotificationChannel subuhChannel = new NotificationChannel(
                "ruang_ramadan_adzan_subuh",
                "Adzan Subuh",
                NotificationManager.IMPORTANCE_HIGH
            );
            subuhChannel.setDescription("Notifikasi waktu Subuh dengan suara adzan Subuh penuh");
            subuhChannel.enableVibration(true);
            subuhChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            subuhChannel.setBypassDnd(true);
            if (subuhRes != 0) {
                Uri subuhUri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + getPackageName() + "/" + subuhRes);
                subuhChannel.setSound(subuhUri, alarmAttrs);
            } else if (adzanRes != 0) {
                Uri adzanUri = Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + getPackageName() + "/" + adzanRes);
                subuhChannel.setSound(adzanUri, alarmAttrs);
            }
            manager.createNotificationChannel(subuhChannel);
        }
    }
}
`;
    fs.writeFileSync(mainActivityPath, updatedJava, 'utf8');
    console.log('MainActivity.java berhasil ditambahkan NotificationChannel adzan penuh.');
  }
}

console.log('Konfigurasi Android Ruang Ramadan selesai.');
