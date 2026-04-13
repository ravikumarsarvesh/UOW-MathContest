# 📱 Turn Your Vercel Site into an Android App

Your site is already live on Vercel. Here's how to make it a real Android app.

---

## Step 0: Generate App Icons (Required)

1. Open `generate-icons.html` in your browser (just double-click it)
2. Click all 4 download buttons to save the PNG icons
3. Place them in this `deploy/` folder:
   - `icon-192.png`
   - `icon-512.png`
   - `icon-maskable-192.png`
   - `icon-maskable-512.png`
4. Push to GitHub → Vercel auto-deploys

---

## Option A: PWABuilder (Easiest — No Coding)

1. Go to **[pwabuilder.com](https://www.pwabuilder.com)**
2. Enter your Vercel URL (e.g. `https://your-app.vercel.app`)
3. It scans your manifest + service worker
4. Click **"Package for stores"** → choose **Android**
5. Download the generated APK/AAB
6. Transfer the APK to your phone and install it
   - Or publish to Google Play (requires $25 one-time developer fee)

### What you get:
- Real Android app icon on home screen
- Full-screen (no browser bar)
- Shows in app switcher like any other app
- Can be shared as an APK file

---

## Option B: Bubblewrap CLI (More Control)

### Prerequisites
- Node.js 14+
- Java JDK 11+

### Steps

```bash
# Install bubblewrap
npm install -g @anthropic/bubblewrap-cli
# OR
npm install -g @nicolo-ribaudo/bubblewrap-cli

# Initialize project (run from any folder)
npx @nicolo-ribaudo/bubblewrap-cli init --manifest https://YOUR-APP.vercel.app/manifest.json

# Follow the prompts:
# - App name: UW Math Contests
# - Package ID: com.uwmath.contests
# - Accept defaults for everything else

# Build the APK
npx @nicolo-ribaudo/bubblewrap-cli build

# Output: app-release-signed.apk
```

Transfer `app-release-signed.apk` to your phone and install.

---

## Option C: Android Studio (Full Native Wrapper)

If you want maximum control, create a TWA project in Android Studio:

1. Install [Android Studio](https://developer.android.com/studio)
2. Create new project → Empty Activity
3. Follow Google's TWA guide: https://developers.google.com/codelabs/pwa-in-play

---

## Quick Install on Phone (No Play Store)

After generating the APK from Option A or B:

1. Transfer APK to phone (email, Google Drive, USB cable)
2. On your phone: Settings → Security → Enable "Install from unknown sources"
3. Open the APK file → Install
4. Done! App appears on your home screen

---

## Publishing to Google Play Store

If you want it on the actual Play Store:

1. Create a [Google Play Developer account](https://play.google.com/console) ($25 one-time)
2. Use the AAB (Android App Bundle) from PWABuilder, not the APK
3. Create a new app in Play Console
4. Upload the AAB
5. Fill in store listing (screenshots, description, etc.)
6. Submit for review (takes 1-7 days)

---

## Digital Asset Links (Required for TWA)

For the app to show full-screen without the browser bar, you need to verify
ownership. Create this file on your Vercel site:

**File: `deploy/.well-known/assetlinks.json`**

PWABuilder and Bubblewrap will give you the SHA-256 fingerprint to put here.
The file is already created — just update the fingerprint after generating your APK.

---

## Recommended Path

**For personal use:** Option A (PWABuilder) → install APK directly
**For Play Store:** Option A (PWABuilder) → upload AAB to Play Console
