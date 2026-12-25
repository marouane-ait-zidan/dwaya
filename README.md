# دوايا · Dwaya

A medication reminder for older people and people with chronic illnesses. The phone rings, the person sees one medicine and presses one large button: **خديت الدواء / J'ai pris mon médicament**.

Languages: Darija, Arabic and French, with right-to-left layout. Android and iOS.

## Privacy

- Everything stays on the phone. There is no account, server, analytics or cloud backup.
- The Android build has **no internet permission**, so the system itself blocks it from sending anything. The build stops if that permission ever comes back.
- The database is encrypted with SQLCipher. The key is random and kept in the Android Keystore or iOS Keychain.
- Medicine photos stay in the app's private folder. They are not encrypted separately.
- Data leaves the phone only when someone presses a button: the doctor's PDF, a call or a text message.
- Deleting the app deletes the data. There is no copy anywhere else.

## Get the APK

Every push to `main` builds one: **Actions → Android APK → latest run → dwaya-apk**. Unzip it, copy `dwaya.apk` to the phone and open it.

The APK is signed with a shared debug key, which is fine for testing. Create your own signing key before giving it to real users or publishing it.

### Build it on your computer

Needs Node 22.13 or later, JDK 17 and Android Studio (for the Android SDK).

```bash
npm ci
npx expo prebuild --platform android
cd android
./gradlew assembleRelease     # Windows: gradlew.bat assembleRelease
```

The APK is in `android/app/build/outputs/apk/release/`.

### Develop with live reload

`DWAYA_DEV=1` keeps the internet permission so the app can load code from your computer. It installs separately as "Dwaya (dev)".

```bash
npx cross-env DWAYA_DEV=1 npx expo prebuild --platform android --clean
npx cross-env DWAYA_DEV=1 npx expo run:android
```

`npm run web` opens a preview in the browser. Reminders do not work there, and the preview data is not encrypted.

## First use on the phone

1. Pick a language and allow notifications.
2. Go to **Help → Family space → Reminders and settings** and press **Test the sound**. Lock the phone and wait 10 seconds.
3. On HONOR, Huawei, Xiaomi and Samsung, also let the app run in the background. On HONOR: Settings → Battery → App launch → Dwaya → manage manually, then turn on all three switches. Menu names vary between versions.

## Test checklist

| Step | Expected |
|---|---|
| Press "Try with examples" | Sample medicines appear, marked as examples, with one due now |
| Tap the green button twice quickly | Only one dose is confirmed |
| Press "I made a mistake" | The dose is waiting again |
| Press "Later" | The phone rings again after 10 minutes and the dose stays unconfirmed |
| Add a medicine due in 3 minutes, close the app, lock the phone | It rings on time |
| Do the same, then restart the phone before the time | It still rings |
| Ignore a dose | It rings again after 10 and 30 minutes, then "not confirmed" after 60 |
| Close and reopen the app | Everything is still there |
| History → report | A PDF opens in the share menu |

Automatic checks: `npm test` and `npm run typecheck`.

## How it works

```
app/            Screens (expo-router)
  (tabs)/       Today, History, Help: all the older person needs
  family/       Medicines, schedule, contacts and settings, with an optional 4-digit code
src/core/       Rules with no phone code: doses, reminder planning, doctor's report
src/db/         SQLite schema and every read and write
src/services/   Notifications, photos, PDF, code, calls
src/i18n/       fr, ary (Darija), ar
src/ui/         Theme, icons, medicine drawings, shared components
tests/          Rules, database, notifications and texts
```

- **Nothing is ever marked as taken automatically.** An unanswered dose is "not confirmed", never "missed".
- **One row per dose.** Its id is medicine + date + time, so a dose cannot exist twice. Only a waiting dose can become taken.
- **History does not change** when a medicine is edited. If a dose already confirmed today is moved to a later hour, the new hour starts tomorrow, so the person is not asked to take it twice.
- **Times are wall-clock times.** 08:00 stays 08:00 after a clock change or a trip, once the app or its background task has run.
- **Reminders** are planned 14 days ahead (fewer on iOS, which allows 64) and compared with what the phone already holds, so none is duplicated. A background task renews them. If the app is not opened for a long time, a last notification asks to open it.

## Limits

- An alert for an unconfirmed dose rings on **this phone**. It then offers a ready-made text message to the family. Alerting another phone automatically would need a server or automatic SMS, and this app deliberately sends nothing by itself.
- "Force stop" in Android settings cancels all reminders until the app is opened again.
- The 141 and 15 emergency numbers are for Morocco (`app/(tabs)/help.tsx`).
- The Darija and Arabic texts should be read by a native speaker, and the safety texts by a health professional, before real use.

This app does not replace medical advice.
