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
  ClipboardCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ROLE_HOME, saveSession, UserRole } from "@/lib/auth";

const DEMO_ACCOUNTS: {
  role: UserRole;
  title: string;
  subtitle: string;
  identifier: string;
  icon: any;
  colorClass: string;
}[] = [
  {
    role: "DIRECTION",
    title: "Direction",
    subtitle: "benabdallah.djamel1",
    identifier: "benabdallah.djamel1",
    icon: KeyRound,
    colorClass: "text-purple-600",
  },
  {
    role: "ADMIN",
    title: "Admin / Caisse",
    subtitle: "khelifi.nadia1",
    identifier: "khelifi.nadia1",
    icon: Shield,
    colorClass: "text-blue-600",
  },
  {
    role: "VIE_SCOLAIRE",
    title: "Vie Scolaire",
    subtitle: "mansouri.rachid1",
    identifier: "mansouri.rachid1",
    icon: ClipboardCheck,
    colorClass: "text-amber-600",
  },
  {
    role: "PROF",
    title: "Professeur",
    subtitle: "boudjemaa.amine1",
    identifier: "boudjemaa.amine1",
    icon: GraduationCap,
    colorClass: "text-teal-dark",
  },
  {
    role: "ETUDIANT",
    title: "Élève (Autorisé)",
    subtitle: "zerrouki.yanis1",
    identifier: "zerrouki.yanis1",
    icon: Users,
    colorClass: "text-emerald-600",
  },
  {
    role: "PARENT",
    title: "Parent",
    subtitle: "zerrouki.kamel1",
    identifier: "zerrouki.kamel1",
    icon: Heart,
    colorClass: "text-rose-600",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const [identifier, setIdentifier] = useState("benabdallah.djamel1");
  const [password, setPassword] = useState("EcoleAI2027!");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (id: string, pwd: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiFetch<{ user: any; accessToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: id, password: pwd }),
      });
      saveSession(res.user, res.accessToken);
      const target = redirectTo || ROLE_HOME[res.user.role as UserRole] || "/etudiant";
      router.push(target);
    } catch (err: any) {
      setError(err?.message || "Identifiant ou mot de passe incorrect.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) return;
    await performLogin(identifier, password);
  };

  const handleQuickLogin = async (accountIdentifier: string) => {
    setIdentifier(accountIdentifier);
    setPassword("EcoleAI2027!");
    await performLogin(accountIdentifier, "EcoleAI2027!");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-10 shadow-2xl border border-navy/5 relative z-10"
    >
      <div className="text-center mb-6">
        <div className="flex justify-center mb-4">
          <Image src="/logo.png" alt="Ecole_AI" width={200} height={70} className="h-12 w-auto object-contain" priority />
        </div>
        <h1 className="text-2xl font-black text-navy tracking-tight">Espace Plateforme</h1>
        <p className="text-xs sm:text-sm text-navy/60 mt-1">
          Connexion sécurisée par pseudo ou email (MS-Auth JWT)
        </p>
      </div>

      {/* Accès Rapide 1 Clic pour chaque acteur */}
      <div className="mb-6 bg-gradient-to-br from-blue-vlight/80 to-purple-50/50 p-4 rounded-2xl border border-navy/10">
        <div className="flex items-center gap-1.5 text-xs font-bold text-navy uppercase tracking-wider mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-orange" />
          <span>Comptes de Test — Connexion 1 Clic :</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.identifier}
              type="button"
              data-testid={`quick-login-${acc.role.toLowerCase()}`}
              onClick={() => handleQuickLogin(acc.identifier)}
              disabled={loading}
              className="flex items-center gap-2 px-2.5 py-2 bg-white hover:bg-blue-50 hover:border-blue-300 border border-navy/10 rounded-xl text-left transition-all shadow-sm group cursor-pointer"
            >
              <acc.icon className={`w-4 h-4 shrink-0 ${acc.colorClass} group-hover:scale-110 transition-transform`} />
              <div className="min-w-0">
                <div className="text-[11px] font-black text-navy leading-none truncate">{acc.title}</div>
                <div className="text-[9px] text-navy/50 truncate mt-0.5">{acc.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[10px] text-navy/60">
          <span>Mot de passe commun : <code className="font-bold">EcoleAI2027!</code></span>
          <button
            type="button"
            data-testid="quick-login-blocked-student"
            onClick={() => handleQuickLogin("taleb.meriem1")}
            className="text-rose-700 font-bold hover:underline cursor-pointer"
          >
            Tester Élève Bloqué (F02.6) →
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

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
              data-testid="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ex: zerrouki.yanis1 ou direction@ecole-ai.dz"
              className="w-full pl-11 pr-4 py-3 bg-blue-vlight/50 border-2 border-navy/10 rounded-2xl text-navy text-sm font-medium focus:border-turquoise focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            Mot de Passe
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-navy/40">
              <Lock className="w-4 h-4" />
            </div>
            <input
              data-testid="login-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full pl-11 pr-12 py-3 bg-blue-vlight/50 border-2 border-navy/10 rounded-2xl text-navy text-sm font-medium focus:border-turquoise focus:bg-white outline-none transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-navy/40 hover:text-navy"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          data-testid="login-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full bg-orange hover:bg-orange-dark text-white font-bold text-sm py-3.5 rounded-2xl shadow-lg shadow-orange/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer mt-2"
        >
          <LogIn className="w-4 h-4" />
          <span>{loading ? "Connexion en cours..." : "Se connecter à la plateforme"}</span>
        </button>
      </form>

      <div className="mt-4 text-center">
        <Link
          href="/register"
          data-testid="go-to-register-link"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-orange hover:text-orange-dark hover:underline"
        >
          Pas encore de compte ? Créer un compte Élève / Parent →
        </Link>
      </div>

      <div className="mt-5 pt-4 border-t border-navy/10 flex items-center justify-center gap-2 text-[11px] text-navy/50 font-medium">
        <ShieldCheck className="w-4 h-4 text-teal-dark" />
        <span>Authentification JWT réelle • Microservice MS-Auth</span>
      </div>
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

      <Suspense fallback={<div className="w-full max-w-lg bg-white rounded-3xl p-10 text-center text-sm font-bold">Chargement...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
