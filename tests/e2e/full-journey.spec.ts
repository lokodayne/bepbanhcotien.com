import crypto from "node:crypto";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SHOT_DIR = path.join(
  "C:",
  "Users",
  "Duy Cao Anh",
  ".gemini",
  "antigravity",
  "brain",
  "63a2d538-ecc0-49cc-b6dd-a1515ccb28c0",
  "scratch",
  "screenshots"
);

test.describe("Bếp Bánh Cô Tiên — Full Production E2E Journey", () => {
  test.afterAll(async () => {
    await prisma.$disconnect();
  });

  test("complete customer journey + all 6 reference screenshots + Founder verification", async ({
    page,
    request,
  }, testInfo) => {
    test.setTimeout(90000);
    const isDesktop = testInfo.project.name === "desktop-chrome";
    const email = `e2e_${testInfo.project.name}_${Date.now()}@example.com`;
    const password = "CoTienE2EPassword#2026";
    let createdUserId = "";
    let createdAdminId = "";
    let createdOrderCode = "";

    try {
      // 1. Civic Light Pastel Homepage & 14-item Menu (100% Thuần Việt)
      // Explicitly emulate OS dark mode to verify default light pastel NEVER turns dark-on-dark
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");
      await expect(page.getByText("Bếp Bánh Cô Tiên").first()).toBeVisible();
      await expect(page.getByText("Hương vị nhà làm").first()).toBeVisible();
      // Default theme must be light pastel (no dark class, light footer & page background even on Dark OS)
      await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
      const bgColors = await page.evaluate(() => ({
        bodyBg: getComputedStyle(document.body).backgroundColor,
        footerBg: getComputedStyle(document.querySelector("footer")!).backgroundColor,
      }));
      expect(bgColors.bodyBg).toBe("rgb(255, 249, 245)");
      expect(bgColors.footerBg).toBe("rgb(253, 242, 244)");
      // Top notice ribbon was explicitly removed by Founder
      await expect(page.getByText("Nhận đơn trước 15:00, giao từ 14:00 ngày hôm sau")).toHaveCount(0);
      await page.screenshot({
        path: path.join(SHOT_DIR, isDesktop ? "civic-home-desktop.png" : "civic-home-mobile.png"),
        fullPage: isDesktop,
      });

      await page.goto("/menu");
      await expect(page.getByRole("heading", { name: "Bánh Bò Thốt Nốt Nướng" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Sữa Chua Tổ Yến" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Olong Nhãn Lài" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Tiramisu" })).toBeVisible();
      // Verify all 14 products have loaded photos
      const productImgs = page.locator("article img");
      await expect(productImgs).toHaveCount(14);
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "menu-14-items.png"), fullPage: true });
        // Regression check: soft client navigation back to / must NEVER leave Hero stuck at opacity:0
        await page.getByRole("link", { name: "Trang chủ" }).first().click();
        await page.waitForURL(/\/$/);
        const heroHeading = page.getByRole("heading", { name: "Bánh tươi ngon mỗi ngày cho cả gia đình" });
        await expect(heroHeading).toBeVisible();
        const heroOpacity = await heroHeading.evaluate((el) => {
          let cur: HTMLElement | null = el as HTMLElement;
          while (cur) {
            const op = parseFloat(getComputedStyle(cur).opacity);
            if (op < 0.99) return op;
            cur = cur.parentElement;
          }
          return 1;
        });
        expect(heroOpacity).toBe(1);
      }

      // 2. Register page (Loopli Light Pastel — Email/Password + Google ONLY, 100% Thuần Việt)
      await page.goto("/register");
      await expect(page.getByText("Đăng ký bằng Google")).toBeVisible();
      await expect(page.getByText("Continue with Apple")).toHaveCount(0);
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "loopli-register.png"), fullPage: true });
      }

      await page.fill("#reg-name", "Khách E2E");
      await page.fill("#reg-email", email);
      await page.fill("#reg-pass", password);
      await page.fill("#reg-confirm", password);
      await page.click('button[type="submit"]');
      // Instant registration (no email verification step) redirects straight into Fluenta /dashboard
      await page.waitForURL(/\/dashboard/);

      const dbUser = await prisma.user.findUnique({ where: { email } });
      expect(dbUser).not.toBeNull();
      createdUserId = dbUser!.id;
      expect(dbUser!.emailVerifiedAt).not.toBeNull();

      // 3. Otterly /account & Vouchers (verify 5 welcome gifts)
      await page.goto("/account");
      await expect(page.getByRole("heading", { name: "Khách E2E" })).toBeVisible();
      await expect(page.getByText("Thống kê tài khoản")).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "otterly-account.png"), fullPage: true });
      }

      await page.goto("/vouchers");
      await expect(page.getByText("WELCOME15-").first()).toBeVisible();
      await expect(page.getByText("FREESHIP-").first()).toBeVisible();

      // 4. Cordial /account/settings
      await page.goto("/account/settings");
      await expect(page.getByRole("heading", { name: "Hồ sơ cá nhân" })).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "cordial-settings.png"), fullPage: true });
      }

      // 5. Add to cart & Checkout (ONLY VietQR)
      await page.goto("/menu");
      const addButtons = page.getByRole("button", { name: "Thêm vào giỏ" });
      await addButtons.first().click();
      await expect(page.getByText("Đã thêm").first()).toBeVisible();

      await page.goto("/checkout");
      await expect(page.getByText("VietQR — Chuyển khoản ngân hàng bằng mã QR")).toBeVisible();
      await expect(page.getByText("MoMo")).toHaveCount(0);
      await expect(page.getByText("COD")).toHaveCount(0);

      await page.getByLabel("Tên người nhận").fill("Nguyễn E2E");
      await page.getByLabel("Số điện thoại").fill("0989223122");
      await page.getByLabel("Địa chỉ chi tiết (Số nhà, tên đường)").fill("123 Nguyễn Huệ");
      await page.getByRole("button", { name: /Đặt hàng/ }).click();

      await page.waitForURL(/\/orders\/BBCT-/);
      createdOrderCode = page.url().split("/orders/")[1];

      // 6. Thistlewick Order Detail + Exact Support + Parley Feedback
      await expect(page.getByText(createdOrderCode).first()).toBeVisible();
      await expect(page.getByText("VietQR — Chuyển khoản ngân hàng")).toBeVisible();

      // Verify webhook marks PAID
      const payment = await prisma.payment.findFirst({
        where: { order: { orderCode: createdOrderCode } },
      });
      const webhookBody = JSON.stringify({
        externalTxId: `E2E-TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        transferContent: payment!.transferContent,
        amountVnd: payment!.amountVnd,
      });
      const secret = process.env.PAYMENT_WEBHOOK_SECRET || "bepbanh_dev_webhook_secret_1f2e3d4c5b6a7980";
      const sig = crypto.createHmac("sha256", secret).update(webhookBody).digest("hex");
      const whRes = await request.post("/api/payments/vietqr/webhook", {
        headers: { "content-type": "application/json", "x-vietqr-signature": sig },
        data: webhookBody,
      });
      expect(whRes.status()).toBe(200);
      const whJson = await whRes.json();
      expect(whJson.orderStatus).toBe("CONFIRMED");
      expect(whJson.autoConfirmed).toBe(true);

      await page.reload();
      await expect(page.getByText("Đã thanh toán").first()).toBeVisible();
      await expect(page.getByText("Đã xác nhận").first()).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "thistlewick-order-detail.png"), fullPage: true });
      }

      // Exact Support text check
      await page.getByRole("button", { name: /Liên hệ hỗ trợ/ }).click();
      await expect(page.getByText("Nhắn tin sđt 0989223122 để hỗ trợ")).toBeVisible();
      await page.getByRole("button", { name: "Đóng" }).first().click();

      // Parley Feedback modal
      await page.getByRole("button", { name: /Đánh giá/ }).click();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "parley-feedback.png") });
      }
      await page.locator("textarea").first().fill("Bánh rất thơm ngon, đóng gói cẩn thận!");
      await page.getByRole("button", { name: "Gửi đánh giá" }).click();
      await expect(page.getByText("Cảm ơn bạn đã gửi đánh giá")).toBeVisible();

      // 7. Fluenta Light Pastel Customer Dashboard + Grid List #41 (/dashboards)
      await page.goto("/dashboard");
      await expect(page.getByText("Tổng đã chi tiêu")).toBeVisible();
      await expect(page.getByText("Mã giảm giá đang có")).toBeVisible();
      await page.screenshot({
        path: path.join(SHOT_DIR, isDesktop ? "fluenta-dashboard-customer.png" : "fluenta-dashboard-mobile.png"),
        fullPage: true,
      });

      await page.goto("/dashboards");
      await expect(page.getByRole("heading", { name: "Bảng điều khiển" })).toBeVisible();
      await expect(page.getByText("Chi tiêu cá nhân")).toBeVisible();
      await expect(page.getByText("Mã giảm giá của tôi")).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "grid-list-41-customer.png"), fullPage: true });
      } else {
        await page.screenshot({ path: path.join(SHOT_DIR, "grid-list-41-mobile.png"), fullPage: true });
      }

      // Test live search + empty state + reset on Grid List #41
      const glSearch = page.getByLabel("Tìm kiếm bảng");
      await glSearch.fill("khongtontai_xyz");
      await expect(page.getByText("Xóa bộ lọc")).toBeVisible();
      await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
      await expect(page.getByText("Chi tiêu cá nhân")).toBeVisible();

      // 8. PWA Manifest, /install & Mandatory First-Launch PWA Notification Gate
      const manifestRes = await request.get("/manifest.webmanifest");
      expect(manifestRes.status()).toBe(200);
      const manifestJson = await manifestRes.json();
      expect(manifestJson.start_url).toBe("/?source=pwa");

      await page.goto("/install");
      await expect(page.getByRole("heading", { name: "Cài đặt ứng dụng", exact: true })).toBeVisible();

      // Verify mandatory blocking PWA notification permission gate on first launch (?source=pwa)
      await page.addInitScript(() => {
        Object.defineProperty(window, "Notification", {
          configurable: true,
          value: {
            get permission() {
              return (window.sessionStorage.getItem("__e2e_notif_perm") || "default") as NotificationPermission;
            },
            requestPermission: async () => {
              window.sessionStorage.setItem("__e2e_notif_perm", "granted");
              return "granted" as NotificationPermission;
            },
          },
        });
      });
      await page.goto("/?source=pwa");
      const gate = page.getByRole("alertdialog");
      await expect(gate).toBeVisible();
      await expect(gate.getByText("Bật thông báo để tiếp tục sử dụng ứng dụng")).toBeVisible();
      // Pressing Escape must NOT dismiss the mandatory gate
      await page.keyboard.press("Escape");
      await expect(gate).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "pwa-notification-gate.png") });
      }
      // Clicking accept unlocks the app
      await gate.getByRole("button", { name: "Chấp nhận và bật thông báo" }).click();
      await expect(gate).toHaveCount(0);

      // 9. Admin login (no 2FA) & Fluenta Light Pastel Admin Dashboard
      await page.request.post("/api/auth/logout");
      const adminEmail = `e2e_admin_${testInfo.project.name}_${Date.now()}@example.com`;
      const adminPass = "CoTienAdminE2E#2026";
      const { hashPassword } = await import("../../src/lib/security/password");
      const tempAdmin = await prisma.user.create({
        data: {
          email: adminEmail,
          name: "Quản trị E2E",
          role: "ADMIN",
          status: "ACTIVE",
          passwordHash: hashPassword(adminPass),
          emailVerifiedAt: new Date(),
          customerProfile: { create: { appearance: "light" } },
          rewardAccount: { create: { balancePoints: 0 } },
          notificationPreference: { create: {} },
        },
      });
      createdAdminId = tempAdmin.id;

      await page.goto("/login");
      await page.fill("#login-email", adminEmail);
      await page.fill("#login-password", adminPass);
      await page.click('button[type="submit"]');
      await page.waitForURL(/\/founder/);
      await expect(page.getByText("Doanh thu đã thanh toán")).toBeVisible();
      if (isDesktop) {
        await page.screenshot({ path: path.join(SHOT_DIR, "fluenta-dashboard-admin.png"), fullPage: true });
        await page.goto("/dashboards");
        await expect(page.getByText("Doanh thu VietQR")).toBeVisible();
        await expect(page.getByText("Thực đơn 14 sản phẩm")).toBeVisible();
        await page.screenshot({ path: path.join(SHOT_DIR, "grid-list-41-admin.png"), fullPage: true });
      }
    } finally {
      if (createdOrderCode) {
        await prisma.order.deleteMany({ where: { orderCode: createdOrderCode } });
      }
      if (createdUserId) {
        await prisma.voucher.deleteMany({ where: { ownerUserId: createdUserId } });
        await prisma.user.deleteMany({ where: { id: createdUserId } });
      }
      if (createdAdminId) {
        await prisma.user.deleteMany({ where: { id: createdAdminId } });
      }
    }
  });
});
