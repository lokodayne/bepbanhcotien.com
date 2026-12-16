import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/primitives";
import { formatVnd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PoliciesPage() {
  const [store, delivery] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
    prisma.deliveryConfiguration.findUnique({ where: { id: "default" } }),
  ]);

  const slots = Array.isArray(delivery?.deliverySlotsJson)
    ? (delivery.deliverySlotsJson as string[])
    : ["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-serif-heading text-4xl font-bold">Chính sách đặt bánh &amp; Thanh toán</h1>

      <Card className="p-6 space-y-3">
        <h2 className="font-serif-heading text-2xl font-bold">1. Thời gian nhận đơn &amp; Giao hàng</h2>
        <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1.5">
          <li>Múi giờ áp dụng: <strong>{delivery?.timezone || "Asia/Ho_Chi_Minh"}</strong>.</li>
          <li>Nhận đơn trước <strong>{delivery?.cutoffTime || "15:00"}</strong> để giao từ <strong>{delivery?.nextDayStartTime || "14:00"}</strong> ngày hôm sau.</li>
          <li>Khung giờ giao hiện có: <strong>{slots.join(", ")}</strong>.</li>
          <li>Phí giao hàng cơ bản: <strong>{formatVnd(delivery?.baseShippingFeeVnd ?? 25000)}</strong>.</li>
        </ul>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-serif-heading text-2xl font-bold">2. Phương thức thanh toán</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Bếp Bánh Cô Tiên chỉ hỗ trợ duy nhất phương thức thanh toán <strong>VietQR — Chuyển khoản ngân hàng</strong>.
          Đơn hàng chỉ chuyển sang trạng thái Đã thanh toán sau khi hệ thống hoặc Founder/Admin xác minh giao dịch thực tế.
        </p>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-serif-heading text-2xl font-bold">3. Hủy đơn &amp; Hoàn tiền</h2>
        <ul className="list-disc pl-5 text-sm text-[var(--text-secondary)] space-y-1.5">
          <li>Khách hàng có thể hủy đơn khi đơn đang Chờ xác nhận hoặc Đã xác nhận nhưng chưa bắt đầu chuẩn bị.</li>
          <li>Phí hủy đơn theo cấu hình hiện tại: <strong>{formatVnd(store?.cancellationFeeVnd ?? 0)}</strong> (0đ nếu lỗi thuộc về cửa hàng).</li>
          <li>
            <strong>Hướng dẫn hoàn tiền:</strong> Muốn hoàn tiền vui lòng nhắn{" "}
            <a
              href="https://zalo.me/0989223122"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#10083F] dark:text-[#F8C9D0] underline"
            >
              0989223122 Zalo
            </a>{" "}
            và gửi màn hình chụp đến Zalo.
          </li>
        </ul>
      </Card>
    </div>
  );
}
