"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  Link2,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

const RELATION_TYPES = [
  { value: "père", label: "Père" },
  { value: "mère", label: "Mère" },
  { value: "tuteur", label: "Tuteur légal" },
];

export default function AdminFamillesPage() {
  const [links, setLinks] = useState<any[]>([]);
  const [parents, setParents] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [parentId, setParentId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [relationshipType, setRelationshipType] = useState("père");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [lnk, pars, studs] = await Promise.all([
        apiFetch<any[]>("/users/parent-links"),
        apiFetch<any[]>("/users?role=PARENT"),
        apiFetch<any[]>("/users?role=ETUDIANT"),
      ]);
      setLinks(lnk);
      setParents(pars);
      setStudents(studs);
      if (pars.length > 0 && !parentId) setParentId(pars[0].id);
      if (studs.length > 0 && !studentId) setStudentId(studs[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLink = async (e: React.FormEvent, actorId: string) => {
    e.preventDefault();
    if (!parentId || !studentId) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch("/users/parent-links", {
        method: "POST",
        body: JSON.stringify({ parentId, studentId, relationshipType, actorId }),
      });
      setFeedback({ type: "ok", text: "Rattachement Parent ↔ Élève enregistré avec succès." });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: "err", text: err?.message || "Impossible de créer le rattachement." });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async (id: string, actorId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/users/parent-links/${id}?actorId=${encodeURIComponent(actorId)}`, {
        method: "DELETE",
      });
      setFeedback({ type: "ok", text: "Lien familial dissocié." });
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFinance = async (stuId: string, nextValue: boolean, actorId: string) => {
    setBusy(true);
    try {
      await apiFetch(`/users/${stuId}/finance-visibility`, {
        method: "PATCH",
        body: JSON.stringify({ canStudentViewFinance: nextValue, actorId }),
      });
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const filteredLinks = links.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase().trim();
    const hay = [
      l.parent?.firstName,
      l.parent?.lastName,
      l.parent?.pseudo,
      l.student?.firstName,
      l.student?.lastName,
      l.student?.pseudo,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                <HeartHandshake className="h-6 w-6 text-orange" />
                Rattachements Familles (Parent ↔ Élève)
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Associez un élève à son parent (Vie Scolaire / Administration) pour activer le suivi familial, l&apos;assiduité et la gestion financière.
              </p>
            </div>
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold hover:bg-gray-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
            </button>
          </div>

          {feedback && (
            <div
              data-testid="family-feedback-banner"
              className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2 ${
                feedback.type === "ok"
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {feedback.text}
            </div>
          )}

          {/* Formulaire de rattachement */}
          <form
            onSubmit={(e) => handleLink(e, user.id)}
            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1.5">
                Parent / Tuteur
              </label>
              <select
                data-testid="link-parent-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-navy"
              >
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} (@{p.pseudo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1.5">
                Élève / Apprenant
              </label>
              <select
                data-testid="link-student-select"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-navy"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} (@{s.pseudo} • {s.levelCode || "N/A"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-gray-500 mb-1.5">
                Lien de parenté
              </label>
              <select
                data-testid="link-relation-select"
                value={relationshipType}
                onChange={(e) => setRelationshipType(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-navy"
              >
                {RELATION_TYPES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              data-testid="create-family-link-btn"
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange text-white px-5 py-2.5 text-xs font-black hover:bg-orange-dark cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" /> Rattacher Parent ↔ Élève
            </button>
          </form>

          {/* Recherche + Liste des liens */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <Link2 className="h-5 w-5 text-turquoise" />
                Liens Familiaux Actifs ({filteredLinks.length})
              </h2>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher nom ou pseudo..."
                  className="w-full pl-10 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center text-gray-500 text-sm">Chargement des rattachements...</div>
            ) : filteredLinks.length === 0 ? (
              <div className="py-10 text-center text-gray-500 text-sm">
                Aucun rattachement trouvé.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLinks.map((lnk) => (
                  <div
                    key={lnk.id}
                    data-testid={`family-link-${lnk.parent?.pseudo}-${lnk.student?.pseudo}`}
                    className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <div className="rounded-xl bg-white border border-gray-200 px-3 py-2">
                        <span className="text-[10px] font-black uppercase text-rose-600 block">
                          {lnk.relationshipType || "Parent"}
                        </span>
                        <span className="font-black text-navy">
                          {lnk.parent?.firstName} {lnk.parent?.lastName}
                        </span>{" "}
                        <span className="font-mono text-gray-500">@{lnk.parent?.pseudo}</span>
                      </div>

                      <span className="font-black text-orange">↔</span>

                      <div className="rounded-xl bg-white border border-gray-200 px-3 py-2">
                        <span className="text-[10px] font-black uppercase text-turquoise block">
                          Élève ({lnk.student?.levelCode || "N/A"})
                        </span>
                        <span className="font-black text-navy">
                          {lnk.student?.firstName} {lnk.student?.lastName}
                        </span>{" "}
                        <span className="font-mono text-gray-500">@{lnk.student?.pseudo}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleToggleFinance(
                            lnk.student.id,
                            !lnk.student.canStudentViewFinance,
                            user.id,
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black cursor-pointer border ${
                          lnk.student?.canStudentViewFinance
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-amber-50 border-amber-200 text-amber-800"
                        }`}
                        title="Autoriser ou masquer l'état financier pour cet élève"
                      >
                        {lnk.student?.canStudentViewFinance ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Finances visibles élève
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Finances masquées élève
                          </>
                        )}
                      </button>

                      <button
                        data-testid={`unlink-family-${lnk.parent?.pseudo}-${lnk.student?.pseudo}`}
                        type="button"
                        disabled={busy}
                        onClick={() => handleUnlink(lnk.id, user.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-50 text-rose-700 px-3 py-1.5 text-[11px] font-black hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Dissocier
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PlatformShell>
  );
}
