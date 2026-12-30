"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  CalendarCheck,
  FileCheck,
  Award,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  Sparkles,
  BookOpen,
  MessageSquare,
  Loader2,
  Wallet,
  Tag,
  CreditCard,
  Clock,
  UserCircle,
} from "lucide-react";
import { Profile, ROLE_LABEL, type Role, isDirectionRole, isAdminOrDirectionRole } from "@/lib/types";
import NotificationBell from "@/components/platform/NotificationBell";
import MessageIndicatorButton from "@/components/platform/MessageIndicatorButton";
import MobileBottomNav from "@/components/platform/MobileBottomNav";
import TopProgressBar from "@/components/platform/TopProgressBar";
import { logoutGatewayAction } from "@/app/login/actions";

interface PlatformShellProps {
  user: Profile;
  children: React.ReactNode;
}

export default function PlatformShell({ user, children }: PlatformShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // Dès que l'URL change (la nouvelle page est chargée), on désactive l'indicateur de transition
  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    document.cookie = "demo_user=; path=/; max-age=0";
    await logoutGatewayAction().catch(() => {});
    router.push("/login");
    router.refresh();
  };

  interface NavItem {
    label: string;
    href: string;
    icon: any;
  }

  interface NavGroup {
    sectionTitle?: string;
    items: NavItem[];
  }

  // Groupes de navigation selon le rôle avec séparations pédagogiques claires et ergonomiques
  const getNavGroups = (role: Role): NavGroup[] => {
    if (isDirectionRole(role)) {
      return [
        {
          sectionTitle: "Gouvernance & Finances",
          items: [
            { label: "Vue Globale", href: "/super-admin", icon: LayoutDashboard },
            { label: "Finances, Caisse & Paie (DA)", href: "/super-admin/finances", icon: Wallet },
            { label: "Gestion des Offres", href: "/admin/catalogue", icon: Tag },
            { label: "Journal d'Audit", href: "/super-admin/audit", icon: ShieldAlert },
          ],
        },
        {
          sectionTitle: "Gestion Scolaire & Directs",
          items: [
            { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users },
            { label: "Classes, Matières & Salles", href: "/admin/classes", icon: GraduationCap },
            { label: "Planning & Directs", href: "/admin/planning", icon: Calendar },
            { label: "Présences & Émargements", href: "/admin/presences", icon: Award },
          ],
        },
        {
          sectionTitle: "Pédagogie & Échanges",
          items: [
            { label: "Devoirs & Évaluations", href: "/admin/devoirs", icon: FileCheck },
            { label: "Supports & Cours", href: "/admin/cours", icon: BookOpen },
            { label: "Demandes, RDV & Avis", href: "/admin/demandes", icon: Calendar },
            { label: "Salons Automatiques", href: "/admin/salons", icon: MessageSquare },
            { label: "Messagerie & Mineurs", href: "/admin/messages", icon: MessageSquare },
          ],
        },
      ];
    }
    if (role === "VIE_SCOLAIRE") {
      return [
        {
          sectionTitle: "Vie Scolaire",
          items: [
            { label: "Tableau de bord", href: "/vie-scolaire", icon: LayoutDashboard },
            { label: "Présences & Appel", href: "/vie-scolaire/presences", icon: Award },
            { label: "Planning & EDT", href: "/vie-scolaire/planning", icon: Calendar },
            { label: "Utilisateurs & Liens", href: "/vie-scolaire/utilisateurs", icon: Users },
            { label: "RDV & Demandes", href: "/vie-scolaire/demandes", icon: Calendar },
            { label: "Messagerie & Mineurs", href: "/vie-scolaire/messages", icon: MessageSquare },
          ],
        },
      ];
    }
    if (role === "ADMIN") {
      return [
        {
          sectionTitle: "Administration",
          items: [
            { label: "Tableau de bord", href: "/admin", icon: LayoutDashboard },
            { label: "Caisse & F02.6", href: "/admin/caisse", icon: CreditCard },
            { label: "Gestion des Offres", href: "/admin/catalogue", icon: Tag },
          ],
        },
        {
          sectionTitle: "Gestion Scolaire & Directs",
          items: [
            { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users },
            { label: "Classes, Matières & Salles", href: "/admin/classes", icon: GraduationCap },
            { label: "Planning & Directs", href: "/admin/planning", icon: Calendar },
            { label: "Présences & Émargements", href: "/admin/presences", icon: Award },
          ],
        },
        {
          sectionTitle: "Pédagogie & Échanges",
          items: [
            { label: "Devoirs & Évaluations", href: "/admin/devoirs", icon: FileCheck },
            { label: "Supports & Cours", href: "/admin/cours", icon: BookOpen },
            { label: "Demandes, RDV & Avis", href: "/admin/demandes", icon: Calendar },
            { label: "Salons Automatiques", href: "/admin/salons", icon: MessageSquare },
            { label: "Messagerie & Mineurs", href: "/admin/messages", icon: MessageSquare },
          ],
        },
      ];
    }
    if (role === "PROF") {
      return [
        {
          sectionTitle: "Espace Enseignant",
          items: [
            { label: "Tableau de bord", href: "/prof", icon: LayoutDashboard },
            { label: "Planning & Directs", href: "/prof/planning", icon: Calendar },
            { label: "Disponibilités & Présences", href: "/prof/disponibilites", icon: Clock },
          ],
        },
        {
          sectionTitle: "Pédagogie & Devoirs",
          items: [
            { label: "Devoirs & Corrections", href: "/prof/devoirs", icon: FileCheck },
            { label: "Supports de Cours", href: "/prof/cours", icon: BookOpen },
            { label: "Bilans, Avis & Absence", href: "/prof/bilans", icon: Award },
            { label: "Mes Paiements", href: "/prof/paiements", icon: CreditCard },
          ],
        },
        {
          sectionTitle: "Communication",
          items: [
            { label: "Messagerie Pédagogique", href: "/prof/messages", icon: MessageSquare },
          ],
        },
      ];
    }
    if (role === "PARENT") {
      return [
        {
          sectionTitle: "Suivi de l'Élève",
          items: [
            { label: "Tableau de bord", href: "/parent", icon: LayoutDashboard },
            { label: "Planning & Présences", href: "/parent/planning", icon: Calendar },
          ],
        },
        {
          sectionTitle: "Travail & Évaluations",
          items: [
            { label: "Cours & Supports", href: "/parent/cours", icon: BookOpen },
            { label: "Devoirs & Travail", href: "/parent/devoirs", icon: FileCheck },
            { label: "Notes & Bulletins", href: "/parent/notes", icon: Award },
          ],
        },
        {
          sectionTitle: "Relation École & Offres",
          items: [
            { label: "Catalogue des Offres", href: "/parent/catalogue", icon: Tag },
            { label: "Paiements & Offres (DA)", href: "/parent/paiements", icon: CreditCard },
            { label: "Cours Partic., RDV & Avis", href: "/demandes", icon: Calendar },
            { label: "Messagerie Établissement", href: "/parent/messages", icon: MessageSquare },
          ],
        },
      ];
    }
    // etudiant (Élève / Enfant)
    return [
      {
        sectionTitle: "Mon Quotidien & Directs",
        items: [
          { label: "Tableau de bord", href: "/etudiant", icon: LayoutDashboard },
          { label: "Planning & Directs", href: "/etudiant/planning", icon: Calendar },
        ],
      },
      {
        sectionTitle: "Mes Cours & Devoirs",
        items: [
          { label: "Mes Devoirs", href: "/etudiant/devoirs", icon: FileCheck },
          { label: "Mes Cours & Documents", href: "/etudiant/cours", icon: BookOpen },
        ],
      },
      {
        sectionTitle: "Résultats & Échanges",
        items: [
          { label: "Mes Notes & Progrès", href: "/etudiant/notes", icon: Award },
          { label: "Mes Présences", href: "/etudiant/presences", icon: CalendarCheck },
          { label: "Catalogue des Offres", href: "/etudiant/catalogue", icon: Tag },
          { label: "Mon État Financier", href: "/etudiant/finances", icon: CreditCard },
          { label: "Cours Partic., RDV & Avis", href: "/demandes", icon: Calendar },
          { label: "Messagerie & Salons", href: "/etudiant/messages", icon: MessageSquare },
        ],
      },
    ];
  };

  const navGroups = getNavGroups(user.role);

  const getRoleBadgeStyle = (role: Role) => {
    switch (role) {
      case "SUPER_ADMIN":
      case "DIRECTION":
        return "bg-purple-500/20 text-purple-300 border-purple-400/30";
      case "ADMIN":
      case "VIE_SCOLAIRE":
        return "bg-orange/20 text-orange border-orange/30";
      case "PROF":
        return "bg-turquoise/20 text-turquoise border-turquoise/30";
      case "PARENT":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-400/30";
      case "ETUDIANT":
      default:
        return "bg-blue-400/20 text-sky-300 border-blue-400/30";
    }
  };

  const fullName =
    user.firstName || user.lastName
      ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
      : user.email || "Utilisateur";

  const initials =
    user.firstName && user.lastName
      ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col md:flex-row relative">
      {/* 🚀 Barre de progression de navigation supérieure globale et instantanée sur chaque clic */}
      <TopProgressBar />

      {/* Mobile Topbar */}
      <div className="md:hidden bg-[#1a2e3b] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="École SoutienPlus"
            width={140}
            height={45}
            className="h-8 w-auto brightness-0 invert object-contain"
          />
        </Link>
        <div className="flex items-center gap-2.5">
          <MessageIndicatorButton role={user.role} />
          <NotificationBell />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop Overlay (Clic extérieur pour fermer immédiatement) */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="md:hidden fixed inset-0 z-40 bg-navy/70 backdrop-blur-xs animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Desktop & Mobile Drawer — 100% Fixe sur la gauche */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 md:z-30 w-72 sm:w-80 md:w-72 max-w-[85vw] h-screen overflow-y-auto bg-[#1a2e3b] text-white flex flex-col justify-between p-6 transition-transform duration-300 shadow-2xl md:shadow-none md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top: Logo & Nav */}
        <div>
          <div className="mb-8 hidden md:block pt-2">
            <Link href="/" className="block">
              <Image
                src="/logo.png"
                alt="École SoutienPlus"
                width={180}
                height={55}
                className="h-10 w-auto brightness-0 invert object-contain"
              />
            </Link>
          </div>

          {/* User Profile Card */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 mb-6 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-turquoise to-teal-dark text-white font-black flex items-center justify-center text-sm shadow-md shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate" title={fullName}>
                  {fullName}
                </div>
                <div className="text-[11px] text-white/50 truncate" title={user.email || ""}>
                  {user.email || ""}
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                      user.role
                    )}`}
                  >
                    {ROLE_LABEL[user.role]}
                  </span>
                </div>
              </div>
            </div>

            {user.className && (
              <div className="pt-2 border-t border-white/10">
                <div
                  title={`Classe & Groupe : ${user.className}`}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-sky-200 bg-sky-500/15 border border-sky-400/30 px-2.5 py-1.5 rounded-xl w-full"
                >
                  <span className="shrink-0 text-xs">🏫</span>
                  <span className="truncate flex-1 font-semibold">{user.className}</span>
                </div>
              </div>
            )}
          </div>

          {/* Nav groups avec séparations visuelles élégantes */}
          <nav className="space-y-4">
            {navGroups.map((group, groupIdx) => (
              <div key={`group-${groupIdx}`} className="space-y-1">
                {group.sectionTitle && (
                  <div className="flex items-center gap-2 px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-wider text-white/35 select-none">
                    <span>{group.sectionTitle}</span>
                    <div className="h-px bg-white/10 flex-1 ml-1" />
                  </div>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isRoot =
                      item.href === "/admin" ||
                      item.href === "/super-admin" ||
                      item.href === "/prof" ||
                      item.href === "/etudiant" ||
                      item.href === "/parent";

                    const isCurrent = isRoot
                      ? pathname === item.href
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                    const isPending = pendingHref === item.href;
                    const isActive = isPending || (isCurrent && !pendingHref);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          if (pathname !== item.href) {
                            setPendingHref(item.href);
                          }
                          setMobileOpen(false);
                        }}
                        className={`flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition-all relative group cursor-pointer ${
                          isPending
                            ? "bg-orange/90 text-white shadow-lg shadow-orange/20 ring-2 ring-orange/40 scale-[1.02]"
                            : isActive
                            ? "bg-orange text-white shadow-lg shadow-orange/20"
                            : "text-white/70 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 transition-transform ${isPending ? "scale-110" : ""}`} />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {/* Badge animé lors du clic sur l'élément */}
                        {isPending && (
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-white bg-white/20 px-2 py-0.5 rounded-full shrink-0 shadow-2xs animate-pulse">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Ouverture...</span>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom: Logout & Site Link */}
        <div className="pt-6 border-t border-white/10 space-y-2">
          <Link
            href="/profil"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <UserCircle className="w-4 h-4 text-sky-300" />
            <span>Mon Profil</span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-white/60 hover:text-turquoise hover:bg-white/5 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-turquoise" />
            <span>Voir le site vitrine</span>
          </Link>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold text-white/80 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loggingOut ? (
              <Loader2 className="w-4 h-4 text-red-400 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4 text-red-400" />
            )}
            <span>{loggingOut ? "Déconnexion..." : "Se déconnecter"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area with Desktop Top Bar */}
      <main
        className={`flex-1 md:ml-72 flex flex-col min-w-0 min-h-screen relative ${
          user.role === "ETUDIANT" ? "bg-[#f4f7f9]/40" : "bg-[#f4f7f9]"
        }`}
      >
        {/* Arrière-plan 3D Éducatif 100% Fixe dans le viewport pour l'espace Élève / Enfant */}
        {user.role === "ETUDIANT" && (
          <div
            className="fixed inset-0 md:left-72 pointer-events-none z-0 opacity-35 transition-opacity duration-500"
            style={{
              backgroundImage: `url('/images/student-bg.jpg')`,
              backgroundAttachment: "fixed",
              backgroundPosition: "center center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
            }}
            aria-hidden="true"
          />
        )}

        {/* Desktop Top Header */}
        <header className="hidden md:flex items-center justify-between px-8 lg:px-10 py-3.5 bg-white border-b border-navy/10 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-navy/60">
            {pendingHref ? (
              <div className="flex items-center gap-2 text-orange font-bold animate-pulse">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-orange" />
                <span>Chargement de la page...</span>
              </div>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>École SoutienPlus</span>
                <span className="text-navy/30">•</span>
                <span className="text-navy/80 font-medium">Session sécurisée active</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <MessageIndicatorButton role={user.role} />
            <NotificationBell />
          </div>
        </header>

        <div className="flex-1 p-3.5 sm:p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto pb-24 md:pb-12 relative z-10">
          {children}
        </div>
      </main>

      {/* 📱 Barre de navigation fixe inférieure sur Mobile (Bottom Tab Bar) */}
      <MobileBottomNav role={user.role} />
    </div>
  );
}
