import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const EVENT_THEMES = [
  "Giờ Vàng Bánh Nướng",
  "Thứ Hai Ngọt Ngào",
  "Thứ Ba Thơm Lừng",
  "Thứ Tư Tươi Mát",
  "Thứ Năm Rộn Ràng",
  "Thứ Sáu Cuối Tuần",
  "Cuối Tuần Sum Vầy",
  "Chủ Nhật Gia Đình",
  "Tri Ân Khách Quen",
  "Chào Thành Viên Mới",
  "Sinh Nhật Tháng Này",
  "Bữa Xế Văn Phòng",
  "Trà Chiều Thanh Nhẹ",
  "Mùa Thu Dịu Dàng",
  "Đêm Trăng Sum Họp",
  "Giáng Sinh Ấm Áp",
  "Chào Năm Mới",
  "Tết Đoàn Viên",
  "Quốc Tế Phụ Nữ",
  "Ngày Của Mẹ",
  "Ngày Nhà Giáo",
  "Lễ Tình Nhân Ngọt",
  "Combo Bánh Nướng",
  "Combo Bánh Kem",
  "Combo Mát Lành",
];

const EVENT_PERKS = [
  { suffix: "Tặng TiênCoins", bonusCoins: 200, discountPercent: 0, minOrderVnd: 0, badge: "+200 Xu" },
  { suffix: "Nhân Đôi Xu", bonusCoins: 400, discountPercent: 0, minOrderVnd: 120000, badge: "+400 Xu" },
  { suffix: "Ưu Đãi 5%", bonusCoins: 100, discountPercent: 5, minOrderVnd: 150000, badge: "Giảm 5%" },
  { suffix: "Siêu Hội 10%", bonusCoins: 300, discountPercent: 10, minOrderVnd: 250000, badge: "Giảm 10%" },
];

async function main() {
  for (let i = 1; i <= 100; i++) {
    const code = `EVT-${String(i).padStart(3, "0")}`;
    const theme = EVENT_THEMES[(i - 1) % EVENT_THEMES.length];
    const perk = EVENT_PERKS[(i - 1) % EVENT_PERKS.length];
    const round = Math.floor((i - 1) / EVENT_THEMES.length) + 1;
    const title = `${theme} — ${perk.suffix}${round > 1 ? ` (Đợt ${round})` : ""}`;
    const description =
      perk.minOrderVnd > 0
        ? `Áp dụng cho đơn từ ${perk.minOrderVnd.toLocaleString("vi-VN")}đ khi đặt bánh trực tuyến.`
        : "Áp dụng cho mọi đơn hàng khi sự kiện được Chủ bếp bật kích hoạt.";

    await prisma.shoppingEvent.upsert({
      where: { code },
      create: {
        code,
        title,
        description,
        badgeText: perk.badge,
        bonusCoins: perk.bonusCoins,
        discountPercent: perk.discountPercent,
        minOrderVnd: perk.minOrderVnd,
        isActive: i <= 2,
        sortOrder: i,
      },
      update: {
        title,
        description,
        badgeText: perk.badge,
        bonusCoins: perk.bonusCoins,
        discountPercent: perk.discountPercent,
        minOrderVnd: perk.minOrderVnd,
        sortOrder: i,
      },
    });
  }
  console.log("Seeded 100 shopping events (EVT-001 .. EVT-100).");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
