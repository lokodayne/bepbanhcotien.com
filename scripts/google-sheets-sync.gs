/**
 * Google Apps Script — Bếp Bánh Cô Tiên
 * Gắn vào Google Sheet: https://docs.google.com/spreadsheets/d/1rp68rHiKqXgElOLGoMQPGsnGBWRHWN4sMhn4tEzvYpQ/edit
 *
 * Hướng dẫn cài đặt:
 * 1. Mở Google Sheet trên -> Extensions (Tiện ích mở rộng) -> Apps Script.
 * 2. Dán toàn bộ code này vào Code.gs và lưu lại.
 * 3. Điền API_BASE_URL (vd: https://bepbanhcotien.vercel.app) và SYNC_SECRET (giá trị AUTH_SECRET hoặc SHEETS_SYNC_SECRET trên Vercel).
 * 4. Chạy hàm `syncAllFromWebsite()` lần đầu để cấp quyền, sau đó có thể bật Trigger mỗi 5 phút.
 */

const CONFIG = {
  SPREADSHEET_ID: "1rp68rHiKqXgElOLGoMQPGsnGBWRHWN4sMhn4tEzvYpQ",
  API_BASE_URL: "https://bepbanhcotien.vercel.app",
  SYNC_SECRET: "PASTE_YOUR_AUTH_SECRET_OR_SHEETS_SYNC_SECRET_HERE",
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Bếp Bánh Cô Tiên")
    .addItem("Đồng bộ Users, Orders, Products, Vouchers", "syncAllFromWebsite")
    .addToUi();
}

function syncAllFromWebsite() {
  const url = CONFIG.API_BASE_URL.replace(/\/+$/, "") + "/api/founder/sheets-sync";
  const res = UrlFetchApp.fetch(url, {
    method: "get",
    headers: { "x-sync-secret": CONFIG.SYNC_SECRET },
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() !== 200) {
    throw new Error("Sync failed HTTP " + res.getResponseCode() + ": " + res.getContentText());
  }

  const data = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);

  writeTable_(ss, "Users", ["ID", "Họ tên", "Số điện thoại", "Email", "Vai trò", "Trạng thái", "Số đơn", "Tổng chi (đ)", "Điểm thưởng", "Ngày tạo"],
    (data.users || []).map((u) => [u.id, u.name, u.phone, u.email, u.role, u.status, u.totalOrders, u.totalSpentVnd, u.rewardPoints, u.createdAt])
  );

  writeTable_(ss, "Orders", ["Mã đơn", "Trạng thái đơn", "Thanh toán", "Người nhận", "SĐT nhận", "Địa chỉ", "Tổng tiền (đ)", "Voucher", "Món đã đặt", "Ngày đặt"],
    (data.orders || []).map((o) => [o.orderCode, o.status, o.paymentStatus, o.recipientName, o.recipientPhone, o.address, o.totalVnd, o.voucherCode, o.itemsSummary, o.createdAt])
  );

  writeTable_(ss, "Products", ["Slug", "Tên bánh", "Danh mục", "Giá (đ)", "Tồn kho", "Hiển thị"],
    (data.products || []).map((p) => [p.slug, p.name, p.category, p.priceVnd, p.stock, p.isVisible ? "Có" : "Ẩn"])
  );

  writeTable_(ss, "Vouchers", ["Mã", "Tiêu đề", "Loại", "Giá trị", "Đã dùng", "Kích hoạt", "Hết hạn"],
    (data.vouchers || []).map((v) => [v.code, v.title, v.discountType, v.discountValue, v.usedCount, v.isActive ? "Đang bật" : "Tạm tắt", v.expiresAt])
  );
}

function writeTable_(ss, sheetName, headers, rows) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
  sheet.autoResizeColumns(1, headers.length);
}
