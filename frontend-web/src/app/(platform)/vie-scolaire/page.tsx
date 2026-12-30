import Link from "next/link";
import {
  Award,
  Calendar,
  ChevronRight,
  Clock,
  MessageSquare,
  ShieldCheck,
  Users,
  AlertTriangle,
} from "lucide-react";
import { requireAuthRole, getAuthToken } from "@/lib/auth/serverAuth";
import { gatewayFetch } from "@/lib/api";
import TeacherUrgentAlertsBanner from "@/components/platform/TeacherUrgentAlertsBanner";

export const dynamic = "force-dynamic";

export default async function VieScolaireDashboardPage() {
  const { profile } = await requireAuthRole(["VIE_SCOLAIRE", "ADMIN", "DIRECTION", "SUPER_ADMIN"]);
  const token = await getAuthToken();

  let sessionsToday = 0;
  let totalAbsences = 0;
  let totalLates = 0;
  let totalStudents = 0;

  try {
    const [sessions, stats] = await Promise.all([
      gatewayFetch<any[]>("/scolarite/sessions", { token, timeoutMs: 3000 }).catch(() => []),
      gatewayFetch<any>("/scolarite/stats", { token, timeoutMs: 3000 }).catch(() => null),
    ]);

    const todayKey = new Date().toISOString().slice(0, 10);
    if (Array.isArray(sessions)) {
      for (const s of sessions) {
        if (typeof s.startTime === "string" && s.startTime.slice(0, 10) === todayKey) {
          sessionsToday += 1;
        }
        if (Array.isArray(s.attendances)) {
          for (const a of s.attendances) {
            if (a.status === "ABSENT") totalAbsences += 1;
            if (a.status === "RETARD") totalLates += 1;
          }
        }
      }
    }
    if (stats?.studentCount) totalStudents = stats.studentCount;
  } catch {
    // Valeurs par défaut 0
  }

  const quickLinks = [
    {
      title: "Présences & Feuille d'appel",
      description: "Émargements du jour, filtres en cascade Classe → Matière → Élève/Prof et export PDF.",
      href: "/vie-scolaire/presences",
      icon: Award,
      badge: "Principal",
    },
    {
      title: "Planning & Emploi du temps",
      description: "Consulter les séances, salles assignées et horaires de l'établissement.",
      href: "/vie-scolaire/planning",
      icon: Calendar,
      badge: "EDT",
    },
    {
      title: "Utilisateurs & Liens familles",
      description: "Rechercher un élève, un parent ou un enseignant et accéder à son dossier.",
      href: "/vie-scolaire/utilisateurs",
      icon: Users,
      badge: "Annuaire",
    },
    {
      title: "RDV, Demandes & Avis",
      description: "Suivre les rendez-vous, remarques et demandes liées à la vie scolaire.",
      href: "/vie-scolaire/demandes",
      icon: Clock,
      badge: "Suivi",
    },
    {
      title: "Messagerie & Mineurs",
      description: "Contacter rapidement un parent, un élève ou un enseignant en cas d'absence.",
      href: "/vie-scolaire/messages",
      icon: MessageSquare,
      badge: "Direct",
    },
  ];

  return (
    <div className="space-y-6 w-full">
      {/* En-tête */}
      <div className="bg-white rounded-3xl border border-navy/10 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Espace Vie Scolaire</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
              Bonjour, {profile.firstName} {profile.lastName}
            </h1>
            <p className="text-sm text-navy/60 mt-1">
              Suivi quotidien des présences, retards, alertes enseignants et échanges familles.
            </p>
          </div>
          <Link
            href="/vie-scolaire/presences"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-navy text-white text-sm font-bold hover:bg-navy/90 transition-colors shadow-sm shrink-0"
          >
            <Award className="w-4 h-4 text-turquoise" />
            <span>Ouvrir les présences</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Alertes urgentes enseignants (temps réel) */}
      <TeacherUrgentAlertsBanner />

      {/* Indicateurs clés */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-navy/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/50">Séances aujourd&apos;hui</span>
            <Calendar className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-3xl font-black text-navy">{sessionsToday}</div>
        </div>
        <div className="bg-white rounded-2xl border border-navy/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/50">Absences enregistrées</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-black text-rose-600">{totalAbsences}</div>
        </div>
        <div className="bg-white rounded-2xl border border-navy/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/50">Retards enregistrés</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600">{totalLates}</div>
        </div>
        <div className="bg-white rounded-2xl border border-navy/10 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/50">Élèves suivis</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-black text-navy">{totalStudents}</div>
        </div>
      </div>

      {/* Accès rapides */}
      <div>
        <h2 className="text-sm font-black uppercase tracking-wider text-navy/60 mb-3">
          Modules Vie Scolaire
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white rounded-2xl border border-navy/10 p-5 shadow-sm hover:border-turquoise hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-vlight flex items-center justify-center text-navy group-hover:bg-turquoise/15 group-hover:text-teal-dark transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy/5 text-navy/60">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-navy group-hover:text-teal-dark transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-navy/60 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-bold text-teal-dark">
                  <span>Accéder</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
