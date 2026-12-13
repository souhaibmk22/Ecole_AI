"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Calendar,
  Award,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  BookOpen,
  CreditCard,
  Loader2,
  Home,
  Tag,
  UserCog,
  HeartHandshake,
  Users,
} from "lucide-react";
import { AuthUser, clearSession, getSession, ROLE_LABEL, UserRole } from "@/lib/auth";

interface NavItem {
  label: string;
  href: string;
  icon: any;
}

interface NavGroup {
  sectionTitle?: string;
  items: NavItem[];
}

function getNavGroups(role: UserRole): NavGroup[] {
  if (role === "SUPER_ADMIN" || role === "DIRECTION") {
    return [
      {
        sectionTitle: "Pilotage",
        items: [
          { label: "Vue Direction", href: "/super-admin", icon: LayoutDashboard },
          { label: "Journal d'Audit", href: "/super-admin/audit", icon: ShieldAlert },
        ],
      },
      {
        sectionTitle: "Scolarité & Offres",
        items: [
          { label: "Caisse & F02.6", href: "/admin", icon: CreditCard },
          { label: "Catalogue (DA)", href: "/admin/catalogue", icon: Tag },
          { label: "Planning EDT", href: "/admin/planning", icon: Calendar },
          { label: "Classes", href: "/admin/classes", icon: GraduationCap },
        ],
      },
      {
        sectionTitle: "Comptes & Vie Scolaire",
        items: [
          { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users },
          { label: "Familles", href: "/admin/familles", icon: HeartHandshake },
          { label: "Appel & Profs", href: "/admin/presences", icon: Award },
          { label: "Hist. Présences", href: "/vie-scolaire/historique", icon: BookOpen },
          { label: "Mon Profil", href: "/profil", icon: UserCog },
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
          { label: "Appel & Profs", href: "/admin/presences", icon: Award },
          { label: "Hist. Présences", href: "/vie-scolaire/historique", icon: BookOpen },
          { label: "Planning EDT", href: "/vie-scolaire/planning", icon: Calendar },
          { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users },
          { label: "Familles", href: "/admin/familles", icon: HeartHandshake },
          { label: "Mon Profil", href: "/profil", icon: UserCog },
        ],
      },
    ];
  }

  if (role === "ADMIN") {
    return [
      {
        sectionTitle: "Administration",
        items: [
          { label: "Caisse & F02.6", href: "/admin", icon: CreditCard },
          { label: "Catalogue (DA)", href: "/admin/catalogue", icon: Tag },
          { label: "Planning EDT", href: "/admin/planning", icon: Calendar },
          { label: "Classes", href: "/admin/classes", icon: GraduationCap },
          { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users },
          { label: "Familles", href: "/admin/familles", icon: HeartHandshake },
          { label: "Appel & Profs", href: "/admin/presences", icon: Award },
          { label: "Hist. Présences", href: "/vie-scolaire/historique", icon: BookOpen },
          { label: "Mon Profil", href: "/profil", icon: UserCog },
        ],
      },
    ];
  }

  if (role === "PROF") {
    return [
      {
        sectionTitle: "Espace Enseignant",
        items: [
          { label: "Tableau de bord Prof", href: "/prof", icon: LayoutDashboard },
          { label: "Mon Emploi du Temps", href: "/prof/planning", icon: Calendar },
          { label: "Historique de Présences", href: "/prof/presences", icon: Award },
          { label: "Catalogue Offres (DA)", href: "/catalogue", icon: BookOpen },
          { label: "Mon Profil & MDP", href: "/profil", icon: UserCog },
        ],
      },
    ];
  }

  if (role === "PARENT") {
    return [
      {
        sectionTitle: "Espace Famille",
        items: [
          { label: "Suivi de mes Enfants", href: "/parent", icon: LayoutDashboard },
          { label: "Emploi du Temps Enfant", href: "/parent/planning", icon: Calendar },
          { label: "Présences & Assiduité", href: "/parent/presences", icon: Award },
          { label: "Catalogue Offres (DA)", href: "/catalogue", icon: BookOpen },
          { label: "Mon Profil & MDP", href: "/profil", icon: UserCog },
        ],
      },
    ];
  }

  return [
    {
      sectionTitle: "Espace Apprenant",
      items: [
        { label: "Mon Tableau de Bord", href: "/etudiant", icon: LayoutDashboard },
        { label: "Mon Emploi du Temps", href: "/etudiant/planning", icon: Calendar },
        { label: "Mes Présences & Retards", href: "/etudiant/presences", icon: Award },
        { label: "Catalogue Offres (DA)", href: "/catalogue", icon: BookOpen },
        { label: "Mon Profil & MDP", href: "/profil", icon: UserCog },
      ],
    },
  ];
}

