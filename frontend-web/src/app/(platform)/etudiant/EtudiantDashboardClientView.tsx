"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  FileCheck,
  Award,
  Video,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  GraduationCap,
  X,
  FileText,
  ChevronRight,
  User,
  Lightbulb,
  Lock,
  ShieldAlert,
  MessageSquare,
} from "lucide-react";
import StatCard from "@/components/platform/StatCard";
import ActiveOfferBanner, { StudentOfferSummary } from "@/components/platform/ActiveOfferBanner";
import { formatDa } from "@/lib/api";

interface EtudiantDashboardClientViewProps {
  studentClass: any;
  classSubjects: any[];
  pendingAssignmentsCount: number;
  upcomingLiveCount: number;
  offerSummary?: StudentOfferSummary | null;
  recommendedOffers?: any[];
}

export default function EtudiantDashboardClientView({
  studentClass,
  classSubjects,
  pendingAssignmentsCount,
  upcomingLiveCount,
  offerSummary,
  recommendedOffers = [],
}: EtudiantDashboardClientViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<any | null>(null);
  const isAccessBlocked = Boolean(offerSummary && offerSummary.accessGranted === false);
  const blockDetails = (() => {
    if (!isAccessBlocked || !offerSummary) return null;
    const status = String(offerSummary.accessStatus || "").toUpperCase();
    if (status === "VALIDE_NON_AUTORISE") {
      return {
        title: "Accès aux cours temporairement bloqué par l'administration",
        desc: "Votre paiement est bien validé, mais votre accès pédagogique n'est pas autorisé pour le moment. Vous ne pouvez pas consulter les cours, supports ni rejoindre les séances en direct.",
      };
    }
    if (status === "NON_VALIDE_NON_AUTORISE") {
      return {
        title: "Inscription non validée & accès bloqué",
        desc: "Votre dossier n'est pas encore validé (paiement en attente ou dossier incomplet). Vous ne pouvez pas consulter les cours, devoirs ni rejoindre les séances tant que l'administration n'a pas autorisé votre accès.",
      };
    }
    return {
      title: "Accès aux cours restreint",
      desc:
        offerSummary.reason ||
        "Vous n'avez actuellement aucune formule active autorisée. Vous ne pouvez pas consulter les cours tant que votre inscription n'est pas activée.",
    };
  })();

  return (
    <div className="space-y-7">
      {/* Header Cartouche Propre & Lisibilité Maximale */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 text-sky-900 text-xs font-black uppercase tracking-wider mb-2 border border-sky-300/60">
            <Sparkles className="w-3.5 h-3.5 text-sky-600" />
            Espace Apprenant
          </div>
          <h1 className="text-3xl font-black text-navy tracking-tight">
            Tableau de Bord Élève
          </h1>
          <p className="text-sm text-navy/90 font-bold mt-1.5 max-w-2xl leading-relaxed">
            Bienvenue sur votre espace de classe virtuelle. Cliquez sur une matière pour accéder directement à ses cours et devoirs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isAccessBlocked ? (
            <span className="bg-rose-100 text-rose-800 border border-rose-200 font-black text-xs px-5 py-3.5 rounded-2xl flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span>Accès cours bloqué</span>
            </span>
          ) : (
            <Link
              href="/etudiant/planning"
              className="bg-orange hover:bg-orange/90 text-white font-black text-xs px-6 py-3.5 rounded-2xl shadow-lg shadow-orange/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>Rejoindre mes cours</span>
            </Link>
          )}
        </div>
      </div>

      {/* Bandeau d'alerte explicite si l'élève n'est pas autorisé (F02.6) */}
      {isAccessBlocked && blockDetails && (
        <div className="bg-rose-50 border-2 border-rose-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 border border-rose-200">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white px-2.5 py-0.5 rounded-full">
                Accès non autorisé
              </span>
              <h2 className="text-base sm:text-lg font-black text-rose-900">
                {blockDetails.title}
              </h2>
              <p className="text-xs sm:text-sm text-rose-800/90 leading-relaxed max-w-3xl">
                {blockDetails.desc}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/etudiant/messages"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition-colors shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Contacter l&apos;administration</span>
            </Link>
            {offerSummary?.canStudentViewFinance !== false && (
              <Link
                href="/etudiant/finances"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-black transition-colors"
              >
                <span>Voir mon état financier</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Bandeau renouvellement intelligent si le pack est épuisé (0 séance restante) */}
      {!isAccessBlocked &&
        offerSummary &&
        offerSummary.sessionsTotal > 0 &&
        offerSummary.sessionsRemaining === 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-amber-600 text-white px-2.5 py-0.5 rounded-full">
                  Pack épuisé (0 / {offerSummary.sessionsTotal} séance restante)
                </span>
                <h2 className="text-base sm:text-lg font-black text-amber-900">
                  Votre crédit de séances est arrivé à terme
                </h2>
                <p className="text-xs sm:text-sm text-amber-800/90 leading-relaxed max-w-3xl">
                  Vos anciens cours, devoirs, notes et replays effectués pendant votre abonnement restent consultables en historique. Renouvelez une offre pour accéder aux nouveaux cours, devoirs et directs.
                </p>
              </div>
            </div>
            <Link
              href="/etudiant/catalogue"
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition-colors shadow-sm shrink-0"
            >
              <span>Renouveler mon offre →</span>
            </Link>
          </div>
        )}

      {/* Class Enrollment Banner */}
      <div className="bg-gradient-to-r from-[#1a2e3b] via-[#203a4c] to-[#243f52] text-white rounded-3xl p-6 sm:p-7 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-orange/20 text-orange flex items-center justify-center shrink-0 border border-orange/30 shadow-sm">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
              Mon Groupe / Classe
            </span>
            <h3 className="text-2xl font-black text-white tracking-tight">
              {studentClass ? studentClass.name : "Non encore inscrit dans une classe"}
            </h3>
            {studentClass && (
              <p className="text-xs text-white/90 font-bold mt-0.5">
                {studentClass.cycle} • Niveau {studentClass.level}
              </p>
            )}
          </div>
        </div>

        {!studentClass && (
          <span className="text-xs bg-white/10 text-white font-bold px-4 py-2 rounded-xl border border-white/20">
            L&apos;administrateur va bientôt vous affecter à un groupe
          </span>
        )}
      </div>

      {/* Offre actuelle & Séances restantes */}
      {offerSummary && (
        <ActiveOfferBanner summary={offerSummary} viewerRole="etudiant" />
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Link href="/etudiant/planning" className="block cursor-pointer group">
          <StatCard
            title="Prochains Directs"
            value={String(upcomingLiveCount)}
            subtitle="Séances à venir"
            icon={Calendar}
            color="turquoise"
            badge="Live"
          />
        </Link>
        <Link href="/etudiant/devoirs" className="block cursor-pointer group">
          <StatCard
            title="Devoirs à Rendre"
            value={String(pendingAssignmentsCount)}
            subtitle="Exercices en attente"
            icon={FileCheck}
            color="orange"
            badge="Travail"
          />
        </Link>
        <div className="block">
          <StatCard
            title="Matières Actives"
            value={classSubjects.filter((s: any) => !s.isLocked).length}
            subtitle="Au programme de votre classe"
            icon={Award}
            color="navy"
            badge="Programme"
          />
        </div>
      </div>

      {/* Prochaines unités & événements pour ton niveau */}
      {recommendedOffers.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-navy flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange" />
                Prochaines unités &amp; événements pour ton niveau
              </h2>
              <p className="text-xs text-navy/60 mt-0.5">
                Séances, stages et packs disponibles correspondant à votre parcours.
              </p>
            </div>
            <Link
              href="/etudiant/catalogue"
              className="text-xs font-black text-teal-dark hover:underline inline-flex items-center gap-1"
            >
              Tout voir dans le catalogue <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendedOffers.map((offer: any) => (
              <Link
                key={offer.id}
                href="/etudiant/catalogue"
                className="rounded-2xl border border-navy/10 bg-slate-50/70 hover:bg-blue-vlight/50 hover:border-turquoise/40 p-4 transition-all flex flex-col justify-between gap-2"
              >
                <div>
                  <span className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-50 text-sky-900">
                    {offer.levelCode || "Tous niveaux"} • {offer.offerKind || "Offre"}
                  </span>
                  <h3 className="text-sm font-black text-navy mt-2 line-clamp-2">{offer.title}</h3>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-navy/5 text-xs">
                  <span className="font-black text-orange">{formatDa(offer.priceDa || 0)}</span>
                  <span className="font-bold text-teal-dark">{offer.sessionsCount || 0} séance(s)</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Matières & Accès Direct (Autorisées vs Verrouillées selon l'offre) */}
      {classSubjects.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white/90 backdrop-blur-md rounded-3xl p-5 sm:p-6 border border-navy/10 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-black text-navy flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-turquoise" />
                <span>
                  Programme de ma classe ({classSubjects.filter((s: any) => !s.isLocked).length} autorisée(s)
                  {classSubjects.some((s: any) => s.isLocked)
                    ? ` • ${classSubjects.filter((s: any) => s.isLocked).length} verrouillée(s)`
                    : ""})
                </span>
              </h3>
              <p className="text-xs text-navy/70 font-semibold mt-1">
                👉 Les matières incluses dans votre offre sont ouvertes. Les autres matières de votre niveau sont verrouillées (ajoutez une offre pour les débloquer).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {classSubjects.map((sub: any) => {
              const teacherProfile = sub.teacherSubjects?.[0]?.profiles || sub.teacher;
              const teacherName = teacherProfile
                ? `${teacherProfile.firstName || ""} ${teacherProfile.lastName || ""}`.trim()
                : "Professeur non assigné";

              if (sub.isLocked) {
                return (
                  <Link
                    key={sub.id}
                    href="/etudiant/catalogue"
                    className="p-5 rounded-2xl bg-slate-50/90 border border-dashed border-navy/20 hover:border-orange/50 transition-all flex flex-col justify-between text-left opacity-80 hover:opacity-100"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          <Lock className="w-3 h-3" />
                          Verrouillée
                        </span>
                        <span className="text-[10px] font-bold text-orange">
                          Offre requise →
                        </span>
                      </div>

                      <h4 className="font-black text-navy/60 text-base mt-2.5">
                        {sub.name}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-navy/10 text-[11px] text-navy/50 flex items-center justify-between font-bold">
                      <span>Non incluse dans votre offre actuelle</span>
                    </div>
                  </Link>
                );
              }

              return (
                <button
                  key={sub.id}
                  onClick={() => setSelectedSubject(sub)}
                  className="p-5 rounded-2xl bg-white/95 backdrop-blur-xs hover:bg-white border border-emerald-200 hover:border-turquoise shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between text-left group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full text-emerald-800 bg-emerald-50 border border-emerald-200">
                        Autorisée
                      </span>

                      <span className="text-[11px] font-black text-teal-dark opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                        Ouvrir <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <h4 className="font-black text-navy text-base mt-2.5 group-hover:text-turquoise transition-colors">
                      {sub.name}
                    </h4>
                  </div>

                  <div className="mt-4 pt-3 border-t border-navy/10 text-xs text-navy/80 flex items-center justify-between font-bold">
                    <div className="flex items-center gap-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-navy/60 shrink-0" />
                      <span className="truncate">{teacherName}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/95 backdrop-blur-xs rounded-3xl p-6 border border-navy/10 shadow-sm flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-turquoise/15 text-teal-dark flex items-center justify-center mb-4">
              <Video className="w-5 h-5 text-turquoise" />
            </div>
            <h3 className="text-lg font-black text-navy mb-1.5">Cours en Direct</h3>
            <p className="text-xs text-navy/80 font-medium leading-relaxed mb-5">
              Accédez à la salle Jitsi Meet de votre classe dès que votre professeur démarre le cours.
            </p>
          </div>
          <Link
            href="/etudiant/planning"
            className="inline-flex items-center gap-1.5 text-xs font-black text-teal-dark hover:text-turquoise transition-colors"
          >
            Voir mon planning <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white/95 backdrop-blur-xs rounded-3xl p-6 border border-navy/10 shadow-sm flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-orange/15 text-orange flex items-center justify-center mb-4">
              <FileCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-navy mb-1.5">Mes Devoirs</h3>
            <p className="text-xs text-navy/80 font-medium leading-relaxed mb-5">
              Consultez les consignes, téléchargez les énoncés et déposez vos fichiers avant la date limite.
            </p>
          </div>
          <Link
            href="/etudiant/devoirs"
            className="inline-flex items-center gap-1.5 text-xs font-black text-orange hover:text-orange/80 transition-colors"
          >
            Accéder à mes devoirs <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white/95 backdrop-blur-xs rounded-3xl p-6 border border-navy/10 shadow-sm flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-navy/10 text-navy flex items-center justify-center mb-4">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-navy mb-1.5">Mes Notes</h3>
            <p className="text-xs text-navy/80 font-medium leading-relaxed mb-5">
              Consultez vos évaluations par matière ainsi que les conseils et appréciations de vos professeurs.
            </p>
          </div>
          <Link
            href="/etudiant/notes"
            className="inline-flex items-center gap-1.5 text-xs font-black text-navy hover:text-navy/80 transition-colors"
          >
            Consulter mon relevé <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* MODALE DE CHOIX : ESPACE MATIÈRE (COURS OU DEVOIR) */}
      {selectedSubject && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-navy/10 space-y-6 animate-in fade-in zoom-in duration-150 my-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-turquoise">
                  Espace Pédagogique
                </span>
                <h3 className="text-xl font-black text-navy">{selectedSubject.name}</h3>
              </div>
              <button
                onClick={() => setSelectedSubject(null)}
                className="text-navy/40 hover:text-navy p-2 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-navy/80 font-semibold leading-relaxed">
              Que souhaitez-vous consulter pour la matière <strong>{selectedSubject.name}</strong> ?
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Link
                href={`/etudiant/cours?subject=${selectedSubject.id}`}
                className="p-5 rounded-2xl bg-[#f0fdfa] border-2 border-turquoise/20 hover:border-turquoise hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-turquoise text-white flex items-center justify-center mb-3 shadow-xs">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h4 className="font-black text-navy text-sm">Supports &amp; Cours</h4>
                  <p className="text-[11px] text-navy/80 font-semibold mt-1">
                    Fiches PDF, résumés et vidéos
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-black text-teal-dark group-hover:translate-x-0.5 transition-transform">
                  <span>Accéder</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </Link>

              <Link
                href={`/etudiant/devoirs?subject=${selectedSubject.id}`}
                className="p-5 rounded-2xl bg-blue-50/70 border-2 border-orange/20 hover:border-orange hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-orange text-white flex items-center justify-center mb-3 shadow-xs">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <h4 className="font-black text-navy text-sm">Devoirs &amp; Exercices</h4>
                  <p className="text-[11px] text-navy/80 font-semibold mt-1">
                    Travaux à rendre et corrigés
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-black text-orange group-hover:translate-x-0.5 transition-transform">
                  <span>Accéder</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
