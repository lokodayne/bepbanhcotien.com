"use client";

import React, { useEffect, useState } from "react";
import { Card, Pagination, Skeleton } from "@/components/ui/primitives";
import { formatDateTimeVi } from "@/lib/utils";

interface AuditRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  ipAddress: string | null;
  createdAt: string;
  actor: { email: string; role: string } | null;
}

export default function FounderAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/founder/audit-logs?page=${page}&limit=30`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setLogs(d.logs || []);
        setTotal(d.total || 0);
      })
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif-heading text-3xl font-bold">Audit Logs (Bất biến)</h1>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-3.5">Thời gian</th>
              <th className="p-3.5">Người thực hiện</th>
              <th className="p-3.5">Hành động</th>
              <th className="p-3.5">Đối tượng</th>
              <th className="p-3.5">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="p-3.5 whitespace-nowrap">{formatDateTimeVi(l.createdAt)}</td>
                <td className="p-3.5">{l.actor ? `${l.actor.email} (${l.actor.role})` : "System / Webhook"}</td>
                <td className="p-3.5 font-mono font-bold">{l.action}</td>
                <td className="p-3.5 font-mono">{l.targetType}:{l.targetId.slice(0, 12)}</td>
                <td className="p-3.5 font-mono">{l.ipAddress || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4">
          <Pagination page={page} total={total} limit={30} onPageChange={setPage} />
        </div>
      </Card>
    </div>
  );
}
