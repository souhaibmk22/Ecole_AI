"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface OfferItem {
  id: string;
  title: string;
  category: "soutien_regulier" | "stage_intensif" | "preparation_examens" | "cours_particulier";
  categoryLabel: string;
  level: "primaire" | "college" | "lycee" | "superieur";
  levelLabel: string;
  subject: string;
  format: "collectif" | "individuel";
  formatLabel: string;
  price: number;
  priceUnit: string; // "mois", "stage", "heure"
  monthlyRate?: number;
  quarterlyRate?: number;
  durationLabel: string;
  schedule: string;
  teacher: {
    name: string;
    role: string;
    experience: string;
    avatarUrl?: string;
  };
  description: string;
  objectives: string[];
  recommended?: boolean;
}

export interface CartItem {
  offer: OfferItem;
  billingCycle: "mensuel" | "trimestre" | "unique";
  computedPrice: number;
  includeExtraResources: boolean;
}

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

  // Charger depuis localStorage au démarrage si disponible
  useEffect(() => {
    try {
      const saved = localStorage.getItem("soutienplus_cart");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch {}
  }, []);

  // Sauvegarder
  useEffect(() => {
    try {
      localStorage.setItem("soutienplus_cart", JSON.stringify(items));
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
    extraResources: boolean
  ) => {
    let price = offer.price;
    if (billingCycle === "trimestre" && offer.quarterlyRate) {
      price = offer.quarterlyRate;
    } else if (billingCycle === "mensuel" && offer.monthlyRate) {
      price = offer.monthlyRate;
    }
    if (extraResources) {
      price += 1500;
    }
    return price;
  };

  const addToCart = (
    offer: OfferItem,
    billingCycle: "mensuel" | "trimestre" | "unique" = offer.priceUnit === "mois" ? "trimestre" : "unique",
    extraResources: boolean = false
  ) => {
    const computedPrice = calculateItemPrice(offer, billingCycle, extraResources);

    setItems((prev) => {
      const existing = prev.find((it) => it.offer.id === offer.id);
      if (existing) {
        return prev.map((it) =>
          it.offer.id === offer.id
            ? { ...it, billingCycle, computedPrice, includeExtraResources: extraResources }
            : it
        );
      }
      return [...prev, { offer, billingCycle, computedPrice, includeExtraResources: extraResources }];
    });

    setIsOpen(true);
  };

  const updateCycle = (offerId: string, billingCycle: "mensuel" | "trimestre") => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.offer.id === offerId) {
          const computedPrice = calculateItemPrice(it.offer, billingCycle, it.includeExtraResources);
          return { ...it, billingCycle, computedPrice };
        }
        return it;
      })
    );
  };

  const toggleExtraResources = (offerId: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.offer.id === offerId) {
          const nextVal = !it.includeExtraResources;
          const computedPrice = calculateItemPrice(it.offer, it.billingCycle, nextVal);
          return { ...it, includeExtraResources: nextVal, computedPrice };
        }
        return it;
      })
    );
  };

  const removeFromCart = (offerId: string) => {
    setItems((prev) => prev.filter((it) => it.offer.id !== offerId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalPrice = items.reduce((sum, item) => sum + item.computedPrice, 0);
  const itemCount = items.length;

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
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
