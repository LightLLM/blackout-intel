# Push FieldVault to SaadPices GitHub (from your Windows laptop)

## Blocker measured from the cloud agent

- Cursor GitHub connection available to this agent: **`LightLLM`** only
- GitHub user **`SaadPices`**: **not found** via API from this environment
- Origin login email observed earlier: `saadpices@gmail.com` (Origin ≠ GitHub)

This agent **cannot** push to a SaadPices GitHub account until that account exists and is authenticated on your machine (or connected to Cursor).

## Push from `C:\Users\mnisa\blackout-intel` (recommended)

### 1. Create the GitHub account/repo (if needed)

1. Sign in at https://github.com (create **SaadPices** if that is the intended login)
2. Create an empty private repo named `blackout-intel` (no README)

### 2. Authenticate GitHub CLI on Windows

```powershell
winget install GitHub.cli
# or: https://cli.github.com/
gh auth login
```

Choose GitHub.com → HTTPS → login as **SaadPices**.

### 3. Pull latest Origin changes, then push to GitHub

```powershell
cd C:\Users\mnisa\blackout-intel
git pull origin main

# Add GitHub remote (adjust owner if your login differs)
git remote add github https://github.com/SaadPices/blackout-intel.git
# If remote exists: git remote set-url github https://github.com/SaadPices/blackout-intel.git

git push -u github main
```

### 4. Confirm

```powershell
gh repo view SaadPices/blackout-intel
```

## Alternative: connect SaadPices GitHub to Cursor

Cursor Settings → GitHub → connect the **SaadPices** account, then ask the agent again to push.
