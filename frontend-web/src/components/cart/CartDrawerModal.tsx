"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  X,
  Trash2,
  CheckCircle2,
  CreditCard,
  Building2,
  Lock,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";
import { useCart, EXTRA_RESOURCES_PRICE_DA } from "@/context/CartContext";
import { apiFetch, formatDa, PaymentMode, ProfileDto } from "@/lib/api";
import { getSession } from "@/lib/auth";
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
  const [students, setStudents] = useState<ProfileDto[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("COMPTANT");
  const [payChannel, setPayChannel] = useState<"school" | "card">("school");
  const [selectedCenter, setSelectedCenter] = useState("Centre Siège — Bd Macta, Sidi Bel Abbès");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdEnrollment, setCreatedEnrollment] = useState<any>(null);

  useEffect(() => {
    if (!isCartOpen) return;
    const sess = getSession();
    apiFetch<ProfileDto[]>("/users?role=ETUDIANT")
      .then((list) => {
        setStudents(list);
        if (sess?.user?.role === "ETUDIANT") {
          setSelectedStudentId(sess.user.id);
        } else if (list.length > 0 && !selectedStudentId) {
          setSelectedStudentId(list[0].id);
        }
      })
      .catch(() => {});
  }, [isCartOpen, selectedStudentId]);

  if (!isCartOpen) return null;

  const handleValidateEnrollment = async () => {
    if (!selectedStudentId || items.length === 0) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await apiFetch("/enrollments", {
        method: "POST",
        body: JSON.stringify({
          studentId: selectedStudentId,
          offerIds: items.map((i) => i.offer.id),
          paymentMode,
        }),
      });
      setCreatedEnrollment(res);
      setStep("success");
    } catch (e: any) {
      setError(e.message || "Erreur lors de l'enregistrement de l'inscription");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsCartOpen(false);
    if (step === "success") {
      clearCart();
      setStep("cart");
      setCreatedEnrollment(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={handleClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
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
                    {itemCount}
                  </span>
                </h2>
                <p className="text-xs text-slate-500">Ecole_AI • Tarification en Dinars (DA)</p>
              </div>
            </div>
            <button onClick={handleClose} className="p-2 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {step !== "success" && (
            <div className="grid grid-cols-3 border-b border-slate-200 bg-white text-[11px] font-bold text-center">
              <button
                onClick={() => setStep("cart")}
                className={`py-2.5 border-b-2 cursor-pointer ${
                  step === "cart" ? "border-blue-600 text-blue-600 bg-blue-50/30" : "border-transparent text-slate-500"
                }`}
              >
                1. Panier ({itemCount})
              </button>
              <button
                onClick={() => itemCount > 0 && setStep("info")}
                disabled={itemCount === 0}
                className={`py-2.5 border-b-2 cursor-pointer ${
                  step === "info" ? "border-blue-600 text-blue-600 bg-blue-50/30" : "border-transparent text-slate-500 disabled:opacity-40"
                }`}
              >
                2. Élève &amp; Campus
              </button>
              <button
                onClick={() => itemCount > 0 && setStep("payment")}
                disabled={itemCount === 0}
                className={`py-2.5 border-b-2 cursor-pointer ${
                  step === "payment" ? "border-blue-600 text-blue-600 bg-blue-50/30" : "border-transparent text-slate-500 disabled:opacity-40"
                }`}
              >
                3. Échéancier &amp; Validation
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            {step === "cart" && (
              <>
                {items.length === 0 ? (
                  <div className="text-center py-16 space-y-4">
                    <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-black text-slate-800">Votre panier est vide</h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      Sélectionnez une matière ou un pack BEM/BAC dans le catalogue pour démarrer votre inscription.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Offres sélectionnées</span>
                      <button onClick={clearCart} className="text-xs text-rose-600 font-semibold cursor-pointer">
                        Vider le panier
                      </button>
                    </div>

                    {items.map((cartItem) => (
                      <div key={cartItem.offer.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              {cartItem.offer.categoryLabel}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 mt-1">{cartItem.offer.title}</h4>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {cartItem.offer.levelLabel} • {cartItem.offer.schedule}
                            </div>
                          </div>
                          <button onClick={() => removeFromCart(cartItem.offer.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-600">Engagement :</span>
                          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                            <button
                              onClick={() => updateCycle(cartItem.offer.id, "mensuel")}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                cartItem.billingCycle === "mensuel" ? "bg-blue-600 text-white" : "text-slate-600"
                              }`}
                            >
                              Mensuel ({formatDa(cartItem.offer.monthlyRate || cartItem.offer.price)})
                            </button>
                            <button
                              onClick={() => updateCycle(cartItem.offer.id, "trimestre")}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                cartItem.billingCycle === "trimestre" ? "bg-blue-600 text-white" : "text-slate-600"
                              }`}
                            >
                              Trimestre ({formatDa(cartItem.offer.quarterlyRate || cartItem.offer.price * 3)})
                            </button>
                          </div>
                        </div>

                        <label className="pt-2 border-t border-slate-200/60 flex items-center gap-2 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={cartItem.includeExtraResources}
                            onChange={() => toggleExtraResources(cartItem.offer.id)}
                            className="w-4 h-4 rounded text-blue-600"
                          />
                          <span className="font-semibold text-slate-700 flex-1">
                            Polycopiés &amp; Annales corrigées (+{formatDa(EXTRA_RESOURCES_PRICE_DA)})
                          </span>
                        </label>

                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                          <span className="text-slate-500">Sous-total :</span>
                          <span className="font-black text-slate-900 text-sm">{formatDa(cartItem.computedPrice)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {step === "info" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                    Élève / Apprenant à inscrire
                  </label>
                  <select
                    data-testid="student-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstName} {s.lastName} (@{s.pseudo}) — {s.levelCode || "N/A"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                    Campus d&apos;affectation
                  </label>
                  <select
                    value={selectedCenter}
                    onChange={(e) => setSelectedCenter(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                  >
                    <option>Centre Siège — Bd Macta, Sidi Bel Abbès</option>
                    <option>Annexe Gambetta — Pôle Sciences</option>
                    <option>100% En ligne (Classe Virtuelle Jitsi)</option>
                  </select>
                </div>
              </div>
            )}

            {step === "payment" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-2">
                    Échéancier de paiement (en DA)
                  </label>
                  <select
                    data-testid="payment-mode-select"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                  >
                    <option value="COMPTANT">Comptant (1 seul versement)</option>
                    <option value="ECHEANCIER_2">Échéancier en 2 tranches</option>
                    <option value="ECHEANCIER_3">Échéancier en 3 tranches</option>
                    <option value="ECHEANCIER_4">Échéancier en 4 tranches</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPayChannel("school")}
                    className={`p-4 rounded-2xl border-2 text-left cursor-pointer ${
                      payChannel === "school" ? "border-blue-600 bg-blue-50/50" : "border-slate-200"
                    }`}
                  >
                    <Building2 className="w-5 h-5 text-blue-600 mb-2" />
                    <div className="text-xs font-bold text-slate-900">Guichet de l&apos;École</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Espèces / Chèque sur place</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayChannel("card")}
                    className={`p-4 rounded-2xl border-2 text-left cursor-pointer ${
                      payChannel === "card" ? "border-blue-600 bg-blue-50/50" : "border-slate-200"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-teal-600 mb-2" />
                    <div className="text-xs font-bold text-slate-900">Carte CIB / Edahabia</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">Validation immédiate</div>
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Conformément à la règle <strong>F02.6</strong>, l&apos;accès aux classes reste bloqué
                    (<code>NON_VALIDE_NON_AUTORISE</code>) jusqu&apos;à validation administrative du dossier et du 1er règlement.
                  </span>
                </div>
              </div>
            )}

            {step === "success" && createdEnrollment && (
              <div data-testid="enrollment-success-banner" className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-slate-900">
                  Inscription Pédagogique Enregistrée !
                </h3>
                <p className="text-xs text-slate-600">
                  Référence : <strong className="text-blue-700 font-mono">{createdEnrollment.reference}</strong> • Montant :{" "}
                  <strong>{formatDa(createdEnrollment.totalAmountDa)}</strong>
                </p>
                <div className="inline-block rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">
                  Statut initial : {createdEnrollment.accessStatus}
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Rendez-vous dans l&apos;Espace Admin/Caisse pour encaisser la tranche et autoriser l&apos;accès à la classe.
                </p>
                <div className="pt-3 flex flex-col sm:flex-row gap-2 justify-center">
                  <Link href="/etudiant" onClick={handleClose} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                    Voir l&apos;Espace Élève
                  </Link>
                  <Link href="/admin" onClick={handleClose} className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
                    Ouvrir Caisse &amp; Admin
                  </Link>
                </div>
              </div>
            )}
          </div>

          {step !== "success" && items.length > 0 && (
            <div className="p-5 sm:p-6 border-t border-slate-200 bg-slate-50/90 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-slate-500 font-medium">Total estimé :</div>
                <div data-testid="cart-total-da" className="text-2xl font-black text-slate-900">
                  {formatDa(totalPrice)}
                </div>
              </div>

              {step === "cart" && (
                <button
                  data-testid="cart-next-info-btn"
                  onClick={() => setStep("info")}
                  className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  <span>Continuer</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {step === "info" && (
                <button
                  data-testid="cart-next-payment-btn"
                  onClick={() => setStep("payment")}
                  className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  <span>Passer au règlement</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {step === "payment" && (
                <button
                  data-testid="validate-enrollment-btn"
                  disabled={submitting || !selectedStudentId}
                  onClick={handleValidateEnrollment}
                  className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{submitting ? "Enregistrement..." : "Valider l'Inscription"}</span>
                </button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
