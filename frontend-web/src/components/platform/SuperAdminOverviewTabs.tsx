"use client";

import { useState, ReactNode } from "react";
import { BarChart3, ShieldAlert } from "lucide-react";
import AdminDirectionBiPanel from "./AdminDirectionBiPanel";

export default function SuperAdminOverviewTabs({
  token,
  overviewContent,
}: {
  token?: string | null;
  overviewContent: ReactNode;
}) {
  const [tab, setTab] = useState<"bi" | "overview">("bi");

  return (
    <div className="space-y-6">
      {/* Barre de choix pleine largeur : BI en premier */}
      <div className="bg-white p-1.5 rounded-2xl border border-navy/10 shadow-xs flex flex-col sm:flex-row gap-2 w-full">
        <button
          type="button"
          onClick={() => setTab("bi")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
            tab === "bi"
              ? "bg-navy text-white shadow-sm"
              : "text-navy/65 hover:bg-blue-vlight/60"
          }`}
        >
          <BarChart3 className={`w-4 h-4 ${tab === "bi" ? "text-orange" : "text-navy/40"}`} />
          <span>1. Pilotage Direction (BI Temps Réel)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("overview")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
            tab === "overview"
              ? "bg-navy text-white shadow-sm"
              : "text-navy/65 hover:bg-blue-vlight/60"
          }`}
        >
          <ShieldAlert className={`w-4 h-4 ${tab === "overview" ? "text-turquoise" : "text-navy/40"}`} />
          <span>2. Effectifs, Système &amp; Actions</span>
        </button>
      </div>

      {tab === "bi" ? <AdminDirectionBiPanel token={token} /> : overviewContent}
    </div>
  );
}
