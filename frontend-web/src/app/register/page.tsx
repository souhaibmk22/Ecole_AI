"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, CheckCircle2, ArrowLeft, UserPlus, Mail } from "lucide-react";
import { gatewayFetch } from "@/lib/api";

export default function RegisterPage() {
  const [role, setRole] = useState<"ETUDIANT" | "PARENT">("ETUDIANT");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [childFirstName, setChildFirstName] = useState("");
  const [childLastName, setChildLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Veuillez saisir une adresse email valide (ex: nom@gmail.com).");
      return;
    }

    if (role === "PARENT" && (!childFirstName.trim() || !childLastName.trim())) {
      setError("Veuillez renseigner le prénom et le nom de votre enfant.");
      return;
    }

    if (!phone.trim()) {
      setError("Veuillez saisir votre numéro de téléphone.");
      return;
    }

    setLoading(true);
    try {
      const enrollmentType = role === "PARENT" ? "PARENT_AND_CHILD" : "STUDENT_ONLY";
      const res = await gatewayFetch<any>("/public/pre-enrollment", {
        method: "POST",
        body: JSON.stringify({
          enrollmentType,
          studentFirstName: role === "PARENT" ? childFirstName.trim() : firstName.trim(),
          studentLastName: role === "PARENT" ? childLastName.trim() : lastName.trim(),
          parentFirstName: role === "PARENT" ? firstName.trim() : undefined,
          parentLastName: role === "PARENT" ? lastName.trim() : undefined,
          parentEmail: cleanEmail,
          parentPhone: phone.trim(),
          items: [],
          totalAmountDa: 0,
        }),
      });
      setSubmittedRef(res?.reference || "EN-ATTENTE");
    } catch (err: any) {
      setError(err?.message || "Impossible d'envoyer la demande d'inscription.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-10 shadow-2xl border border-navy/5 space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <Image
              src="/logo.png"
              alt="École SoutienPlus"
              width={200}
              height={70}
              className="h-12 w-auto object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl font-black text-navy tracking-tight">Demande d&apos;inscription</h1>
          <p className="text-xs text-navy/60 mt-1">
            Après validation par notre administration, vous recevrez vos identifiants sur votre email personnel.
          </p>
        </div>

        {submittedRef ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-black text-navy">Demande envoyée avec succès !</h2>
            <p className="text-xs text-navy/70 leading-relaxed">
              Référence de dossier :{" "}
              <span className="font-mono font-black text-teal-dark">{submittedRef}</span>
              <br />
              Dès validation par notre administration, vos identifiants de connexion (pseudo + email officiel + mot de passe temporaire) seront envoyés à{" "}
              <strong className="text-navy">{email.trim().toLowerCase()}</strong>.
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 px-3 py-1.5 rounded-xl">
              <Mail className="w-3.5 h-3.5" />
              <span>
                {role === "PARENT"
                  ? "2 comptes seront créés (Parent + Enfant)"
                  : "1 compte Élève sera créé"}
              </span>
            </div>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 bg-navy hover:bg-navy/90 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
              >
                Retour à la connexion
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 bg-blue-vlight/60 p-1 rounded-2xl border border-navy/10">
              {(["ETUDIANT", "PARENT"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setError(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
                    role === r ? "bg-navy text-white shadow-sm" : "text-navy/60"
                  }`}
                >
                  {r === "ETUDIANT" ? "Élève / Apprenti" : "Parent d'élève"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  {role === "PARENT" ? "Prénom du parent" : "Prénom"}
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="ex: Karim"
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                  {role === "PARENT" ? "Nom du parent" : "Nom"}
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="ex: Benali"
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
            </div>

            {role === "PARENT" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-sky-900 uppercase mb-1">
                    Prénom de l&apos;enfant
                  </label>
                  <input
                    type="text"
                    required
                    value={childFirstName}
                    onChange={(e) => setChildFirstName(e.target.value)}
                    placeholder="ex: Lina"
                    className="w-full px-3.5 py-2.5 bg-white border border-sky-200 rounded-xl text-xs font-bold text-navy outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sky-900 uppercase mb-1">
                    Nom de l&apos;enfant
                  </label>
                  <input
                    type="text"
                    required
                    value={childLastName}
                    onChange={(e) => setChildLastName(e.target.value)}
                    placeholder="ex: Benali"
                    className="w-full px-3.5 py-2.5 bg-white border border-sky-200 rounded-xl text-xs font-bold text-navy outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">
                Votre email personnel (réception des identifiants)
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex: nom@gmail.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
              />
              <p className="text-[11px] text-navy/50 mt-1">
                Vos identifiants officiels et mot de passe temporaire seront envoyés à cette adresse après validation.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Téléphone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0550 00 00 00"
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>Envoyer ma demande d&apos;inscription</span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-navy/5 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-navy/60 hover:text-navy"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
