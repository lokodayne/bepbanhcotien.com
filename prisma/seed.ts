import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: "banh-nuong", name: "BÁNH NƯỚNG", sortOrder: 1 },
  { slug: "banh-kem", name: "BÁNH KEM", sortOrder: 2 },
  { slug: "mat-lanh", name: "MÁT LÀNH", sortOrder: 3 },
];

const PRODUCTS = [
  // BÁNH NƯỚNG
  {
    categorySlug: "banh-nuong",
    slug: "banh-bo-thot-not-nuong",
    name: "Bánh Bò Thốt Nốt Nướng",
    priceVnd: 100000,
    description: "Ổ 500gr kèm nước cốt dừa",
    isFeatured: true,
    sortOrder: 1,
  },
  {
    categorySlug: "banh-nuong",
    slug: "castella-phomai",
    name: "Castella PhôMai",
    priceVnd: 90000,
    description: "Phô mai Cheddar & Parmesan",
    isFeatured: true,
    sortOrder: 2,
  },
  {
    categorySlug: "banh-nuong",
    slug: "bong-lan-trung-muoi",
    name: "Bông Lan Trứng Muối",
    priceVnd: 80000,
    description: "Phô mai, trứng muối, chà bông",
    isFeatured: true,
    sortOrder: 3,
  },
  {
    categorySlug: "banh-nuong",
    slug: "banh-mi-hoa-cuc",
    name: "Bánh Mì Hoa Cúc",
    priceVnd: 80000,
    description: "Ổ 300gr",
    isFeatured: false,
    sortOrder: 4,
  },
  {
    categorySlug: "banh-nuong",
    slug: "flan-gato",
    name: "Flan Gato",
    priceVnd: 50000,
    isFeatured: false,
    sortOrder: 5,
  },
  {
    categorySlug: "banh-nuong",
    slug: "cake-chuoi-healthy",
    name: "Cake Chuối Healthy",
    priceVnd: 60000,
    isFeatured: false,
    sortOrder: 6,
  },
  {
    categorySlug: "banh-nuong",
    slug: "cake-tao-hanh-nhan",
    name: "Cake Táo Hạnh Nhân",
    priceVnd: 70000,
    isFeatured: false,
    sortOrder: 7,
  },
  // BÁNH KEM
  {
    categorySlug: "banh-kem",
    slug: "tiramisu",
    name: "Tiramisu",
    priceVnd: 80000,
    description: "Hộp 400ml",
    isFeatured: true,
    sortOrder: 8,
  },
  {
    categorySlug: "banh-kem",
    slug: "matchamisu",
    name: "Matchamisu",
    priceVnd: 80000,
    description: "Hộp 400ml",
    isFeatured: true,
    sortOrder: 9,
  },
  {
    categorySlug: "banh-kem",
    slug: "olong-nhan-lai",
    name: "Olong Nhãn Lài",
    priceVnd: 70000,
    description: "Hộp 400ml",
    isFeatured: true,
    sortOrder: 10,
  },
  // MÁT LÀNH
  {
    categorySlug: "mat-lanh",
    slug: "tau-hu-singapore",
    name: "Tàu Hủ Singapore",
    priceVnd: 13000,
    description: "Hộp 150ml",
    isFeatured: false,
    sortOrder: 11,
  },
  {
    categorySlug: "mat-lanh",
    slug: "sua-chua",
    name: "Sữa Chua",
    priceVnd: 12000,
    description: "Hộp 100ml",
    isFeatured: false,
    sortOrder: 12,
  },
  {
    categorySlug: "mat-lanh",
    slug: "sua-chua-pho-mai",
    name: "Sữa Chua Phô Mai",
    priceVnd: 12000,
    description: "Hộp 100ml",
    isFeatured: false,
    sortOrder: 13,
  },
  {
    categorySlug: "mat-lanh",
    slug: "sua-chua-to-yen",
    name: "Sữa Chua Tổ Yến",
    priceVnd: 40000,
    isFeatured: false,
    sortOrder: 14,
  },
];

async function main() {
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      storeName: "Bếp Bánh Cô Tiên",
      slogan: "Homemade Flavors",
      logoUrl: "/brand/logo.png",
      phone: "0989223122",
      email: "admin@bepbanhcotien.com",
      website: process.env.APP_URL || "",
      vatPercent: 0,
      cancellationFeeVnd: 0,
      welcomeVoucherDays: 30,
      slaCompensationDays: 30,
      pointsPer10kVnd: 1,
    },
    update: {
      logoUrl: "/brand/logo.png",
    },
  });

  await prisma.deliveryConfiguration.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      timezone: "Asia/Ho_Chi_Minh",
      cutoffTime: "15:00",
      nextDayStartTime: "14:00",
      baseShippingFeeVnd: 25000,
      surchargeVnd: 0,
      slaGraceMinutes: 30,
      deliverySlotsJson: ["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"],
    },
    update: {},
  });

  const roles: Array<{ code: UserRole; name: string; description: string }> = [
    { code: UserRole.FOUNDER, name: "Founder", description: "Toàn quyền hệ thống, cấu hình ngân hàng, nhân sự và bảo mật." },
    { code: UserRole.ADMIN, name: "Admin", description: "Quản lý đơn hàng, thanh toán, sản phẩm, khách hàng và voucher." },
    { code: UserRole.STAFF, name: "Staff", description: "Xử lý đơn hàng và hỗ trợ phản hồi khách hàng." },
    { code: UserRole.CUSTOMER, name: "Customer", description: "Khách hàng mua bánh và quản lý tài khoản cá nhân." },
  ];

  for (const r of roles) {
    await prisma.staffRole.upsert({
      where: { code: r.code },
      create: r,
      update: { name: r.name, description: r.description },
    });
  }

  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const row = await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        name: cat.name,
        sortOrder: cat.sortOrder,
        isVisible: true,
      },
      update: {
        name: cat.name,
        sortOrder: cat.sortOrder,
      },
    });
    categoryMap.set(cat.slug, row.id);
  }

  for (const item of PRODUCTS) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) throw new Error(`Missing category ${item.categorySlug}`);

    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      create: {
        categoryId,
        slug: item.slug,
        name: item.name,
        priceVnd: item.priceVnd,
        description: "description" in item ? item.description : null,
        isVisible: true,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
        imageStatus: "PENDING_REVIEW",
        pinterestSearchUrl: null,
      },
      update: {
        categoryId,
        name: item.name,
        priceVnd: item.priceVnd,
        description: "description" in item ? item.description : undefined,
        sortOrder: item.sortOrder,
        pinterestSearchUrl: null,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      create: {
        productId: product.id,
        stock: 20,
        trackInventory: true,
      },
      update: {},
    });
  }

  console.log(`[seed] Seeded ${CATEGORIES.length} categories and ${PRODUCTS.length} official products.`);
}

main()
  .catch((err) => {
    console.error("[seed] Error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
