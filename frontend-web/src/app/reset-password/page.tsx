"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Lock } from "lucide-react";
import { gatewayFetch } from "@/lib/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!token) {
      setError("Lien de réinitialisation manquant ou invalide.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("La confirmation ne correspond pas au mot de passe.");
      return;
    }

    setLoading(true);
    try {
      const res = await gatewayFetch<{ message?: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      });
      setSuccessMsg(
        res?.message || "Votre mot de passe a été mis à jour avec succès."
      );
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err?.message || "Lien invalide ou expiré (30 min).");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-navy/5 space-y-6">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <Image src="/logo.png" alt="École SoutienPlus" width={180} height={60} className="h-11 w-auto object-contain" priority />
        </div>
        <h1 className="text-xl font-black text-navy">Nouveau mot de passe</h1>
        <p className="text-xs text-navy/60 mt-1">
          Choisissez votre nouveau mot de passe sécurisé (lien valable 30 minutes).
        </p>
      </div>

      {!token ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-bold text-rose-700 text-center space-y-2">
          <p>Lien de réinitialisation manquant. Veuillez refaire une demande depuis la page de connexion.</p>
          <Link href="/login" className="inline-block underline">
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-navy mb-1">
              Nouveau mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                className="w-full pl-10 pr-4 py-2.5 bg-blue-vlight/50 border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-navy mb-1">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Retapez le mot de passe"
                className="w-full pl-10 pr-4 py-2.5 bg-blue-vlight/50 border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
              <Link
                href="/login"
                className="block text-center w-full py-2 rounded-lg bg-emerald-600 text-white font-black hover:bg-emerald-700"
              >
                Se connecter maintenant
              </Link>
            </div>
          )}

          {!successMsg && (
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>Enregistrer le nouveau mot de passe</span>
            </button>
          )}
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-blue-vlight flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md mb-4">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-bold text-navy/70 hover:text-navy bg-white px-4 py-2 rounded-full border border-navy/10 shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-orange" />
          Retour à la connexion
        </Link>
      </div>
      <Suspense fallback={<div className="text-sm text-navy/50 font-bold">Chargement...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
