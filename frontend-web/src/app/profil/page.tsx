"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, Save, ShieldCheck, UserCog } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { AuthUser, getSession, ROLE_LABEL, saveSession } from "@/lib/auth";
import PlatformShell from "@/components/platform/PlatformShell";

function ProfilePageContent({ initialUser }: { initialUser: AuthUser }) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [firstName, setFirstName] = useState(initialUser.firstName);
  const [lastName, setLastName] = useState(initialUser.lastName);
  const [email, setEmail] = useState(initialUser.email || "");
  const [phone, setPhone] = useState(initialUser.phone || "");
  const [address, setAddress] = useState("");
  const [schoolOrigin, setSchoolOrigin] = useState(initialUser.schoolOrigin || "");
  const [emergencyContact, setEmergencyContact] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<any>(`/users/${initialUser.id}`)
      .then((data) => {
        setProfile(data);
        setFirstName(data.firstName || "");
        setLastName(data.lastName || "");
        setEmail(data.email || "");
        setPhone(data.phone || "");
        setAddress(data.address || "");
        setSchoolOrigin(data.schoolOrigin || "");
        setEmergencyContact(data.emergencyContact || "");
      })
      .finally(() => setLoading(false));
  }, [initialUser.id]);

  const isStudent = initialUser.role === "ETUDIANT";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const updated = await apiFetch<any>(`/users/${initialUser.id}/profile`, {
        method: "PATCH",
        body: JSON.stringify({
          actorRole: initialUser.role,
          firstName,
          lastName,
          email,
          phone,
          address,
          schoolOrigin,
          emergencyContact,
        }),
      });
      setProfile(updated);
      const sess = getSession();
      if (sess) {
        saveSession({ ...sess.user, ...updated }, sess.accessToken);
      }
      setProfileMsg({ type: "ok", text: "Informations du profil enregistrées avec succès." });
    } catch (err: any) {
      setProfileMsg({ type: "err", text: err?.message || "Erreur lors de la mise à jour." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: "err", text: "La confirmation ne correspond pas au nouveau mot de passe." });
      return;
    }
    if (newPassword.length < 6) {
      setPwdMsg({ type: "err", text: "Le mot de passe doit contenir au moins 6 caractères." });
      return;
    }

    setSavingPwd(true);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          userId: initialUser.id,
          currentPassword,
          newPassword,
        }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdMsg({ type: "ok", text: "Votre mot de passe a été modifié avec succès." });
    } catch (err: any) {
      setPwdMsg({ type: "err", text: err?.message || "Impossible de modifier le mot de passe." });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy flex items-center gap-2">
            <UserCog className="h-6 w-6 text-orange" />
            Mon Profil &amp; Sécurité du Compte
          </h1>
          <p className="text-sm text-gray-500 font-medium">
            Consultez votre identifiant unique, mettez à jour vos coordonnées et modifiez votre mot de passe.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 border border-gray-200 shadow-xs text-xs">
          <ShieldCheck className="h-4 w-4 text-turquoise" />
          <span className="font-mono font-black text-navy">@{initialUser.pseudo}</span>
          <span className="rounded-full bg-blue-vlight text-orange px-2.5 py-0.5 font-bold">
            {ROLE_LABEL[initialUser.role]}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-gray-500">Chargement de votre profil...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coordonnées & Identité */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-2 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-navy">Informations Personnelles</h2>
              {isStudent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 text-[11px] font-bold">
                  <Lock className="w-3 h-3" /> Nom &amp; Prénom en lecture seule
                </span>
              )}
            </div>

            {profileMsg && (
              <div
                data-testid="profile-feedback"
                className={`rounded-2xl p-3 text-xs font-bold flex items-center gap-2 ${
                  profileMsg.type === "ok"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-700"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {profileMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-navy mb-1">Prénom</label>
                <input
                  type="text"
                  disabled={isStudent}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold disabled:opacity-65"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Nom</label>
                <input
                  type="text"
                  disabled={isStudent}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold disabled:opacity-65"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Pseudo de connexion (immuable)</label>
                <input
                  type="text"
                  disabled
                  value={profile?.pseudo || initialUser.pseudo}
                  className="w-full rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2.5 font-mono text-gray-500"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Téléphone</label>
                <input
                  data-testid="profile-phone-input"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0550 00 00 00"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Adresse Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Adresse (Wilaya / Ville)</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex: Sidi Bel Abbès"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
              {isStudent && (
                <>
                  <div>
                    <label className="block font-bold text-navy mb-1">Établissement d&apos;origine</label>
                    <input
                      type="text"
                      value={schoolOrigin}
                      onChange={(e) => setSchoolOrigin(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Contact d&apos;urgence</label>
                    <input
                      type="text"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                data-testid="save-profile-btn"
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-2xl bg-navy text-white px-5 py-2.5 text-xs font-black hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4 text-turquoise" />
                {savingProfile ? "Enregistrement..." : "Enregistrer mes coordonnées"}
              </button>
            </div>
          </form>

          {/* Changement de Mot de Passe (MDP) */}
          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-orange" /> Mot de passe
              </h2>
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="text-gray-400 hover:text-navy p-1 cursor-pointer"
                title="Afficher/Masquer"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {pwdMsg && (
              <div
                data-testid="password-feedback"
                className={`rounded-2xl p-3 text-xs font-bold ${
                  pwdMsg.type === "ok"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-red-50 border border-red-200 text-red-700"
                }`}
              >
                {pwdMsg.text}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-navy mb-1">Mot de passe actuel *</label>
                <input
                  data-testid="current-password-input"
                  type={showPwd ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Nouveau mot de passe *</label>
                <input
                  data-testid="new-password-input"
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Confirmer le nouveau MDP *</label>
                <input
                  data-testid="confirm-password-input"
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-semibold"
                />
              </div>
            </div>

            <button
              data-testid="submit-password-btn"
              type="submit"
              disabled={savingPwd}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange text-white py-3 text-xs font-black hover:bg-orange-dark cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {savingPwd ? "Mise à jour..." : "Modifier mon mot de passe"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ProfilPage() {
  return (
    <PlatformShell>
      {({ user }) => <ProfilePageContent initialUser={user} />}
    </PlatformShell>
  );
}
