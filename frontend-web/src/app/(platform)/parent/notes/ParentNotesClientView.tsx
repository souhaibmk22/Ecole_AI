"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  Award,
  TrendingUp,
  BookOpen,
  Calendar,
  Sparkles,
  ChevronRight,
  GraduationCap,
  Loader2,
} from "lucide-react";
import { ParentChildInfo } from "@/lib/types";
import ParentChildSelector from "@/components/platform/ParentChildSelector";
import { fetchChildNotesAction, fetchChildEvaluationReportsAction } from "../actions";

interface ParentNotesClientViewProps {
  initialChildren: ParentChildInfo[];
}

export default function ParentNotesClientView({
  initialChildren,
}: ParentNotesClientViewProps) {
  const [childrenList] = useState<ParentChildInfo[]>(initialChildren);
  const [selectedChildId, setSelectedChildId] = useState<string>(
    initialChildren[0]?.id || ""
  );

  const [notesData, setNotesData] = useState<{
    subjects: any[];
    generalAverage: number | null;
    totalGradesCount: number;
  }>({
    subjects: [],
    generalAverage: null,
    totalGradesCount: 0,
  });
  const [evaluationReports, setEvaluationReports] = useState<any[]>([]);
  const [reportsCache, setReportsCache] = useState<Record<string, any[]>>({});

  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"notes" | "bilans">(
    tabParam === "bilans" ? "bilans" : "notes"
  );

  useEffect(() => {
    if (tabParam === "notes" || tabParam === "bilans") {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Cache mémoire 0ms par élève
  const notesCache = useRef<Record<string, { subjects: any[]; generalAverage: number | null; totalGradesCount: number }>>({});

  const activeChild = childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const handleSelectChild = (childId: string) => {
    if (childId === selectedChildId) return;
    setSelectedChildId(childId);

    const cached = notesCache.current[childId];
    if (cached) {
      setNotesData(cached);
      setLoading(false);
    } else {
      setNotesData({ subjects: [], generalAverage: null, totalGradesCount: 0 });
      setLoading(true);
    }
  };

  useEffect(() => {
    if (!selectedChildId) return;

    let isMounted = true;
    const cached = notesCache.current[selectedChildId];
    if (cached) {
      setNotesData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    Promise.all([
      fetchChildNotesAction(selectedChildId),
      fetchChildEvaluationReportsAction(selectedChildId),
    ])
      .then(([res, repRes]) => {
        if (!isMounted) return;
        if (res.success) {
          const newData = {
            subjects: res.subjects || [],
            generalAverage: res.generalAverage ?? null,
            totalGradesCount: res.totalGradesCount || 0,
          };
          setNotesData(newData);
          notesCache.current[selectedChildId] = newData;
        }
        const reps = repRes?.reports || [];
        setEvaluationReports(reps);
        setReportsCache((prev) => ({ ...prev, [selectedChildId]: reps }));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedChildId]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-navy/5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 text-purple-700 font-bold text-xs uppercase tracking-wider mb-1">
            <Award className="w-3.5 h-3.5 text-purple-600" />
            Relevé de Notes & Évaluations
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Notes de {activeChild?.firstName || "votre enfant"}
          </h1>
          <p className="text-xs sm:text-sm text-navy/60">
            Moyennes par matière et appréciations des enseignants.
          </p>
        </div>

        <ParentChildSelector
          childrenList={childrenList}
          selectedChildId={selectedChildId}
          onSelectChild={handleSelectChild}
          isLoading={loading}
        />
      </div>

      {/* Sélecteur 2 onglets : Notes vs Bilans */}
      <div className="bg-blue-vlight/80 p-1.5 rounded-2xl border border-navy/5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("notes")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "notes"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-purple-200/80"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Award className={`w-4 h-4 ${activeTab === "notes" ? "text-purple-600" : "text-navy/40"}`} />
          <span>1. Notes &amp; Moyennes</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              activeTab === "notes" ? "bg-purple-100 text-purple-700" : "bg-navy/10 text-navy/60"
            }`}
          >
            {notesData.totalGradesCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bilans")}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === "bilans"
              ? "bg-white text-navy shadow-md border border-navy/5 ring-1 ring-turquoise/30"
              : "text-navy/60 hover:text-navy hover:bg-white/40"
          }`}
        >
          <Sparkles className={`w-4 h-4 ${activeTab === "bilans" ? "text-turquoise" : "text-navy/40"}`} />
          <span>2. Bilans &amp; Recommandations</span>
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
              activeTab === "bilans" ? "bg-teal-50 text-teal-dark" : "bg-navy/10 text-navy/60"
            }`}
          >
            {evaluationReports.length}
          </span>
        </button>
      </div>

      {/* ONGLET 1 : NOTES & MOYENNES */}
      {activeTab === "notes" && (
      <div className="space-y-6">
      {/* Carte Moyenne Générale */}
      <div className="bg-gradient-to-br from-navy to-[#1a2e3b] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-turquoise text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Synthèse Trimestrielle
          </span>
          <h2 className="text-xl sm:text-2xl font-black">
            Moyenne Générale : {activeChild.firstName} {activeChild.lastName}
          </h2>
          {loading ? (
            <div className="h-4 w-44 bg-white/20 rounded-md animate-pulse" />
          ) : (
            <p className="text-xs text-white/60">
              {notesData.totalGradesCount} évaluation(s) notée(s) enregistrée(s)
            </p>
          )}
        </div>

        <div className="bg-white/10 backdrop-blur-md px-8 py-5 rounded-3xl border border-white/15 text-center shrink-0 shadow-lg min-w-[140px]">
          <span className="text-[10px] text-white/60 uppercase font-black tracking-widest block mb-1">
            Moyenne
          </span>
          {loading ? (
            <div className="h-10 w-20 bg-white/20 rounded-xl animate-pulse mx-auto my-1" />
          ) : (
            <div>
              <span className="text-4xl sm:text-5xl font-black text-turquoise">
                {notesData.generalAverage !== null ? `${notesData.generalAverage}` : "--"}
              </span>
              <span className="text-sm font-bold text-white/70"> / 20</span>
            </div>
          )}
        </div>
      </div>

      {/* Liste des matières et notes */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-navy/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-50" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-28 bg-navy/10 rounded-md" />
                    <div className="h-3 w-16 bg-navy/10 rounded-md" />
                  </div>
                </div>
                <div className="h-6 w-14 bg-purple-100 rounded-xl" />
              </div>
              <div className="space-y-2.5">
                <div className="h-10 bg-blue-vlight/40 rounded-2xl" />
                <div className="h-10 bg-blue-vlight/40 rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : notesData.subjects.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-navy/5 shadow-sm space-y-2">
          <Award className="w-10 h-10 text-navy/30 mx-auto" />
          <h3 className="text-sm font-bold text-navy">Aucune note enregistrée pour le moment</h3>
          <p className="text-xs text-navy/50">Les notes attribuées par les professeurs apparaîtront ici.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {notesData.subjects.map((subj) => (
            <div
              key={subj.subjectId}
              className="bg-white rounded-3xl p-6 border border-navy/5 shadow-sm space-y-4 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between pb-3 border-b border-navy/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 font-black flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-navy">{subj.subject_name}</h3>
                    <p className="text-xs text-navy/50">{subj.grades.length} note(s)</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-navy/50 font-bold uppercase block">Moyenne</span>
                  <span className="text-xl font-black text-purple-700">{subj.average}/20</span>
                </div>
              </div>

              {/* Liste des évaluations de cette matière */}
              <div className="space-y-2.5">
                {subj.grades.map((g: any) => (
                  <div
                    key={g.id}
                    className="p-3 bg-blue-vlight/40 rounded-2xl flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-navy truncate">{g.title}</div>
                      {g.feedback && (
                        <p className="text-[11px] text-navy/60 italic truncate mt-0.5">
                          « {g.feedback} »
                        </p>
                      )}
                    </div>
                    <span className="font-black text-sm text-navy px-2.5 py-1 rounded-xl bg-white shadow-2xs shrink-0">
                      {g.grade}/20
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
      )}

      {/* ONGLET 2 : BILANS PÉDAGOGIQUES & RECOMMANDATIONS STRUCTURÉS DES ENSEIGNANTS */}
      {activeTab === "bilans" && (
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-[10px] font-black uppercase tracking-wider mb-1.5 border border-teal-200/60">
            <Sparkles className="w-3.5 h-3.5 text-turquoise" />
            Suivi Pédagogique
          </div>
          <h2 className="text-xl font-black text-navy">
            Bilans &amp; Recommandations des Enseignants ({evaluationReports.length})
          </h2>
        </div>

        {evaluationReports.length === 0 ? (
          <p className="text-xs text-navy/50 bg-slate-50 border border-dashed border-navy/15 rounded-2xl p-6 text-center">
            Aucun bilan pédagogique structuré n&apos;a encore été publié par les enseignants de {activeChild?.firstName || "votre enfant"}.
          </p>
        ) : (
          <div className={`grid gap-5 ${evaluationReports.length === 1 ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
            {evaluationReports.map((ev: any) => {
              const scoreNum = ev.score !== null && ev.score !== undefined ? Number(ev.score) : null;
              const scoreTone =
                scoreNum === null
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : scoreNum >= 14
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : scoreNum >= 10
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-rose-50 text-rose-700 border-rose-200";
              const teacherName = ev.teacher
                ? `${ev.teacher.firstName || ""} ${ev.teacher.lastName || ""}`.trim()
                : "";
              return (
                <div
                  key={ev.id}
                  className="rounded-3xl border border-navy/10 bg-gradient-to-br from-white to-slate-50/80 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-navy/10">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-navy text-white text-[10px] font-black uppercase tracking-wider">
                          {ev.period || "Bilan"}
                        </span>
                        {ev.createdAt && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/50">
                            <Calendar className="w-3 h-3" />
                            {new Date(ev.createdAt).toLocaleDateString("fr-DZ")}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-navy tracking-tight">
                        {ev.subject?.name || "Bilan Général"}
                      </h3>
                      {teacherName && (
                        <p className="text-xs font-semibold text-navy/60 inline-flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-turquoise" />
                          <span>Enseignant : {teacherName}</span>
                        </p>
                      )}
                    </div>

                    {scoreNum !== null && (
                      <div className={`px-4 py-2 rounded-2xl border text-center shrink-0 ${scoreTone}`}>
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-75">
                          Appréciation
                        </span>
                        <span className="text-2xl font-black leading-none">{scoreNum}</span>
                        <span className="text-xs font-bold opacity-75"> / 20</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 space-y-1">
                      <span className="inline-flex items-center gap-1.5 font-black text-emerald-800 uppercase text-[10px] tracking-wider">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                        Points forts
                      </span>
                      <p className="text-navy/85 leading-relaxed whitespace-pre-line">
                        {ev.strengths || "—"}
                      </p>
                    </div>

                    {ev.weaknesses ? (
                      <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-4 space-y-1">
                        <span className="inline-flex items-center gap-1.5 font-black text-amber-800 uppercase text-[10px] tracking-wider">
                          <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                          À améliorer
                        </span>
                        <p className="text-navy/85 leading-relaxed whitespace-pre-line">
                          {ev.weaknesses}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-slate-50 border border-dashed border-navy/15 p-4 space-y-1 flex flex-col justify-center">
                        <span className="font-black text-navy/40 uppercase text-[10px] tracking-wider">
                          À améliorer
                        </span>
                        <p className="text-navy/50 italic">Aucun point bloquant signalé.</p>
                      </div>
                    )}
                  </div>

                  {ev.recommendation && (
                    <div className="rounded-2xl bg-teal-50/80 border border-teal-200/80 p-4 text-xs space-y-1">
                      <span className="inline-flex items-center gap-1.5 font-black text-teal-dark uppercase text-[10px] tracking-wider">
                        <Sparkles className="w-3.5 h-3.5 text-turquoise" />
                        Recommandation de l&apos;enseignant
                      </span>
                      <p className="text-navy leading-relaxed font-medium whitespace-pre-line">
                        {ev.recommendation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
