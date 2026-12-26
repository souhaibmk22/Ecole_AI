"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, CheckCircle2, ArrowLeft, UserPlus } from "lucide-react";
import { registerSelfAccountAction } from "./actions";

export default function RegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ETUDIANT" | "PARENT">("ETUDIANT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ pseudo: string; email: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await registerSelfAccountAction({ firstName, lastName, email, phone, password, role });
    setLoading(false);
    if (res.success) {
      setCreated({ pseudo: res.pseudo || "", email: res.email || email });
    } else {
      setError(res.error || "Erreur lors de l'inscription.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-10 shadow-2xl border border-navy/5 space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <Image src="/logo.png" alt="École SoutienPlus" width={200} height={70} className="h-12 w-auto object-contain" priority />
          </div>
          <h1 className="text-2xl font-black text-navy tracking-tight">Créer un compte</h1>
          <p className="text-xs text-navy/60 mt-1">
            Inscription en ligne avec génération automatique de votre pseudo unique
          </p>
        </div>

        {created ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-black text-navy">Compte créé avec succès !</h2>
            <p className="text-xs text-navy/70">
              Conservez précieusement votre pseudo de connexion :
            </p>
            <div className="bg-white rounded-xl py-2.5 px-4 border border-emerald-200 font-mono font-black text-base text-teal-dark">
              {created.pseudo || created.email}
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 bg-navy hover:bg-navy/90 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all"
            >
              Se connecter maintenant
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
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
                  onClick={() => setRole(r)}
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
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Prénom</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-navy uppercase mb-1">Nom</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Téléphone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0550 00 00 00"
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-navy uppercase mb-1">Mot de passe</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-navy/15 rounded-xl text-xs font-bold text-navy outline-none focus:border-turquoise"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-orange hover:bg-orange/90 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>Créer mon compte</span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-navy/5 text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-navy/60 hover:text-navy">
            <ArrowLeft className="w-3.5 h-3.5" /> Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
