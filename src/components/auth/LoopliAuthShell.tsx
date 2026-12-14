"use client";

import React from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function GoogleIcon() {
  return (
    <svg className="h-[19px] w-[19px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.33c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.68H1.3A11.96 11.96 0 000 12.05c0 1.94.46 3.77 1.3 5.37l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.3 6.68l4 3.09c.94-2.83 3.58-4.93 6.7-4.93z"
      />
    </svg>
  );
}

export function LoopliAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden flex flex-col items-center px-4 pb-16"
      style={{
        background:
          "radial-gradient(circle at 14% 18%, rgba(248, 201, 208, 0.55) 0%, transparent 44%), radial-gradient(circle at 86% 16%, rgba(255, 243, 232, 0.9) 0%, transparent 42%), radial-gradient(circle at 80% 86%, rgba(238, 242, 218, 0.7) 0%, transparent 45%), linear-gradient(160deg, #FFF9F5 0%, #FDF1F3 52%, #F6DDE0 100%)",
      }}
    >
      {/* Soft Pastel Floating Geometric Shapes (hidden on mobile <=768px) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden hidden md:block">
        <div className="absolute -top-14 left-[5%] h-44 w-44 rounded-full bg-white/65 shadow-sm" />
        <div className="absolute top-[10%] left-[20%] h-28 w-28 rotate-12 rounded-[28%] bg-[#F8C9D0]/35" />
        <div className="absolute -top-10 right-[6%] h-60 w-60 rounded-full bg-[#FFF3E8]/80" />
        <div className="absolute top-[46%] right-[4%] h-36 w-36 -rotate-12 rounded-[28%] bg-white/55" />
        <div className="absolute -bottom-16 left-[12%] h-52 w-52 rounded-full bg-[#EEF2DA]/70" />
        <div className="absolute -bottom-12 right-[16%] h-40 w-40 rotate-12 rounded-[28%] bg-white/60" />
      </div>

      <div className="relative z-10 mt-10 sm:mt-12">
        <BrandLogo size="lg" />
      </div>

      <main className="relative z-10 mt-8 w-full max-w-[460px] rounded-[24px] border border-[#10083F]/10 bg-white p-7 sm:p-9 text-[#10083F] shadow-[0_24px_56px_-18px_rgba(16,8,63,0.16)]">
        <h1 className="text-[28px] font-extrabold tracking-tight text-[#10083F]">
          {title}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#3E3752]">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
