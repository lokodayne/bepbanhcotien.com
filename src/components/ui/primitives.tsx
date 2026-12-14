"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_CALM } from "./MotionWrappers";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[#10083F] text-white hover:bg-[#1D125E] active:scale-[0.98] shadow-xs dark:bg-[#F6DDE0] dark:text-[#10083F] dark:hover:bg-[#F8C9D0]",
    secondary:
      "bg-[#F6DDE0] text-[#10083F] hover:bg-[#F8C9D0] active:scale-[0.98]",
    outline:
      "border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] active:scale-[0.98]",
    ghost:
      "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] active:scale-[0.98]",
    danger:
      "bg-red-600 text-white hover:bg-red-700 active:scale-[0.98]",
  };

  const sizes = {
    sm: "min-h-[38px] px-3.5 text-[13.5px] rounded-xl",
    md: "min-h-[44px] px-5 text-[15px] rounded-xl",
    lg: "min-h-[48px] px-6 text-[15.5px] rounded-full",
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-bold transition-[transform,background-color,border-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}

export function Input({
  label,
  error,
  className,
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-err`;
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="block text-[14.5px] font-bold text-[var(--text-primary)] mb-1.5">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-[15.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0] disabled:opacity-60",
          error && "border-red-500 focus:border-red-500",
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  error,
  className,
  id,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-err`;
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="block text-[14.5px] font-bold text-[var(--text-primary)] mb-1.5">
          {label}
        </label>
      ) : null}
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-[15.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0] disabled:opacity-60",
          error && "border-red-500",
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  className,
  id,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="block text-[14.5px] font-bold text-[var(--text-primary)] mb-1.5">
          {label}
        </label>
      ) : null}
      <select
        id={inputId}
        className={cn(
          "w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2.5 text-[15.5px] text-[var(--text-primary)] transition-colors duration-150 focus:outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0] disabled:opacity-60 cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-card)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warn" | "danger" | "info";
}) {
  const styles = {
    neutral: "bg-[var(--surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
    success: "bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[#A2AD55]/35",
    warn: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)] border-amber-300/45",
    danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-red-300/45",
    info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border-[#EABAC2]/60",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold",
        styles[tone]
      )}
    >
      {label}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-[496px]",
  centerTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  centerTitle?: boolean;
}) {
  const reduced = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10083F]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: EASE_CALM }}
            className={cn(
              "relative w-full rounded-[22px] bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 sm:p-8 shadow-[var(--shadow-modal)] max-h-[90vh] overflow-y-auto",
              maxWidth
            )}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            {title ? (
              <div className={cn("mb-5", centerTitle ? "text-center px-6" : "pr-8")}>
                <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-1 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            ) : null}
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Xác nhận",
  loading = false,
  danger = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="text-[15px] text-[var(--text-secondary)] leading-relaxed mb-6">
        {description}
      </div>
      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={loading}>
          Hủy
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)]/70 px-6 py-12 text-center"
    >
      {icon ? <div className="mb-3 text-[var(--text-muted)]">{icon}</div> : null}
      <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-[15px] text-[var(--text-secondary)]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải nội dung"
      className={cn("animate-pulse rounded-2xl bg-[var(--surface-muted)]", className)}
    />
  );
}

export function Pagination({
  page,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  total: number;
  limit: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-4 pt-4">
      <span className="text-sm text-[var(--text-muted)] tabular-nums">
        Trang {page} / {totalPages} ({total} mục)
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Trước
        </Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Sau
        </Button>
      </div>
    </div>
  );
}
