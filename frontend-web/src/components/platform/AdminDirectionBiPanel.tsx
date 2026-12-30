"use client";

import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Building2, Eye, Users, TrendingUp, Loader2 } from "lucide-react";
import { formatDa, gatewayFetch } from "@/lib/api";

export default function AdminDirectionBiPanel({ token }: { token?: string | null }) {
  const [bi, setBi] = useState<any>(null);
  const [visits, setVisits] = useState<{ total: number; todayCount: number }>({ total: 0, todayCount: 0 });
  const [loading, setLoading] = useState(true);
  const [granularity, setGranularity] = useState<"week" | "month" | "year">("month");

  useEffect(() => {
    Promise.all([
      gatewayFetch<any>("/scolarite/direction-bi", { token, timeoutMs: 5000 }).catch(() => null),
      gatewayFetch<{ total: number; todayCount: number }>("/metrics/visits", { token, timeoutMs: 3000 }).catch(() => ({
        total: 0,
        todayCount: 0,
      })),
    ])
      .then(([biData, vData]) => {
        setBi(biData);
        setVisits(vData || { total: 0, todayCount: 0 });
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-navy/10 shadow-sm text-center text-xs text-navy/50">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-turquoise" />
        Chargement du tableau BI Direction...
      </div>
    );
  }

  if (!bi) return null;

  const activeEnrollSeries =
    granularity === "week"
      ? bi.enrollmentsByWeek || []
      : granularity === "year"
      ? bi.enrollmentsByYear || []
      : bi.enrollmentsByMonth || [];
  const maxEnroll = Math.max(1, ...activeEnrollSeries.map((m: any) => m.count || 0));
  const maxRes = Math.max(1, ...(bi.resourcesBySubject || []).map((r: any) => r.total || 0));
  const maxLoad = Math.max(
    1,
    ...(bi.teacherLoad || []).flatMap((t: any) => [t.availableHours || 0, t.scheduledHours || 0])
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-navy flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-orange" />
            Pilotage Direction (BI Temps Réel)
          </h2>
          <p className="text-xs text-navy/60">
            Indicateurs calculés directement depuis PostgreSQL (inscriptions, ressources, charge enseignants, salles et visites).
          </p>
        </div>
      </div>

      {/* 4 mini KPIs BI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm">
          <div className="text-[10px] font-black uppercase text-navy/50 flex items-center justify-between">
            Inscriptions <TrendingUp className="w-4 h-4 text-turquoise" />
          </div>
          <div className="text-2xl font-black text-navy mt-1">{bi.totalEnrollments}</div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm">
          <div className="text-[10px] font-black uppercase text-navy/50 flex items-center justify-between">
            Ressources <BookOpen className="w-4 h-4 text-orange" />
          </div>
          <div className="text-2xl font-black text-navy mt-1">{bi.totalResources}</div>
          <div className="text-[11px] text-navy/50">
            {bi.totalMaterials} cours • {bi.totalAssignments} devoirs
          </div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm">
          <div className="text-[10px] font-black uppercase text-navy/50 flex items-center justify-between">
            Occupation Salles <Building2 className="w-4 h-4 text-teal-dark" />
          </div>
          <div className="text-2xl font-black text-teal-dark mt-1">{bi.avgRoomOccupancy}%</div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-navy/10 shadow-sm">
          <div className="text-[10px] font-black uppercase text-navy/50 flex items-center justify-between">
            Visites Vitrine <Eye className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-navy mt-1">{visits.total}</div>
          <div className="text-[11px] text-navy/50">{visits.todayCount} aujourd&apos;hui</div>
        </div>
      </div>

      {/* 2 graphiques côte à côte */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Évolution des inscriptions (Semaine / Mois / Année) */}
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-navy">Évolution des inscriptions</h3>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: "week", label: "Semaine" },
                  { id: "month", label: "Mois" },
                  { id: "year", label: "Année" },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGranularity(g.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                    granularity === g.id ? "bg-navy text-white shadow-xs" : "text-navy/60 hover:text-navy"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          {activeEnrollSeries.length === 0 ? (
            <p className="text-xs text-navy/50">Aucune inscription enregistrée.</p>
          ) : (
            <div className="space-y-2.5">
              {activeEnrollSeries.map((m: any) => (
                <div key={m.key} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-navy capitalize">{m.label}</span>
                    <span className="text-navy/60">
                      <strong>{m.count}</strong> insc. • {formatDa(m.revenueDa)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-turquoise"
                      style={{ width: `${Math.max(6, Math.round((m.count / maxEnroll) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ressources pédagogiques par matière */}
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <h3 className="text-sm font-black text-navy">Ressources pédagogiques par matière</h3>
          {(!bi.resourcesBySubject || bi.resourcesBySubject.length === 0) ? (
            <p className="text-xs text-navy/50">Aucune ressource publiée.</p>
          ) : (
            <div className="space-y-2.5">
              {bi.resourcesBySubject.map((r: any) => (
                <div key={r.subject} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-navy">{r.subject}</span>
                    <span className="text-navy/60">
                      <strong>{r.total}</strong> ({r.materials} cours, {r.assignments} devoirs)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-orange"
                      style={{ width: `${Math.max(6, Math.round((r.total / maxRes) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Charge vs disponibilités enseignants */}
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <h3 className="text-sm font-black text-navy flex items-center gap-1.5">
            <Users className="w-4 h-4 text-turquoise" />
            Disponibilités vs Heures planifiées (Enseignants)
          </h3>
          {(!bi.teacherLoad || bi.teacherLoad.length === 0) ? (
            <p className="text-xs text-navy/50">Aucun enseignant actif.</p>
          ) : (
            <div className="space-y-3">
              {bi.teacherLoad.map((t: any) => (
                <div key={t.id} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-navy">{t.name}</span>
                    <span className="text-navy/60">
                      Dispo <strong>{t.availableHours}h</strong> • Planifié <strong>{t.scheduledHours}h</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.round((t.availableHours / maxLoad) * 100)}%` }}
                      />
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-navy"
                        style={{ width: `${Math.round((t.scheduledHours / maxLoad) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top occupation salles */}
        <div className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
          <h3 className="text-sm font-black text-navy flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-orange" />
            Occupation des salles
          </h3>
          {(!bi.topRooms || bi.topRooms.length === 0) ? (
            <p className="text-xs text-navy/50">Aucune salle configurée.</p>
          ) : (
            <div className="space-y-2.5">
              {bi.topRooms.map((r: any) => (
                <div key={r.id} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-navy">{r.name}</span>
                    <span className="text-teal-dark font-black">{r.occupancyRate}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{ width: `${Math.max(4, r.occupancyRate)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* État & évolution du catalogue */}
        {bi.catalogueStats && (
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-black text-navy flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-600" />
                État &amp; Évolution du Catalogue
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {bi.catalogueStats.active} active(s)
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  {bi.catalogueStats.draft} brouillon(s)
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-navy/60 border border-navy/10">
                  {bi.catalogueStats.archived} archivée(s)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(bi.catalogueStats.topOffers || []).map((o: any, idx: number) => (
                <div key={o.id} className="bg-slate-50 border border-navy/10 rounded-2xl p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-purple-700">#{idx + 1} POPULAIRE</span>
                    <span className="text-[10px] font-bold text-navy/50">{o.status}</span>
                  </div>
                  <div className="font-bold text-navy truncate">{o.title}</div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-black text-orange">{formatDa(o.priceDa)}</span>
                    <span className="font-bold text-teal-dark">{o.enrollmentsCount} inscription(s)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
