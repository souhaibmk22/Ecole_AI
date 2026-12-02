"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { OfferDto } from "@/lib/api";

export interface OfferItem {
  id: string;
  code: string;
  title: string;
  titleAr?: string | null;
  category: "INITIALE" | "CONTINUE" | "SOUTIEN";
  categoryLabel: string;
  offerKind: "UNITE" | "PACKAGE" | "ABONNEMENT";
  level: string;
  levelLabel: string;
  subject: string;
  formatLabel: string;
  price: number; // En Dinars Algériens (DA)
  originalPrice?: number | null;
  priceUnit: string;
  monthlyRate?: number;
  quarterlyRate?: number;
  durationLabel: string;
  schedule: string;
  teacher: {
    name: string;
    role: string;
    experience: string;
  };
  description: string;
  objectives: string[];
  recommended?: boolean;
}

export function mapOfferDtoToItem(dto: OfferDto): OfferItem {
  const categoryLabels: Record<string, string> = {
    SOUTIEN: "Soutien scolaire",
    INITIALE: "Formation initiale",
    CONTINUE: "Formation continue",
  };
  const firstSubject = dto.offerSubjects?.[0]?.subject;
  const firstTeacher = firstSubject?.teacherSubjects?.[0]?.teacher;
  const teacherName = firstTeacher
    ? `Prof. ${firstTeacher.firstName} ${firstTeacher.lastName}`
    : "Équipe Pédagogique SBA";

  const isAnnual = dto.durationType === "ANNEE";
  const isTrimestre = dto.durationType === "TRIMESTRE";

  return {
    id: dto.id,
    code: dto.code,
    title: dto.title,
    titleAr: dto.titleAr,
    category: dto.trainingType,
    categoryLabel: categoryLabels[dto.trainingType] || dto.trainingType,
    offerKind: dto.offerKind,
    level: dto.levelCode,
    levelLabel: dto.level?.labelFr || dto.levelCode,
    subject: firstSubject?.name || dto.title,
    formatLabel: `${dto.offerKind} • ${dto.unitFormat.replace("_", " ")}`,
    price: dto.priceDa,
    originalPrice: dto.originalPriceDa,
    priceUnit: isAnnual ? "an" : isTrimestre ? "trimestre" : "mois",
    monthlyRate: dto.priceDa,
    quarterlyRate: isAnnual || isTrimestre ? dto.priceDa : Math.round(dto.priceDa * 3 * 0.9),
    durationLabel: `${dto.sessionsCount} séances • ${dto.hoursPerWeek}h/sem.`,
    schedule: dto.scheduleSummary || "Planning flexible (Sidi Bel Abbès / En ligne)",
    teacher: {
      name: teacherName,
      role: "Enseignant certifié — Programmes officiels MEN",
      experience: "Encadrement BEM / BAC",
    },
    description: dto.description,
    objectives: dto.objectives?.length
      ? dto.objectives
      : ["Maîtrise complète du programme officiel algérien", "Séries d'exercices corrigés et examens blancs"],
    recommended: dto.recommended,
  };
}

export interface CartItem {
  offer: OfferItem;
  billingCycle: "mensuel" | "trimestre" | "unique";
  computedPrice: number;
  includeExtraResources: boolean;
}

export const EXTRA_RESOURCES_PRICE_DA = 1500;

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  isCartOpen: boolean;
  activeOfferModal: OfferItem | null;
  openCart: () => void;
  closeCart: () => void;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (offer: OfferItem, billingCycle?: "mensuel" | "trimestre" | "unique", extraResources?: boolean) => void;
  removeFromCart: (offerId: string) => void;
  updateCycle: (offerId: string, billingCycle: "mensuel" | "trimestre") => void;
  toggleExtraResources: (offerId: string) => void;
  clearCart: () => void;
  openOfferModal: (offer: OfferItem) => void;
  closeOfferModal: () => void;
  totalPrice: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeOfferModal, setActiveOfferModal] = useState<OfferItem | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ecole_ai_cart_v1");
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ecole_ai_cart_v1", JSON.stringify(items));
    } catch {}
  }, [items]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const setIsCartOpen = (open: boolean) => setIsOpen(open);
  const openOfferModal = (offer: OfferItem) => setActiveOfferModal(offer);
  const closeOfferModal = () => setActiveOfferModal(null);

  const calculateItemPrice = (
    offer: OfferItem,
    billingCycle: "mensuel" | "trimestre" | "unique",
    extraResources: boolean,
  ) => {
    let price = offer.price;
    if (billingCycle === "trimestre" && offer.quarterlyRate) {
      price = offer.quarterlyRate;
    } else if (billingCycle === "mensuel" && offer.monthlyRate) {
      price = offer.monthlyRate;
    }
    if (extraResources) price += EXTRA_RESOURCES_PRICE_DA;
    return price;
  };

  const addToCart = (
    offer: OfferItem,
    billingCycle: "mensuel" | "trimestre" | "unique" = "mensuel",
    extraResources = false,
  ) => {
    setItems((prev) => {
      if (prev.some((i) => i.offer.id === offer.id)) {
        return prev;
      }
      const computedPrice = calculateItemPrice(offer, billingCycle, extraResources);
      return [...prev, { offer, billingCycle, computedPrice, includeExtraResources: extraResources }];
    });
  };

  const removeFromCart = (offerId: string) => {
    setItems((prev) => prev.filter((item) => item.offer.id !== offerId));
  };

  const updateCycle = (offerId: string, billingCycle: "mensuel" | "trimestre") => {
    setItems((prev) =>
      prev.map((item) =>
        item.offer.id === offerId
          ? {
              ...item,
              billingCycle,
              computedPrice: calculateItemPrice(item.offer, billingCycle, item.includeExtraResources),
            }
          : item,
      ),
    );
  };

  const toggleExtraResources = (offerId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.offer.id !== offerId) return item;
        const nextExtra = !item.includeExtraResources;
        return {
          ...item,
          includeExtraResources: nextExtra,
          computedPrice: calculateItemPrice(item.offer, item.billingCycle, nextExtra),
        };
      }),
    );
  };

  const clearCart = () => setItems([]);
  const totalPrice = items.reduce((sum, item) => sum + item.computedPrice, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        isCartOpen: isOpen,
        activeOfferModal,
        openCart,
        closeCart,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateCycle,
        toggleExtraResources,
        clearCart,
        openOfferModal,
        closeOfferModal,
        totalPrice,
        itemCount: items.length,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
