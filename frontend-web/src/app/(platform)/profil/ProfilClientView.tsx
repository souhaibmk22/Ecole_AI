"use client";

import { useState } from "react";
import { User, KeyRound, Lock, CheckCircle2, Loader2, Shield, FileText } from "lucide-react";
import { Profile, ROLE_LABEL } from "@/lib/types";
import EnrollmentDocumentsPanel from "@/components/platform/EnrollmentDocumentsPanel";
import { updateMyProfileAction, changeMyPasswordAction } from "./actions";

interface DossierEnrollmentEntry {
  studentId: string;
  studentName: string;
  enrollment: any;
}

export default function ProfilClientView({
  profile,
  token,
  dossierEntries = [],
}: {
  profile: Profile;
  token?: string | null;
  dossierEntries?: DossierEnrollmentEntry[];
}) {
  const isStudent = profile.role === "ETUDIANT";
  const isParent = profile.role === "PARENT";

  const [firstName, setFirstName] = useState(profile.firstName || "");
  const [lastName, setLastName] = useState(profile.lastName || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [email, setEmail] = useState(profile.email || "");
  const [emergencyContact, setEmergencyContact] = useState((profile as any).emergencyContact || "");
  const dateOfBirthRaw = (profile as any).dateOfBirth;
  const dateOfBirthFormatted = dateOfBirthRaw
    ? new Date(dateOfBirthRaw).toISOString().slice(0, 10)
    : "";
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);
    const res = await updateMyProfileAction({ firstName, lastName, phone, email, emergencyContact });
    setSavingProfile(false);
    if (res.success) {
      setProfileMsg("Informations mises à jour avec succès.");
    } else {
      setProfileErr(res.error || "Erreur lors de la mise à jour.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    setPwdErr(null);
    if (newPassword.length < 6) {
      setPwdErr("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr("La confirmation ne correspond pas au nouveau mot de passe.");
      return;
    }
    setSavingPwd(true);
    const res = await changeMyPasswordAction({ currentPassword, newPassword });
    setSavingPwd(false);
    if (res.success) {
      setPwdMsg("Mot de passe modifié avec succès.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else {
      setPwdErr(res.error || "Échec du changement de mot de passe.");
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
            <User className="w-3.5 h-3.5 text-turquoise" />
            Mon Compte
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">Mon Profil &amp; Sécurité</h1>
          <p className="text-sm text-navy/60 mt-1">
            Gérez vos coordonnées et mettez à jour votre mot de passe en toute sécurité.
          </p>
        </div>
        <div className="bg-blue-vlight/70 border border-navy/10 rounded-2xl px-4 py-3 text-right shrink-0">
          <div className="text-[10px] font-black uppercase text-navy/50">Identifiant / Pseudo</div>
          <div className="text-sm font-mono font-bold text-navy">{profile.pseudo || profile.email}</div>
          <div className="text-[10px] font-black uppercase text-teal-dark mt-0.5">{ROLE_LABEL[profile.role]}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Informations personnelles */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
        >
          <h2 className="text-base font-black text-navy flex items-center gap-2">
            <Shield className="w-4 h-4 text-turquoise" />
            Informations personnelles
          </h2>

          {isStudent && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 text-xs text-amber-800 flex items-start gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Conformément au règlement, le nom, le prénom, la date de naissance et l&apos;email institutionnel d&apos;un élève sont en lecture seule. Contactez l&apos;administration pour toute correction.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Prénom</label>
              <input
                type="text"
                value={firstName}
                readOnly={isStudent}
                onChange={(e) => setFirstName(e.target.value)}
                className={`w-full px-3.5 py-2.5 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none ${
                  isStudent ? "bg-slate-100 text-navy/60 cursor-not-allowed" : "bg-slate-50 focus:bg-white focus:border-turquoise"
                }`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Nom</label>
              <input
                type="text"
                value={lastName}
                readOnly={isStudent}
                onChange={(e) => setLastName(e.target.value)}
                className={`w-full px-3.5 py-2.5 border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none ${
                  isStudent ? "bg-slate-100 text-navy/60 cursor-not-allowed" : "bg-slate-50 focus:bg-white focus:border-turquoise"
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase mb-1">
              {isStudent ? "Adresse Email institutionnelle" : "Adresse Email"}
            </label>
            <input
              type="email"
              value={email}
              readOnly={isStudent}
              disabled={isStudent}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-3.5 py-2.5 border border-navy/15 rounded-xl text-xs font-bold outline-none ${
                isStudent
                  ? "bg-slate-100 text-navy/60 cursor-not-allowed"
                  : "bg-slate-50 focus:bg-white text-navy focus:border-turquoise"
              }`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase mb-1">Téléphone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0550 00 00 00"
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise outline-none"
            />
          </div>

          {isStudent && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  Date de naissance
                </label>
                <input
                  type="date"
                  value={dateOfBirthFormatted}
                  readOnly
                  disabled
                  className="w-full px-3.5 py-2.5 border border-navy/15 rounded-xl text-xs font-bold bg-slate-100 text-navy/60 cursor-not-allowed outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  Contact d&apos;urgence
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Nom & tél. d'un proche"
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise outline-none"
                />
              </div>
            </div>
          )}

          {profileMsg && (
            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
              {profileErr}
            </div>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 bg-navy hover:bg-navy/90 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Enregistrer les coordonnées</span>
          </button>
        </form>

        {/* Changement de mot de passe */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
        >
          <h2 className="text-base font-black text-navy flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-orange" />
            Changer de mot de passe
          </h2>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase mb-1">
              Mot de passe actuel
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase mb-1">
              Nouveau mot de passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-navy uppercase mb-1">
              Confirmer le nouveau mot de passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise outline-none"
            />
          </div>

          {pwdMsg && (
            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {pwdMsg}
            </div>
          )}
          {pwdErr && (
            <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
              {pwdErr}
            </div>
          )}

          <button
            type="submit"
            disabled={savingPwd}
            className="w-full py-2.5 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>Mettre à jour le mot de passe</span>
          </button>
        </form>
      </div>

      {/* Mon Dossier Administratif (F02.4) pour Élève & Parent */}
      {(isStudent || isParent) && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-[10px] font-black uppercase tracking-wider mb-2 border border-teal-200/60">
              <FileText className="w-3.5 h-3.5 text-turquoise" />
              Dossier Administratif (F02.4)
            </div>
            <h2 className="text-xl font-black text-navy">
              {isParent ? "Dossier administratif de mes enfants" : "Mon Dossier Administratif"}
            </h2>
            <p className="text-xs text-navy/60 mt-1">
              Déposez et suivez la validation de vos pièces justificatives (certificat de scolarité, extrait de naissance, photo d&apos;identité, reçu).
            </p>
          </div>

          {dossierEntries.length === 0 ? (
            <p className="text-xs text-navy/50 bg-slate-50 border border-dashed border-navy/15 rounded-2xl p-6 text-center">
              Aucune inscription active trouvée pour déposer des pièces justificatives.
            </p>
          ) : (
            <div className="space-y-4">
              {Array.from(
                dossierEntries.reduce((map, entry) => {
                  if (!map.has(entry.studentId)) {
                    map.set(entry.studentId, entry);
                  }
                  return map;
                }, new Map<string, DossierEnrollmentEntry>()).values()
              ).map((entry) => (
                <div key={entry.studentId} className="space-y-2">
                  {isParent && (
                    <div className="text-xs font-black text-navy">{entry.studentName}</div>
                  )}
                  <EnrollmentDocumentsPanel
                    enrollmentId={entry.enrollment.id}
                    initialDocuments={entry.enrollment.documents || []}
                    token={token}
                    actorId={profile.id}
                    canUpload={true}
                    canReview={false}
                    mode="identity"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
