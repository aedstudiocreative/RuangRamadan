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
    <color name="murotal_notif_text">#021210</color>
    <color name="murotal_notif_sub">#375650</color>
    <color name="murotal_notif_accent">#034D3C</color>
    <color name="murotal_notif_on_accent">#FFFFFF</color>
    <color name="murotal_notif_btn_bg">#E6F4EF</color>
    <color name="murotal_notif_stop_bg">#FDECEF</color>
    <color name="murotal_notif_stop_text">#BE123C</color>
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

const buildV29StylesXml = (isNight) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">${isNight ? 'false' : 'true'}</item>
        <item name="android:windowLightNavigationBar">${isNight ? 'false' : 'true'}</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowBackground">${isNight ? '#071718' : '#F2FAF6'}</item>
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
`;
for (const [dirName, isNight] of [
  ['values-v29', false],
  ['values-night-v29', true],
]) {
  const dir = path.join(resDir, dirName);
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, 'styles.xml'), buildV29StylesXml(isNight), 'utf8');
}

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

// Android 12+ (API 31-36) single full-screen emerald splash theme matching #071718
const buildV31StylesXml = (isNight) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">${isNight ? 'false' : 'true'}</item>
        <item name="android:windowLightNavigationBar">${isNight ? 'false' : 'true'}</item>
        <item name="android:enforceStatusBarContrast">false</item>
        <item name="android:enforceNavigationBarContrast">false</item>
        <item name="android:windowBackground">${isNight ? '#071718' : '#F2FAF6'}</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowSplashScreenBackground">#071718</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/ic_splash_logo</item>
        <item name="android:windowSplashScreenIconBackgroundColor">#071718</item>
        <item name="android:windowSplashScreenAnimationDuration">0</item>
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
for (const [dirName, isNight] of [
  ['values-v31', false],
  ['values-night-v31', true],
]) {
  const dir = path.join(resDir, dirName);
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, 'styles.xml'), buildV31StylesXml(isNight), 'utf8');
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

// Ensure values-night also carries dark-mode colors for Murotal notification mini player
fs.writeFileSync(
  path.join(valuesNightDir, 'colors.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="murotal_notif_text">#FFFFFF</color>
    <color name="murotal_notif_sub">#BFE0D9</color>
    <color name="murotal_notif_accent">#93E5CE</color>
    <color name="murotal_notif_on_accent">#071718</color>
    <color name="murotal_notif_btn_bg">#163536</color>
    <color name="murotal_notif_stop_bg">#3F1D26</color>
    <color name="murotal_notif_stop_text">#FDA4AF</color>
</resources>
`,
  'utf8'
);

// Create crisp vector icons & backgrounds for Murotal/Ruqyah notification mini player
const writeDrawable = (name, xml) => fs.writeFileSync(path.join(drawableDir, name), xml, 'utf8');

writeDrawable(
  'ic_notif_prev.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/murotal_notif_accent" android:pathData="M6,6h2v12H6zM9.5,12l8.5,6V6z"/>
</vector>
`
);

writeDrawable(
  'ic_notif_next.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/murotal_notif_accent" android:pathData="M6,18l8.5,-6L6,6v12zM16,6v12h2V6h-2z"/>
</vector>
`
);

writeDrawable(
  'ic_notif_play.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/murotal_notif_on_accent" android:pathData="M8,5v14l11,-7z"/>
</vector>
`
);

writeDrawable(
  'ic_notif_pause.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/murotal_notif_on_accent" android:pathData="M6,19h4V5H6v14zM14,5v14h4V5h-4z"/>
</vector>
`
);

writeDrawable(
  'ic_notif_stop.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="18dp" android:height="18dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/murotal_notif_stop_text" android:pathData="M6,6h12v12H6z"/>
</vector>
`
);

writeDrawable(
  'bg_notif_ctrl.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/murotal_notif_btn_bg"/>
    <corners android:radius="10dp"/>
</shape>
`
);

writeDrawable(
  'bg_notif_ctrl_primary.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/murotal_notif_accent"/>
    <corners android:radius="10dp"/>
</shape>
`
);

writeDrawable(
  'bg_notif_stop.xml',
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/murotal_notif_stop_bg"/>
    <corners android:radius="10dp"/>
</shape>
`
);

// Create collapsed & expanded RemoteViews layouts for Murotal/Ruqyah mini player
// Expanded view puts Prev | Pause/Play | Next on row 1, and Hentikan directly BELOW it!
const layoutDir = path.join(resDir, 'layout');
ensureDir(layoutDir);

