"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { EASE_CALM } from "@/components/ui/MotionWrappers";

export function FloatingCartBar() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const { cartCount, openCartDrawer } = useApp();

  const showOnRoute =
    pathname === "/" || pathname === "/menu" || pathname.startsWith("/menu/");
  const visible = showOnRoute && cartCount > 0;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: reduced ? 0 : 0.22, ease: EASE_CALM }}
          className="fixed bottom-20 lg:bottom-5 inset-x-0 z-30 flex justify-center px-4 pointer-events-none no-print"
        >
          <button
            type="button"
            onClick={openCartDrawer}
            className="pointer-events-auto inline-flex min-h-[52px] items-center gap-4 rounded-full border border-[#EABAC2] bg-[#10083F] pl-5 pr-4 py-2 text-white shadow-[0_16px_36px_-10px_rgba(16,8,63,0.38)] hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] dark:bg-[#F6DDE0] dark:text-[#10083F] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-[15px] font-bold">
              <ShoppingBag className="h-4 w-4 text-[#F8C9D0] dark:text-[#10083F]" />
              <span className="tabular-nums">Giỏ hàng ({cartCount} món)</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F6DDE0] px-3.5 py-1.5 text-xs font-extrabold text-[#10083F] dark:bg-[#10083F] dark:text-white">
              Mở giỏ nhanh
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
