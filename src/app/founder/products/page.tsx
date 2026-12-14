"use client";

import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, RotateCcw, Upload } from "lucide-react";
import { Button, Card, Input, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  priceVnd: number;
  description: string | null;
  isVisible: boolean;
  imageStatus: string;
  category: { name: string };
  inventory: { stock: number; trackInventory: boolean } | null;
  images: Array<{
    id: string;
    url: string;
    thumbUrl: string | null;
    status: string;
    isPrimary: boolean;
    licenseInfo: string | null;
  }>;
  imageVersions: Array<{
    id: string;
    url: string;
    note: string | null;
    createdAt: string;
  }>;
}

export default function FounderProductsPage() {
  const { toast } = useApp();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch("/api/founder/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateProduct = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/founder/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast("Đã cập nhật sản phẩm.", "success");
      load();
    } else {
      const d = await res.json();
      toast(d.error || "Cập nhật thất bại.", "error");
    }
  };

  const uploadImage = async (productId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("approve", "true");
    const res = await fetch(`/api/founder/products/${productId}/images`, { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Tải ảnh thất bại.", "error");
      return;
    }
    toast("Đã tải và duyệt ảnh sản phẩm mới.", "success");
    load();
  };

  const patchImage = async (productId: string, imageId: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/founder/products/${productId}/images/${imageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast("Đã cập nhật trạng thái ảnh.", "success");
      load();
    }
  };

  const restoreVersion = async (productId: string, imageId: string, versionId: string) => {
    const res = await fetch(`/api/founder/products/${productId}/images/${imageId}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ versionId }),
    });
    if (res.ok) {
      toast("Đã khôi phục phiên bản ảnh cũ.", "success");
      load();
    }
  };

  if (loading) return <Skeleton className="h-[520px] w-full" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-heading text-3xl font-bold">Quản lý 14 sản phẩm &amp; Thư viện ảnh</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Duyệt ảnh, tải ảnh thực tế, ẩn/khôi phục phiên bản cũ và quản lý tồn kho.
        </p>
      </div>

      <div className="space-y-4">
        {products.map((p) => (
          <Card key={p.id} className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif-heading text-xl font-bold">{p.name}</span>
                  <StatusBadge label={p.category.name} />
                  <StatusBadge
                    label={p.imageStatus === "APPROVED" ? "Ảnh đã duyệt" : "image_pending_review"}
                    tone={p.imageStatus === "APPROVED" ? "success" : "warn"}
                  />
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  Giá: <strong className="tabular-nums">{formatVnd(p.priceVnd)}</strong> · Tồn kho:{" "}
                  <strong>{p.inventory?.stock ?? 0}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="number"
                  className="w-24 h-9"
                  defaultValue={p.inventory?.stock ?? 0}
                  onBlur={(e) => updateProduct(p.id, { stock: Number(e.target.value) })}
                  aria-label={`Tồn kho ${p.name}`}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateProduct(p.id, { isVisible: !p.isVisible })}
                >
                  {p.isVisible ? "Đang hiển thị" : "Đang ẩn"}
                </Button>
                <label className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#10083F] px-3 text-xs font-semibold text-white cursor-pointer hover:bg-[#1D125E]">
                  <Upload className="h-3.5 w-3.5" /> Tải ảnh mới
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(p.id, file);
                    }}
                  />
                </label>
              </div>
            </div>

            {p.images.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                {p.images.map((img) => (
                  <div key={img.id} className="rounded-xl border border-[var(--border-subtle)] p-2.5 flex gap-3 items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.thumbUrl || img.url}
                      alt={p.name}
                      className="h-16 w-16 rounded-lg object-cover shrink-0 bg-[var(--surface-muted)]"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge
                          label={img.status}
                          tone={img.status === "APPROVED" ? "success" : img.status === "HIDDEN" ? "danger" : "warn"}
                        />
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">{img.licenseInfo}</div>
                      <div className="flex items-center gap-1.5">
                        {img.status !== "APPROVED" ? (
                          <button
                            type="button"
                            onClick={() => patchImage(p.id, img.id, { status: "APPROVED", isPrimary: true })}
                            className="inline-flex items-center gap-1 rounded bg-[#EEF2DA] px-2 py-0.5 text-[11px] font-bold text-[#353D10] cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Duyệt
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            patchImage(p.id, img.id, { status: img.status === "HIDDEN" ? "APPROVED" : "HIDDEN" })
                          }
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                        >
                          {img.status === "HIDDEN" ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {img.status === "HIDDEN" ? "Hiện" : "Ẩn"}
                        </button>
                        {p.imageVersions.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => restoreVersion(p.id, img.id, p.imageVersions[1].id)}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" /> Khôi phục
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
