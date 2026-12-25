import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const KEY = 'dwaya.pin';
const hash = (salt: string, pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export const hasPin = async () => (await SecureStore.getItemAsync(KEY)) !== null;

export async function setPin(pin: string) {
  const salt = Crypto.randomUUID();
  await SecureStore.setItemAsync(KEY, `${salt}:${await hash(salt, pin)}`);
}

export async function checkPin(pin: string): Promise<boolean> {
  const saved = await SecureStore.getItemAsync(KEY);
  if (!saved) return true;
  const [salt, digest] = saved.split(':');
  return (await hash(salt, pin)) === digest;
}

export const removePin = () => SecureStore.deleteItemAsync(KEY);

/** A forgotten code is removed with the phone's own lock. A phone without a lock has nothing to check. */
export async function phoneOwnerConfirmed(prompt: string): Promise<boolean> {
  if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return true;
  return (await LocalAuthentication.authenticateAsync({ promptMessage: prompt })).success;
}
