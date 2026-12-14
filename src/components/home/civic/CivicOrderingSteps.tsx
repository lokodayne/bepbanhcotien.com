import Link from "next/link";
import { MessageSquare, Phone } from "lucide-react";
import { SIMPLE_ORDERING_STEPS, SimpleOrderStep } from "./homeData";

const STEP_SURFACE: Record<SimpleOrderStep["tone"], string> = {
  pink: "bg-[#FDF2F4] border-[#EABAC2]/60 dark:bg-[#241D35] dark:border-white/10",
  peach: "bg-[#FFF3E8] border-[#F3D9C0]/80 dark:bg-[#28202E] dark:border-white/10",
  sage: "bg-[#EEF2DA]/85 border-[#C8D394]/70 dark:bg-[#20271A] dark:border-white/10",
};

export function CivicOrderingSteps() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            Cách đặt bánh trong 3 bước
          </h2>
          <p className="text-[15px] text-[var(--text-secondary)]">
            Đơn giản, rõ ràng cho mọi thành viên trong gia đình.
          </p>
        </div>
        <Link
          href="/policies"
          className="text-sm font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline"
        >
          Xem quy định giao hàng &amp; đổi trả →
        </Link>
      </div>

      {/* 3 Clean Pastel Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {SIMPLE_ORDERING_STEPS.map((item) => (
          <div
            key={item.step}
            className={`rounded-[22px] border p-6 space-y-2.5 ${STEP_SURFACE[item.tone]}`}
          >
            <span className="inline-flex rounded-full bg-white/90 dark:bg-white/10 px-3 py-1 text-xs font-extrabold text-[#10083F] dark:text-[#FFF9F5] border border-[#10083F]/10">
              {item.step}
            </span>
            <h3 className="font-display text-[19px] font-bold text-[var(--text-primary)]">
              {item.title}
            </h3>
            <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Simple Direct Support Strip */}
      <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-7 shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Cần hỏi thêm về bánh hoặc nhờ đặt giúp?
          </h3>
          <p className="text-[15px] text-[var(--text-secondary)]">
            Liên hệ trực tiếp với Bếp qua số điện thoại / Zalo <strong>0989 223122</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="tel:0989223122"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#10083F] px-5 text-[14.5px] font-bold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] dark:bg-[#F6DDE0] dark:text-[#10083F]"
          >
            <Phone className="h-4 w-4" />
            <span>Gọi 0989 223122</span>
          </a>
          <a
            href="sms:0989223122"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)] px-5 text-[14.5px] font-bold text-[var(--text-primary)] hover:bg-[#F6DDE0]/55 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Nhắn tin</span>
          </a>
        </div>
      </div>
    </section>
  );
}
