# Hướng dẫn Cấu hình & Triển khai — Bếp Bánh Cô Tiên

Tài liệu này hướng dẫn cấu hình **VietQR API v2**, **Google OAuth**, **Zoho Mail SMTP**, **PWA Web Push** và triển khai production — hoạt động ngay cả khi **chưa gắn tên miền riêng** (`http://localhost:3000` hoặc URL tạm `https://<project>.vercel.app`).

---

## 1. Cài đặt Dependencies
```bash
npm install
```

## 2. Cấu hình Biến Môi trường (`.env`)
Sao chép `.env.example` thành `.env` (tuyệt đối không commit `.env` lên Git):

### A. Ứng dụng & Database
- `DATABASE_URL`: Chuỗi kết nối PostgreSQL.
- `APP_URL`: URL thực tế đang chạy (ví dụ `http://localhost:3000` khi chạy cục bộ, `https://<ten-app>.vercel.app` khi chưa mua domain, hoặc `https://<domain>` sau khi gắn domain).
- `AUTH_SECRET`: Chuỗi ngẫu nhiên tối thiểu 32 bytes (`openssl rand -hex 32`).

### B. VietQR API v2 (Quét mã tự điền sẵn số tiền + nội dung, nhận tiền tự chuyển Đã xác nhận)
1. Đăng ký tài khoản tại `https://my.vietqr.io` và lấy `x-client-id` + `x-api-key`.
2. Điền vào `.env`:
   - `VIETQR_PROVIDER_CONFIG="vietqr-api-v2"`
   - `VIETQR_API_URL="https://api.vietqr.io/v2/generate"`
   - `VIETQR_CLIENT_ID="<client_id>"`
   - `VIETQR_API_KEY="<api_key>"`
   - `VIETQR_TEMPLATE="compact2"`
   - `BANK_BIN="<mã BIN 6 số>"` (ví dụ `970436` Vietcombank, `970422` MBBank, `970407` Techcombank, `970416` ACB, `970415` VietinBank, `970418` BIDV, `970423` TPBank)
   - `BANK_ACCOUNT_NUMBER="<số tài khoản thật>"`
   - `BANK_ACCOUNT_NAME="<TÊN CHỦ TÀI KHOẢN KHÔNG DẤU>"`
3. Đối soát nhận tiền tự động (Webhook):
   - Trỏ webhook ngân hàng / SePay / Casso / VietQR Pro về `${APP_URL}/api/payments/vietqr/webhook`.
   - Cấu hình `PAYMENT_WEBHOOK_SECRET` (hỗ trợ cả chữ ký HMAC-SHA256 `x-vietqr-signature` lẫn header `Authorization: Apikey <secret>` / `Bearer <secret>` / `Secure-Token`).
   - Khi nhận đủ tiền khớp mã đơn `BBCT...`, hệ thống tự động đánh dấu `PAID`, cộng điểm thưởng và **chuyển thẳng đơn từ `PENDING_CONFIRMATION` sang `CONFIRMED` (Đã xác nhận)**.

### C. Google OAuth 2.0 (Hoạt động không cần domain riêng)
1. Vào Google Cloud Console → **APIs & Services → Credentials → Create OAuth client ID (Web application)**.
2. Thêm:
   - **Authorized JavaScript origins**: `${APP_URL}` (ví dụ `http://localhost:3000` hoặc URL Vercel).
   - **Authorized redirect URIs**: `${APP_URL}/api/auth/google/callback`.
3. Điền `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` vào `.env`.

### D. Zoho Mail SMTP (Dùng ngay với `@zohomail.com` hoặc domain riêng sau này)
1. Đăng nhập tài khoản Zoho → **Security → Multi-Factor Authentication** (bật 2FA) → **App Passwords → Generate New Password**.
2. Điền vào `.env`:
   - `SMTP_HOST="smtp.zoho.com"` (tài khoản Zoho cá nhân) hoặc `"smtppro.zoho.com"` (khi đã gắn domain riêng)
   - `SMTP_PORT="465"`
   - `SMTP_SECURE="true"`
   - `SMTP_USER="<email-zoho-cua-ban>"`
   - `SMTP_PASS="<zoho-app-password>"`
   - `EMAIL_FROM="Bếp Bánh Cô Tiên <email-zoho-cua-ban>"` (phải trùng đúng địa chỉ `SMTP_USER` để Zoho không báo `553 Relaying disallowed`).
3. Vào `/founder/settings` nhấn **"Gửi email kiểm tra Zoho Mail"** để xác nhận gửi thật.

### E. Web Push VAPID Keys
- Sinh bằng `npx web-push generate-vapid-keys` và điền `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.

---

## 3. Database, Migrations & Seed
```bash
npx prisma migrate deploy
npx prisma generate
npm run db:seed
```

## 4. Bootstrap Tài khoản Founder
```bash
npm run db:bootstrap-founder
```

## 5. Build & Khởi chạy Production
```bash
npm run build
npm run start
```

## 6. Backup & Phục hồi Database
- Sao lưu: `npm run db:backup`
- Phục hồi: `node scripts/restore-db.mjs backups/<file>.json`
