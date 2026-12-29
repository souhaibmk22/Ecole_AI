"use client";

import { useEffect } from "react";
import { gatewayFetch } from "@/lib/api";

export default function SiteVisitTracker() {
  useEffect(() => {
    try {
      const key = "ecole_ai_visit_logged";
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      gatewayFetch("/metrics/visit", { method: "POST", timeoutMs: 3000 }).catch(() => {});
    } catch {
      // Ignore storage errors
    }
  }, []);

  return null;
}
