import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="rounded-full bg-[#F6DDE0] p-4 text-[#10083F] mb-4">
        <WifiOff className="h-8 w-8" />
      </div>
      <h1 className="font-serif-heading text-3xl font-bold text-[var(--text-primary)]">Bạn đang ngoại tuyến</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
        Kết nối mạng hiện đang gián đoạn. Vui lòng kiểm tra Wi-Fi hoặc 4G để tiếp tục đặt bánh tại
        Bếp Bánh Cô Tiên.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center rounded-full bg-[#10083F] px-6 text-sm font-semibold text-white"
      >
        Thử tải lại trang chủ
      </Link>
    </div>
  );
}
