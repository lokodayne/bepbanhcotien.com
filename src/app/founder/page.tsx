"use client";

import React from "react";
import { FluentaDashboard } from "@/components/dashboard/fluenta/FluentaDashboard";

export default function FounderDashboardPage() {
  return <FluentaDashboard initialMode="admin" embeddedInFounder />;
}
