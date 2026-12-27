"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Clock, Loader2, Users, X } from "lucide-react";
import { gatewayFetch } from "@/lib/api";

interface StudentProgressItem {
  studentId: string;
  firstName: string | null;
  lastName: string | null;
  pseudo: string;
  viewed: boolean;
  viewedAt: string | null;
  completed: boolean;
}

interface MaterialProgressResponse {
  material: {
    id: string;
    title: string;
    isPreSession: boolean;
    subjectName: string;
    className: string;
  };
  summary: {
    totalStudents: number;
    viewedCount: number;
    notViewedCount: number;
    completionRate: number;
  };
  students: StudentProgressItem[];
}

interface MaterialProgressModalProps {
  materialId: string;
  materialTitle: string;
  token?: string | null;
  actorId?: string;
  onClose: () => void;
}

export default function MaterialProgressModal({
  materialId,
  materialTitle,
  token,
  actorId,
  onClose,
}: MaterialProgressModalProps) {
  const [data, setData] = useState<MaterialProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await gatewayFetch<MaterialProgressResponse>(
          `/pedagogie/materials/${encodeURIComponent(materialId)}/progress`,
          { token, timeoutMs: 4000 }
        );
        if (active) setData(res);
      } catch (err: any) {
        if (active) setError(err?.message || "Impossible de charger le suivi pré-séance.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [materialId, token]);

  const handleNotify = async () => {
    setNotifying(true);
    setNotice(null);
    setError(null);
    try {
      const res = await gatewayFetch<{ notifiedCount: number; parentsNotified?: number }>(
        `/pedagogie/materials/${encodeURIComponent(materialId)}/notify-unviewed`,
        {
          method: "POST",
          token,
          body: JSON.stringify({ actorId }),
        }
      );
      setNotice(
        res.notifiedCount > 0
          ? `${res.notifiedCount} élève(s) relancé(s)${res.parentsNotified ? ` (+ ${res.parentsNotified} parent(s))` : ""}.`
          : "Tous les élèves ont déjà consulté cette ressource."
      );
    } catch (err: any) {
      setError(err?.message || "Échec de l'envoi des rappels.");
    } finally {
      setNotifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-navy/10 overflow-hidden max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 border-b border-navy/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-teal-dark bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 mb-1">
              <Users className="w-3 h-3" />
              Suivi pré-séance (F09.8)
            </div>
            <h3 className="text-base font-black text-navy truncate">
              {data?.material.title || materialTitle}
            </h3>
            {data?.material.className && (
              <p className="text-[11px] text-navy/55 font-semibold">
                {data.material.subjectName} • {data.material.className}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-navy/50">
              <Loader2 className="w-6 h-6 animate-spin text-turquoise" />
              <span className="text-xs font-bold">Chargement des consultations...</span>
            </div>
          ) : error && !data ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {error}
            </div>
          ) : data ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                  <div className="text-2xl font-black text-emerald-700">{data.summary.viewedCount}</div>
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">Ont consulté</div>
                </div>
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-center">
                  <div className="text-2xl font-black text-amber-700">{data.summary.notViewedCount}</div>
                  <div className="text-[10px] font-bold text-amber-800 uppercase">En attente</div>
                </div>
                <div className="rounded-2xl bg-blue-vlight border border-navy/10 p-3 text-center">
                  <div className="text-2xl font-black text-navy">{data.summary.completionRate}%</div>
                  <div className="text-[10px] font-bold text-navy/70 uppercase">Taux lecture</div>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-turquoise transition-all"
                  style={{ width: `${data.summary.completionRate}%` }}
                />
              </div>

              {notice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                  {notice}
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              {data.summary.notViewedCount > 0 && (
                <button
                  type="button"
                  disabled={notifying}
                  onClick={handleNotify}
                  className="w-full py-2.5 px-4 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {notifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                  Relancer les {data.summary.notViewedCount} élève(s) non-lecteur(s)
                </button>
              )}

              {data.students.length === 0 ? (
                <p className="text-xs text-navy/50 text-center py-4">
                  Aucun élève rattaché à cette classe ou ce niveau.
                </p>
              ) : (
                <div className="divide-y divide-navy/5 border border-navy/10 rounded-2xl overflow-hidden">
                  {data.students.map((s) => {
                    const name = `${s.firstName || ""} ${s.lastName || ""}`.trim() || s.pseudo;
                    return (
                      <div
                        key={s.studentId}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white"
                      >
                        <div>
                          <div className="text-xs font-black text-navy">{name}</div>
                          <div className="text-[10px] text-navy/50">@{s.pseudo}</div>
                        </div>
                        {s.viewed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Vu {s.viewedAt ? `le ${new Date(s.viewedAt).toLocaleDateString("fr-FR")}` : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            <Clock className="w-3 h-3" />
                            Non consulté
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
