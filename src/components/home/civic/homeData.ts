export interface SimpleOrderStep {
  step: string;
  title: string;
  description: string;
  tone: "pink" | "peach" | "sage";
}

export const SIMPLE_HERO_COPY = {
  badge: "Bánh nhà làm · Đặt trực tuyến dễ dàng",
  headline: "Bánh tươi ngon mỗi ngày cho cả gia đình",
  description:
    "14 món bánh nướng, bánh kem hộp và món mát lạnh với hình ảnh thật, giá bán rõ ràng. Chọn bánh vào giỏ và thanh toán bằng mã QR ngân hàng chỉ trong vài bước.",
  primaryCta: "Chọn bánh ngay",
  secondaryCta: "Tài khoản & Mã giảm giá",
} as const;

export const SIMPLE_ORDERING_STEPS: SimpleOrderStep[] = [
  {
    step: "Bước 1",
    title: "Chọn món vào giỏ",
    description:
      "Bấm nút Thêm vào giỏ dưới món bánh bạn thích. Có thể tăng giảm số lượng tùy ý trước khi đặt.",
    tone: "pink",
  },
  {
    step: "Bước 2",
    title: "Điền địa chỉ & chọn giờ nhận",
    description:
      "Nhập tên, số điện thoại, địa chỉ giao hàng và chọn mã giảm giá sẵn có của tài khoản.",
    tone: "peach",
  },
  {
    step: "Bước 3",
    title: "Quét mã QR ngân hàng (VietQR)",
    description:
      "Quét mã QR đã điền sẵn số tiền và nội dung. Nhận tiền xong đơn tự chuyển sang Đã xác nhận.",
    tone: "sage",
  },
];