fs.writeFileSync(
  path.join(layoutDir, 'notification_murotal_collapsed.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="horizontal"
    android:gravity="center_vertical"
    android:paddingLeft="4dp"
    android:paddingRight="4dp"
    android:paddingTop="2dp"
    android:paddingBottom="2dp">

    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:orientation="vertical"
        android:paddingRight="8dp">

        <TextView
            android:id="@+id/murotal_title"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:text="Murotal Al-Qur'an"
            android:textColor="@color/murotal_notif_text"
            android:textSize="14sp"
            android:textStyle="bold"
            android:singleLine="true"
            android:ellipsize="end" />

        <TextView
            android:id="@+id/murotal_subtitle"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:text="Syaikh Mishary Rashid Alafasy"
            android:textColor="@color/murotal_notif_sub"
            android:textSize="12sp"
            android:singleLine="true"
            android:ellipsize="end" />
    </LinearLayout>

    <ImageButton
        android:id="@+id/btn_prev"
        android:layout_width="36dp"
        android:layout_height="36dp"
        android:layout_marginRight="4dp"
        android:background="@drawable/bg_notif_ctrl"
        android:src="@drawable/ic_notif_prev"
        android:scaleType="centerInside"
        android:contentDescription="Sebelumnya" />

    <ImageButton
        android:id="@+id/btn_play_pause"
        android:layout_width="38dp"
        android:layout_height="36dp"
        android:layout_marginRight="4dp"
        android:background="@drawable/bg_notif_ctrl_primary"
        android:src="@drawable/ic_notif_pause"
        android:scaleType="centerInside"
        android:contentDescription="Jeda atau Putar" />

    <ImageButton
        android:id="@+id/btn_next"
        android:layout_width="36dp"
        android:layout_height="36dp"
        android:background="@drawable/bg_notif_ctrl"
        android:src="@drawable/ic_notif_next"
        android:scaleType="centerInside"
        android:contentDescription="Berikutnya" />
</LinearLayout>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(layoutDir, 'notification_murotal_expanded.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="vertical"
    android:paddingLeft="4dp"
    android:paddingRight="4dp"
    android:paddingTop="4dp"
    android:paddingBottom="4dp">

    <TextView
        android:id="@+id/murotal_badge"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="Murotal Latar Belakang"
        android:textColor="@color/murotal_notif_accent"
        android:textSize="11sp"
        android:textStyle="bold"
        android:singleLine="true"
        android:ellipsize="end" />

    <TextView
        android:id="@+id/murotal_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="1dp"
        android:text="Murotal Al-Qur'an"
        android:textColor="@color/murotal_notif_text"
        android:textSize="15sp"
        android:textStyle="bold"
        android:singleLine="true"
        android:ellipsize="end" />

    <TextView
        android:id="@+id/murotal_subtitle"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="1dp"
        android:text="Syaikh Mishary Rashid Alafasy"
        android:textColor="@color/murotal_notif_sub"
        android:textSize="12sp"
        android:singleLine="true"
        android:ellipsize="end" />

    <!-- Row 1: Prev, Pause/Play, Next -->
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="10dp"
        android:orientation="horizontal"
        android:gravity="center_vertical">

        <ImageButton
            android:id="@+id/btn_prev"
            android:layout_width="0dp"
            android:layout_height="40dp"
            android:layout_weight="1"
            android:layout_marginRight="6dp"
            android:background="@drawable/bg_notif_ctrl"
            android:src="@drawable/ic_notif_prev"
            android:scaleType="centerInside"
            android:contentDescription="Sebelumnya" />

        <ImageButton
            android:id="@+id/btn_play_pause"
            android:layout_width="0dp"
            android:layout_height="40dp"
            android:layout_weight="1.2"
            android:layout_marginRight="6dp"
            android:background="@drawable/bg_notif_ctrl_primary"
            android:src="@drawable/ic_notif_pause"
            android:scaleType="centerInside"
            android:contentDescription="Jeda atau Putar" />

        <ImageButton
            android:id="@+id/btn_next"
            android:layout_width="0dp"
            android:layout_height="40dp"
            android:layout_weight="1"
            android:background="@drawable/bg_notif_ctrl"
            android:src="@drawable/ic_notif_next"
            android:scaleType="centerInside"
            android:contentDescription="Berikutnya" />
    </LinearLayout>

    <!-- Row 2: Hentikan directly below Prev / Pause / Next -->
    <LinearLayout
        android:id="@+id/btn_stop"
        android:layout_width="match_parent"
        android:layout_height="36dp"
        android:layout_marginTop="6dp"
        android:background="@drawable/bg_notif_stop"
        android:orientation="horizontal"
        android:gravity="center"
        android:clickable="true"
        android:focusable="true">

        <ImageView
            android:layout_width="15dp"
            android:layout_height="15dp"
            android:src="@drawable/ic_notif_stop"
            android:contentDescription="@null" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginLeft="6dp"
            android:text="Hentikan"
            android:textColor="@color/murotal_notif_stop_text"
            android:textSize="12sp"
            android:textStyle="bold" />
    </LinearLayout>
</LinearLayout>
`,
  'utf8'
);

// 2b. Copy compact Indonesian traditional Sahur & Imsak M4A (AAC) files into Android res/raw
const sahurAudioSrcDir = path.join(root, 'public', 'audio');
const bundledAudioBaseNames = [
  'sahur_kentongan',
  'sahur_panci',
  'sahur_toa',
  'sahur_bocil',
  'sahur_sunda',
  'imsak_sirine',
  'imsak_bedug',
  'imsak_lembut',
];
for (const base of bundledAudioBaseNames) {
  const staleMp3 = path.join(rawDir, `${base}.mp3`);
  if (fs.existsSync(staleMp3)) {
    fs.rmSync(staleMp3, {force: true});
  }
  const src = path.join(sahurAudioSrcDir, `${base}.m4a`);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(rawDir, `${base}.m4a`));
  }
}

// 3. Create keep.xml so Android resource shrinker never strips adzan/sahur/imsak audio, icons, or notif layouts
fs.writeFileSync(
  path.join(rawDir, 'keep.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@raw/adzan,@raw/adzan_makkah,@raw/adzan_madinah,@raw/adzan_mishary,@raw/adzan_subuh,@raw/sahur_kentongan,@raw/sahur_panci,@raw/sahur_toa,@raw/sahur_bocil,@raw/sahur_sunda,@raw/imsak_sirine,@raw/imsak_bedug,@raw/imsak_lembut,@drawable/ic_stat_ramadan,@drawable/splash,@drawable/ic_splash_logo,@drawable/ic_notif_prev,@drawable/ic_notif_next,@drawable/ic_notif_play,@drawable/ic_notif_pause,@drawable/ic_notif_stop,@drawable/bg_notif_ctrl,@drawable/bg_notif_ctrl_primary,@drawable/bg_notif_stop,@layout/notification_murotal_collapsed,@layout/notification_murotal_expanded" />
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

// 6. Write AdzanPlaybackService.java (now respects selected muadzin: makkah / madinah / mishary + subuh!)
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
import android.content.SharedPreferences;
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
    public static final String CHANNEL_SAHUR = "ruang_ramadan_sahur_v1";
    public static final String CHANNEL_IMSAK = "ruang_ramadan_imsak_v1";
    public static final int DEFAULT_NOTIF_ID = 77001;
    private static final String PREFS_NAME = "ruang_ramadan_prefs";
    private static final String KEY_ADZAN_TRACK = "adzan_track";
    private static final String KEY_ADZAN_VOLUME = "adzan_volume";
    private static final String KEY_SAHUR_TRACK = "sahur_track";
    private static final String KEY_SAHUR_VOLUME = "sahur_volume";
    private static final String KEY_IMSAK_TRACK = "imsak_track";
    private static final String KEY_IMSAK_VOLUME = "imsak_volume";

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private int currentNotifId = DEFAULT_NOTIF_ID;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private String resolveTrackId(Intent intent) {
        String fromIntent = intent != null ? intent.getStringExtra("adzanTrack") : null;
        if (fromIntent != null && !fromIntent.trim().isEmpty()) {
            return fromIntent.trim().toLowerCase();
        }
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String saved = prefs.getString(KEY_ADZAN_TRACK, "makkah");
        return saved != null && !saved.trim().isEmpty() ? saved.trim().toLowerCase() : "makkah";
    }

    private String resolveSahurTrackId(Intent intent) {
        String fromIntent = intent != null ? intent.getStringExtra("sahurTrack") : null;
        if (fromIntent != null && !fromIntent.trim().isEmpty()) {
            return fromIntent.trim().toLowerCase();
        }
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String saved = prefs.getString(KEY_SAHUR_TRACK, "kentongan");
        return saved != null && !saved.trim().isEmpty() ? saved.trim().toLowerCase() : "kentongan";
    }

    private String resolveImsakTrackId(Intent intent) {
        String fromIntent = intent != null ? intent.getStringExtra("imsakTrack") : null;
        if (fromIntent != null && !fromIntent.trim().isEmpty()) {
            return fromIntent.trim().toLowerCase();
        }
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String saved = prefs.getString(KEY_IMSAK_TRACK, "sirine");
        return saved != null && !saved.trim().isEmpty() ? saved.trim().toLowerCase() : "sirine";
    }

    private String resolveTrackLabel(String trackId, boolean isSubuh) {
        if (isSubuh) return "Adzan Subuh";
        if ("madinah".equals(trackId)) return "Masjid Nabawi (Madinah)";
        if ("mishary".equals(trackId)) return "Mishary Rashid Alafasy";
        return "Masjidil Haram (Makkah)";
    }

    private String resolveSahurLabel(String sahurTrack) {
        if ("panci".equals(sahurTrack)) return "Emak-Emak Panci & Tutup Wajan";
        if ("toa".equals(sahurTrack)) return "Toa Masjid & Bedug Kocak";
        if ("bocil".equals(sahurTrack)) return "Bocil Keliling Kampung (Ceria)";
        if ("sunda".equals(sahurTrack)) return "Bapak Ronda Santai (Sunda-Jawa)";
        return "Ronda Kentongan & Bedug Kampung";
    }

    private String resolveImsakLabel(String imsakTrack) {
        if ("bedug".equals(imsakTrack)) return "Bedug & Kentongan Imsak";
        if ("lembut".equals(imsakTrack)) return "Pengingat Lembut & Niat Puasa";
        return "Sirine Imsak & Pengumuman Masjid";
    }

    private float resolveVolume(Intent intent, boolean isSahur, boolean isImsak) {
        if (intent != null && intent.hasExtra("volume")) {
            float v = intent.getFloatExtra("volume", -1f);
            if (v > 0f) return Math.max(0.1f, Math.min(1.0f, v));
        }
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String key = isSahur ? KEY_SAHUR_VOLUME : (isImsak ? KEY_IMSAK_VOLUME : KEY_ADZAN_VOLUME);
        float defVal = isSahur ? 0.9f : 0.85f;
        return Math.max(0.1f, Math.min(1.0f, prefs.getFloat(key, defVal)));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            stopAdzanAndSelf();
            return START_NOT_STICKY;
        }

        // Pause/stop any active Murotal/Ruqyah playback so Adzan/Sahur rings clearly
        try {
            Intent stopMurotal = new Intent(this, MurotalPlaybackService.class);
            stopMurotal.setAction(MurotalPlaybackService.ACTION_STOP);
            stopService(stopMurotal);
        } catch (Exception ignored) {}

        int notifId = intent != null ? intent.getIntExtra("notifId", DEFAULT_NOTIF_ID) : DEFAULT_NOTIF_ID;
        if (notifId <= 0) notifId = DEFAULT_NOTIF_ID;
        currentNotifId = notifId;

        boolean isSahur = intent != null && intent.getBooleanExtra("isSahur", false);
        boolean isImsak = !isSahur && intent != null && intent.getBooleanExtra("isImsak", false);
        boolean isSubuh = !isSahur && !isImsak && intent != null && intent.getBooleanExtra("isSubuh", false);
        String trackId = isSahur
            ? resolveSahurTrackId(intent)
            : (isImsak ? resolveImsakTrackId(intent) : resolveTrackId(intent));
        float volume = resolveVolume(intent, isSahur, isImsak);
        String label = isSahur
            ? resolveSahurLabel(trackId)
            : (isImsak ? resolveImsakLabel(trackId) : resolveTrackLabel(trackId, isSubuh));

        String title = intent != null ? intent.getStringExtra("title") : null;
        if (title == null || title.trim().isEmpty()) {
            title = isSahur ? "Waktunya Sahur!" : (isImsak ? "Waktu Imsak Telah Tiba" : "Waktu Sholat Telah Tiba");
        }
        String body = intent != null ? intent.getStringExtra("body") : null;
        if (body == null || body.trim().isEmpty()) {
            body = isSahur
                ? label + ". Ayo bangun sahur! Ketuk Hentikan atau geser notifikasi untuk mematikan alarm."
                : isImsak
                    ? label + ". Segera selesaikan sahur. Ketuk Hentikan atau geser notifikasi untuk mematikan pengingat."
                    : "Muadzin: " + label + ". Ketuk Hentikan atau geser notifikasi untuk mematikan suara adzan.";
        } else if (!body.contains(label)) {
            body = body + " (" + label + ")";
        }

        ensureSilentChannels();
        String channelId = isSahur ? CHANNEL_SAHUR : (isImsak ? CHANNEL_IMSAK : (isSubuh ? CHANNEL_SUBUH : CHANNEL_ADZAN));
        Notification notification = buildNotification(notifId, title, body, channelId);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(notifId, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(notifId, notification);
        }

        startLoopingAlarm(trackId, isSubuh, isSahur, isImsak, volume);
        return START_NOT_STICKY;
    }

    private void ensureSilentChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm == null) return;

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

            if (nm.getNotificationChannel(CHANNEL_SAHUR) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_SAHUR,
                    "Alarm Bangun Sahur",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Notifikasi jadwal khusus Sahur dengan suara tradisional Indonesia");
                ch.setSound(null, null);
                ch.enableVibration(true);
                ch.setBypassDnd(true);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }

            if (nm.getNotificationChannel(CHANNEL_IMSAK) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_IMSAK,
                    "Pengingat Waktu Imsak",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Notifikasi khusus waktu Imsak dengan suara sirine, bedug, atau sapaan lembut");
                ch.setSound(null, null);
                ch.enableVibration(true);
                ch.setBypassDnd(true);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private Notification buildNotification(int notifId, String title, String body, String channelId) {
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

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
            .setSmallIcon(smallIcon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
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

    private void startLoopingAlarm(String trackId, boolean isSubuh, boolean isSahur, boolean isImsak, float volume) {
        releasePlayer();
        acquireWakeLock();

        String rawName;
        if (isSahur) {
            if ("panci".equals(trackId)) {
                rawName = "sahur_panci";
            } else if ("toa".equals(trackId)) {
                rawName = "sahur_toa";
            } else if ("bocil".equals(trackId)) {
                rawName = "sahur_bocil";
            } else if ("sunda".equals(trackId)) {
                rawName = "sahur_sunda";
            } else {
                rawName = "sahur_kentongan";
            }
        } else if (isImsak) {
            if ("bedug".equals(trackId)) {
                rawName = "imsak_bedug";
            } else if ("lembut".equals(trackId)) {
                rawName = "imsak_lembut";
            } else {
                rawName = "imsak_sirine";
            }
        } else if (isSubuh) {
            rawName = "adzan_subuh";
        } else if ("madinah".equals(trackId)) {
            rawName = "adzan_madinah";
        } else if ("mishary".equals(trackId)) {
            rawName = "adzan_mishary";
        } else {
            rawName = "adzan_makkah";
        }

        int resId = getResources().getIdentifier(rawName, "raw", getPackageName());
        if (resId == 0 && !isSubuh && !isSahur && !isImsak) {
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
            mediaPlayer.setVolume(volume, volume);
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
        NotificationManager nm = (NotificationManager) getSystemService(NotificationManager.class);
        if (nm != null) {
            nm.cancel(currentNotifId);
            nm.cancel(DEFAULT_NOTIF_ID);
        }
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // Keep Adzan ringing even if the user closes the app from Recents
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

// 6b. Write MurotalStopReceiver.java & MurotalPlaybackService.java
//     Native Android background streaming player for Murotal 30 Juz & Ruqyah Syar'iyyah
//     with custom notification mini player: Prev | Pause/Play | Next, and Hentikan BELOW it!
fs.writeFileSync(
  path.join(pkgDir, 'MurotalStopReceiver.java'),
  `package ${pkg};

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class MurotalStopReceiver extends BroadcastReceiver {
    public static final String ACTION_PREV = "${pkg}.MUROTAL_PREV";
    public static final String ACTION_TOGGLE = "${pkg}.MUROTAL_TOGGLE";
    public static final String ACTION_NEXT = "${pkg}.MUROTAL_NEXT";
    public static final String ACTION_STOP = "${pkg}.MUROTAL_STOP";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        Intent svc = new Intent(context, MurotalPlaybackService.class);
        svc.setAction(action);
        try {
            if (ACTION_STOP.equals(action)) {
                svc.setAction(MurotalPlaybackService.ACTION_STOP);
                context.startService(svc);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc);
            } else {
                context.startService(svc);
            }
        } catch (Exception ignored) {
            try {
                context.stopService(new Intent(context, MurotalPlaybackService.class));
            } catch (Exception ignored2) {}
        }
    }
}
`,
  'utf8'
);

fs.writeFileSync(
  path.join(pkgDir, 'MurotalPlaybackService.java'),
  `package ${pkg};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;

public class MurotalPlaybackService extends Service {
    public static final String CHANNEL_MUROTAL = "ruang_ramadan_murotal_v1";
    public static final int NOTIF_ID = 78001;
    public static final String ACTION_START = "${pkg}.MUROTAL_START";
    public static final String ACTION_PREV = "${pkg}.MUROTAL_PREV";
    public static final String ACTION_TOGGLE = "${pkg}.MUROTAL_TOGGLE";
    public static final String ACTION_PAUSE = "${pkg}.MUROTAL_PAUSE";
    public static final String ACTION_PLAY = "${pkg}.MUROTAL_PLAY";
    public static final String ACTION_NEXT = "${pkg}.MUROTAL_NEXT";
    public static final String ACTION_STOP = "${pkg}.MUROTAL_STOP";

    private static volatile String lastStateJson = "{\\"active\\":false,\\"playing\\":false,\\"loading\\":false}";

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private boolean isForeground = false;

    private String mode = "juz";
    private String reciterId = "ar.alafasy";
    private String reciterName = "Syaikh Mishary Rashid Alafasy";
    private String urlTemplate = "https://cdn.islamic.network/quran/audio/128/ar.alafasy/{ayah}.mp3";
    private int selectedJuz = 1;
    private int startAyah = 1;
    private int endAyah = 148;
    private int currentIndex = 0;
    private boolean continuous = true;
    private boolean repeatOne = false;
    private boolean isPlaying = false;
    private boolean isLoading = false;
    private boolean isPrepared = false;
    private JSONArray tracks = new JSONArray();
    private JSONArray surahs = new JSONArray();

    public static String getLastStateJson() {
        return lastStateJson;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        ensureChannel();

        if (ACTION_STOP.equals(action)) {
            stopAndCleanup();
            return START_NOT_STICKY;
        }

        if (ACTION_START.equals(action) && intent != null) {
            String payload = intent.getStringExtra("payload");
            if (payload != null && !payload.trim().isEmpty()) {
                loadPlaylist(payload);
                playCurrent();
                return START_STICKY;
            }
        }

        if (ACTION_PREV.equals(action)) {
            stepTrack(-1);
            return START_STICKY;
        }
        if (ACTION_NEXT.equals(action)) {
            stepTrack(1);
            return START_STICKY;
        }
        if (ACTION_PAUSE.equals(action)) {
            pauseCurrent();
            return START_STICKY;
        }
        if (ACTION_PLAY.equals(action)) {
            resumeCurrent();
            return START_STICKY;
        }
        if (ACTION_TOGGLE.equals(action)) {
            if (isPlaying) pauseCurrent();
            else resumeCurrent();
            return START_STICKY;
        }

        return START_NOT_STICKY;
    }

    private void loadPlaylist(String jsonStr) {
        try {
            JSONObject obj = new JSONObject(jsonStr);
            mode = obj.optString("mode", "juz");
            reciterId = obj.optString("reciterId", "ar.alafasy");
            reciterName = obj.optString("reciterName", "Syaikh Mishary Rashid Alafasy");
            urlTemplate = obj.optString(
                "urlTemplate",
                "https://cdn.islamic.network/quran/audio/128/" + reciterId + "/{ayah}.mp3"
            );
            selectedJuz = obj.optInt("selectedJuz", 1);
            startAyah = obj.optInt("startAyah", 1);
            endAyah = obj.optInt("endAyah", startAyah);
            continuous = obj.optBoolean("continuous", true);
            repeatOne = obj.optBoolean("repeatOne", false);
            JSONArray t = obj.optJSONArray("tracks");
            tracks = t != null ? t : new JSONArray();
            JSONArray s = obj.optJSONArray("surahs");
            surahs = s != null ? s : new JSONArray();
            currentIndex = Math.max(0, obj.optInt("index", 0));
            clampIndex();
        } catch (Exception ignored) {}
    }

    public void updatePrefs(boolean cont, boolean rep) {
        continuous = cont;
        repeatOne = rep;
        broadcastState(true);
    }

    private int getTotalCount() {
        if ("juz".equals(mode)) {
            return Math.max(1, endAyah - startAyah + 1);
        }
        return tracks.length();
    }

    private void clampIndex() {
        int max = Math.max(0, getTotalCount() - 1);
        if (currentIndex < 0) currentIndex = 0;
        if (currentIndex > max) currentIndex = max;
    }

    private int getCurrentGlobalAyah() {
        if ("juz".equals(mode)) {
            return startAyah + currentIndex;
        }
        if (tracks.length() == 0) return 1;
        JSONObject item = tracks.optJSONObject(currentIndex);
        return item != null ? item.optInt("globalAyah", 1) : 1;
    }

    private String resolveSurahRef(int globalAyah) {
        try {
            for (int i = surahs.length() - 1; i >= 0; i--) {
                JSONObject s = surahs.optJSONObject(i);
                if (s != null && s.optInt("start", 1) <= globalAyah) {
                    int num = globalAyah - s.optInt("start", 1) + 1;
                    return s.optString("name", "Surah") + " · Ayat " + num;
                }
            }
        } catch (Exception ignored) {}
        return "Ayat " + globalAyah;
    }

    private String getCurrentBadge() {
        if ("ruqyah".equals(mode)) {
            JSONObject item = tracks.optJSONObject(currentIndex);
            String cat = item != null ? item.optString("badge", "Ruqyah Syar'iyyah") : "Ruqyah Syar'iyyah";
            return cat;
        }
        return "Murotal · Juz " + selectedJuz;
    }

    private String getCurrentTitle() {
        if ("ruqyah".equals(mode)) {
            JSONObject item = tracks.optJSONObject(currentIndex);
            if (item != null) {
                return item.optString("title", "Ayat Ruqyah");
            }
            return "Ruqyah Syar'iyyah";
        }
        return resolveSurahRef(getCurrentGlobalAyah());
    }

    private String getCurrentUrl() {
        int ayah = getCurrentGlobalAyah();
        return urlTemplate.replace("{ayah}", String.valueOf(ayah));
    }

    private void stepTrack(int delta) {
        int total = getTotalCount();
        if (total <= 0) return;
        int next = currentIndex + delta;
        if (next < 0) next = 0;
        if (next >= total) next = total - 1;
        currentIndex = next;
        playCurrent();
    }

    private void pauseCurrent() {
        if (mediaPlayer != null && isPrepared) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.pause();
            } catch (Exception ignored) {}
        }
        isPlaying = false;
        isLoading = false;
        updateNotification();
        broadcastState(true);
    }

    private void resumeCurrent() {
        if (mediaPlayer != null && isPrepared) {
            try {
                mediaPlayer.start();
                isPlaying = true;
                isLoading = false;
                updateNotification();
                broadcastState(true);
                return;
            } catch (Exception ignored) {}
        }
        playCurrent();
    }

    private void playCurrent() {
        if (getTotalCount() <= 0) return;
        clampIndex();
        releasePlayer();
        acquireWakeLock();

        isLoading = true;
        isPlaying = false;
        isPrepared = false;
        updateNotification();
        broadcastState(true);

        try {
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();

            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(attrs);
            mediaPlayer.setDataSource(getCurrentUrl());
            mediaPlayer.setOnPreparedListener(mp -> {
                isPrepared = true;
                isLoading = false;
                isPlaying = true;
                try {
                    mp.start();
                } catch (Exception ignored) {
                    isPlaying = false;
                }
                updateNotification();
                broadcastState(true);
            });
            mediaPlayer.setOnCompletionListener(mp -> {
                isPlaying = false;
                isLoading = false;
                if (repeatOne) {
                    try {
                        mp.seekTo(0);
                        mp.start();
                        isPlaying = true;
                        updateNotification();
                        broadcastState(true);
                        return;
                    } catch (Exception ignored) {}
                }
                if (continuous && currentIndex + 1 < getTotalCount()) {
                    currentIndex++;
                    playCurrent();
                } else {
                    updateNotification();
                    broadcastState(true);
                }
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                isPlaying = false;
                isLoading = false;
                isPrepared = false;
                updateNotification();
                broadcastState(true);
                return true;
            });
            mediaPlayer.prepareAsync();
        } catch (Exception ignored) {
            isPlaying = false;
            isLoading = false;
            isPrepared = false;
            updateNotification();
            broadcastState(true);
        }
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm == null) return;
            if (nm.getNotificationChannel(CHANNEL_MUROTAL) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_MUROTAL,
                    "Pemutar Murotal & Ruqyah",
                    NotificationManager.IMPORTANCE_LOW
                );
                ch.setDescription("Kontrol pemutaran Murotal 30 Juz dan Ruqyah Syar'iyyah di latar belakang");
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private PendingIntent makeActionPI(String action, int reqCode) {
        Intent i = new Intent(this, MurotalStopReceiver.class);
        i.setAction(action);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getBroadcast(this, reqCode, i, piFlags);
    }

    private Notification buildNotification() {
        String pkgName = getPackageName();
        int smallIcon = getResources().getIdentifier("ic_stat_ramadan", "drawable", pkgName);
        if (smallIcon == 0) smallIcon = android.R.drawable.ic_media_play;

        int collapsedLayout = getResources().getIdentifier("notification_murotal_collapsed", "layout", pkgName);
        int expandedLayout = getResources().getIdentifier("notification_murotal_expanded", "layout", pkgName);
        int playIcon = getResources().getIdentifier("ic_notif_play", "drawable", pkgName);
        int pauseIcon = getResources().getIdentifier("ic_notif_pause", "drawable", pkgName);

        String title = getCurrentTitle();
        String badge = getCurrentBadge();
        String subtitle = isLoading ? "Memuat audio · " + reciterName : reciterName;

        PendingIntent prevPI = makeActionPI(ACTION_PREV, 8101);
        PendingIntent togglePI = makeActionPI(ACTION_TOGGLE, 8102);
        PendingIntent nextPI = makeActionPI(ACTION_NEXT, 8103);
        PendingIntent stopPI = makeActionPI(ACTION_STOP, 8104);

        RemoteViews collapsed = new RemoteViews(pkgName, collapsedLayout);
        collapsed.setTextViewText(getResources().getIdentifier("murotal_title", "id", pkgName), title);
        collapsed.setTextViewText(getResources().getIdentifier("murotal_subtitle", "id", pkgName), subtitle);
        collapsed.setImageViewResource(
            getResources().getIdentifier("btn_play_pause", "id", pkgName),
            (isPlaying || isLoading) ? pauseIcon : playIcon
        );
        collapsed.setOnClickPendingIntent(getResources().getIdentifier("btn_prev", "id", pkgName), prevPI);
        collapsed.setOnClickPendingIntent(getResources().getIdentifier("btn_play_pause", "id", pkgName), togglePI);
        collapsed.setOnClickPendingIntent(getResources().getIdentifier("btn_next", "id", pkgName), nextPI);

        RemoteViews expanded = new RemoteViews(pkgName, expandedLayout);
        expanded.setTextViewText(getResources().getIdentifier("murotal_badge", "id", pkgName), badge);
        expanded.setTextViewText(getResources().getIdentifier("murotal_title", "id", pkgName), title);
        expanded.setTextViewText(getResources().getIdentifier("murotal_subtitle", "id", pkgName), subtitle);
        expanded.setImageViewResource(
            getResources().getIdentifier("btn_play_pause", "id", pkgName),
            (isPlaying || isLoading) ? pauseIcon : playIcon
        );
        expanded.setOnClickPendingIntent(getResources().getIdentifier("btn_prev", "id", pkgName), prevPI);
        expanded.setOnClickPendingIntent(getResources().getIdentifier("btn_play_pause", "id", pkgName), togglePI);
        expanded.setOnClickPendingIntent(getResources().getIdentifier("btn_next", "id", pkgName), nextPI);
        expanded.setOnClickPendingIntent(getResources().getIdentifier("btn_stop", "id", pkgName), stopPI);

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) piFlags |= PendingIntent.FLAG_IMMUTABLE;
        Intent openApp = getPackageManager().getLaunchIntentForPackage(pkgName);
        if (openApp != null) {
            openApp.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        }
        PendingIntent contentIntent = openApp != null
            ? PendingIntent.getActivity(this, 8100, openApp, piFlags)
            : null;

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_MUROTAL)
            .setSmallIcon(smallIcon)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(collapsed)
            .setCustomBigContentView(expanded)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true)
            .setOngoing(isPlaying || isLoading)
            .setAutoCancel(false)
            .setSilent(true)
            .setDeleteIntent(stopPI);

        if (contentIntent != null) {
            builder.setContentIntent(contentIntent);
        }
        return builder.build();
    }

    private void updateNotification() {
        Notification notification = buildNotification();
        if (!isForeground) {
            isForeground = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIF_ID, notification);
            }
        } else {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.notify(NOTIF_ID, notification);
        }
    }

    private void broadcastState(boolean active) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("active", active);
            obj.put("mode", mode);
            obj.put("reciterId", reciterId);
            obj.put("reciterName", reciterName);
            obj.put("selectedJuz", selectedJuz);
            obj.put("index", currentIndex);
            obj.put("globalAyah", getCurrentGlobalAyah());
            obj.put("playing", isPlaying);
            obj.put("loading", isLoading);
            obj.put("continuous", continuous);
            obj.put("repeatOne", repeatOne);
            obj.put("title", getCurrentTitle());
            obj.put("badge", getCurrentBadge());
            lastStateJson = obj.toString();
        } catch (Exception ignored) {}
        MainActivity.pushMurotalStateToWeb(lastStateJson);
    }

    private void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "${pkg}:MurotalWakeLock");
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(4 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (Exception ignored) {}
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
        isPrepared = false;
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        } catch (Exception ignored) {}
    }

    private void stopAndCleanup() {
        releasePlayer();
        isPlaying = false;
        isLoading = false;
        isForeground = false;
        broadcastState(false);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {}
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(NOTIF_ID);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // Keep playing Murotal/Ruqyah smoothly in background
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        isForeground = false;
        super.onDestroy();
    }
}
`,
  'utf8'
);

// 7. Write MainActivity.java with AdzanJsBridge (muadzin settings + Murotal/Ruqyah background service bridge)
const expectedSignerSha256 = (process.env.EXPECTED_SIGNER_SHA256 || '')
  .replace(/[^a-fA-F0-9]/g, '')
  .toUpperCase();

if (mainActivityPath) {
  const updatedJava = `package ${pkg};

