import type { ExpoConfig } from 'expo/config';

/**
 * A normal build cannot reach the internet at all: the permission is removed, so no data can leave the phone.
 * Only `DWAYA_DEV=1` builds keep it, because the development app loads its code from the computer.
 */
const dev = process.env.DWAYA_DEV === '1';

const config: ExpoConfig = {
  name: dev ? 'Dwaya (dev)' : 'دوايا Dwaya',
  slug: 'dwaya',
  scheme: 'dwaya',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'ma.dwaya.app',
    supportsTablet: true,
    config: { usesNonExemptEncryption: false },
    infoPlist: { UIBackgroundModes: ['processing'] },
  },
  android: {
    package: dev ? 'ma.dwaya.app.dev' : 'ma.dwaya.app',
    adaptiveIcon: { foregroundImage: './assets/icon-foreground.png', monochromeImage: './assets/notification.png', backgroundColor: '#FFD97F' },
    // Health data must not end up in a cloud backup.
    allowBackup: false,
    permissions: [
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.USE_EXACT_ALARM',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.VIBRATE',
    ],
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'com.google.android.c2dm.permission.RECEIVE',
      ...(dev ? [] : ['android.permission.INTERNET']),
    ],
  },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    'expo-router',
    ['expo-splash-screen', { image: './assets/icon-foreground.png', imageWidth: 220, backgroundColor: '#FFD97F' }],
    ['expo-notifications', { icon: './assets/notification.png', color: '#0A6B3D', sounds: ['./assets/sounds/reminder.wav'], enableRemoteNotifications: false }],
    ['expo-sqlite', { useSQLCipher: true, enableFTS: false }],
    ['expo-secure-store', { configureAndroidBackup: false, faceIDPermission: false }],
    ['expo-image-picker', {
      cameraPermission: 'Pour prendre la photo de la boîte du médicament.',
      photosPermission: 'Pour choisir la photo de la boîte du médicament.',
      microphonePermission: false,
    }],
    ['expo-local-authentication', { faceIDPermission: 'Pour enlever le code famille oublié.' }],
    'expo-background-task',
    'expo-font',
    'expo-image',
    'expo-sharing',
  ],
};

export default config;
