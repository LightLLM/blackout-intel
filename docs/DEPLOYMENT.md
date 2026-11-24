# Deployment

## Local

```bash
# Node >= 24.12.0
npm install
cp .env.example .env   # add Firebase web config when ready
npm run dev            # http://127.0.0.1:4747
```

## Production static host

```bash
npm run build
# deploy dist/ to Firebase Hosting or other free static host
```

### Firebase Hosting (optional)

```bash
npx firebase-tools login
npx firebase-tools init hosting
npx firebase-tools deploy --only hosting
```

## App Check

1. Enforce App Check for AI Logic in Firebase console.
2. For localhost, set debug token flow per official docs.
3. Safelist printed debug token; never commit it.
4. Production: reCAPTCHA Enterprise site key in env.

## CSP note

Host should send a restrictive CSP compatible with Firebase/App Check script needs. Exact directives depend on attestation provider.