import android.app.AlertDialog;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.lang.ref.WeakReference;
import java.security.MessageDigest;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String PREFS_NAME = "ruang_ramadan_prefs";
    private static final String KEY_IS_DARK = "is_dark";
    private static final String KEY_ADZAN_TRACK = "adzan_track";
    private static final String KEY_ADZAN_VOLUME = "adzan_volume";
    private static final String KEY_SAHUR_TRACK = "sahur_track";
    private static final String KEY_SAHUR_VOLUME = "sahur_volume";
    private static final String KEY_IMSAK_TRACK = "imsak_track";
    private static final String KEY_IMSAK_VOLUME = "imsak_volume";
    private static final String EXPECTED_SIGNER_SHA256 = "${expectedSignerSha256}";
    private static WeakReference<WebView> activeWebViewRef = new WeakReference<>(null);
    private int lastTopDp = 0;
    private int lastBottomDp = 0;

    public static void pushMurotalStateToWeb(String jsonState) {
        WebView wv = activeWebViewRef.get();
        if (wv == null || jsonState == null) return;
        String safeJson = JSONObject.quote(jsonState);
        String js = "if(window.__onMurotalNativeState){try{window.__onMurotalNativeState(JSON.parse(" + safeJson + "));}catch(e){}}";
        wv.post(() -> {
            try {
                wv.evaluateJavascript(js, null);
            } catch (Exception ignored) {}
        });
    }

    private boolean verifyApkSignature() {
        if (EXPECTED_SIGNER_SHA256 == null || EXPECTED_SIGNER_SHA256.isEmpty()) {
            return true;
        }
        try {
            Signature[] signatures;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo pi = getPackageManager().getPackageInfo(
                    getPackageName(),
                    PackageManager.GET_SIGNING_CERTIFICATES
                );
                if (pi.signingInfo == null) return false;
                signatures = pi.signingInfo.hasMultipleSigners()
                    ? pi.signingInfo.getApkContentsSigners()
                    : pi.signingInfo.getSigningCertificateHistory();
            } else {
                PackageInfo pi = getPackageManager().getPackageInfo(
                    getPackageName(),
                    PackageManager.GET_SIGNATURES
                );
                signatures = pi.signatures;
            }
            if (signatures == null || signatures.length == 0) return false;
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            for (Signature sig : signatures) {
                byte[] digest = md.digest(sig.toByteArray());
                StringBuilder hex = new StringBuilder(digest.length * 2);
                for (byte b : digest) {
                    hex.append(String.format("%02X", b));
                }
                if (EXPECTED_SIGNER_SHA256.equalsIgnoreCase(hex.toString())) {
                    return true;
                }
                md.reset();
            }
        } catch (Exception ignored) {
            return false;
        }
        return false;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (!verifyApkSignature()) {
            new AlertDialog.Builder(this)
                .setTitle("Keaslian Aplikasi Tidak Terverifikasi")
                .setMessage("Tanda tangan APK tidak cocok dengan rilis resmi Ruang Ramadan. Silakan unduh ulang dari halaman rilis resmi.")
                .setCancelable(false)
                .setPositiveButton("Tutup", (d, w) -> finishAffinity())
                .show();
            return;
        }

        try {
            createAdzanNotificationChannels();
        } catch (Exception ignored) {}

        try {
            applySystemBars(getSavedDarkMode());
            setupWindowInsetsBridge();
        } catch (Exception ignored) {}

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                WebView.setWebContentsDebuggingEnabled(false);
            }
            if (bridge != null && bridge.getWebView() != null) {
                WebView webView = bridge.getWebView();
                WebSettings ws = webView.getSettings();
                ws.setAllowFileAccess(false);
                ws.setAllowContentAccess(false);
                ws.setAllowFileAccessFromFileURLs(false);
                ws.setAllowUniversalAccessFromFileURLs(false);
                ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
                ws.setSavePassword(false);
                ws.setGeolocationEnabled(true);

                activeWebViewRef = new WeakReference<>(webView);
                webView.addJavascriptInterface(new AdzanJsBridge(), "RuangRamadanAdzan");
                webView.postDelayed(() -> pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp), 350);
                webView.postDelayed(() -> pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp), 1200);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        try {
            if (bridge != null && bridge.getWebView() != null) {
                activeWebViewRef = new WeakReference<>(bridge.getWebView());
            }
            applySystemBars(getSavedDarkMode());
            pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp);
            pushMurotalStateToWeb(MurotalPlaybackService.getLastStateJson());
        } catch (Exception ignored) {}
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
        public void setAdzanSettings(String trackId, String mode, float volume) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "makkah";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            prefs.edit()
                .putString(KEY_ADZAN_TRACK, cleanTrack)
                .putFloat(KEY_ADZAN_VOLUME, cleanVol)
                .apply();
        }

        @JavascriptInterface
        public void setSahurSettings(String trackId, float volume) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "kentongan";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            prefs.edit()
                .putString(KEY_SAHUR_TRACK, cleanTrack)
                .putFloat(KEY_SAHUR_VOLUME, cleanVol)
                .apply();
        }

        @JavascriptInterface
        public void previewSahur(String trackId, float volume) {
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "kentongan";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            Intent svc = new Intent(MainActivity.this, AdzanPlaybackService.class);
            svc.setAction(AdzanPlaybackService.ACTION_START);
            svc.putExtra("notifId", AdzanPlaybackService.DEFAULT_NOTIF_ID);
            svc.putExtra("title", "Uji Alarm Sahur");
            svc.putExtra("isSahur", true);
            svc.putExtra("sahurTrack", cleanTrack);
            svc.putExtra("volume", cleanVol);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        }

        @JavascriptInterface
        public void setImsakSettings(String trackId, float volume) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "sirine";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            prefs.edit()
                .putString(KEY_IMSAK_TRACK, cleanTrack)
                .putFloat(KEY_IMSAK_VOLUME, cleanVol)
                .apply();
        }

        @JavascriptInterface
        public void previewImsak(String trackId, float volume) {
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "sirine";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            Intent svc = new Intent(MainActivity.this, AdzanPlaybackService.class);
            svc.setAction(AdzanPlaybackService.ACTION_START);
            svc.putExtra("notifId", AdzanPlaybackService.DEFAULT_NOTIF_ID);
            svc.putExtra("title", "Uji Pengingat Imsak");
            svc.putExtra("isImsak", true);
            svc.putExtra("imsakTrack", cleanTrack);
            svc.putExtra("volume", cleanVol);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        }

        @JavascriptInterface
        public void previewAdzan(String trackId, float volume, boolean isSubuh) {
            String cleanTrack = (trackId != null && !trackId.trim().isEmpty())
                ? trackId.trim().toLowerCase()
                : "makkah";
            float cleanVol = Math.max(0.1f, Math.min(1.0f, volume));
            Intent svc = new Intent(MainActivity.this, AdzanPlaybackService.class);
            svc.setAction(AdzanPlaybackService.ACTION_START);
            svc.putExtra("notifId", AdzanPlaybackService.DEFAULT_NOTIF_ID);
            svc.putExtra("title", isSubuh ? "Uji Adzan Subuh" : "Uji Suara Adzan");
            svc.putExtra("isSubuh", isSubuh);
            svc.putExtra("adzanTrack", cleanTrack);
            svc.putExtra("volume", cleanVol);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        }

        @JavascriptInterface
        public void stopAdzan() {
            AdzanStopReceiver receiver = new AdzanStopReceiver();
            Intent i = new Intent(AdzanStopReceiver.ACTION_STOP_ADZAN);
            receiver.onReceive(MainActivity.this, i);
        }

        @JavascriptInterface
        public void startMurotalPlaylist(String payloadJson) {
            Intent svc = new Intent(MainActivity.this, MurotalPlaybackService.class);
            svc.setAction(MurotalPlaybackService.ACTION_START);
            svc.putExtra("payload", payloadJson);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        }

        @JavascriptInterface
        public void controlMurotal(String action) {
            if (action == null) return;
            String a = action.trim().toLowerCase();
            Intent svc = new Intent(MainActivity.this, MurotalPlaybackService.class);
            if ("prev".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_PREV);
            else if ("next".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_NEXT);
            else if ("pause".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_PAUSE);
            else if ("play".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_PLAY);
            else if ("toggle".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_TOGGLE);
            else if ("stop".equals(a)) svc.setAction(MurotalPlaybackService.ACTION_STOP);
            else return;
            try {
                if ("stop".equals(a)) {
                    startService(svc);
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(svc);
                } else {
                    startService(svc);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public String getMurotalState() {
            return MurotalPlaybackService.getLastStateJson();
        }

        @JavascriptInterface
        public void setSystemBarsTheme(boolean isDark) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            prefs.edit().putBoolean(KEY_IS_DARK, isDark).apply();
            runOnUiThread(() -> {
                applySystemBars(isDark);
                pushSafeAreaInsetsToWeb(lastTopDp, lastBottomDp);
            });
        }

        @JavascriptInterface
        public String getAppVersionInfo() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                long code = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                    ? pi.getLongVersionCode()
                    : (long) pi.versionCode;
                JSONObject obj = new JSONObject();
                obj.put("versionName", pi.versionName != null ? pi.versionName : "2.0.0");
                obj.put("versionCode", code);
                return obj.toString();
            } catch (Exception e) {
                return "{\\\"versionName\\\":\\\"2.0.0\\\",\\\"versionCode\\\":0}";
            }
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void hideSplash() {
            // Kept as no-op because only the single native system splash is used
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

            NotificationChannel sahurChannel = new NotificationChannel(
                AdzanPlaybackService.CHANNEL_SAHUR,
                "Alarm Bangun Sahur",
                NotificationManager.IMPORTANCE_HIGH
            );
            sahurChannel.setDescription("Notifikasi jadwal khusus Sahur dengan suara tradisional Indonesia (MediaPlayer)");
            sahurChannel.setSound(null, null);
            sahurChannel.enableVibration(true);
            sahurChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            sahurChannel.setBypassDnd(true);
            manager.createNotificationChannel(sahurChannel);

            NotificationChannel imsakChannel = new NotificationChannel(
                AdzanPlaybackService.CHANNEL_IMSAK,
                "Pengingat Waktu Imsak",
                NotificationManager.IMPORTANCE_HIGH
            );
            imsakChannel.setDescription("Notifikasi khusus waktu Imsak dengan suara sirine, bedug, atau sapaan lembut (MediaPlayer)");
            imsakChannel.setSound(null, null);
            imsakChannel.enableVibration(true);
            imsakChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            imsakChannel.setBypassDnd(true);
            manager.createNotificationChannel(imsakChannel);
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, updatedJava, 'utf8');
  console.log('MainActivity.java dikonfigurasi: multi-muadzin Adzan bridge & Murotal background service bridge.');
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

  if (!manifest.includes('android:name=".MurotalPlaybackService"')) {
    manifest = manifest.replace(
      '</application>',
      `        <service
            android:name=".MurotalPlaybackService"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback" />
        <receiver
            android:name=".MurotalStopReceiver"
            android:exported="false">
            <intent-filter>
                <action android:name="${pkg}.MUROTAL_PREV" />
                <action android:name="${pkg}.MUROTAL_TOGGLE" />
                <action android:name="${pkg}.MUROTAL_NEXT" />
                <action android:name="${pkg}.MUROTAL_STOP" />
            </intent-filter>
        </receiver>
    </application>`
    );
  }

  // Create strict HTTPS-only network security config (blocks cleartext HTTP & untrusted user certs)
  const xmlDir = path.join(resDir, 'xml');
  ensureDir(xmlDir);
  fs.writeFileSync(
    path.join(xmlDir, 'network_security_config.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`,
    'utf8'
  );

  // Hardening: disable ADB/cloud backup extraction, disallow cleartext HTTP & attach networkSecurityConfig
  const setAppAttr = (attrName, attrValue) => {
    const attrRegex = new RegExp(`android:${attrName}="[^"]*"`);
    if (attrRegex.test(manifest)) {
      manifest = manifest.replace(attrRegex, `android:${attrName}="${attrValue}"`);
    } else {
      manifest = manifest.replace('<application', `<application\n        android:${attrName}="${attrValue}"`);
    }
  };
  setAppAttr('allowBackup', 'false');
  setAppAttr('fullBackupContent', 'false');
  setAppAttr('usesCleartextTraffic', 'false');
  setAppAttr('networkSecurityConfig', '@xml/network_security_config');

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('AndroidManifest.xml dikonfigurasi dengan AdzanPlaybackService, MurotalPlaybackService & hardening (allowBackup=false, usesCleartextTraffic=false, networkSecurityConfig).');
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
        if (chId.startsWith("ruang_ramadan_adzan") || chId.startsWith("ruang_ramadan_sahur") || chId.startsWith("ruang_ramadan_imsak")) {
            val isSahur = chId.startsWith("ruang_ramadan_sahur")
            val isImsak = !isSahur && chId.startsWith("ruang_ramadan_imsak")
            val adzanTitle = notificationJson?.getString("title") ?: notification.extras?.getString(Notification.EXTRA_TITLE) ?: if (isSahur) "Waktunya Sahur!" else if (isImsak) "Waktu Imsak Telah Tiba" else "Waktu Sholat Telah Tiba"
            val adzanBody = notificationJson?.getString("body") ?: notification.extras?.getString(Notification.EXTRA_TEXT) ?: "Ketuk Hentikan atau geser notifikasi untuk mematikan suara."
            val adzanTrack = try { notificationJson?.getJSObject("extra")?.getString("adzanTrack") ?: "" } catch (_: Exception) { "" }
            val sahurTrack = try { notificationJson?.getJSObject("extra")?.getString("sahurTrack") ?: "" } catch (_: Exception) { "" }
            val imsakTrack = try { notificationJson?.getJSObject("extra")?.getString("imsakTrack") ?: "" } catch (_: Exception) { "" }
            val isSubuh = !isSahur && !isImsak && chId.contains("subuh")
            val svcIntent = Intent()
            svcIntent.setClassName(context.packageName, "${pkg}.AdzanPlaybackService")
            svcIntent.action = "${pkg}.ACTION_START_ADZAN"
            svcIntent.putExtra("notifId", id)
            svcIntent.putExtra("title", adzanTitle)
            svcIntent.putExtra("body", adzanBody)
            svcIntent.putExtra("isSubuh", isSubuh)
            svcIntent.putExtra("isSahur", isSahur)
            svcIntent.putExtra("isImsak", isImsak)
            if (adzanTrack.isNotEmpty()) svcIntent.putExtra("adzanTrack", adzanTrack)
            if (sahurTrack.isNotEmpty()) svcIntent.putExtra("sahurTrack", sahurTrack)
            if (imsakTrack.isNotEmpty()) svcIntent.putExtra("imsakTrack", imsakTrack)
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
      console.log('TimedNotificationPublisher.kt dipatch: alarm background langsung menjalankan AdzanPlaybackService (adzan, sahur & imsak).');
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
        `if (channelId.startsWith("ruang_ramadan_adzan") || channelId.startsWith("ruang_ramadan_sahur") || channelId.startsWith("ruang_ramadan_imsak")) {
                val isSahur = channelId.startsWith("ruang_ramadan_sahur")
                val isImsak = !isSahur && channelId.startsWith("ruang_ramadan_imsak")
                val adzanTrack = try { (localNotification.extra as? JSONObject)?.optString("adzanTrack", "") ?: "" } catch (_: Exception) { "" }
                val sahurTrack = try { (localNotification.extra as? JSONObject)?.optString("sahurTrack", "") ?: "" } catch (_: Exception) { "" }
                val imsakTrack = try { (localNotification.extra as? JSONObject)?.optString("imsakTrack", "") ?: "" } catch (_: Exception) { "" }
                val svcIntent = Intent()
                svcIntent.setClassName(context.packageName, "${pkg}.AdzanPlaybackService")
                svcIntent.action = "${pkg}.ACTION_START_ADZAN"
                svcIntent.putExtra("notifId", localNotification.id ?: 77001)
                svcIntent.putExtra("title", localNotification.title ?: if (isSahur) "Waktunya Sahur!" else if (isImsak) "Waktu Imsak Telah Tiba" else "Waktu Sholat Telah Tiba")
                svcIntent.putExtra("body", localNotification.body ?: "Ketuk Hentikan atau geser notifikasi untuk mematikan suara.")
                svcIntent.putExtra("isSubuh", !isSahur && !isImsak && channelId.contains("subuh"))
                svcIntent.putExtra("isSahur", isSahur)
                svcIntent.putExtra("isImsak", isImsak)
                if (adzanTrack.isNotEmpty()) svcIntent.putExtra("adzanTrack", adzanTrack)
                if (sahurTrack.isNotEmpty()) svcIntent.putExtra("sahurTrack", sahurTrack)
                if (imsakTrack.isNotEmpty()) svcIntent.putExtra("imsakTrack", imsakTrack)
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
      console.log('LocalNotificationManager.kt dipatch: notifikasi langsung menjalankan AdzanPlaybackService (adzan, sahur & imsak).');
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

// 10. Patch Android app versionCode & versionName in android/app/build.gradle
const pkgJsonPath = path.join(root, 'package.json');
let appVersionName = '2.0.0';
if (fs.existsSync(pkgJsonPath)) {
  try {
    const pkgData = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    if (pkgData?.version && pkgData.version !== '0.0.0') {
      appVersionName = String(pkgData.version).trim();
    }
  } catch {
    // fallback to 2.0.0
  }
}
if (process.env.APP_VERSION_NAME && process.env.APP_VERSION_NAME.trim()) {
  appVersionName = process.env.APP_VERSION_NAME.trim().replace(/^v/i, '');
}
const rawVersionCode = Number.parseInt(process.env.APP_VERSION_CODE || '', 10);
const majorPart = Number.parseInt(appVersionName.split('.')[0] || '2', 10);
const appVersionCode = Number.isFinite(rawVersionCode) && rawVersionCode > 0
  ? rawVersionCode
  : (Number.isFinite(majorPart) && majorPart > 0 ? majorPart : 2);

const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/g, `versionCode ${appVersionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/g, `versionName "${appVersionName}"`);

  // Enable R8 shrinking & obfuscation on release APK builds (keeps Capacitor & native bridges safe)
  if (/release\s*\{[\s\S]*?minifyEnabled\s+(false|true)/.test(gradle)) {
    gradle = gradle.replace(
      /(release\s*\{[\s\S]*?)minifyEnabled\s+(?:false|true)/,
      (m, prefix) => `${prefix}minifyEnabled true`
    );
    if (!/release\s*\{[\s\S]*?shrinkResources\s+true/.test(gradle)) {
      gradle = gradle.replace(
        /(release\s*\{[\s\S]*?minifyEnabled\s+true)/,
        '$1\n            shrinkResources true'
      );
    }
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log(`android/app/build.gradle diperbarui: versionCode=${appVersionCode}, versionName="${appVersionName}", release R8 minify/shrink aktif.`);
}

const proguardPath = path.join(androidDir, 'app', 'proguard-rules.pro');
const proguardRules = `# Ruang Ramadan — R8/ProGuard keep rules for Capacitor & native audio services
-keepattributes *Annotation*,JavascriptInterface,Signature,InnerClasses,EnclosingMethod

# Keep JS bridge methods exposed to WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Capacitor core & plugins
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class org.json.** { *; }

# Keep Android entry points declared in AndroidManifest.xml
-keep class ${pkg}.MainActivity { *; }
-keep class ${pkg}.MainActivity$AdzanJsBridge { *; }
-keep class ${pkg}.AdzanPlaybackService { *; }
-keep class ${pkg}.AdzanStopReceiver { *; }
-keep class ${pkg}.MurotalPlaybackService { *; }
-keep class ${pkg}.MurotalStopReceiver { *; }

# Silence harmless warnings from optional dependencies
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
-dontwarn kotlin.annotations.**
`;
fs.writeFileSync(proguardPath, proguardRules, 'utf8');
console.log('android/app/proguard-rules.pro diperbarui.');

// 11. Sanity-check: ensure no duplicate <color name="..."> across res/values/*.xml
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

// 12. Harden dist/ bundle before "npx cap sync android" (web/PWA builds remain untouched)
//     - Pack dist/data/*.json -> binary *.rrdat (matches src/services/localData.ts) and delete plaintext .json
//     - Remove duplicate dist/audio/*.m4a (already embedded in Android res/raw/)
//     - Remove non-APK files (*.zip, *.map, sw.js, workbox-*.js, assets/aistudio/)
const distDir = path.join(root, 'dist');
if (fs.existsSync(distDir)) {
  const RRD_SEED = [
    0x41, 0x45, 0x44, 0x52, 0x4d, 0x44, 0x4e, 0x32,
    0x30, 0x32, 0x37, 0x21, 0x7e, 0x53, 0x39, 0x6b,
  ];
  const rrdKeyByte = (index, salt) => {
    const k = RRD_SEED[index & 15];
    const s = salt[index & 3];
    return (k ^ ((s * 31 + index * 17) & 0xff) ^ ((index >>> 3) & 0xff)) & 0xff;
  };
  const deriveSalt = (name, len) => {
    let h = 0x811c9dc5 ^ len;
    for (let i = 0; i < name.length; i++) {
      h ^= name.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return new Uint8Array([
      h & 0xff,
      (h >>> 8) & 0xff,
      (h >>> 16) & 0xff,
      (h >>> 24) & 0xff,
    ]);
  };
  const encodeRrdat = (plainBuf, salt) => {
    const out = Buffer.allocUnsafe(8 + plainBuf.length);
    out[0] = 0x52; // R
    out[1] = 0x52; // R
    out[2] = 0x44; // D
    out[3] = 0x31; // 1
    out[4] = salt[0];
    out[5] = salt[1];
    out[6] = salt[2];
    out[7] = salt[3];
    for (let i = 0; i < plainBuf.length; i++) {
      let b = (plainBuf[i] + ((i * 13 + salt[i & 3]) & 0xff)) & 0xff;
      b = ((b & 0x0f) << 4) | ((b & 0xf0) >>> 4);
      out[8 + i] = b ^ rrdKeyByte(i, salt);
    }
    return out;
  };
  const decodeRrdat = (binBuf) => {
    const salt = binBuf.subarray(4, 8);
    const out = Buffer.allocUnsafe(binBuf.length - 8);
    for (let i = 0; i < out.length; i++) {
      let b = binBuf[8 + i] ^ rrdKeyByte(i, salt);
      b = ((b & 0x0f) << 4) | ((b & 0xf0) >>> 4);
      out[i] = (b - ((i * 13 + salt[i & 3]) & 0xff)) & 0xff;
    }
    return out;
  };

  // 12a. Pack dist/data/*.json -> *.rrdat
  const distDataDir = path.join(distDir, 'data');
  if (fs.existsSync(distDataDir)) {
    let packedCount = 0;
    for (const file of fs.readdirSync(distDataDir)) {
      if (!file.endsWith('.json')) continue;
      const srcPath = path.join(distDataDir, file);
      const plainBuf = fs.readFileSync(srcPath);
      const baseName = file.slice(0, -5);
      const salt = deriveSalt(baseName, plainBuf.length);
      const encoded = encodeRrdat(plainBuf, salt);
      const verify = decodeRrdat(encoded);
      if (!verify.equals(plainBuf)) {
        console.error(`ERROR: Round-trip verification failed for ${file}`);
        process.exit(1);
      }
      fs.writeFileSync(path.join(distDataDir, `${baseName}.rrdat`), encoded);
      fs.unlinkSync(srcPath);
      packedCount++;
    }
    console.log(`APK hardening: ${packedCount} file dist/data/*.json dikemas menjadi biner *.rrdat (JSON polos dihapus).`);
  }

  // 12b. Remove duplicate dist/audio/ (already stored inside res/raw/)
  const distAudioDir = path.join(distDir, 'audio');
  if (fs.existsSync(distAudioDir)) {
    fs.rmSync(distAudioDir, {recursive: true, force: true});
    console.log('APK hardening: duplikat dist/audio/ dihapus (suara Sahur & Imsak dibaca dari Android res/raw/).');
  }

  // 12c. Remove non-APK artifacts (zip, source maps, dev screenshots, unused SW files)
  const distAiStudioDir = path.join(distDir, 'assets', 'aistudio');
  if (fs.existsSync(distAiStudioDir)) {
    fs.rmSync(distAiStudioDir, {recursive: true, force: true});
  }
  const cleanExtra = (dir) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        cleanExtra(full);
      } else if (
        entry.name.endsWith('.zip') ||
        entry.name.endsWith('.map') ||
        entry.name === 'sw.js' ||
        entry.name === 'sw-adzan-handler.js' ||
        /^workbox-.*\.js$/.test(entry.name)
      ) {
        fs.unlinkSync(full);
      }
    }
  };
  cleanExtra(distDir);
  console.log('APK hardening: file non-APK (*.zip, *.map, sw.js, workbox-*, assets/aistudio/) dibersihkan dari dist/.');

  // 12d. Strip console.*, debugger, and legal comments from dist/assets/*.js for APK builds only
  const distAssetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(distAssetsDir)) {
    try {
      const esbuild = await import('esbuild');
      let strippedCount = 0;
      for (const file of fs.readdirSync(distAssetsDir)) {
        if (!file.endsWith('.js')) continue;
        const full = path.join(distAssetsDir, file);
        const code = fs.readFileSync(full, 'utf8');
        const transformed = esbuild.transformSync(code, {
          loader: 'js',
          minify: true,
          legalComments: 'none',
          drop: ['console', 'debugger'],
          target: 'es2020',
        });
        fs.writeFileSync(full, transformed.code, 'utf8');
        strippedCount++;
      }
      console.log(`APK hardening: ${strippedCount} bundle JS dibersihkan dari console.*/debugger & komentar.`);
    } catch (err) {
      console.warn('Peringatan: melewati penghapusan console.* JS (esbuild tidak tersedia):', err?.message || err);
    }
  }
}

console.log(`Konfigurasi Android Ruang Ramadan v${appVersionName} (code ${appVersionCode}) selesai.`);
