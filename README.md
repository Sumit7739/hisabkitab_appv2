# Hisab Kitab

A modern, digital ledger application built with React and Tauri, designed for Android.

## 🚀 Features

- **Digital Ledger**: Track transactions easily.
- **Offline Support**: Works without internet using local storage (Dexie.js).
- **Android App**: Native Android experience powered by Tauri.
- **Modern UI**: Clean, responsive design with Dark Mode support.

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite 7, Tailwind CSS
- **Backend/Native**: Tauri v2 (Rust)
- **Database**: Dexie.js (IndexedDB)
- **State Management**: React Hooks

## 📦 Installation

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd hisabkitab
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

## 📱 Development

### Web Development
To run the web version in your browser:
```bash
npm run dev
```

### Android Development
To run the app on a connected Android device or emulator:
```bash
npm run tauri android dev
```
*Note: Ensure you have Android Studio and SDK installed.*

## 🏗️ Building for Production

To build a signed release APK for Android:

```bash
npm run tauri android build --apk
```

The output APK will be located at:
`src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`

## 🔑 Signing

The project is currently configured with a local keystore for release builds:
- **Keystore**: `src-tauri/gen/android/app/release.jks`
- **Alias**: `key0`
- **Password**: `password`

*Note: For a real production release, generate a secure keystore and update `build.gradle.kts`.*

## 📝 Versioning

Current Version: **2.3.5**
App Identifier: `com.hisabkitab.app`
