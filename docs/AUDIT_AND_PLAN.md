# Project Audit & Architecture Plan — Bếp Bánh Cô Tiên

## 1. Initial Workspace Audit
- **Directory**: `c:\Users\Duy Cao Anh\Desktop\bepbanh`
- **State at audit**: Empty directory (0 files, no `.git`, no `package.json`, no legacy backend/frontend).
- **Live domain check**: `https://bepbanhcotien.com` did not resolve in DNS at audit time.
- **Official Logo Asset**: No logo image file was present in the workspace. Per Rule 9 & §3.1, no fake emblem was drawn; a centralized `<BrandLogo />` component displays the uploaded official logo (`StoreSettings.logoUrl` or `/brand/logo.{png,webp,svg}`) when provided, and otherwise renders an honest typographic lockup (`Bếp Bánh Cô Tiên · Homemade Flavors`) with an uploader in `/founder/settings`.

## 2. Technology Stack & Architecture
- **Framework**: Next.js 15 (App Router, React 19, TypeScript)
- **Styling**: Tailwind CSS v4 + CSS custom properties (`#10083F`, `#F6DDE0`, `#F8C9D0`, `#FFFFFF`, `#FFF9F5`, `#A2AD55`, `#252033`)
- **Motion**: `motion` (Framer Motion v12) respecting `prefers-reduced-motion`
- **Database**: PostgreSQL + Prisma ORM v6 (real local PostgreSQL via `embedded-postgres` in dev/test; managed PostgreSQL in production)
- **Authentication**: Google OAuth 2.0 + Email/Password (Node 24 native `crypto.argon2` Argon2id), DB-backed hashed session tokens, email verification before welcome gifts, single-use forgot/reset password, safe account linking, optional RFC 6238 TOTP 2FA for Founder
- **Payment**: VietQR (NAPAS 247 EMVCo IBFT payload + CRC-16/CCITT-FALSE + local QR rendering + HMAC-verified idempotent webhook + Founder/Admin manual verification)
- **PWA**: Web App Manifest + Service Worker (excludes `/api`, `/founder`, `/account`, `/orders`, `/checkout`, `/cart`, `/login`, `/register`), `/offline` fallback, device-aware `/install`
- **Testing**: Vitest (Unit & DB Integration) + Playwright (Desktop & Mobile Chrome E2E)
