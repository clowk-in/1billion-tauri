<p align="center">
  <a href="https://1billion.clowk.in">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/clowk-in/1billion-tauri/main/.github/assets/logo-white.svg">
      <img src="https://raw.githubusercontent.com/clowk-in/1billion-tauri/main/.github/assets/logo-color.svg" alt="1billion" height="64">
    </picture>
  </a>
</p>

<p align="center">
  <b>Push notifications in a Tauri app, with 1billion.</b><br>
  The official Tauri 2 plugin.
</p>

<p align="center">
  <a href="https://1billion.clowk.in"><b>Website</b></a> ·
  <a href="https://app.1billion.clowk.in"><b>Console</b></a> ·
  <a href="CHANGELOG.md"><b>Changelog</b></a>
</p>

> Push is in closed beta: it works only for the accounts that we turned on.

It asks for the permission, gives the token of the device to your page, and tells it about each push and each
tap, also the tap that opened the app.

| System | |
|---|---|
| iOS 14 or newer | yes, with [1billion-swift](https://github.com/clowk-in/1billion-swift) |
| Android 7 or newer | yes, with [1billion-kotlin](https://github.com/clowk-in/1billion-kotlin) |
| macOS, Windows, Linux | each call answers `unsupported`, so one page works on all |

- **No code in the `AppDelegate` or in `MainActivity`, and no Firebase on iOS.**
- **It never talks to 1billion.** The API key stays in your backend, and your backend registers the token.
- **A "no" of the person is an answer**, not an error.

## Install

The Rust side comes from GitHub, with no account and no token. In `src-tauri/Cargo.toml`:

```toml
[dependencies]
tauri-plugin-onebillion = { git = "https://github.com/clowk-in/1billion-tauri", tag = "v0.1.0" }
```

`cargo update` does not change the tag: to update, write the new one. The page side comes from npm, with the same version:

```bash
pnpm add @clowk/1billion-tauri@0.1.0
```

Add the plugin in `src-tauri/src/lib.rs`:

```rust
tauri::Builder::default()
    .plugin(tauri_plugin_onebillion::init())
```

And its permission in `src-tauri/capabilities/default.json`:

```json
{ "permissions": ["core:default", "onebillion:default"] }
```

### iOS

Add the entitlement in `src-tauri/gen/apple/project.yml`, so that a new project file keeps it, and in the
`.entitlements` file beside it:

```yaml
entitlements:
  path: my-app_iOS/my-app_iOS.entitlements
  properties:
    aps-environment: development
```

Turn on **Push Notifications** for the App ID in the Apple Developer site too. Xcode changes `development` to
`production` when it signs for TestFlight and the App Store.

### Android

In the [Firebase console](https://console.firebase.google.com), make a project and add your app, with the `identifier` of
`tauri.conf.json`. Put its `google-services.json` in `src-tauri/gen/android/app/`. Then change `src-tauri/gen/android/build.gradle.kts`: add the plugin of Google, and the address of our Android library, which
needs no account and no token:

```kotlin
buildscript {
    dependencies {
        classpath("com.google.gms:google-services:4.6.0")
    }
}

allprojects {
    repositories {
        maven("https://clowk-in.github.io/1billion-kotlin") { content { includeGroup("in.clowk") } }
    }
}
```

Add these lines to the blocks that are there: do not replace them.

And in `src-tauri/gen/android/app/build.gradle.kts`:

```kotlin
plugins {
    id("com.google.gms.google-services")
}
```

The service account of the same project goes in the console of 1billion: your app, card **Push**, **Android**. For the
icon of a push and the name of its channel, see
[1billion-kotlin](https://github.com/clowk-in/1billion-kotlin#the-look-of-a-push).

## Ask for the permission

`register()` asks by itself, so most apps need nothing more. To show a screen of your own first, look at the answer and
ask when you want:

```ts
import { permission, requestPermission } from '@clowk/1billion-tauri'

switch (await permission()) {
  case 'prompt':
    // Nobody asked yet. Say why a push is useful, then ask:
    await requestPermission()
    break
  case 'denied':
    // The system does not ask again: only the settings of the phone change it.
    break
  case 'granted':
  case 'unsupported': // a desktop
    break
}
```

`requestPermission()` only asks. To get the token, call `register()`.

## Register the device

Say first why a push is useful, and call `register` after a tap of the person: iOS asks one time only, and Android two.

```ts
import { register } from '@clowk/1billion-tauri'

const device = await register()

if (device) await saveDevice(device) // token, platform and sandbox
```

Your backend knows who is signed in, and registers the device:

```bash
curl https://api.1billion.clowk.in/push/devices \
  -H "Authorization: Bearer $ONEBILLION_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "user_42", "platform": "ios", "token": "<device.token>", "sandbox": true}'
```

Send `device.platform` and `device.sandbox` as they come. `sandbox` is true only for an iOS build from Xcode, and false for
TestFlight, the App Store and Android.

A token can change. So call `register` at each start too, when `permission()` is `granted`. It asks nothing then.

## Pushes and taps

```ts
import { onReceived, onTapped } from '@clowk/1billion-tauri'

await onReceived((push) => refreshBills())
await onTapped((push) => router.push(`/bills/${push.data.bill_id}`))
```

Call `onTapped` when your router is ready: a tap from before waits for it. Each one gives a function that stops it.

## Sign-out

Ask your backend to call `DELETE /push/devices` with the token, and call `unregister()`. Without it, the next person in
this phone can get a push of the one before.

## All the calls

| Call | What |
|---|---|
| `permission()` | `granted`, `denied`, `prompt` or `unsupported` |
| `requestPermission()` | asks the person, and gives the same answers |
| `register()` | asks when needed, and gives `{ token, platform, sandbox }` or `null` |
| `unregister()` | this device stops to receive |
| `onReceived(listener)`, `onTapped(listener)` | `{ title, body, data }` |

An error is a `PushError` with a `code`: `unsupported` or `failed`.

## Good to know

- **`tauri-plugin-notification`** sets itself as the only listener of the notifications of iOS. If you use both, add
  ours after it.
- **A tap comes from outside your app.** On Android, another app can open yours with false data. Use `data` to choose a
  screen, never to do an action by itself.
- **A simulator** of a Mac with Apple silicon gives a real token.

## License

[MIT](LICENSE)
