/**
 * Google Apps Script — Bếp Bánh Cô Tiên
 * Gắn vào Google Sheet: https://docs.google.com/spreadsheets/d/1rp68rHiKqXgElOLGoMQPGsnGBWRHWN4sMhn4tEzvYpQ/edit
 *
 * Tự động đồng bộ 5 tab: Tổng quan (tab đầu tiên), Users, Orders, Products, Vouchers.
 * Chạy `enableAutoSyncEveryMinute()` 1 lần để tự động cập nhật mỗi 1 phút!
 */

const CONFIG = {
  SPREADSHEET_ID: "1rp68rHiKqXgElOLGoMQPGsnGBWRHWN4sMhn4tEzvYpQ",
  API_BASE_URL: "https://bepbanhcotien.vercel.app",
  SYNC_SECRET: "PASTE_YOUR_AUTH_SECRET_OR_SHEETS_SYNC_SECRET_HERE",
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Bếp Bánh Cô Tiên")
    .addItem("Đồng bộ ngay (Users, Orders, Products, Vouchers)", "syncAllFromWebsite")
    .addItem("Bật tự động đồng bộ mỗi 1 phút", "enableAutoSyncEveryMinute")
    .addToUi();
}

function enableAutoSyncEveryMinute() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "syncAllFromWebsite") {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger("syncAllFromWebsite").timeBased().everyMinutes(1).create();
  syncAllFromWebsite();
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

  const users = data.users || [];
  const orders = data.orders || [];
  const products = data.products || [];
  const vouchers = data.vouchers || [];
  const paidRevenue = orders.reduce(function (sum, o) {
    return sum + (o.paymentStatus === "PAID" ? Number(o.totalVnd || 0) : 0);
  }, 0);

  // Ghi bảng Tổng quan ngay trên tab đầu tiên để mở lên thấy số liệu ngay
  const firstSheet = ss.getSheets()[0];
  if (firstSheet && firstSheet.getName() === "Trang tính1") {
    firstSheet.setName("Tổng quan");
  }
  const overviewName = firstSheet ? firstSheet.getName() : "Tổng quan";
  if (overviewName !== "Users" && overviewName !== "Orders" && overviewName !== "Products" && overviewName !== "Vouchers") {
    writeTable_(ss, overviewName, ["Chỉ số hệ thống Bếp Bánh Cô Tiên", "Giá trị"], [
      ["Cập nhật lần cuối (Giờ VN)", formatVnTime_(data.syncedAt)],
      ["Tổng tài khoản (Users)", users.length],
      ["Tổng đơn hàng (Orders)", orders.length],
      ["Doanh thu đã thanh toán (VNĐ)", paidRevenue],
      ["Số món thực đơn (Products)", products.length],
      ["Số mã khuyến mãi (Vouchers)", vouchers.length],
      ["Website", CONFIG.API_BASE_URL],
    ]);
  }

  writeTable_(
    ss,
    "Users",
    ["ID", "Họ tên", "Số điện thoại", "Email", "Vai trò", "Trạng thái", "Số đơn", "Tổng chi (đ)", "Điểm thưởng", "Ngày tạo"],
    users.map(function (u) {
      return [
        u.id,
        u.name,
        u.phone ? "'" + u.phone : "",
        u.email,
        u.role,
        u.status,
        u.totalOrders,
        u.totalSpentVnd,
        u.rewardPoints,
        formatVnTime_(u.createdAt),
      ];
    })
  );

  writeTable_(
    ss,
    "Orders",
    ["Mã đơn", "Trạng thái đơn", "Thanh toán", "Người nhận", "SĐT nhận", "Địa chỉ", "Tổng tiền (đ)", "Voucher", "Món đã đặt", "Ngày đặt"],
    orders.map(function (o) {
      return [
        o.orderCode,
        o.status,
        o.paymentStatus,
        o.recipientName,
        o.recipientPhone ? "'" + o.recipientPhone : "",
        o.address,
        o.totalVnd,
        o.voucherCode,
        o.itemsSummary,
        formatVnTime_(o.createdAt),
      ];
    })
  );

  writeTable_(
    ss,
    "Products",
    ["Slug", "Tên bánh", "Danh mục", "Giá (đ)", "Tồn kho", "Hiển thị"],
    products.map(function (p) {
      return [p.slug, p.name, p.category, p.priceVnd, p.stock, p.isVisible ? "Có" : "Ẩn"];
    })
  );

  writeTable_(
    ss,
    "Vouchers",
    ["Mã", "Tiêu đề", "Loại", "Giá trị", "Đã dùng", "Kích hoạt", "Hết hạn"],
    vouchers.map(function (v) {
      return [
        v.code,
        v.title,
        v.discountType,
        v.discountValue,
        v.usedCount,
        v.isActive ? "Đang bật" : "Tạm tắt",
        formatVnTime_(v.expiresAt),
      ];
    })
  );
}

function formatVnTime_(iso) {
  if (!iso) return "";
  try {
    return Utilities.formatDate(new Date(iso), "Asia/Ho_Chi_Minh", "dd/MM/yyyy HH:mm");
  } catch (e) {
    return String(iso);
  }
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
