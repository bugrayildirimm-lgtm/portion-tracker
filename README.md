# Portion Tracker

A mobile-first portion tracking web app. Track daily food portions, log hunger/energy levels, and review weekly consistency.

## Deploy to Vercel (5 minutes)

### 1. Push to GitHub

```bash
# Create a new repo on github.com, then:
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/portion-tracker.git
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"**
3. Import your `portion-tracker` repo
4. Vercel auto-detects Vite - just click **"Deploy"**
5. Wait ~60 seconds, you'll get a URL like `portion-tracker-abc.vercel.app`

### 3. Add to Home Screen (iPhone/Android)

**iPhone (Safari):**
- Open your Vercel URL in Safari
- Tap the Share button (square with arrow)
- Tap "Add to Home Screen"
- Name it "Portions" and tap Add

**Android (Chrome):**
- Open your Vercel URL in Chrome
- Tap the three-dot menu
- Tap "Add to Home screen"

That's it. It will look and feel like a native app on your phone.

## Local Development

```bash
npm install
npm run dev
```

## Tech

- Vite + React
- localStorage for persistence (data stays on your device)
- PWA manifest for home screen install
- Zero backend, zero accounts, zero tracking
