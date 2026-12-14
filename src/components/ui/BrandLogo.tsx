"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  href?: string;
  className?: string;
}

export function BrandLogo({ size = "md", inverted = false, href = "/", className }: BrandLogoProps) {
  const { logoUrl } = useApp();

  const imgSize = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-10 w-10" : "h-11 w-11";
  const titleSize = size === "lg" ? "text-2xl sm:text-[26px]" : size === "sm" ? "text-[17px]" : "text-[19px]";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none shrink-0 whitespace-nowrap", className)}>
      {logoUrl ? (
        // Preserve official logo aspect ratio without distortion or redrawing
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt="Logo Bếp Bánh Cô Tiên"
          className={cn(imgSize, "rounded-full object-contain shrink-0 bg-white ring-1 ring-[#10083F]/10")}
        />
      ) : null}
      <span className="flex flex-col leading-tight whitespace-nowrap">
        <span
          className={cn(
            "font-extrabold tracking-tight whitespace-nowrap",
            titleSize,
            inverted ? "text-[#FFF9F5]" : "text-[#10083F] dark:text-[#FFF9F5]"
          )}
        >
          Bếp Bánh Cô Tiên
        </span>
        <span
          className={cn(
            "text-[11px] font-semibold whitespace-nowrap",
            inverted ? "text-[#F8C9D0]" : "text-[var(--text-muted)]"
          )}
        >
          Hương vị nhà làm
        </span>
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F] rounded-xl"
    >
      {content}
    </Link>
  );
}
