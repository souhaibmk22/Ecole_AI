"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import PlatformShell from "@/components/platform/PlatformShell";

function generateTempPassword(length = 10): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const numbers = "23456789";
  const symbols = "!@#%";
  const all = upper + lower + numbers + symbols;
  let pwd =
    upper[Math.floor(Math.random() * upper.length)] +
    lower[Math.floor(Math.random() * lower.length)] +
    numbers[Math.floor(Math.random() * numbers.length)] +
    symbols[Math.floor(Math.random() * symbols.length)];
  for (let i = 4; i < length; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }
  return pwd
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
}

export default function AdminUtilisateursPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [parents, setParents] = useState<any[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Manual Creation Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [role, setRole] = useState<"ETUDIANT" | "PARENT" | "PROF" | "ADMIN" | "VIE_SCOLAIRE">("ETUDIANT");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [levelCode, setLevelCode] = useState("3AS");
  const [schoolOrigin, setSchoolOrigin] = useState("");
  const [parentId, setParentId] = useState("");
  const [password, setPassword] = useState(() => generateTempPassword(10));
  const [createdCredentials, setCreatedCredentials] = useState<{
    pseudo: string;
    password: string;
    fullName: string;
    role: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allUsers, lvls] = await Promise.all([
        apiFetch<any[]>("/users"),
        apiFetch<any[]>("/catalogue/levels"),
      ]);
      setUsers(allUsers);
      setLevels(lvls);
      setParents(allUsers.filter((u) => u.role === "PARENT"));
      if (lvls.length > 0 && !lvls.some((l) => l.code === levelCode)) {
        setLevelCode(lvls[0].code);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pendingUsers = useMemo(() => users.filter((u) => u.isActive === false), [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter === "PENDING" && u.isActive !== false) return false;
      if (roleFilter !== "ALL" && roleFilter !== "PENDING" && u.role !== roleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const hay = `${u.firstName} ${u.lastName} ${u.pseudo} ${u.email || ""} ${u.phone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, search]);

  const handleToggleActive = async (targetUser: any, nextActive: boolean, actorId: string) => {
    setBusyId(targetUser.id);
    setFeedback(null);
    try {
      await apiFetch(`/users/${targetUser.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextActive, actorId }),
      });
      setFeedback({
        type: "ok",
        text: `Compte @${targetUser.pseudo} ${nextActive ? "activé" : "suspendu"} avec succès.`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "err", text: err?.message || "Erreur lors de la mise à jour du statut." });
    } finally {
      setBusyId(null);
    }
  };

  const handleManualCreate = async (e: React.FormEvent, actorId: string) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiFetch<any>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          role,
          firstName,
          lastName,
          phone,
          email: email || undefined,
          levelCode: role === "ETUDIANT" ? levelCode : undefined,
          schoolOrigin: role === "ETUDIANT" ? schoolOrigin : undefined,
          parentId: role === "ETUDIANT" && parentId ? parentId : undefined,
          password,
          isSelfRegister: false,
          actorId,
        }),
      });
      setModalOpen(false);
      setCreatedCredentials({
        pseudo: res.user?.pseudo,
        password,
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        role,
      });
      setCopiedCreds(false);
      setFirstName("");
      setLastName("");
      setPhone("");
      setEmail("");
      setSchoolOrigin("");
      setParentId("");
      setPassword(generateTempPassword(10));
      setFeedback({
        type: "ok",
        text: `Compte créé et activé : @${res.user?.pseudo} (identifiants prêts à remettre ci-dessous).`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "err", text: err?.message || "Erreur lors de la création." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PlatformShell expectedRoles={["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]}>
      {({ user }) => {
        const isDirection = user.role === "DIRECTION" || user.role === "SUPER_ADMIN";

        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black text-navy flex items-center gap-2">
                  <Users className="h-6 w-6 text-orange" />
                  Gestion des Utilisateurs &amp; Activation des Comptes
                </h1>
                <p className="text-sm text-gray-500 font-medium">
                  Ajoutez manuellement des élèves, parents ou professeurs et activez les comptes créés en auto-inscription.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadData}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold hover:bg-gray-50 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
                </button>
                <button
                  data-testid="open-manual-user-btn"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-orange-dark cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" /> Ajouter un Compte
                </button>
              </div>
            </div>

            {feedback && (
              <div
                data-testid="users-feedback-banner"
                className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2 ${
                  feedback.type === "ok"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-700"
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {feedback.text}
              </div>
            )}

            {createdCredentials && (
              <div
                data-testid="created-credentials-card"
                className="rounded-3xl border border-emerald-300 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-emerald-700" />
                    Identifiants générés pour {createdCredentials.fullName} ({createdCredentials.role})
                  </div>
                  <div className="text-emerald-900 font-mono">
                    Pseudo : <strong>{createdCredentials.pseudo}</strong> • Mot de passe temporaire :{" "}
                    <strong className="bg-white px-2 py-0.5 rounded border border-emerald-200">
                      {createdCredentials.password}
                    </strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `Identifiant: ${createdCredentials.pseudo}\nMot de passe: ${createdCredentials.password}`,
                      );
                      setCopiedCreds(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-3.5 py-2 text-xs font-black hover:bg-emerald-800 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedCreds ? "Copié ✓" : "Copier identifiants"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatedCredentials(null)}
                    className="p-1.5 rounded-xl hover:bg-emerald-100 text-emerald-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Alerte comptes en attente d'activation */}
            {pendingUsers.length > 0 && (
              <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-black text-amber-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    {pendingUsers.length} compte(s) en attente d&apos;activation administrative
                  </div>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {pendingUsers.map((pu) => (
                    <div
                      key={pu.id}
                      data-testid={`pending-user-${pu.pseudo}`}
                      className="rounded-2xl bg-white border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-black text-navy">
                          {pu.firstName} {pu.lastName}{" "}
                          <span className="font-mono text-gray-500 font-normal">@{pu.pseudo}</span>
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {pu.role} • {pu.levelCode || "N/A"} • {pu.phone || pu.email || "Sans contact"}
                        </div>
                      </div>
                      <button
                        data-testid={`activate-user-${pu.pseudo}`}
                        disabled={busyId === pu.id}
                        onClick={() => handleToggleActive(pu, true, user.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-[11px] font-black hover:bg-emerald-700 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Activer
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filtres & Tableau */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                  {[
                    { key: "ALL", label: `Tous (${users.length})` },
                    { key: "PENDING", label: `En attente (${pendingUsers.length})` },
                    { key: "ETUDIANT", label: "Élèves" },
                    { key: "PARENT", label: "Parents" },
                    { key: "PROF", label: "Professeurs" },
                    { key: "ADMIN", label: "Admin" },
                  ].map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setRoleFilter(t.key)}
                      className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                        roleFilter === t.key ? "bg-navy text-white" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nom, pseudo, tél..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {filteredUsers.map((u) => (
                  <div
                    key={u.id}
                    data-testid={`user-row-${u.pseudo}`}
                    className="rounded-2xl border border-gray-100 bg-gray-50/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-navy">
                          {u.firstName} {u.lastName}
                        </span>
                        <span className="font-mono text-gray-500">@{u.pseudo}</span>
                        <span className="rounded bg-blue-vlight text-orange px-2 py-0.5 text-[10px] font-black">
                          {u.role}
                        </span>
                        {u.levelCode && (
                          <span className="rounded bg-gray-200 text-navy px-2 py-0.5 text-[10px] font-bold">
                            {u.levelCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        {u.phone || "Tél. non renseigné"} • {u.email || "Sans email"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {u.isActive ? (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black">
                            <ShieldCheck className="w-3 h-3" /> Actif
                          </span>
                          {u.id !== user.id && (
                            <button
                              disabled={busyId === u.id}
                              onClick={() => handleToggleActive(u, false, user.id)}
                              className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-1 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                            >
                              Suspendre
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-black">
                            <ShieldAlert className="w-3 h-3" /> En attente
                          </span>
                          <button
                            data-testid={`activate-btn-${u.pseudo}`}
                            disabled={busyId === u.id}
                            onClick={() => handleToggleActive(u, true, user.id)}
                            className="rounded-xl bg-emerald-600 text-white px-3 py-1 text-[11px] font-black hover:bg-emerald-700 cursor-pointer"
                          >
                            Activer
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Ajout Manuel */}
            {modalOpen && (
              <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-navy/10">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                    <h3 className="text-lg font-black text-navy">Créer un Compte Manuellement</h3>
                    <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-full hover:bg-gray-100">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={(e) => handleManualCreate(e, user.id)} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-navy mb-1">Rôle du compte</label>
                      <select
                        data-testid="manual-user-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as any)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-bold"
                      >
                        <option value="ETUDIANT">Élève / Apprenant</option>
                        <option value="PARENT">Parent d&apos;élève</option>
                        <option value="PROF">Professeur</option>
                        {isDirection && (
                          <>
                            <option value="VIE_SCOLAIRE">Agent Vie Scolaire</option>
                            <option value="ADMIN">Administratif / Caisse</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-navy mb-1">Prénom *</label>
                        <input
                          data-testid="manual-user-firstname"
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-navy mb-1">Nom *</label>
                        <input
                          data-testid="manual-user-lastname"
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-navy mb-1">Téléphone</label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-navy mb-1">Email</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2"
                        />
                      </div>
                    </div>

                    {role === "ETUDIANT" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-navy mb-1">Niveau</label>
                          <select
                            value={levelCode}
                            onChange={(e) => setLevelCode(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 px-3 py-2"
                          >
                            {levels.map((l) => (
                              <option key={l.code} value={l.code}>
                                {l.code} — {l.labelFr}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-navy mb-1">Rattacher Parent (opt.)</label>
                          <select
                            value={parentId}
                            onChange={(e) => setParentId(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 px-3 py-2"
                          >
                            <option value="">Aucun</option>
                            {parents.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.firstName} {p.lastName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-bold text-navy">Mot de passe auto généré *</label>
                        <button
                          type="button"
                          onClick={() => setPassword(generateTempPassword(10))}
                          className="inline-flex items-center gap-1 text-[11px] font-black text-orange hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" /> Régénérer MDP auto
                        </button>
                      </div>
                      <input
                        data-testid="manual-user-password"
                        type="text"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono bg-gray-50"
                      />
                    </div>

                    <div className="pt-3 flex justify-end gap-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="px-4 py-2 rounded-xl border border-gray-200 font-bold text-navy cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        data-testid="submit-manual-user-btn"
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2 rounded-xl bg-orange text-white font-black hover:bg-orange-dark cursor-pointer disabled:opacity-50"
                      >
                        {saving ? "Création..." : "Créer & Activer"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        );
      }}
    </PlatformShell>
  );
}
