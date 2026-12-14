"use client";

import React from "react";
import { cn } from "@/lib/utils";

export const EASE_CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function FadeInUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  // Pure CSS compositor entrance: never writes SSR inline opacity:0 and can never get stuck invisible on soft navigation
  return (
    <div
      className={cn("animate-fade-up", className)}
      style={delay > 0 ? { animationDelay: `${Math.round(delay * 1000)}ms` } : undefined}
    >
      {children}
    </div>
  );
}

export function RevealOnScroll({
  children,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return <section className={className}>{children}</section>;
}
