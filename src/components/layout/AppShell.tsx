"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { FloatingCartBar } from "./FloatingCartBar";
import { MobileBottomNav } from "./MobileBottomNav";

const CHROME_HIDDEN_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/founder",
  "/dashboard",
  "/dashboards",
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideChrome = CHROME_HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  if (hideChrome) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
      <FloatingCartBar />
      <MobileBottomNav />
      <SiteFooter />
    </div>
  );
}
