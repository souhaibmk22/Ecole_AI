"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  EyeOff,
  Info,
  Layers,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { apiFetch, formatDa, OfferDto } from "@/lib/api";
import { AuthUser } from "@/lib/auth";
import { CartProvider, mapOfferDtoToItem, useCart } from "@/context/CartContext";
import CartDrawerModal from "@/components/cart/CartDrawerModal";
import PlatformShell from "@/components/platform/PlatformShell";

function formatDurationMeta(offer: OfferDto) {
  const weeksMap: Record<string, { label: string; weeks: number }> = {
    MENSUEL: { label: "Mensuel (4 sem.)", weeks: 4 },
    TRIMESTRE: { label: "Trimestre (12 sem.)", weeks: 12 },
    SEMESTRE: { label: "Semestre (20 sem.)", weeks: 20 },
    ANNEE: { label: "Annuel (36 sem.)", weeks: 36 },
    STAGE_COURT: { label: "Stage intensif", weeks: 2 },
  };
  const meta = weeksMap[offer.durationType] || { label: offer.durationType, weeks: 4 };
  const totalHours = Math.round((offer.hoursPerWeek || 2) * meta.weeks);
  const perSession = offer.sessionsCount > 0 ? Math.round(offer.priceDa / offer.sessionsCount) : offer.priceDa;
  return { ...meta, totalHours, perSession };
}

