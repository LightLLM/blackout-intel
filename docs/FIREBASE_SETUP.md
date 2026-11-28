# Firebase / Google Cloud setup (FieldVault Blackout)

This app uses Firebase for:

1. **AI Logic hybrid inference** (Gemini Nano on-device + cloud Gemini with consent)
2. **Firestore observation sync** (IndexedDB ↔ `users/{uid}/observations`)
3. **Anonymous Auth** (device-scoped uid for sync paths)
4. **App Check** (required for AI Logic)

Until `.env` is filled, the UI shows **Firebase AI: env missing**. Local knowledge + document search still work.

## 1. Create a Firebase project

1. Open [Firebase console](https://console.firebase.google.com/)
2. Create project (Google Analytics optional)
3. Add a **Web** app; copy the config object

## 2. Enable services

| Service | Where | Notes |
| --- | --- | --- |
| Authentication → Anonymous | Build → Authentication | Required for Firestore sync |
| Cloud Firestore | Build → Firestore | Start in production mode; deploy `firestore.rules` |
| AI Logic | AI → AI Logic | Gemini Developer API; App Check enforced |
| App Check | Security → App Check | Debug token for localhost; reCAPTCHA Enterprise for prod |

## 3. Local `.env`

In `C:\Users\mnisa\blackout-intel` (or this repo):

```bash
copy .env.example .env
```

Fill:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY=...
VITE_FIREBASE_CLOUD_MODEL=gemini-3.5-flash-lite
```

Restart `npm run dev`. Mission Control should show **Firebase AI: configured**.

## 4. Deploy Firestore rules

```bash
npx firebase-tools login
npx firebase-tools use <your-project-id>
npx firebase-tools deploy --only firestore:rules
```

Rules file: `firestore.rules` (user can only read/write their own `users/{uid}/observations`).

## 5. Sync flow in the app

1. Record observations in Blackout Mode (stay local)
2. Recovery Center → **Mark reviewed**
3. **Sync with Firebase…** → Privacy Gateway consent
4. Pull merges remote → push eligible locals → status becomes `synced`

Offline: sync is blocked; IndexedDB remains source of truth.

## 6. Verify in Google Cloud / Firebase console

- Authentication → users (anonymous uid appears after first sync)
- Firestore → `users/{uid}/observations/{obsId}` documents
- AI Logic / App Check → debug token safelisted for localhost

## Honest status for this agent environment

No Firebase project credentials are configured in the cloud agent secrets store. Sync cannot be live-verified here until you add `.env` on your laptop and complete the console steps above.
