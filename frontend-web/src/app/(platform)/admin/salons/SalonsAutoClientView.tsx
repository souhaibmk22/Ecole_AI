"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  Users,
  Megaphone,
  GraduationCap,
  Shield,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Lock,
} from "lucide-react";
import { syncAutoChannelsAction } from "./actions";

const TYPE_META: Record<
  string,
  { label: string; desc: string; badge: string; icon: any; readonlyFor: string }
> = {
  parent_announcements: {
    label: "Annonces Parents (par classe)",
    desc: "Parents rattachés aux élèves de la classe + Profs + Staff",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Users,
    readonlyFor: "Lecture seule pour les parents",
  },
  announcement: {
    label: "Annonces Élèves & Adultes (par classe)",
    desc: "Tous les élèves de la classe (incl. adultes sans parent) + Profs + Staff",
    badge: "bg-orange/10 text-orange-dark border-orange/20",
    icon: Megaphone,
    readonlyFor: "Lecture seule pour les élèves",
  },
  teachers_team: {
    label: "Équipe & Annonces Professeurs",
    desc: "Tous les enseignants actifs + Direction / Admin / Vie Scolaire",
    badge: "bg-teal-50 text-teal-dark border-teal-200",
    icon: GraduationCap,
    readonlyFor: "Échange interne équipe pédagogique",
  },
  staff_internal: {
    label: "Coordination Direction & Administration",
    desc: "Direction, Super Admin, Admin et Vie Scolaire uniquement",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    icon: Shield,
    readonlyFor: "Interne — invisible aux profs/parents/élèves",
  },
};

export default function SalonsAutoClientView({
  initialChannels,
  canSync,
}: {
  initialChannels: any[];
  canSync: boolean;
}) {
  const [channels, setChannels] = useState<any[]>(initialChannels);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setErr(null);
    const res = await syncAutoChannelsAction();
    setSyncing(false);
    if (res.success) {
      setChannels(res.data);
      setToast("Tous les salons automatiques ont été créés et synchronisés.");
      setTimeout(() => setToast(null), 4000);
    } else {
      setErr(res.error || "Erreur lors de la synchronisation.");
    }
  };

  const groups = [
    "staff_internal",
    "teachers_team",
    "parent_announcements",
    "announcement",
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-dark text-xs font-black uppercase tracking-wider mb-2 border border-teal-200/60">
            <MessageSquare className="w-3.5 h-3.5 text-turquoise" />
            Architecture des Salons
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Salons Automatiques d&apos;Annonces
          </h1>
          <p className="text-sm text-navy/60 mt-1">
            Groupes gérés automatiquement par classe et par rôle (Parents, Élèves/Adultes, Professeurs, Direction &amp; Administration).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/messages"
            className="px-4 py-2.5 rounded-2xl bg-blue-vlight border border-navy/10 text-xs font-bold text-navy hover:bg-navy/5"
          >
            Ouvrir la Messagerie &rarr;
          </Link>
          {canSync && (
            <button
              type="button"
              disabled={syncing}
              onClick={handleSync}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-orange hover:bg-orange/90 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Synchronisation..." : "Synchroniser les salons"}</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}
      {err && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{err}</span>
        </div>
      )}

      {/* Vue d'ensemble par famille */}
      <div className="space-y-6">
        {groups.map((typeKey) => {
          const meta = TYPE_META[typeKey];
          const Icon = meta.icon;
          const items = channels.filter((c) => c.type === typeKey);

          return (
            <div
              key={typeKey}
              className="bg-white rounded-3xl p-6 border border-navy/10 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-vlight flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-navy" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-navy">{meta.label}</h2>
                    <p className="text-xs text-navy/60">{meta.desc}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black border w-fit ${meta.badge}`}>
                  <Lock className="w-3 h-3" />
                  {meta.readonlyFor}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-dashed border-navy/15 p-5 text-xs text-navy/50 text-center">
                  Aucun salon créé pour cette catégorie. Cliquez sur{" "}
                  <strong>« Synchroniser les salons »</strong> pour les générer automatiquement.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {items.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-navy/10 bg-slate-50 p-4 space-y-2"
                    >
                      <div className="font-black text-xs text-navy truncate" title={c.title}>
                        {c.title}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-navy/60">
                        <span>{c.participantsCount ?? 0} membre(s)</span>
                        <span>{c.messagesCount ?? 0} message(s)</span>
                      </div>
                      <Link
                        href="/admin/messages"
                        className="inline-block text-[11px] font-bold text-teal-dark hover:underline"
                      >
                        Publier / consulter &rarr;
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
