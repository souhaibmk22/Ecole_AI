"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Phone, Mail, MapPin, Clock, Sparkles, Send, CheckCircle2, ShieldCheck } from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({
    parentName: "",
    phone: "",
    email: "",
    level: "3AS",
    subject: "maths",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id="contact" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Orientation &amp; Secrétariat</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Demandez un bilan pédagogique ou un RDV administratif
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Échangez avec notre équipe pédagogique à Sidi Bel Abbès pour évaluer les lacunes et choisir la formule idéale.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-xl">
            {submitted ? (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12 space-y-4">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">Demande enregistrée !</h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Merci {form.parentName}. Le secrétariat pédagogique vous contactera au{" "}
                  <strong className="text-slate-900">{form.phone}</strong> sous 24h.
                </p>
                <button onClick={() => setSubmitted(false)} className="mt-4 text-xs font-bold text-blue-600 hover:underline cursor-pointer">
                  Envoyer une autre demande
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nom &amp; Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.parentName}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      placeholder="Ex: Kamel Zerrouki"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Téléphone (DZ) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Ex: 0550 10 20 30"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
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
                    placeholder="famille@ecole-ai.dz"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Niveau scolaire (Algérie)
                    </label>
                    <select
                      value={form.level}
                      onChange={(e) => setForm({ ...form, level: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                    >
                      <option value="5AP">Primaire (5AP)</option>
                      <option value="4AM">Moyen (1AM à 4AM BEM)</option>
                      <option value="3AS">Secondaire (1AS à 3AS BAC)</option>
                      <option value="ADULTE">Formation Continue / Adulte</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Matière / Objectif
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                    >
                      <option value="maths">Mathématiques</option>
                      <option value="physique">Physique-Chimie</option>
                      <option value="sciences">Sciences Naturelles</option>
                      <option value="pack">Pack Réussite BEM / BAC</option>
                      <option value="python">Formation Continue Python</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Message (Optionnel)
                  </label>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Ex: Demande de cours particulier ou renseignements sur l'échéancier en DA..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Demander mon bilan gratuit</span>
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 pt-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Données confidentielles • Réponse sous 24h</span>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-8 shadow-xl space-y-6">
              <div>
                <h3 className="text-xl font-black">Contacter l&apos;Administration</h3>
                <p className="text-xs text-slate-300 mt-1">Accueil physique pour dossiers et paiements en Dinars (DA).</p>
              </div>
              <div className="space-y-4 border-t border-white/10 pt-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0"><Phone className="w-4 h-4" /></div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Téléphone</div>
                    <div className="text-sm font-bold text-white">+213 (0)48 54 12 30</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0"><Mail className="w-4 h-4" /></div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Email</div>
                    <div className="text-sm font-bold text-white">contact@ecole-ai.dz</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0"><Clock className="w-4 h-4" /></div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Horaires</div>
                    <div className="text-xs font-semibold text-slate-200">Dimanche au Samedi : 08h30 – 19h00</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0"><MapPin className="w-4 h-4" /></div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Siège Pédagogique</div>
                    <div className="text-xs font-semibold text-slate-200">Boulevard de la Macta, 22000 Sidi Bel Abbès</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
