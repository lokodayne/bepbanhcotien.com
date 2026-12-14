"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardSummaryPayload } from "@/components/dashboard/MapleDashboard";
import { DashboardsGridWorkspace } from "@/components/dashboard/grid-list/DashboardsGridWorkspace";
import { Skeleton } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

export default function DashboardsGridPage() {
  const router = useRouter();
  const { user, authLoading } = useApp();
  const [summary, setSummary] = useState<DashboardSummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/dashboards");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/dashboard/summary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSummary(d))
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || !user || loading || !summary) {
    return (
      <div className="min-h-screen bg-[var(--surface-page)] p-8">
        <div className="mx-auto max-w-6xl space-y-5">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-40 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-60 w-full" />
            <Skeleton className="h-60 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return <DashboardsGridWorkspace summary={summary} />;
}
