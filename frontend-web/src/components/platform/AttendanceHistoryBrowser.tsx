"use client";

import React, { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, RotateCcw, Search, ShieldCheck } from "lucide-react";

export interface NormalizedAttendanceItem {
  id: string;
  sessionTitle: string;
  subjectName?: string;
  className?: string;
  teacherName?: string;
  studentName?: string;
  studentPseudo?: string;
  roomName?: string;
  dateIso: string;
  status: string;
  note?: string | null;
  validatedBy?: string;
}

interface Props {
  items: NormalizedAttendanceItem[];
  showStudent?: boolean;
  showTeacher?: boolean;
  showClass?: boolean;
  emptyMessage?: string;
  pageSize?: number;
  testIdPrefix?: string;
}

const STATUS_FILTERS = ["ALL", "PRESENT", "ABSENT", "RETARD", "EXCUSE"] as const;

export default function AttendanceHistoryBrowser({
  items,
  showStudent = false,
  showTeacher = true,
  showClass = true,
  emptyMessage = "Aucun enregistrement de présence ne correspond à vos filtres.",
  pageSize = 8,
  testIdPrefix = "history",
}: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [subject, setSubject] = useState<string>("");
  const [classNameFilter, setClassNameFilter] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [page, setPage] = useState(1);

  const uniqueSubjects = useMemo(
    () => Array.from(new Set(items.map((i) => i.subjectName).filter(Boolean) as string[])).sort(),
    [items],
  );

  const uniqueClasses = useMemo(
    () => Array.from(new Set(items.map((i) => i.className).filter(Boolean) as string[])).sort(),
    [items],
  );

  const applyQuickDays = (days: number | null) => {
    setPage(1);
    if (days === null) {
      setFromDate("");
      setToDate("");
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(start.toISOString().split("T")[0]);
    setToDate(end.toISOString().split("T")[0]);
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("ALL");
    setSubject("");
    setClassNameFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (status !== "ALL" && item.status !== status) return false;
      if (subject && item.subjectName !== subject) return false;
      if (classNameFilter && item.className !== classNameFilter) return false;

      if (fromDate || toDate) {
        const d = new Date(item.dateIso).getTime();
        if (fromDate && d < new Date(`${fromDate}T00:00:00`).getTime()) return false;
        if (toDate && d > new Date(`${toDate}T23:59:59`).getTime()) return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const hay = [
          item.sessionTitle,
          item.subjectName,
          item.className,
          item.teacherName,
          item.studentName,
          item.studentPseudo,
          item.roomName,
          item.note,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, status, subject, classNameFilter, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div data-testid={`${testIdPrefix}-browser`} className="space-y-4">
      {/* Barre de filtres multi-critères */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
            <input
              data-testid={`${testIdPrefix}-search-input`}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher séance, élève, prof..."
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold"
            />
          </div>

          <select
            data-testid={`${testIdPrefix}-subject-select`}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setPage(1);
            }}
            className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs font-bold text-navy"
          >
            <option value="">Toutes les matières ({uniqueSubjects.length})</option>
            {uniqueSubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {showClass ? (
            <select
              data-testid={`${testIdPrefix}-class-select`}
              value={classNameFilter}
              onChange={(e) => {
                setClassNameFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs font-bold text-navy"
            >
              <option value="">Toutes les classes ({uniqueClasses.length})</option>
              {uniqueClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <div className="hidden lg:block" />
          )}

          <div className="flex items-center gap-2">
            <input
              data-testid={`${testIdPrefix}-from-input`}
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="flex-1 rounded-xl bg-gray-50 border border-gray-200 px-2.5 py-2 text-[11px] font-semibold"
              title="Date début"
            />
            <input
              data-testid={`${testIdPrefix}-to-input`}
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="flex-1 rounded-xl bg-gray-50 border border-gray-200 px-2.5 py-2 text-[11px] font-semibold"
              title="Date fin"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                data-testid={`${testIdPrefix}-status-${st}`}
                onClick={() => {
                  setStatus(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition-all ${
                  status === st
                    ? "bg-navy text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {st === "ALL" ? "Tous statuts" : st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => applyQuickDays(7)}
              className="px-2.5 py-1 rounded-lg bg-blue-vlight text-navy font-bold hover:bg-blue-100 cursor-pointer"
            >
              7 jours
            </button>
            <button
              type="button"
              onClick={() => applyQuickDays(30)}
              className="px-2.5 py-1 rounded-lg bg-blue-vlight text-navy font-bold hover:bg-blue-100 cursor-pointer"
            >
              30 jours
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Réinitialiser
            </button>
          </div>
        </div>
      </div>

      {/* Liste paginée */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-3">
        <div className="flex items-center justify-between text-xs text-gray-500 pb-2 border-b border-gray-100">
          <span>
            <strong className="text-navy">{filtered.length}</strong> résultat(s) sur {items.length}
          </span>
          <span>
            Page <strong>{safePage}</strong> / {totalPages}
          </span>
        </div>

        {paginated.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">{emptyMessage}</div>
        ) : (
          <div className="space-y-3">
            {paginated.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-100 bg-gray-50/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.subjectName && (
                      <span className="rounded-lg bg-blue-vlight text-orange px-2.5 py-0.5 text-[10px] font-black">
                        {item.subjectName}
                      </span>
                    )}
                    {showClass && item.className && (
                      <span className="rounded-lg bg-gray-200/70 text-navy px-2 py-0.5 text-[10px] font-bold">
                        {item.className}
                      </span>
                    )}
                    <span className="text-sm font-black text-navy">{item.sessionTitle}</span>
                  </div>

                  <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-turquoise" />
                      {new Date(item.dateIso).toLocaleDateString("fr-DZ")}{" "}
                      {new Date(item.dateIso).toLocaleTimeString("fr-DZ", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {showStudent && item.studentName && (
                      <span className="font-bold text-navy">
                        Élève : {item.studentName}{" "}
                        {item.studentPseudo && <span className="font-mono font-normal">(@{item.studentPseudo})</span>}
                      </span>
                    )}
                    {showTeacher && item.teacherName && <span>Prof. {item.teacherName}</span>}
                    {item.roomName && <span>{item.roomName}</span>}
                  </div>
                  {item.note && (
                    <div className="text-[11px] text-amber-800 font-semibold mt-1">Note : {item.note}</div>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[10px] text-teal-dark font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> {item.validatedBy || "Validé Vie Scolaire"}
                  </span>
                  <span
                    className={`rounded-xl px-3 py-1 text-xs font-black ${
                      item.status === "PRESENT"
                        ? "bg-emerald-100 text-emerald-800"
                        : item.status === "ABSENT"
                        ? "bg-red-100 text-red-800"
                        : item.status === "RETARD"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pt-3 flex items-center justify-between border-t border-gray-100 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 font-bold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Précédent
            </button>
            <span className="font-bold text-navy">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 font-bold disabled:opacity-40 cursor-pointer"
            >
              Suivant <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
