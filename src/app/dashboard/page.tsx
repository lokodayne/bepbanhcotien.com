"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FluentaDashboard } from "@/components/dashboard/fluenta/FluentaDashboard";
import { Skeleton } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

export default function DashboardPage() {
  const router = useRouter();
  const { user, authLoading } = useApp();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/dashboard");
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-6xl p-8">
        <Skeleton className="h-[520px] w-full rounded-[20px]" />
      </div>
    );
  }

  return (
    <FluentaDashboard
      initialMode={["FOUNDER", "ADMIN", "STAFF"].includes(user.role) ? "admin" : "customer"}
    />
  );
}
