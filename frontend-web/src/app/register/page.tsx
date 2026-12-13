"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, ShieldCheck, UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function RegisterPage() {
  const [levels, setLevels] = useState<any[]>([]);
  const [role, setRole] = useState<"ETUDIANT" | "PARENT">("ETUDIANT");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [levelCode, setLevelCode] = useState("3AS");
  const [schoolOrigin, setSchoolOrigin] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<any>(null);

  useEffect(() => {
    apiFetch<any[]>("/catalogue/levels")
      .then((list) => {
        setLevels(list);
        if (list.length > 0) setLevelCode(list[0].code);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<any>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          role,
          firstName,
          lastName,
          dateOfBirth: dateOfBirth || undefined,
          phone,
          email: email || undefined,
          levelCode: role === "ETUDIANT" ? levelCode : undefined,
          schoolOrigin: role === "ETUDIANT" ? schoolOrigin : undefined,
          address,
          emergencyContact: role === "ETUDIANT" ? emergencyContact : undefined,
          password,
          isSelfRegister: true,
        }),
      });
      setCreatedResult(res);
    } catch (err: any) {
      setError(err?.message || "Impossible de créer le compte.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-blue-vlight flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden py-10">
      <div className="absolute top-10 left-10 w-96 h-96 bg-turquoise/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-xl mb-4 flex items-center justify-between">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm font-semibold text-navy/70 hover:text-navy bg-white/80 px-4 py-2 rounded-full border border-navy/5 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 text-orange" />
          Retour à la connexion
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl bg-white rounded-3xl p-7 sm:p-9 shadow-2xl border border-navy/5 relative z-10"
      >
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <Image src="/logo.png" alt="Ecole_AI" width={180} height={60} className="h-11 w-auto object-contain" priority />
          </div>
          <h1 className="text-2xl font-black text-navy">Créer un Compte</h1>
          <p className="text-xs text-navy/60 mt-1">
            Inscription Élève ou Parent — Activation validée par le secrétariat de l&apos;école
          </p>
        </div>

        {createdResult ? (
          <div data-testid="register-pending-banner" className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-black text-emerald-950">
              Demande enregistrée : @{createdResult.user?.pseudo}
            </h2>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Votre identifiant de connexion unique est{" "}
              <strong className="font-mono bg-white px-2 py-0.5 rounded">{createdResult.user?.pseudo}</strong>.
              <br />
              Votre compte est actuellement <strong>en attente d&apos;activation</strong> par l&apos;administration ou la Vie Scolaire.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-navy text-white px-5 py-2.5 text-xs font-black hover:opacity-90"
            >
              Aller à la page de connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 p-1 bg-blue-vlight rounded-2xl">
              {(["ETUDIANT", "PARENT"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  data-testid={`reg-role-${r}`}
                  onClick={() => setRole(r)}
                  className={`py-2.5 rounded-xl font-black cursor-pointer transition-all ${
                    role === r ? "bg-navy text-white shadow-sm" : "text-navy/70"
                  }`}
                >
                  {r === "ETUDIANT" ? "Compte Élève / Apprenant" : "Compte Parent"}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy mb-1">Prénom *</label>
                <input
                  data-testid="reg-firstname"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Nom *</label>
                <input
                  data-testid="reg-lastname"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Téléphone *</label>
                <input
                  data-testid="reg-phone"
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0550 00 00 00"
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Adresse Email</label>
                <input
                  data-testid="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
              {role === "ETUDIANT" && (
                <>
                  <div>
                    <label className="block font-bold text-navy mb-1">Niveau scolaire</label>
                    <select
                      value={levelCode}
                      onChange={(e) => setLevelCode(e.target.value)}
                      className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3 py-2.5 font-bold"
                    >
                      {levels.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.code} — {l.labelFr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Date de naissance</label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3 py-2.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Établissement actuel</label>
                    <input
                      type="text"
                      value={schoolOrigin}
                      onChange={(e) => setSchoolOrigin(e.target.value)}
                      placeholder="Ex: Lycée El Mokrani"
                      className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3 py-2.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Contact d&apos;urgence</label>
                    <input
                      type="text"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="0770 00 00 00 (Parent)"
                      className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3 py-2.5 font-semibold"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-navy mb-1">Adresse</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Sidi Bel Abbès"
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-navy mb-1">Mot de passe *</label>
                <input
                  data-testid="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 caractères"
                  className="w-full rounded-xl border border-navy/15 bg-blue-vlight/40 px-3.5 py-2.5 font-semibold"
                />
              </div>
            </div>

            <button
              data-testid="reg-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-orange hover:bg-orange-dark text-white font-black py-3 rounded-2xl shadow-lg shadow-orange/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? "Création en cours..." : "Créer mon compte (Validation Admin)"}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-navy/10 flex items-center justify-center gap-2 text-[11px] text-navy/55 font-medium">
          <ShieldCheck className="w-4 h-4 text-teal-dark" />
          <span>Pseudo unique généré automatiquement (nom.prenom + chiffre)</span>
        </div>
      </motion.div>
    </div>
  );
}
