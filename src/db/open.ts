import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { Repo, type Driver } from './repo';

const KEY_NAME = 'dwaya.db.key';
const FILE = 'dwaya.db';
let opening: Promise<Repo> | null = null;

/** The key is random, made on this phone, and kept in the Android Keystore / iOS Keychain. */
async function databaseKey(): Promise<string> {
  // Readable after the first unlock, because the background refresh runs while the phone is locked.
  const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
  const saved = await SecureStore.getItemAsync(KEY_NAME, options);
  if (saved) return saved;
  const key = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, key, options);
  return key;
}

async function open(): Promise<Repo> {
  const key = await databaseKey();
  const db = await SQLite.openDatabaseAsync(FILE);
  // SQLCipher encrypts the whole file. Expo Go has no SQLCipher and ignores this line.
  await db.execAsync(`PRAGMA key = "x'${key}'"`);
  await db.execAsync('PRAGMA journal_mode = WAL');
  const driver: Driver = {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => ({ changes: (await db.runAsync(sql, params)).changes }),
    all: (sql, params = []) => db.getAllAsync(sql, params),
  };
  return Repo.open(driver, () => Crypto.randomUUID());
}

/** One shared connection. A failure is not cached, so the error screen can offer to try again. */
export function openRepo(): Promise<Repo> {
  opening ??= open().catch((e) => {
    opening = null;
    throw e;
  });
  return opening;
}