export default function PlatformShell({
  expectedRoles,
  children,
}: {
  expectedRoles?: UserRole[];
  children: (ctx: { user: AuthUser }) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const sess = getSession();
    if (!sess?.user) {
      router.replace(`/login?redirectTo=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    if (expectedRoles && !expectedRoles.includes(sess.user.role)) {
      // Allow SUPER_ADMIN/DIRECTION everywhere in admin
      if (!(sess.user.role === "DIRECTION" || sess.user.role === "SUPER_ADMIN")) {
        router.replace("/login");
        return;
      }
    }
    setUser(sess.user);
    setChecked(true);
  }, [pathname, router, expectedRoles]);

  const handleLogout = () => {
    clearSession();
    router.push("/login");
  };

  if (!checked || !user) {
    return (
      <div className="min-h-screen bg-blue-vlight flex items-center justify-center">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-navy/10 flex items-center gap-3 text-sm font-bold text-navy">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Vérification de votre session...</span>
        </div>
      </div>
    );
  }

  const navGroups = getNavGroups(user.role);

  return (
    <div className="min-h-screen bg-blue-vlight flex text-navy">
      {/* Sidebar Desktop compacte et efficace */}
      <aside className="hidden lg:flex w-60 bg-white border-r border-navy/10 flex-col justify-between p-3.5 sticky top-0 h-screen">
        <div className="space-y-3.5 overflow-y-auto pr-0.5">
          <Link href="/" className="flex items-center gap-2 px-1.5 pt-0.5">
            <Image src="/logo.png" alt="Ecole_AI" width={150} height={40} className="h-7 w-auto object-contain" />
          </Link>

          {/* Profil carte compacte */}
          <Link
            href="/profil"
            data-testid="sidebar-profile-card"
            className="block bg-blue-vlight/60 hover:bg-blue-vlight rounded-xl p-2.5 border border-navy/10 transition-colors"
          >
            <div className="text-[11px] font-black text-navy truncate">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-[10px] font-mono text-navy/60 truncate">@{user.pseudo}</div>
            <div className="mt-1.5 flex items-center justify-between gap-1.5">
              <span className="inline-block px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-black uppercase truncate">
                {ROLE_LABEL[user.role] || user.role}
              </span>
              <span className="text-[10px] font-bold text-orange shrink-0">Profil →</span>
            </div>
          </Link>

          {/* Navigation compacte */}
          <nav className="space-y-3">
            {navGroups.map((group, gi) => (
              <div key={gi}>
                {group.sectionTitle && (
                  <div className="px-2.5 mb-1 text-[9px] font-black uppercase tracking-wider text-navy/45">
                    {group.sectionTitle}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                          active
                            ? "bg-navy text-white shadow-sm"
                            : "text-navy/75 hover:bg-blue-vlight/70 hover:text-navy"
                        }`}
                      >
                        <item.icon className={`w-3.5 h-3.5 shrink-0 ${active ? "text-turquoise" : "text-navy/50"}`} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="space-y-1 pt-2.5 border-t border-navy/10">
          <Link
            href="/"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-navy/70 hover:bg-slate-100"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Site Vitrine</span>
          </Link>
          <button
            data-testid="logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Mobile */}
        <header className="lg:hidden bg-white border-b border-navy/10 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <Link href="/">
            <Image src="/logo.png" alt="Ecole_AI" width={140} height={38} className="h-8 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-blue-vlight px-2.5 py-1 rounded-full">
              @{user.pseudo}
            </span>
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-xl bg-slate-100">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="lg:hidden bg-white border-b border-navy/10 px-4 py-3 space-y-1">
            {navGroups.flatMap((g) => g.items).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-xs font-bold text-navy"
              >
                {item.label}
              </Link>
            ))}
            <button onClick={handleLogout} className="block py-2 text-xs font-bold text-rose-600">
              Déconnexion
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children({ user })}
        </main>
      </div>
    </div>
  );
}
