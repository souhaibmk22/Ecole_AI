"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";
import AttendanceHistoryBrowser, {
  NormalizedAttendanceItem,
} from "@/components/platform/AttendanceHistoryBrowser";

export default function VieScolaireHistoriquePage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any[]>("/scolarite/attendance/history?limit=200");
      setRecords(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const normalizedItems: NormalizedAttendanceItem[] = useMemo(
    () =>
      records.map((att) => ({
        id: att.id,
        sessionTitle: att.session?.title || "Séance",
        subjectName: att.session?.subject?.name,
        className: att.session?.classGroup?.name,
        teacherName: att.session?.teacher
          ? `${att.session.teacher.firstName} ${att.session.teacher.lastName}`
          : undefined,
        studentName: att.student ? `${att.student.firstName} ${att.student.lastName}` : undefined,
        studentPseudo: att.student?.pseudo,
        roomName: att.session?.room?.name,
        dateIso: att.session?.startTime || att.markedAt,
        status: att.status,
        validatedBy: "Enregistré Vie Scolaire / Admin",
      })),
    [records],
  );

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                <ClipboardCheck className="h-6 w-6 text-turquoise" />
                Historique Global des Présences (École)
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Archive complète filtrable par élève, classe, matière, statut et plage de dates.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/admin/presences"
                className="rounded-xl bg-orange px-4 py-2 text-xs font-black text-white hover:bg-orange-dark"
              >
                + Nouvel Appel
              </Link>
              <button
                onClick={loadHistory}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold hover:bg-gray-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">Chargement de l&apos;historique global...</div>
          ) : (
            <AttendanceHistoryBrowser
              items={normalizedItems}
              showStudent={true}
              showTeacher={true}
              showClass={true}
              pageSize={10}
              testIdPrefix="global-history"
            />
          )}
        </div>
      )}
    </PlatformShell>
  );
}
