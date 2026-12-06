---
name: zalo-mini-app-deploy
description: >-
  Expose the Z-Attend local backend over HTTPS via Cloudflare Tunnel for real-device Zalo testing,
  and build/deploy the Zalo Mini App bundle to Zalo Cloud using zmp-cli.
  Use this skill when the user asks to test the Mini App on a real phone, set up a tunnel,
  configure Zalo Request Domain whitelisting, or deploy to Zalo Cloud.
---

# Zalo Mini App Real-Device Testing & Deployment

Workflow for testing on physical iOS/Android Zalo apps and deploying `z-attend-saas/student-mini-app/z-attend` to Zalo Cloud (App ID: `2967349394932032579`).

## Prerequisites

- `zmp-cli` installed (`zmp --version`) and authenticated (`zmp login`).
- Backend running locally on port `4000` (`cd z-attend-saas/backend; npm run start:dev`).
- `cloudflared` installed for HTTPS tunneling (Zalo Mini App blocks plain `http://localhost` on mobile).

## Steps

### A. Real-Device Testing via Cloudflare Tunnel

1. **Expose Backend over HTTPS**:
   ```powershell
   cloudflared tunnel --url http://localhost:4000
   ```
   Copy the generated `https://<subdomain>.trycloudflare.com` URL.

2. **Configure Mini App API Endpoint**:
   - Update `z-attend-saas/student-mini-app/z-attend/.env`:
     ```env
     VITE_API_URL=https://<subdomain>.trycloudflare.com/api/v1
     ```

3. **Whitelist Domain in Zalo Portal**:
   - Open `https://mini.zalo.me` -> App `2967349394932032579` -> **Settings / Request Domain**.
   - Add `<subdomain>.trycloudflare.com` to the allowed request domains (and WebSocket domain if using Socket.IO).

4. **Preview on Mobile**:
   - Run `zmp start` in `z-attend-saas/student-mini-app/z-attend`.
   - Scan the preview QR using the Zalo app on a phone logged into a Developer/Tester account on the same Wi-Fi.

### B. Production Build & Deploy to Zalo Cloud

1. **Verify Production Build**:
   ```powershell
   cd z-attend-saas/student-mini-app/z-attend; npm run build
   ```
   Ensure `www/` is generated with zero errors.

2. **Deploy Bundle**:
   ```powershell
   zmp deploy
   ```
   Confirm the new version appears in Zalo Mini App Console (`mini.zalo.me`) under Testing/Release versions.

## Validation

- Never commit `.env` containing `ZMP_TOKEN` or secrets (`.gitignore` must exclude `.env`).
- On mobile, verify native `scanQRCode`, `getLocation`, and `chooseImage` permissions prompt cleanly after the in-app permission explanation modal.
