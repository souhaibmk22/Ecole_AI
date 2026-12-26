"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  Send,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({
    parentName: "",
    phone: "",
    email: "",
    level: "college",
    subject: "maths",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <section id="contact" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Diagnostic &amp; Inscription</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Demandez votre bilan pédagogique gratuit
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Échangez avec l&apos;un de nos directeurs pédagogiques pour identifier les besoins
            de votre enfant et construire son plan de réussite personnalisé.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Formulaire Gauche */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-xl">
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 space-y-4"
              >
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  Demande bien reçue !
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Merci {form.parentName}. Notre conseiller pédagogique va vous contacter au{" "}
                  <strong className="text-slate-900">{form.phone}</strong> sous 24h ouvrées pour convenir de votre créneau de bilan gratuit.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-4 text-xs font-bold text-blue-600 hover:underline"
                >
                  Envoyer une autre demande
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nom &amp; Prénom du parent *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.parentName}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      placeholder="Ex: Sophie Martin"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Numéro de téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Ex: 06 12 34 56 78"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Adresse email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="votre.email@exemple.fr"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Classe de l&apos;élève
                    </label>
                    <select
                      value={form.level}
                      onChange={(e) => setForm({ ...form, level: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                    >
                      <option value="primaire">Primaire (CE1 à CM2)</option>
                      <option value="college">Collège (6ème à 3ème)</option>
                      <option value="lycee">Lycée (Seconde à Terminale)</option>
                      <option value="superieur">Supérieur / Prépa</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Matière prioritaire
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                    >
                      <option value="maths">Mathématiques</option>
                      <option value="francais">Français / Philosophie</option>
                      <option value="physique">Physique-Chimie</option>
                      <option value="anglais">Anglais &amp; Langues</option>
                      <option value="general">Toutes matières (Remise à niveau)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Précisions ou besoins particuliers (Optionnel)
                  </label>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Ex: Difficultés de méthode, préparation au Brevet, manque de confiance..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/35 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <span>Envoi en cours...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Demander mon bilan gratuit sans engagement</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 pt-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Données confidentielles • Aucun engagement • Réponse sous 24h</span>
                </div>
              </form>
            )}
          </div>

          {/* Coordonnées & Accompagnement Droite */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-8 shadow-xl space-y-6">
              <div>
                <h3 className="text-xl font-black">
                  Contacter notre direction
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Une équipe pédagogique à votre écoute pour vous conseiller.
                </p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Téléphone (Accueil)</div>
                    <div className="text-sm font-bold text-white">01 42 30 55 10</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Email</div>
                    <div className="text-sm font-bold text-white">contact@ecole-soutienplus.fr</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Horaires d&apos;ouverture</div>
                    <div className="text-xs font-semibold text-slate-200">Du Lundi au Samedi : 9h00 – 19h30</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Siège Pédagogique</div>
                    <div className="text-xs font-semibold text-slate-200">12, rue des Écoles, 75005 Paris</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Garanties */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Nos engagements auprès des familles
              </h4>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="text-teal-600 font-bold">✓</span>
                  <span>Diagnostic de niveau complet offert</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-teal-600 font-bold">✓</span>
                  <span>Professeurs sélectionnés et testés</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-teal-600 font-bold">✓</span>
                  <span>Possibilité de changer d&apos;enseignant à tout moment</span>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
