import type {CapacitorConfig} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aedstudiocreative.ruangramadan',
  appName: 'Ruang Ramadan',
  webDir: 'dist',
  backgroundColor: '#071718',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      launchFadeOutDuration: 350,
      backgroundColor: '#071718',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#071718',
      overlaysWebView: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_ramadan',
      iconColor: '#93e5ce',
      sound: 'adzan.mp3',
    },
  },
};

export default config;
