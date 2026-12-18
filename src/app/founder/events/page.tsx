"use client";

import "@/components/ux/motion60.css";

import React, { useEffect, useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { Button, Card, Input, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

interface EventRow {
  id: string;
  code: string;
  title: string;
  description: string | null;
  badgeText: string | null;
  bonusCoins: number;
  discountPercent: number;
  minOrderVnd: number;
  isActive: boolean;
  sortOrder: number;
}

export default function FounderEventsPage() {
  const { toast } = useApp();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [totalAll, setTotalAll] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    const params = new URLSearchParams({ status });
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/founder/events?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setEvents(d.events || []);
        setTotalAll(d.totalAll || 0);
        setActiveCount(d.activeCount || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, q]);

  const toggleEvent = async (ev: EventRow) => {
    setBusyId(ev.id);
    try {
      const res = await fetch("/api/founder/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ev.id, isActive: !ev.isActive }),
      });
      if (res.ok) {
        toast(
          !ev.isActive
            ? `Đã bật sự kiện ${ev.code}`
            : `Đã tắt sự kiện ${ev.code}`,
          "success"
        );
        load();
      }
    } finally {
      setBusyId(null);
    }
  };

  const runBulk = async (bulkAction: "enable_all" | "disable_all") => {
    setBusyId("bulk");
    try {
      const res = await fetch("/api/founder/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulkAction }),
      });
      if (res.ok) {
        toast(
          bulkAction === "enable_all"
            ? "Đã bật tất cả 100 sự kiện mua hàng!"
            : "Đã tắt tất cả 100 sự kiện mua hàng.",
          "info"
        );
        load();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-heading text-3xl font-bold">
            100 Sự kiện mua hàng ({activeCount}/{totalAll} đang bật)
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Bật hoặc tắt các sự kiện ưu đãi để tự động áp dụng cho khách hàng khi đặt bánh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={busyId === "bulk"}
            onClick={() => runBulk("enable_all")}
          >
            <Zap className="h-3.5 w-3.5" /> Bật cả 100 sự kiện
          </Button>
          <Button
            size="sm"
            variant="outline"
            loading={busyId === "bulk"}
            onClick={() => runBulk("disable_all")}
          >
            Tắt tất cả
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: `Tất cả (${totalAll})` },
              { key: "active", label: `Đang bật (${activeCount})` },
              { key: "inactive", label: `Đang tắt (${Math.max(0, totalAll - activeCount)})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatus(tab.key)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-bold cursor-pointer transition ${
                status === tab.key
                  ? "bg-[#10083F] text-white dark:bg-[#F6DDE0] dark:text-[#10083F]"
                  : "bg-[var(--surface-muted)] text-[var(--text-secondary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="sm:w-72">
          <Input
            placeholder="Tìm mã EVT-001 hoặc tên sự kiện..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </Card>

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="m60-stagger grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {events.map((ev) => (
            <Card
              key={ev.id}
              className={`p-4 flex items-start justify-between gap-4 transition ${
                ev.isActive ? "border-[#A2AD55] bg-[#EEF2DA]/35 dark:bg-[#232A18]/50" : ""
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#10083F] dark:text-[#F8C9D0]">
                    {ev.code}
                  </span>
                  {ev.badgeText ? <StatusBadge label={ev.badgeText} tone="info" /> : null}
                  <StatusBadge
                    label={ev.isActive ? "Đang bật" : "Đang tắt"}
                    tone={ev.isActive ? "success" : "neutral"}
                  />
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
                  <span className="truncate">{ev.title}</span>
                </div>
                {ev.description ? (
                  <p className="text-xs text-[var(--text-secondary)]">{ev.description}</p>
                ) : null}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={ev.isActive}
                disabled={busyId === ev.id}
                onClick={() => toggleEvent(ev)}
                className={`m60-press-sm relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                  ev.isActive ? "bg-[#119C72]" : "bg-[#D5CEDD] dark:bg-[#3A3352]"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-[280ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    ev.isActive ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
