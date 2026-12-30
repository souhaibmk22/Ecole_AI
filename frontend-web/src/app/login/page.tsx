"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  GraduationCap,
  Users,
  Heart,
  KeyRound,
  Shield,
  X,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { ROLE_HOME, type Role } from "@/lib/types";
import { gatewayFetch } from "@/lib/api";
import { loginWithGatewayAction } from "./actions";

const GATEWAY_DEMO_ACCOUNTS: Record<Role, { identifier: string; label: string }> = {
  SUPER_ADMIN: { identifier: "direction@ecole-ai.dz", label: "D. Benabdallah" },
  DIRECTION: { identifier: "direction@ecole-ai.dz", label: "D. Benabdallah" },
  ADMIN: { identifier: "admin@ecole-ai.dz", label: "N. Khelifi" },
  VIE_SCOLAIRE: { identifier: "viescolaire@ecole-ai.dz", label: "R. Mansouri" },
  PROF: { identifier: "amine.prof@ecole-ai.dz", label: "A. Boudjemaa" },
  ETUDIANT: { identifier: "yanis.eleve@ecole-ai.dz", label: "Yanis Zerrouki" },
  PARENT: { identifier: "kamel.parent@ecole-ai.dz", label: "Kamel Zerrouki" },
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const [email, setEmail] = useState("direction@ecole-ai.dz");
  const [password, setPassword] = useState("EcoleAI2027!");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotErr, setForgotErr] = useState<string | null>(null);

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotMsg(null);
    setForgotErr(null);
    try {
      const res = await gatewayFetch<{ message?: string; emailSent?: boolean }>(
        "/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
        }
      );
      setForgotMsg(
        res?.message ||
          "Demande enregistrée : l'administration a été notifiée."
      );
    } catch (err: any) {
      setForgotErr(err?.message || "Impossible d'envoyer la demande.");
    } finally {
      setForgotLoading(false);
    }
  };

  const performLogin = async (identifier: string, pwd: string, fallbackRole?: Role) => {
    setLoading(true);
    setError(null);

    try {
      const res = await loginWithGatewayAction({
        identifier,
        password: pwd,
        fallbackRole,
      });

      if (!res.success || !res.user) {
        setError(res.error || "Identifiants invalides.");
        setLoading(false);
        return;
      }

      const target = redirectTo || ROLE_HOME[res.user.role as Role] || "/etudiant";
      router.push(target);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Une erreur est survenue lors de la connexion.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    await performLogin(email, password);
  };

  const handleQuickLogin = async (role: Role) => {
    const account = GATEWAY_DEMO_ACCOUNTS[role];
    setEmail(account.identifier);
    setPassword("EcoleAI2027!");
    await performLogin(account.identifier, "EcoleAI2027!", role);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-10 shadow-2xl border border-navy/5 relative z-10"
    >
      {/* Logo & Header */}
      <div className="text-center mb-6">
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
        <h1 className="text-2xl font-black text-navy tracking-tight">
          Espace Plateforme
        </h1>
        <p className="text-xs sm:text-sm text-navy/60 mt-1">
          Connexion sécurisée par pseudo ou adresse email (API Gateway JWT)
        </p>
      </div>

      {/* Raccourcis Accès Rapide 1 Clic */}
      <div className="mb-6 bg-gradient-to-br from-blue-vlight/80 to-purple-50/50 p-4 rounded-2xl border border-navy/10">
        <div className="flex items-center gap-1.5 text-xs font-bold text-navy uppercase tracking-wider mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-orange" />
          <span>Accès Rapide Comptes PFE (1 Clic) :</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleQuickLogin("SUPER_ADMIN")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-purple-50 hover:border-purple-300 border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-purple-600 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Direction</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.SUPER_ADMIN.label}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("PROF")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-turquoise/10 hover:border-turquoise border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5 text-teal-dark group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Professeur</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.PROF.label}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("ETUDIANT")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-blue-100 hover:border-blue-400 border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-blue-600 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Élève</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.ETUDIANT.label}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("PARENT")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-rose-50 hover:border-rose-300 border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Parent</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.PARENT.label}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("ADMIN")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-orange/10 hover:border-orange border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-orange group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Admin</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.ADMIN.label}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("VIE_SCOLAIRE")}
            disabled={loading}
            className="flex items-center gap-1.5 px-2.5 py-2 bg-white hover:bg-amber-50 hover:border-amber-400 border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600 group-hover:scale-110 transition-transform" />
            <div>
              <div className="text-[11px] font-black text-navy leading-none">Vie Scolaire</div>
              <div className="text-[9px] text-navy/50">{GATEWAY_DEMO_ACCOUNTS.VIE_SCOLAIRE.label}</div>
            </div>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold leading-relaxed"
        >
          {error}
        </motion.div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            Pseudo ou Adresse Email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-navy/40">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pseudo ou email@ecole-ai.dz"
              className="w-full pl-11 pr-4 py-3 bg-blue-vlight/50 border-2 border-navy/10 rounded-2xl text-navy text-sm font-medium focus:border-turquoise focus:bg-white outline-none transition-all placeholder:text-navy/30"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Mot de Passe
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotIdentifier(email);
                setForgotMsg(null);
                setForgotErr(null);
                setForgotOpen(true);
              }}
              className="text-[11px] font-bold text-teal-dark hover:underline cursor-pointer"
            >
              Mot de passe oublié ?
            </button>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-navy/40">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full pl-11 pr-12 py-3 bg-blue-vlight/50 border-2 border-navy/10 rounded-2xl text-navy text-sm font-medium focus:border-turquoise focus:bg-white outline-none transition-all placeholder:text-navy/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-navy/40 hover:text-navy transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange hover:bg-orange/90 text-white font-bold text-sm py-3.5 rounded-2xl shadow-lg shadow-orange/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer mt-2"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Connexion en cours...
            </span>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              Se connecter à la plateforme
            </>
          )}
        </button>
      </form>

      {/* Security Footer Badge */}
      <div className="mt-6 pt-5 border-t border-navy/10 space-y-2.5 text-center">
        <div className="text-xs text-navy/60">
          Nouveau sur la plateforme ?{" "}
          <Link href="/register" className="font-bold text-teal-dark hover:underline">
            Créer un compte élève / parent
          </Link>
        </div>
        <div className="flex items-center justify-center gap-2 text-[11px] text-navy/50 font-medium">
          <ShieldCheck className="w-4 h-4 text-teal-dark" />
          <span>Authentification JWT sécurisée — API Gateway Microservices</span>
        </div>
      </div>

      {/* Modale Mot de passe oublié (notif Admin + SMTP gratuit optionnel) */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-navy/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-orange" />
                <h2 className="text-base font-black text-navy">Mot de passe oublié</h2>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="p-1.5 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-navy/60">
              Saisissez votre <strong>pseudo</strong> ou <strong>adresse email</strong>. L&apos;administration recevra une notification immédiate (et un email vous sera envoyé si SMTP est activé).
            </p>
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={forgotIdentifier}
                onChange={(e) => setForgotIdentifier(e.target.value)}
                placeholder="Ex : zerrouki.yanis1 ou yanis.eleve@ecole-ai.dz"
                className="w-full px-4 py-2.5 bg-blue-vlight/60 border border-navy/15 rounded-xl text-xs font-bold text-navy focus:border-turquoise focus:bg-white outline-none"
              />
              {forgotMsg && (
                <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{forgotMsg}</span>
                </div>
              )}
              {forgotErr && (
                <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {forgotErr}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="px-4 py-2 rounded-xl bg-orange hover:bg-orange/90 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {forgotLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Envoyer la demande</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-blue-vlight flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 relative overflow-hidden py-12">
      <div className="absolute top-10 left-10 w-96 h-96 bg-turquoise/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-lg mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-navy/70 hover:text-navy transition-colors bg-white/80 backdrop-blur px-4 py-2 rounded-full border border-navy/5 shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 text-orange" />
          Retour au site vitrine
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="w-full max-w-lg bg-white rounded-3xl p-10 shadow-xl border border-navy/5 text-center text-navy/40 font-bold text-sm">
            Chargement...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
