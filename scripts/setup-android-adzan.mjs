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
  const drawableDirs = [
    'drawable',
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

// Update Capacitor's existing ic_launcher_background.xml instead of duplicating it in colors.xml!
const icBgPath = path.join(valuesDir, 'ic_launcher_background.xml');
fs.writeFileSync(
  icBgPath,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#071718</color>
</resources>
`,
  'utf8'
);

// Write colors.xml without redefining ic_launcher_background (prevents AAPT2 duplicate resource crash)
const colorsXmlPath = path.join(valuesDir, 'colors.xml');
fs.writeFileSync(
  colorsXmlPath,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#071718</color>
    <color name="colorPrimaryDark">#071718</color>
    <color name="colorAccent">#93E5CE</color>
    <color name="splash_background">#071718</color>
</resources>
`,
  'utf8'
);

// Ensure adaptive icon XML uses @color/ic_launcher_background and @mipmap/ic_launcher_foreground cleanly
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

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('AndroidManifest.xml berhasil dikonfigurasi dengan izin alarm adzan penuh.');
}

// 4. Create keep.xml so Android resource shrinker does not strip adzan audio or icons
fs.writeFileSync(
  path.join(rawDir, 'keep.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@raw/adzan,@raw/adzan_subuh,@drawable/ic_stat_ramadan,@drawable/splash" />
`,
  'utf8'
);

// 5. Patch MainActivity.java to create high-priority Adzan NotificationChannels (full sound)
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
  const java = fs.readFileSync(mainActivityPath, 'utf8');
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

// 6. Patch Capacitor 9 LocalNotificationManager.kt so ruang_ramadan_adzan channels
// fire immediately as PRIORITY_MAX alarms and loop (FLAG_INSISTENT) until user clicks Hentikan.
const capNotifManagerPath = path.join(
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
  'localnotifications',
  'LocalNotificationManager.kt'
);

if (fs.existsSync(capNotifManagerPath)) {
  let kt = fs.readFileSync(capNotifManagerPath, 'utf8');
  if (!kt.includes('FLAG_INSISTENT')) {
    const priorityAnchor = '.setGroupSummary(localNotification.groupSummary)';
    const buildAnchor = 'val buildNotification = mBuilder.build()';

    if (kt.includes(priorityAnchor)) {
      kt = kt.replace(
        priorityAnchor,
        `${priorityAnchor}

        if (channelId.startsWith("ruang_ramadan_adzan")) {
            mBuilder.setPriority(NotificationCompat.PRIORITY_MAX)
            mBuilder.setCategory(NotificationCompat.CATEGORY_ALARM)
            mBuilder.setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        }`
      );
    }

    if (kt.includes(buildAnchor)) {
      kt = kt.replace(
        buildAnchor,
        `${buildAnchor}
        if (channelId.startsWith("ruang_ramadan_adzan")) {
            buildNotification.flags = buildNotification.flags or Notification.FLAG_INSISTENT
        }`
      );
    }

    fs.writeFileSync(capNotifManagerPath, kt, 'utf8');
    console.log('LocalNotificationManager.kt dipatch: adzan instant PRIORITY_MAX + FLAG_INSISTENT (loop sampai Hentikan).');
  }
}

// 7. Sanity-check: ensure no duplicate <color name="..."> across res/values/*.xml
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

console.log('Konfigurasi Android Ruang Ramadan selesai (0 duplikat resource).');
