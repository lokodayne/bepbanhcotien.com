"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { DashboardSummaryPayload } from "@/components/dashboard/MapleDashboard";
import { useApp } from "@/components/providers/AppProviders";
import { Modal } from "@/components/ui/primitives";
import { buildGridListWorkspaceData } from "./buildDashboardItems";
import { GettingStartedBanner } from "./GettingStartedBanner";
import { DashboardGridCard } from "./DashboardGridCard";
import type { GridListCardItem, GridListCardTone, GridListNavItem, GridListSortKey } from "./types";

const SORT_LABELS: Record<GridListSortKey, string> = {
  favorites: "Ưu tiên gắn sao",
  updated: "Cập nhật gần nhất",
  name: "Tên bảng A–Z",
};

function NavIconSvg({ icon, active }: { icon: GridListNavItem["icon"]; active?: boolean }) {
  switch (icon) {
    case "home":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.6 10.2 12 3.6l8.4 6.6v8.4a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8v-8.4Z" />
        </svg>
      );
    case "maple":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.2" y="3.2" width="13.4" height="13.4" rx="2.6" />
          <path d="M6.8 7.6h6.2M6.8 11.2h3.6" />
          <path d="M20.6 8.4v10a2.6 2.6 0 0 1-2.6 2.6H8" />
        </svg>
      );
    case "grid":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke={active ? "none" : "currentColor"} strokeWidth="1.8" aria-hidden="true">
          <rect x="3.4" y="3.4" width="7" height="17.2" rx="1.8" />
          <rect x="13.6" y="3.4" width="7" height="9" rx="1.8" />
          <rect x="13.6" y="14.6" width="7" height="6" rx="1.8" />
        </svg>
      );
    case "customers":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9.4" cy="8.4" r="3.2" />
          <path d="M3.4 19.4c.5-3 2.9-5 6-5s5.5 2 6 5" />
          <path d="M16 5.8a3 3 0 0 1 0 5.6" />
          <path d="M17.6 14.9c1.7.8 2.8 2.4 3.1 4.5" />
        </svg>
      );
    case "orders":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8.4 8.4 20 12.8l-5 1.8-1.8 5L8.4 8.4Z" />
          <path d="M5.6 3.4 6.2 5M3.4 6.6 5 7.2M3.9 11.9l1.5-.7M9.6 4.4l-.7 1.5" />
        </svg>
      );
    case "menu":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4.4" y="2.8" width="15.2" height="18.4" rx="2.6" />
          <circle cx="12" cy="9.6" r="2.3" />
          <path d="M8.4 16.6c.6-1.7 2-2.6 3.6-2.6s3 .9 3.6 2.6" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m13.4 6.2 4.4 4.4-3 3a3.1 3.1 0 0 1-4.4 0l-.4-.4a3.1 3.1 0 0 1 0-4.4l3.4-2.6Z" />
          <path d="M16.6 3.4 19.4 6M9.6 14.4l-5 5" />
        </svg>
      );
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardsGridWorkspace({
  summary,
}: {
  summary: DashboardSummaryPayload;
}) {
  const { toast, logoUrl } = useApp();
  const workspace = useMemo(() => buildGridListWorkspaceData(summary), [summary]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showPromo, setShowPromo] = useState(true);
  const [showBanner, setShowBanner] = useState(true);
  const [sortBy, setSortBy] = useState<GridListSortKey>("favorites");
  const [sortOpen, setSortOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [customCards, setCustomCards] = useState<GridListCardItem[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTarget, setNewTarget] = useState(summary.admin ? "/founder/orders" : "/menu");
  const [newTone, setNewTone] = useState<GridListCardTone>("navy");

  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sortOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  const toggleStar = (id: string) => {
    setStarredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyLink = async (href: string, title: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${href}` : href;
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast(`Đã sao chép liên kết "${title}"`, "success");
    } catch {
      toast(fullUrl, "info");
    }
  };

  const handleCreateShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      toast("Vui lòng nhập tên bảng theo dõi.", "error");
      return;
    }
    const created: GridListCardItem = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      description: newDesc.trim() || undefined,
      updatedLabel: "Vừa thêm vào danh sách",
      updatedRank: 0,
      href: newTarget,
      tone: newTone,
      icon: newTone === "rose" ? "flag" : "grid",
      isCustom: true,
    };
    setCustomCards((prev) => [created, ...prev]);
    setNewTitle("");
    setNewDesc("");
    setCreateOpen(false);
    toast(`Đã tạo lối tắt "${cleanTitle}"`, "success");
  };

  const handleRemoveCustom = (id: string) => {
    setCustomCards((prev) => prev.filter((c) => c.id !== id));
    setStarredIds((prev) => prev.filter((s) => s !== id));
    toast("Đã xóa lối tắt khỏi danh sách.", "info");
  };

  const visibleCards = useMemo(() => {
    const all = [...customCards, ...workspace.cards];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? all.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            (c.description && c.description.toLowerCase().includes(q)) ||
            c.updatedLabel.toLowerCase().includes(q)
        )
      : all;

    return [...filtered].sort((a, b) => {
      if (sortBy === "favorites") {
        const aStar = starredIds.includes(a.id) ? 1 : 0;
        const bStar = starredIds.includes(b.id) ? 1 : 0;
        if (aStar !== bStar) return bStar - aStar;
        return a.updatedRank - b.updatedRank;
      }
      if (sortBy === "name") {
        return a.title.localeCompare(b.title, "vi");
      }
      return a.updatedRank - b.updatedRank;
    });
  }, [customCards, workspace.cards, query, sortBy, starredIds]);

  const shortcutTargetOptions = summary.admin
    ? [
        { value: "/founder/orders", label: "Đơn hàng & Đối soát VietQR" },
        { value: "/founder/products", label: "Thực đơn 14 món & Ảnh" },
        { value: "/founder/vouchers", label: "Quản lý mã giảm giá" },
        { value: "/founder/customers", label: "Quản lý khách hàng" },
        { value: "/founder/issues", label: "Báo cáo sự cố & phản hồi" },
        { value: "/founder/audit-logs", label: "Nhật ký hệ thống" },
      ]
    : [
        { value: "/menu?category=banh-nuong", label: "Nhóm Bánh Nướng (7 món)" },
        { value: "/menu?category=banh-kem", label: "Nhóm Bánh Kem (3 món)" },
        { value: "/menu?category=mat-lanh", label: "Nhóm Mát Lành (4 món)" },
        { value: "/orders", label: "Đơn hàng của tôi" },
        { value: "/vouchers", label: "Kho Voucher cá nhân" },
        { value: "/rewards", label: "Điểm thưởng" },
      ];

  const renderSidebarInner = (compact: boolean) => (
    <div className="sticky top-0 h-screen overflow-y-auto flex flex-col pt-[27px] pb-[16px]">
      {/* Brand + Collapse button */}
      <div className={`flex items-center gap-[10px] h-[26px] ${compact ? "px-3 justify-center" : "px-[20px]"}`}>
        <Link
          href="/"
          aria-label="Trang chủ Bếp Bánh Cô Tiên"
          className="gl-focus flex items-center gap-[8px] mr-auto min-w-0"
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Bếp Bánh Cô Tiên"
              className="w-[24px] h-[24px] rounded-full object-contain shrink-0 bg-white"
            />
          ) : (
            <span
              className="flex items-center justify-center w-[22px] h-[22px] rounded-[6px] text-white shrink-0 text-[11px] font-bold"
              style={{
                background: "linear-gradient(155deg, var(--gl-accent) 0%, var(--gl-accent-deep) 100%)",
              }}
            >
              CT
            </span>
          )}
          {!compact ? (
            <span className="text-[19px] font-bold tracking-[-0.028em] leading-none text-[var(--gl-ink)] truncate">
              Bếp Cô Tiên
            </span>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          aria-label={compact ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
          className="gl-focus hidden md:flex items-center justify-center w-[22px] h-[22px] text-[var(--gl-ink)] hover:opacity-55 transition-opacity cursor-pointer shrink-0"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={compact ? "rotate-180" : ""}
            aria-hidden="true"
          >
            <path d="M3.6 3.6v12.8" />
            <path d="M16.4 10H7.2" />
            <path d="M10.6 6.4 7 10l3.6 3.6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Đóng menu"
          className="gl-focus flex md:hidden items-center justify-center w-[28px] h-[28px] text-[var(--gl-ink)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary + Secondary Navigation */}
      <nav
        aria-label="Điều hướng không gian bảng"
        className={`flex flex-col gap-[7px] mt-[22px] ${compact ? "px-2" : "px-[16px]"}`}
      >
        {workspace.primaryNav.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            title={compact ? item.label : undefined}
            onClick={() => setMobileNavOpen(false)}
            className={`gl-focus flex items-center gap-[13px] h-[41px] rounded-[8px] text-[15.5px] transition-colors duration-200 ${
              compact ? "justify-center px-0" : "px-[12px]"
            } ${
              item.active
                ? "bg-[var(--gl-active)] font-semibold text-[var(--gl-ink)]"
                : "font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)]"
            }`}
          >
            <span className={item.active ? "text-[var(--gl-ink)]" : "text-[var(--gl-ink-2)]"}>
              <NavIconSvg icon={item.icon} active={item.active} />
            </span>
            {!compact ? <span className="truncate">{item.label}</span> : null}
          </Link>
        ))}

        <div className="my-[10px] border-t border-[var(--gl-line-2)]" role="presentation" />

        {workspace.secondaryNav.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            title={compact ? item.label : undefined}
            onClick={() => setMobileNavOpen(false)}
            className={`gl-focus flex items-center gap-[13px] h-[41px] rounded-[8px] text-[15.5px] font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] transition-colors duration-200 ${
              compact ? "justify-center px-0" : "px-[12px]"
            }`}
          >
            <span className="text-[var(--gl-ink-2)]">
              <NavIconSvg icon={item.icon} />
            </span>
            {!compact ? <span className="truncate">{item.label}</span> : null}
          </Link>
        ))}
      </nav>

      {/* Dismissible Notice Card */}
      {showPromo && !compact ? (
        <div className="mx-[16px] mt-[7px] pt-[16px] px-[16px] pb-[10px] rounded-[10px] border border-[var(--gl-line)] bg-[var(--gl-surface)] group">
          <span
            className="flex items-center justify-center w-[32px] h-[32px] rounded-[9px] text-white"
            style={{ backgroundColor: "var(--gl-promo)" }}
            aria-hidden="true"
          >
            <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.6" y="2.6" width="14.8" height="14.8" rx="4.2" />
              <path d="M6.4 10h6.4M10.4 7.4 13.2 10l-2.8 2.6" />
            </svg>
          </span>

          <Link href={workspace.promo.href} className="gl-focus block mt-[14px]">
            <div className="flex items-center gap-[10px]">
              <h3 className="flex-1 min-w-0 text-[14px] font-bold leading-[1.24] tracking-[-0.005em] text-[var(--gl-ink)]">
                {workspace.promo.title}
              </h3>
              <span className="flex items-center justify-center w-[18px] h-[18px] text-[var(--gl-ink)] transition-transform duration-300 group-hover:translate-x-[2px]">
                <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.4 10h13.2M12 5.4 16.6 10 12 14.6" />
                </svg>
              </span>
            </div>
            <p className="mt-[8px] text-[13px] leading-[1.38] text-[var(--gl-ink-2)]">
              {workspace.promo.body}
            </p>
          </Link>

          <button
            type="button"
            onClick={() => setShowPromo(false)}
            className="gl-focus inline-block mt-[8px] text-[12.5px] text-[var(--gl-muted-2)] hover:text-[var(--gl-ink-2)] transition-colors cursor-pointer"
          >
            Ẩn thông báo
          </button>
        </div>
      ) : null}

      {/* Sidebar Primary Warm Gold CTA */}
      {!compact ? (
        <Link
          href={workspace.primaryCta.href}
          className="gl-btn-cta gl-focus inline-flex items-center justify-center gap-[9px] h-[41px] mt-[24px] mx-[16px] w-[148px] text-[15px] font-semibold tracking-[-0.005em]"
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M10 3.8v12.4M3.8 10h12.4" />
          </svg>
          <span>{workspace.primaryCta.label}</span>
        </Link>
      ) : null}

      {/* Sidebar Footer Links */}
      <div className={`flex flex-col gap-[7px] mt-[15px] ${compact ? "px-2" : "px-[16px]"}`}>
        <Link
          href={workspace.footerHighlight.href}
          title={compact ? workspace.footerHighlight.label : undefined}
          className={`gl-focus flex items-center gap-[10px] h-[41px] rounded-[8px] text-[15px] font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] transition-colors ${
            compact ? "justify-center px-0" : "px-[12px]"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ color: "var(--gl-accent)" }} className="shrink-0" aria-hidden="true">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2.6a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.8Zm.9 4.2-4 6.1h2.6l-.4 4.1 4-6.1h-2.6l.4-4.1Z"
            />
          </svg>
          {!compact ? (
            <>
              <span className="whitespace-nowrap">{workspace.footerHighlight.label}</span>
              <span className="inline-block ml-auto px-[9px] pt-[2px] pb-[3px] rounded-full bg-[var(--gl-accent-soft)] text-[var(--gl-accent-deep)] text-[11.5px] font-semibold leading-[1.35] whitespace-nowrap tabular-nums">
                {workspace.footerHighlight.pill}
              </span>
            </>
          ) : null}
        </Link>

        <Link
          href="/contact"
          title={compact ? "Hỗ trợ" : undefined}
          className={`gl-focus flex items-center gap-[13px] h-[41px] rounded-[8px] text-[15.5px] font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] transition-colors ${
            compact ? "justify-center px-0" : "px-[12px]"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--gl-ink-2)]" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.8 9.4a2.3 2.3 0 1 1 3 2.2c-.6.2-1 .8-1 1.4v.4" />
            <path d="M11.8 16.4h.02" strokeWidth="2.2" />
          </svg>
          {!compact ? <span>Hỗ trợ</span> : null}
        </Link>

        <Link
          href="/account/settings"
          title={compact ? "Cài đặt" : undefined}
          className={`gl-focus flex items-center gap-[13px] h-[41px] rounded-[8px] text-[15.5px] font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] transition-colors ${
            compact ? "justify-center px-0" : "px-[12px]"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="text-[var(--gl-ink-2)]" aria-hidden="true">
            <circle cx="12" cy="12" r="2.9" />
            <path d="M12 3.2l1.6 2.1 2.6-.5.5 2.6 2.3 1.3-1.2 2.4 1.2 2.4-2.3 1.3-.5 2.6-2.6-.5L12 20.8l-1.6-2.1-2.6.5-.5-2.6-2.3-1.3 1.2-2.4-1.2-2.4 2.3-1.3.5-2.6 2.6.5L12 3.2Z" />
          </svg>
          {!compact ? <span>Cài đặt</span> : null}
        </Link>
      </div>

      {/* Account Footer Switcher */}
      <Link
        href="/account"
        title={compact ? summary.user.name : undefined}
        className={`gl-focus flex items-center gap-[13px] mt-auto h-[40px] rounded-[8px] hover:bg-[var(--gl-hover)] transition-colors ${
          compact ? "mx-2 justify-center px-0" : "mx-[16px] px-[12px]"
        }`}
      >
        <span
          className="flex items-center justify-center shrink-0 w-[24px] h-[24px] rounded-full text-white text-[11px] font-bold tracking-[0.01em]"
          style={{ backgroundColor: "var(--gl-avatar)" }}
        >
          {getInitials(summary.user.name)}
        </span>
        {!compact ? (
          <>
            <span className="flex-1 min-w-0 text-[15.5px] font-semibold text-[var(--gl-ink)] truncate">
              {summary.user.name}
            </span>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--gl-ink-2)] shrink-0" aria-hidden="true">
              <path d="M6.6 8.2 10 4.8l3.4 3.4M13.4 11.8 10 15.2l-3.4-3.4" />
            </svg>
          </>
        ) : null}
      </Link>
    </div>
  );

  return (
    <div className="gl-shell flex items-start min-h-screen w-full">
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`hidden md:block shrink-0 self-stretch bg-[var(--gl-sidebar)] border-r border-[var(--gl-line)] transition-[width] duration-300 ${
          sidebarCollapsed ? "w-[72px]" : "w-[200px] lg:w-[240px]"
        }`}
      >
        {renderSidebarInner(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] bg-[var(--gl-sidebar)] border-r border-[var(--gl-line)] shadow-2xl">
            {renderSidebarInner(false)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 75px Topbar */}
        <header className="flex items-center justify-between gap-4 h-[75px] px-5 lg:px-[32px] bg-[var(--gl-surface)] border-b border-[var(--gl-line)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở thanh điều hướng"
              className="gl-focus flex md:hidden items-center justify-center w-10 h-10 rounded-[8px] border border-[var(--gl-line-2)] text-[var(--gl-ink)] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-[20px] font-semibold tracking-[-0.017em] text-[var(--gl-ink)] truncate">
              Bảng điều khiển
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="gl-focus inline-flex items-center h-[38px] px-4 rounded-[10px] border border-[var(--gl-line-2)] text-[14px] font-semibold text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] transition-colors"
            >
              Tổng quan tài khoản
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <div className="px-5 py-6 lg:pt-[25px] lg:px-[32px] lg:pb-[40px]">
          {/* Dismissible Onboarding Banner */}
          {showBanner ? (
            <GettingStartedBanner
              title={workspace.banner.title}
              bullets={workspace.banner.bullets}
              onDismiss={() => setShowBanner(false)}
            />
          ) : null}

          {/* Toolbar */}
          <div className={`flex flex-wrap items-end gap-4 ${showBanner ? "mt-[30px]" : "mt-1"}`}>
            {/* Left: Sort by */}
            <div ref={sortMenuRef} className="relative">
              <div className="text-[15px] text-[var(--gl-ink-2)]">Sắp xếp theo</div>
              <button
                type="button"
                onClick={() => setSortOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                className="gl-focus mt-[3px] flex items-center w-[201px] h-[39px] pl-[14px] rounded-[6px] bg-[var(--gl-field)] hover:bg-[var(--gl-field-hover)] text-[15px] text-[var(--gl-ink)] transition-colors cursor-pointer"
              >
                <span className="flex-1 min-w-0 truncate text-left">{SORT_LABELS[sortBy]}</span>
                <span className="block shrink-0 w-[1px] h-[18px] bg-[var(--gl-line-2)]" aria-hidden="true" />
                <span className="flex items-center justify-center shrink-0 w-[34px] text-[var(--gl-ink-2)]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform duration-200 ${sortOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  >
                    <path d="M5.4 7.8 10 12.4l4.6-4.6" />
                  </svg>
                </span>
              </button>

              {sortOpen ? (
                <ul
                  role="listbox"
                  aria-label="Chọn cách sắp xếp"
                  className="absolute left-0 mt-1.5 w-[201px] rounded-[8px] border border-[var(--gl-line-2)] bg-[var(--gl-surface)] py-1 shadow-lg z-30"
                >
                  {(Object.keys(SORT_LABELS) as GridListSortKey[]).map((key) => (
                    <li key={key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={sortBy === key}
                        onClick={() => {
                          setSortBy(key);
                          setSortOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-[14px] transition-colors cursor-pointer ${
                          sortBy === key
                            ? "bg-[var(--gl-active)] font-semibold text-[var(--gl-ink)]"
                            : "text-[var(--gl-ink-2)] hover:bg-[var(--gl-hover)]"
                        }`}
                      >
                        {SORT_LABELS[key]}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {/* Right: Search + New Dashboard CTA */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-[10px] w-full md:w-auto md:ml-auto">
              <label className="flex items-center gap-[9px] flex-1 sm:flex-none sm:w-[230px] h-[35px] px-[12px] rounded-[6px] border border-[var(--gl-line-2)] bg-[var(--gl-surface)] focus-within:border-[var(--gl-accent)] focus-within:ring-3 focus-within:ring-[rgba(42,91,134,0.12)] transition-all">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="text-[var(--gl-muted-2)] shrink-0"
                  aria-hidden="true"
                >
                  <circle cx="8.8" cy="8.8" r="5.4" />
                  <path d="m12.8 12.8 3.8 3.8" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm kiếm bảng"
                  aria-label="Tìm kiếm bảng"
                  className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-[var(--gl-ink)] placeholder:text-[var(--gl-muted)]"
                />
              </label>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="gl-btn-cta gl-focus inline-flex items-center justify-center gap-[9px] w-[170px] h-[39px] text-[15px] font-semibold tracking-[-0.005em] cursor-pointer shrink-0"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M10 3.8v12.4M3.8 10h12.4" />
                </svg>
                <span>Tạo bảng mới</span>
              </button>
            </div>
          </div>

          {/* 3-Column Card Grid / Empty State */}
          {visibleCards.length === 0 ? (
            <div className="mt-[20px] rounded-[10px] border border-dashed border-[var(--gl-line-2)] bg-[var(--gl-sidebar)] px-6 py-14 text-center">
              <p className="text-[17px] font-semibold text-[var(--gl-ink)]">
                Không tìm thấy bảng nào khớp với &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1.5 text-[14px] text-[var(--gl-muted)]">
                Thử từ khóa khác hoặc đặt lại bộ lọc tìm kiếm.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSortBy("favorites");
                }}
                className="gl-focus mt-4 inline-flex items-center h-[38px] px-4 rounded-[8px] border border-[var(--gl-line-2)] bg-[var(--gl-surface)] text-[14px] font-semibold text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="mt-[20px] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[12px]">
              {visibleCards.map((item) => (
                <DashboardGridCard
                  key={item.id}
                  item={item}
                  starred={starredIds.includes(item.id)}
                  onToggleStar={toggleStar}
                  onCopyLink={handleCopyLink}
                  onRemoveCustom={handleRemoveCustom}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Shortcut Dashboard Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo bảng theo dõi mới"
        subtitle="Ghim thêm lối tắt tới khu vực dữ liệu thực bạn mở thường xuyên."
      >
        <form onSubmit={handleCreateShortcut} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="gl-new-title" className="block text-sm font-semibold">
              Tên bảng
            </label>
            <input
              id="gl-new-title"
              type="text"
              required
              maxLength={60}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ví dụ: Nhóm Bánh Kem hoặc Đơn chờ VietQR"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-sm outline-none focus:border-[#10083F]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gl-new-desc" className="block text-sm font-semibold">
              Mô tả ngắn (không bắt buộc)
            </label>
            <input
              id="gl-new-desc"
              type="text"
              maxLength={90}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Ghi chú ngắn gọn cho thẻ này"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-sm outline-none focus:border-[#10083F]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gl-new-target" className="block text-sm font-semibold">
              Đích liên kết thực tế
            </label>
            <select
              id="gl-new-target"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-sm outline-none focus:border-[#10083F]"
            >
              {shortcutTargetOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-semibold">Màu biểu tượng</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setNewTone("navy")}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  newTone === "navy"
                    ? "border-[#2A5B86] bg-[#E9F0F6] text-[#1F4667]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-[#2A5B86]" /> Xanh Navy
              </button>
              <button
                type="button"
                onClick={() => setNewTone("rose")}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  newTone === "rose"
                    ? "border-[#A8455C] bg-[#F6DDE0] text-[#7B283C]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-[#A8455C]" /> Hồng Berry
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="gl-btn-cta h-10 px-5 text-sm font-semibold cursor-pointer"
            >
              Thêm vào lưới
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
