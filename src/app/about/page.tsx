import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Card } from "@/components/ui/primitives";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-4">
        <BrandLogo size="lg" href="" />
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] pt-1">
          Giới thiệu Bếp Bánh Cô Tiên
        </h1>
        <p className="text-[16px] text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          Bếp Bánh Cô Tiên chuẩn bị 14 món bánh nhà làm chia thành 3 nhóm quen thuộc. Mọi đơn hàng
          đều đặt trực tuyến với giá bán công khai và thanh toán qua mã QR ngân hàng (VietQR).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card className="p-5 space-y-2">
          <h2 className="font-display text-lg font-extrabold">Bánh Nướng (7 món)</h2>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
            Bánh Bò Thốt Nốt Nướng, Castella PhôMai, Bông Lan Trứng Muối, Bánh Mì Hoa Cúc, Flan
            Gato, Cake Chuối Healthy và Cake Táo Hạnh Nhân.
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <h2 className="font-display text-lg font-extrabold">Bánh Kem (3 món)</h2>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
            Tiramisu, Matchamisu và Olong Nhãn Lài đóng hộp 400ml gọn gàng, vị ngọt dịu dễ ăn.
          </p>
        </Card>
        <Card className="p-5 space-y-2">
          <h2 className="font-display text-lg font-extrabold">Mát Lành (4 món)</h2>
          <p className="text-[14.5px] text-[var(--text-secondary)] leading-relaxed">
            Tàu Hủ Singapore (150ml), Sữa Chua, Sữa Chua Phô Mai (100ml) và Sữa Chua Tổ Yến.
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          href="/menu"
          className="group inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#10083F] px-6 text-[15px] font-bold text-white hover:bg-[#1D125E] transition-colors dark:bg-[#F6DDE0] dark:text-[#10083F]"
        >
          Xem thực đơn 14 món
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
        <a
          href="tel:0989223122"
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-6 text-[15px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
        >
          <Phone className="h-4 w-4" />
          Gọi hỗ trợ 0989 223122
        </a>
      </div>
    </div>
  );
}