function DashboardCatalogueContent({ user }: { user: AuthUser }) {
  const { addToCart, items, setIsCartOpen, itemCount } = useCart();
  const [offers, setOffers] = useState<OfferDto[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>("");

  const [levelFilter, setLevelFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [hideOwned, setHideOwned] = useState(false);
  const [loading, setLoading] = useState(true);

  const canPurchase = user.role === "ETUDIANT" || user.role === "PARENT";
  const isManager = user.role === "ADMIN" || user.role === "DIRECTION" || user.role === "SUPER_ADMIN";

  useEffect(() => {
    setLoading(true);
    const promises: Promise<any>[] = [
      apiFetch<OfferDto[]>("/catalogue/offers"),
      apiFetch<any[]>("/catalogue/levels"),
    ];

    if (user.role === "ETUDIANT") {
      promises.push(apiFetch<any[]>(`/enrollments?studentId=${encodeURIComponent(user.id)}`).catch(() => []));
    } else if (user.role === "PARENT") {
      promises.push(apiFetch<any[]>(`/users/parent/${encodeURIComponent(user.id)}/children`).catch(() => []));
    }

    Promise.all(promises)
      .then(([off, lvls, extra]) => {
        setOffers(off);
        setLevels(lvls);
        if (user.role === "ETUDIANT" && Array.isArray(extra)) {
          setEnrollments(extra);
        } else if (user.role === "PARENT" && Array.isArray(extra)) {
          setChildren(extra);
          if (extra.length > 0) {
            setSelectedChildId(extra[0].student.id);
            setEnrollments(extra[0].enrollments || []);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [user.id, user.role]);

  useEffect(() => {
    if (user.role === "PARENT" && selectedChildId) {
      const child = children.find((c) => c.student.id === selectedChildId);
      setEnrollments(child?.enrollments || []);
    }
  }, [user.role, selectedChildId, children]);

  const ownedOfferMap = useMemo(() => {
    const map = new Map<string, { reference: string; accessStatus: string }>();
    for (const enr of enrollments) {
      for (const item of enr.items || []) {
        const oid = item.offerId || item.offer?.id;
        if (oid) {
          map.set(oid, { reference: enr.reference, accessStatus: enr.accessStatus });
        }
      }
    }
    return map;
  }, [enrollments]);

  const filtered = offers.filter((o) => {
    if (hideOwned && ownedOfferMap.has(o.id)) return false;
    if (levelFilter && o.levelCode !== levelFilter) return false;
    if (typeFilter && o.trainingType !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.title.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.code.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-orange" />
            Catalogue des Offres &amp; Tarifs à la Carte (Dinars DA)
          </h1>
          <p className="text-sm text-gray-500 font-medium">
            {canPurchase
              ? "Consultez la durée, le volume de séances et le coût par séance avant de valider votre panier."
              : "Catalogue officiel de l'établissement (consultation uniquement pour votre rôle)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === "PARENT" && children.length > 0 && (
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-navy"
            >
              {children.map((c) => (
                <option key={c.student.id} value={c.student.id}>
                  Offres pour : {c.student.firstName} {c.student.lastName}
                </option>
              ))}
            </select>
          )}
          {isManager && (
            <Link
              href="/admin/catalogue"
              className="inline-flex items-center gap-2 rounded-2xl bg-navy px-4 py-2.5 text-xs font-black text-white hover:opacity-90"
            >
              <Edit3 className="h-4 w-4 text-turquoise" />
              Gérer / Créer des Offres
            </Link>
          )}
          {canPurchase && (
            <button
              data-testid="dashboard-cart-btn"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange px-5 py-2.5 text-xs font-black text-white shadow-md shadow-orange/20 hover:bg-orange-dark cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              Mon Panier ({itemCount})
            </button>
          )}
        </div>
      </div>

      {!canPurchase && (
        <div
          data-testid="prof-catalogue-readonly"
          className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs font-bold text-blue-900 flex items-center gap-2"
        >
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Mode consultation ({user.role === "PROF" ? "Enseignant" : "Personnel"}) : l&apos;ajout au panier et l&apos;inscription sont réservés aux comptes Élèves et Parents.
          </span>
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-3 items-center">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher Maths, Physique, BEM, BAC..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold"
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs font-bold text-navy"
        >
          <option value="">Tous les niveaux</option>
          {levels.map((l) => (
            <option key={l.code} value={l.code}>
              {l.code} — {l.labelFr}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-xs font-bold text-navy"
        >
          <option value="">Tous les types</option>
          <option value="SOUTIEN">Soutien scolaire</option>
          <option value="INITIALE">Formation initiale</option>
          <option value="CONTINUE">Formation continue</option>
        </select>
        {ownedOfferMap.size > 0 && (
          <button
            data-testid="toggle-hide-owned-btn"
            type="button"
            onClick={() => setHideOwned(!hideOwned)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black cursor-pointer border transition-all ${
              hideOwned
                ? "bg-navy text-white border-navy"
                : "bg-gray-50 text-navy border-gray-200 hover:bg-gray-100"
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            {hideOwned ? "Tout afficher" : `Masquer acquis (${ownedOfferMap.size})`}
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500">Chargement du catalogue en Dinars (DA)...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center text-gray-500 text-sm">
          Aucune nouvelle offre à afficher selon vos filtres.
        </div>
      ) : (
        <div data-testid="dashboard-catalogue-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((offer) => {
            const ownedInfo = ownedOfferMap.get(offer.id);
            const inCart = items.some((i) => i.offer.id === offer.id);
            const meta = formatDurationMeta(offer);

            return (
              <div
                key={offer.id}
                data-testid={`dash-offer-${offer.code}`}
                className={`rounded-3xl border shadow-sm p-6 flex flex-col justify-between transition-shadow ${
                  ownedInfo
                    ? "bg-emerald-50/35 border-emerald-200"
                    : "bg-white border-gray-100 hover:shadow-md"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-vlight text-orange px-2.5 py-0.5 text-[10px] font-black uppercase">
                      <Tag className="w-3 h-3" /> {offer.levelCode} • {offer.offerKind}
                    </span>
                    {ownedInfo ? (
                      <span
                        data-testid={`owned-badge-${offer.code}`}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Déjà inscrit ({ownedInfo.reference})
                      </span>
                    ) : (
                      offer.recommended && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-black">
                          <Sparkles className="w-3 h-3" /> Populaire
                        </span>
                      )
                    )}
                  </div>

                  <h3 className="text-lg font-black text-navy leading-snug">{offer.title}</h3>
                  {offer.titleAr && <p className="text-xs text-turquoise font-bold mt-0.5">{offer.titleAr}</p>}
                  <p className="text-xs text-gray-500 mt-2 line-clamp-3">{offer.description}</p>

                  {/* Fiche Durée, Séances & Volume horaire */}
                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-gray-50/90 border border-gray-100 p-3 text-[11px]">
                    <div className="flex items-center gap-1.5 text-navy font-bold">
                      <Layers className="w-3.5 h-3.5 text-orange shrink-0" />
                      <span>{offer.sessionsCount} séances</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-navy font-bold">
                      <Clock className="w-3.5 h-3.5 text-turquoise shrink-0" />
                      <span>{offer.hoursPerWeek}h/sem. (~{meta.totalHours}h)</span>
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5 text-gray-600 pt-1 border-t border-gray-200/60">
                      <Calendar className="w-3.5 h-3.5 text-orange shrink-0" />
                      <span className="truncate">
                        <strong>{meta.label}</strong> • {offer.scheduleSummary || "Créneaux flexibles"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  <div>
                    {offer.originalPriceDa && (
                      <span className="block text-[11px] line-through text-gray-400">
                        {formatDa(offer.originalPriceDa)}
                      </span>
                    )}
                    <div className="text-xl font-black text-navy">{formatDa(offer.priceDa)}</div>
                    <div className="text-[10px] font-bold text-teal-dark">
                      {meta.label} • ~{formatDa(meta.perSession)} / séance
                    </div>
                  </div>

                  {!canPurchase ? (
                    <span
                      data-testid={`readonly-offer-btn-${offer.code}`}
                      className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-[11px] font-bold bg-gray-100 text-gray-500"
                    >
                      Consultation
                    </span>
                  ) : ownedInfo ? (
                    <button
                      type="button"
                      disabled
                      data-testid={`owned-disabled-btn-${offer.code}`}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black bg-emerald-100 text-emerald-800 cursor-not-allowed opacity-90"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Déjà dans vos cours
                    </button>
                  ) : (
                    <button
                      data-testid={`dash-add-offer-${offer.code}`}
                      onClick={() => addToCart(mapOfferDtoToItem(offer))}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black cursor-pointer transition-all ${
                        inCart
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-orange text-white hover:bg-orange-dark shadow-sm"
                      }`}
                    >
                      {inCart ? (
                        <>
                          <Check className="w-4 h-4" /> Dans le panier
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" /> Ajouter
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DashboardCataloguePage() {
  return (
    <CartProvider>
      <PlatformShell>
        {({ user }) => (
          <>
            <DashboardCatalogueContent user={user} />
            {(user.role === "ETUDIANT" || user.role === "PARENT") && <CartDrawerModal />}
          </>
        )}
      </PlatformShell>
    </CartProvider>
  );
}
