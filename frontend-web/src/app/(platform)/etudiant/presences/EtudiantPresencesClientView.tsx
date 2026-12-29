"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle2, Clock, XCircle, AlertCircle } from "lucide-react";
import { Profile } from "@/lib/types";

const STATUS_META: Record<string, { label: string; cls: string; icon: any }> = {
  PRESENT: {
    label: "Présent",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  RETARD: {
    label: "Retard",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  ABSENT: {
    label: "Absent",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircle,
  },
  EXCUSE: {
    label: "Excusé",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
    icon: AlertCircle,
  },
};

export default function EtudiantPresencesClientView({
  student,
  initialRecords,
}: {
  student: Profile;
  initialRecords: any[];
}) {
  const [filter, setFilter] = useState<string>("ALL");

  const counts = {
    ALL: initialRecords.length,
    PRESENT: initialRecords.filter((r) => r.status === "PRESENT").length,
    RETARD: initialRecords.filter((r) => r.status === "RETARD").length,
    ABSENT: initialRecords.filter((r) => r.status === "ABSENT").length,
    EXCUSE: initialRecords.filter((r) => r.status === "EXCUSE").length,
  };

  const filtered =
    filter === "ALL" ? initialRecords : initialRecords.filter((r) => r.status === filter);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
          <CalendarCheck className="w-3.5 h-3.5 text-turquoise" />
          Espace Élève
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
          Mes Présences &amp; Assiduité
        </h1>
        <p className="text-sm text-navy/60 mt-1">
          Historique personnel des présences, retards et absences de{" "}
          <strong>{student.firstName || student.pseudo}</strong>.
        </p>
      </div>

      {/* Compteurs simples */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-emerald-200/70 shadow-2xs">
          <div className="text-[10px] font-black uppercase text-emerald-700">Présences</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{counts.PRESENT}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-amber-200/70 shadow-2xs">
          <div className="text-[10px] font-black uppercase text-amber-700">Retards</div>
          <div className="text-2xl font-black text-amber-700 mt-1">{counts.RETARD}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-rose-200/70 shadow-2xs">
          <div className="text-[10px] font-black uppercase text-rose-700">Absences</div>
          <div className="text-2xl font-black text-rose-700 mt-1">{counts.ABSENT}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-sky-200/70 shadow-2xs">
          <div className="text-[10px] font-black uppercase text-sky-700">Excusées</div>
          <div className="text-2xl font-black text-sky-700 mt-1">{counts.EXCUSE}</div>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center gap-2">
        {(["ALL", "PRESENT", "RETARD", "ABSENT", "EXCUSE"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
              filter === key
                ? "bg-navy text-white border-navy"
                : "bg-white text-navy/70 border-navy/10 hover:bg-blue-vlight"
            }`}
          >
            {key === "ALL" ? "Tous" : STATUS_META[key].label} ({counts[key]})
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="bg-white rounded-3xl border border-navy/10 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-navy/50 font-semibold">
            Aucun enregistrement de présence pour ce filtre.
          </div>
        ) : (
          <div className="divide-y divide-navy/5">
            {filtered.map((rec: any) => {
              const meta = STATUS_META[rec.status] || STATUS_META.PRESENT;
              const Icon = meta.icon;
              const sessTitle = rec.session?.title || "Séance";
              const subject = rec.session?.subject?.name || "";
              const dateVal = rec.session?.startTime || rec.markedAt || rec.createdAt;
              return (
                <div
                  key={rec.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-black text-navy">{sessTitle}</div>
                    <div className="text-xs text-navy/55 font-medium">
                      {subject ? `${subject} • ` : ""}
                      {dateVal ? new Date(dateVal).toLocaleString("fr-DZ") : ""}
                    </div>
                    {rec.note && (
                      <div className="text-[11px] text-navy/70 mt-0.5 italic">
                        Remarque : {rec.note}
                      </div>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-auto ${meta.cls}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
