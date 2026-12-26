"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Trash2,
  CheckCircle2,
  CreditCard,
  Building2,
  Calendar,
  Lock,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  ChevronRight,
  HelpCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { submitCartEnrollmentAction } from "./actions";
import Link from "next/link";

export default function CartDrawerModal() {
  const {
    items,
    removeFromCart,
    updateCycle,
    toggleExtraResources,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    totalPrice,
    itemCount,
  } = useCart();

  const [step, setStep] = useState<"cart" | "info" | "payment" | "success">("cart");
  const [paymentMode, setPaymentMode] = useState<"card" | "school">("card");
  const [selectedCenter, setSelectedCenter] = useState<string>("Centre Ville (Siège)");
  
  // Form fields
  const [studentLastName, setStudentLastName] = useState("Dupont");
  const [studentFirstName, setStudentFirstName] = useState("Lucas");
  const [parentEmail, setParentEmail] = useState("parent.dupont@gmail.com");
  const [parentPhone, setParentPhone] = useState("06 12 34 56 78");
  const [studentLevel, setStudentLevel] = useState("3ème (Collège)");
  
  // Card fake inputs
  const [cardNumber, setCardNumber] = useState("4970 •••• •••• 4242");
  const [cardExp, setCardExp] = useState("12/28");
  const [cardCvc, setCardCvc] = useState("382");

  // Simulated / API Gateway confirmation payload
  const [confirmationCode, setConfirmationCode] = useState<string>("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  if (!isCartOpen) return null;

  const currency = "DA";

  const handleNextStep = () => {
    if (step === "cart") setStep("info");
    else if (step === "info") setStep("payment");
  };

  const handleProcessPayment = async () => {
    setSubmittingOrder(true);
    try {
      const res = await submitCartEnrollmentAction({
        offerIds: items.map((it) => it.offer.id),
        paymentMode,
        studentFirstName,
        studentLastName,
        parentEmail,
        parentPhone,
      });
      setConfirmationCode(res.reference);
      setStep("success");
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleClose = () => {
    setIsCartOpen(false);
    if (step === "success") {
      clearCart();
      setStep("cart");
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className="w-screen max-w-xl bg-white shadow-2xl flex flex-col border-l border-slate-200"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <span>Mon Panier &amp; Inscription</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {itemCount} {itemCount > 1 ? "offres" : "offre"}
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  École SoutienPlus • Réservation sécurisée
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="p-2 rounded-full hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stepper bar (visible if not success) */}
          {step !== "success" && (
            <div className="grid grid-cols-3 border-b border-slate-200 bg-white text-[11px] font-bold text-center">
              <button
                onClick={() => setStep("cart")}
                className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
                  step === "cart"
                    ? "border-blue-600 text-blue-600 bg-blue-50/30"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                1. Panier ({itemCount})
              </button>
              <button
                onClick={() => itemCount > 0 && setStep("info")}
                disabled={itemCount === 0}
                className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
                  step === "info"
                    ? "border-blue-600 text-blue-600 bg-blue-50/30"
                    : "border-transparent text-slate-500 hover:text-slate-800 disabled:opacity-40"
                }`}
              >
                2. Élève &amp; Dossier
              </button>
              <button
                onClick={() => itemCount > 0 && setStep("payment")}
                disabled={itemCount === 0}
                className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
                  step === "payment"
                    ? "border-blue-600 text-blue-600 bg-blue-50/30"
                    : "border-transparent text-slate-500 hover:text-slate-800 disabled:opacity-40"
                }`}
              >
                3. Règlement
              </button>
            </div>
          )}

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {/* STEP 1: CART LIST */}
            {step === "cart" && (
              <>
                {items.length === 0 ? (
                  <div className="text-center py-16 space-y-4">
                    <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-800">
                        Votre panier est vide
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                        Explorez notre catalogue et sélectionnez l&apos;unité d&apos;enseignement ou le stage adapté à votre enfant.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsCartOpen(false)}
                      className="px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Explorer le catalogue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Unités sélectionnées
                      </span>
                      <button
                        onClick={clearCart}
                        className="text-xs text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                      >
                        Vider le panier
                      </button>
                    </div>

                    {items.map((cartItem) => (
                      <div
                        key={cartItem.offer.id}
                        className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3 relative group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              {cartItem.offer.categoryLabel}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 mt-1">
                              {cartItem.offer.title}
                            </h4>
                            <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                              <span>{cartItem.offer.levelLabel}</span>
                              <span>•</span>
                              <span>{cartItem.offer.schedule}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => removeFromCart(cartItem.offer.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Retirer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Choix de cycle si récurrent */}
                        {cartItem.offer.priceUnit === "mois" && (
                          <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-600">
                              Engagement :
                            </span>
                            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                              <button
                                onClick={() => updateCycle(cartItem.offer.id, "mensuel")}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                  cartItem.billingCycle === "mensuel"
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                Mensuel ({(cartItem.offer.monthlyRate || cartItem.offer.price).toLocaleString("fr-FR")} {currency})
                              </button>
                              <button
                                onClick={() => updateCycle(cartItem.offer.id, "trimestre")}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                  cartItem.billingCycle === "trimestre"
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-slate-100"
                                }`}
                              >
                                Trimestre ({(cartItem.offer.quarterlyRate || (cartItem.offer.price * 3)).toLocaleString("fr-FR")} {currency})
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Option ressources pédagogiques supplémentaires (+1 500 DA) */}
                        <div className="pt-2 border-t border-slate-200/60">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={cartItem.includeExtraResources}
                              onChange={() => toggleExtraResources(cartItem.offer.id)}
                              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                            />
                            <span className="text-[11px] text-slate-700 font-semibold flex-1">
                              Pack ressources premium &amp; QCM auto-corrigés (+1 500 DA)
                            </span>
                            <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                              Recommandé
                            </span>
                          </label>
                        </div>

                        {/* Sous-total item */}
                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                          <span className="text-slate-500">Sous-total enseignement :</span>
                          <span className="font-black text-slate-900 text-sm">
                            {cartItem.computedPrice.toLocaleString("fr-FR")} {currency}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Bloc récapitulatif & avantages */}
                    <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/70 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-teal-900">
                        <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>Inclus avec votre inscription :</span>
                      </div>
                      <ul className="text-[11px] text-teal-800 space-y-1 list-disc list-inside">
                        <li>Fiche pédagogique &amp; intégration sur l&apos;emploi du temps</li>
                        <li>Accompagnement par des professeurs diplômés &amp; certifiés</li>
                        <li>Bilan de progression mensuel envoyé aux parents</li>
                        <li>Assistance pédagogique personnalisée</li>
                      </ul>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* STEP 2: STUDENT & DOSSIER INFO */}
            {step === "info" && (
              <div className="space-y-4">
                <div className="bg-blue-50/50 p-3.5 rounded-2xl border border-blue-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    i
                  </div>
                  <p className="text-xs text-blue-900 leading-snug">
                    Ces informations permettront d&apos;éditer la fiche d&apos;inscription pédagogique et d&apos;activer l&apos;accès à l&apos;emploi du temps de l&apos;élève.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nom de l&apos;élève *
                    </label>
                    <input
                      type="text"
                      value={studentLastName}
                      onChange={(e) => setStudentLastName(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Prénom de l&apos;élève *
                    </label>
                    <input
                      type="text"
                      value={studentFirstName}
                      onChange={(e) => setStudentFirstName(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Classe / Niveau scolaire *
                  </label>
                  <select
                    value={studentLevel}
                    onChange={(e) => setStudentLevel(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="6ème (Collège)">6ème (Collège)</option>
                    <option value="5ème (Collège)">5ème (Collège)</option>
                    <option value="4ème (Collège)">4ème (Collège)</option>
                    <option value="3ème (Collège)">3ème (Collège) - Prépa Brevet</option>
                    <option value="Seconde (Lycée)">Seconde générale &amp; techno</option>
                    <option value="Première (Lycée)">Première Spécialités</option>
                    <option value="Terminale (Lycée)">Terminale Spécialités - Objectif Bac</option>
                    <option value="Supérieur">Études Supérieures / Prépa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email du parent / responsable légal *
                  </label>
                  <input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    La convocation et les identifiants de l&apos;espace parent seront envoyés à cette adresse.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Téléphone de contact *
                  </label>
                  <input
                    type="tel"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Choix du Centre d'accueil */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Centre de rattachement ou En Ligne
                  </label>
                  <select
                    value={selectedCenter}
                    onChange={(e) => setSelectedCenter(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Centre Ville (Siège) - 12 rue des Écoles, Paris">
                      Centre Ville (Siège) - 12 rue des Écoles, 75005 Paris
                    </option>
                    <option value="Centre Ouest - 18 av. Victor Hugo, Boulogne">
                      Centre Ouest - 18 av. Victor Hugo, 92100 Boulogne
                    </option>
                    <option value="Centre Est - 7 av. de la République, Montreuil">
                      Centre Est - 7 av. de la République, 93100 Montreuil
                    </option>
                    <option value="100% En Direct & Visioconférence HD">
                      100% En Ligne &amp; Visioconférence Interactive
                    </option>
                  </select>
                </div>
              </div>
            )}

            {/* STEP 3: PAYMENT METHOD */}
            {step === "payment" && (
              <div className="space-y-4">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Mode de règlement
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Mode CB */}
                  <div
                    onClick={() => setPaymentMode("card")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      paymentMode === "card"
                        ? "border-blue-600 bg-blue-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <CreditCard className="w-5 h-5 text-blue-600" />
                      {paymentMode === "card" && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      )}
                    </div>
                    <div className="mt-3">
                      <div className="text-xs font-black text-slate-900">Carte bancaire</div>
                      <div className="text-[10px] text-slate-500">Paiement en ligne instantané</div>
                    </div>
                  </div>

                  {/* Mode sur place à l'école */}
                  <div
                    onClick={() => setPaymentMode("school")}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      paymentMode === "school"
                        ? "border-blue-600 bg-blue-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Building2 className="w-5 h-5 text-teal-600" />
                      {paymentMode === "school" && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      )}
                    </div>
                    <div className="mt-3">
                      <div className="text-xs font-black text-slate-900">À l&apos;école / Guichet</div>
                      <div className="text-[10px] text-slate-500">Espèces, Chèque, Chèques vacances</div>
                    </div>
                  </div>
                </div>

                {/* Formulaire Carte si sélectionné */}
                {paymentMode === "card" ? (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Paiement SSL 256-bit</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Sécurisé
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Numéro de carte
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Expiration
                        </label>
                        <input
                          type="text"
                          value={cardExp}
                          onChange={(e) => setCardExp(e.target.value)}
                          className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          CVC
                        </label>
                        <input
                          type="text"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                      <Building2 className="w-4 h-4 text-amber-700" />
                      <span>Règlement physique à l&apos;accueil de l&apos;école</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Votre inscription sera immédiatement pré-réservée sous le statut 
                      <strong className="text-amber-950 font-bold"> « Autorisé sous réserve de validation »</strong>.
                      Vous pourrez régler par chèque ou espèces auprès du secrétariat du {selectedCenter} avant la première séance.
                    </p>
                  </div>
                )}

                {/* Recapitulatif récap */}
                <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Élève inscrit :</span>
                    <span className="font-bold text-slate-900">{studentFirstName} {studentLastName}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Nombre d&apos;unités :</span>
                    <span className="font-bold text-slate-900">{itemCount}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-extrabold pt-2 border-t border-slate-200 text-sm">
                    <span>Total à régler :</span>
                    <span className="text-blue-700 text-base">{totalPrice.toLocaleString("fr-FR")} {currency}</span>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: SUCCESS CONFIRMATION */}
            {step === "success" && (
              <div className="text-center py-6 space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/10">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {paymentMode === "card" ? "Inscription Validée & Autorisée" : "Pré-inscription Confirmée"}
                  </span>
                  <h3 className="text-xl font-black text-slate-900 mt-2">
                    Félicitations pour votre inscription !
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto">
                    Le dossier pédagogique pour <strong className="text-slate-900 font-bold">{studentFirstName} {studentLastName}</strong> ({studentLevel}) a bien été enregistré.
                  </p>
                </div>

                {/* Card récapitulatif du reçu */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs text-slate-500">Numéro de dossier :</span>
                    <span className="text-xs font-mono font-black text-blue-700">{confirmationCode}</span>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs text-slate-500">Statut administratif :</span>
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                      <FileCheck className="w-3.5 h-3.5" />
                      {paymentMode === "card" ? "Payé & Validé" : "Réservé (Règlement sur place)"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs text-slate-500">Centre d&apos;accueil :</span>
                    <span className="text-xs font-semibold text-slate-800">{selectedCenter}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Montant :</span>
                    <span className="text-slate-900 font-black">{totalPrice.toLocaleString("fr-FR")} {currency}</span>
                  </div>
                </div>

                {/* Notifications & Suivi */}
                <div className="bg-blue-50/70 p-3.5 rounded-2xl border border-blue-200 text-left text-xs space-y-1">
                  <div className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Notification envoyée par email &amp; SMS</span>
                  </div>
                  <p className="text-blue-800 text-[11px]">
                    Un accusé de réception et le calendrier des séances ont été envoyés à <strong>{parentEmail}</strong>.
                  </p>
                </div>

                {/* Actions directes */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <Link
                    href="/etudiant"
                    onClick={handleClose}
                    className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 text-center flex items-center justify-center gap-1.5"
                  >
                    <span>Accéder à l&apos;espace élève</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={handleClose}
                    className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs text-center cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions (if not success) */}
          {step !== "success" && items.length > 0 && (
            <div className="p-5 sm:p-6 border-t border-slate-200 bg-slate-50/90 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">Total de la commande :</div>
                  <div className="text-2xl font-black text-slate-900 tracking-tight">
                    {totalPrice.toLocaleString("fr-FR")} <span className="text-sm font-semibold text-slate-500">{currency}</span>
                  </div>
                </div>

                {step === "cart" && (
                  <button
                    onClick={handleNextStep}
                    className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 hover:shadow-xl hover:shadow-blue-600/30 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Continuer l&apos;inscription</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {step === "info" && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setStep("cart")}
                      className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      Retour
                    </button>
                    <button
                      onClick={handleNextStep}
                      className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 hover:shadow-xl hover:shadow-blue-600/30 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span>Passer au règlement</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {step === "payment" && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setStep("info")}
                      className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      Retour
                    </button>
                    <button
                      onClick={handleProcessPayment}
                      disabled={submittingOrder}
                      className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 hover:shadow-xl hover:shadow-emerald-600/30 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {submittingOrder
                          ? "Validation..."
                          : paymentMode === "card"
                          ? `Payer ${totalPrice.toLocaleString("fr-FR")} ${currency}`
                          : "Confirmer la réservation"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
