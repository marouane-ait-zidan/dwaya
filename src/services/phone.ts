import * as Constants from 'expo-constants';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

const clean = (n: string) => n.replace(/[^\d+*#]/g, '');

export async function callNumber(phone: string): Promise<boolean> {
  try {
    await Linking.openURL(`tel:${encodeURIComponent(clean(phone))}`);
    return true;
  } catch {
    return false;
  }
}

/** Opens the phone's own message app with the text ready. The person decides whether to send it. */
export async function writeMessage(phone: string, body: string): Promise<boolean> {
  try {
    await Linking.openURL(`sms:${clean(phone)}${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(body)}`);
    return true;
  } catch {
    return false;
  }
}

export const openAppSettings = () => Linking.openSettings();

export async function openBatterySettings() {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
  } catch {
    await Linking.openSettings();
  }
}

export const appVersion = Constants.default.expoConfig?.version ?? '';
