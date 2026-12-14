"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, Input, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateTimeVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface IssueRow {
  id: string;
  category: string;
  description: string;
  status: string;
  resolutionNote: string | null;
  order: { orderCode: string };
  user: { name: string };
}

interface FeedbackRow {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  order: { orderCode: string };
  user: { name: string };
}

export default function FounderIssuesPage() {
  const { toast } = useApp();
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = () => {
    fetch("/api/founder/issues", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setIssues(d.issues || []);
        setFeedbacks(d.feedbacks || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateIssue = async (id: string, status: string) => {
    const res = await fetch(`/api/founder/issues/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, resolutionNote: notes[id] || undefined }),
    });
    if (res.ok) {
      toast("Đã cập nhật báo cáo sự cố.", "success");
      load();
    }
  };

  if (loading) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="space-y-8">
      <h1 className="font-serif-heading text-3xl font-bold">Phản hồi &amp; Báo cáo sự cố</h1>

      <div className="space-y-4">
        <h2 className="font-serif-heading text-2xl font-bold">Báo cáo vấn đề ({issues.length})</h2>
        {issues.map((iss) => (
          <Card key={iss.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold">
                <Link href={`/founder/orders/${iss.order.orderCode}`} className="underline">
                  {iss.order.orderCode}
                </Link>{" "}
                · {iss.category} · {iss.user.name}
              </div>
              <StatusBadge label={iss.status} tone={iss.status === "RESOLVED" ? "success" : "warn"} />
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{iss.description}</p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Input
                className="flex-1 min-w-[220px]"
                placeholder="Ghi chú xử lý..."
                value={notes[iss.id] ?? iss.resolutionNote ?? ""}
                onChange={(e) => setNotes((p) => ({ ...p, [iss.id]: e.target.value }))}
              />
              <Select
                className="w-40"
                value={iss.status}
                onChange={(e) => updateIssue(iss.id, e.target.value)}
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </Select>
              <Button size="sm" onClick={() => updateIssue(iss.id, iss.status)}>
                Lưu
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="font-serif-heading text-2xl font-bold">Đánh giá từ khách hàng ({feedbacks.length})</h2>
        {feedbacks.map((fb) => (
          <Card key={fb.id} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <div className="font-bold">
                {fb.order.orderCode} · {fb.user.name} · {fb.rating}/5 ★
              </div>
              <p className="text-[var(--text-secondary)] mt-1">{fb.comment}</p>
            </div>
            <span className="text-xs text-[var(--text-muted)] shrink-0">{formatDateTimeVi(fb.createdAt)}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
