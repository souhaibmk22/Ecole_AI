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
  GraduationCap,
  MessageCircle,
  Users,
} from "lucide-react";
import { gatewayFetch } from "@/lib/api";

export default function Contact() {
  const [mode, setMode] = useState<"contact" | "teacher">("contact");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    level: "Lycée (3AS / BAC)",
    subject: "Mathématiques",
    message: "",
  });
  const [teacherForm, setTeacherForm] = useState({
    fullName: "",
    phone: "",
    whatsapp: "",
    email: "",
    specialty: "Mathématiques",
    experience: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await gatewayFetch<{ message?: string }>("/public/contact", {
        method: "POST",
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          subject: `${form.level} • ${form.subject}`,
          message: form.message || `Demande de bilan pédagogique (${form.level} — ${form.subject}).`,
        }),
      });
      setSubmittedMsg(res?.message || "Votre demande a bien été envoyée à notre équipe.");
      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(err?.message || "Impossible d'envoyer le message pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await gatewayFetch<{ message?: string }>("/public/teacher-application", {
        method: "POST",
        body: JSON.stringify(teacherForm),
      });
      setSubmittedMsg(res?.message || "Votre candidature a bien été transmise à la Direction.");
      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(err?.message || "Impossible d'envoyer votre candidature pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-20 md:py-28 bg-slate-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Contact &amp; Recrutement</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Nous contacter ou rejoindre notre équipe
          </h2>
          <p className="text-base sm:text-lg text-slate-600 mt-3 font-normal leading-relaxed">
            Parents et élèves : demandez un bilan pédagogique gratuit. Enseignants : postulez directement auprès de notre Direction.
          </p>
        </div>

        {/* Sélecteur 2 onglets pleine largeur */}
        <div className="max-w-2xl mx-auto mb-10 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("contact");
              setSubmitted(false);
              setErrorMsg(null);
            }}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
              mode === "contact"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Parent / Élève — Contact</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("teacher");
              setSubmitted(false);
              setErrorMsg(null);
            }}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
              mode === "teacher"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Postuler comme Enseignant</span>
          </button>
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
                  {mode === "teacher" ? "Candidature bien reçue !" : "Demande bien reçue !"}
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">{submittedMsg}</p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-4 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Envoyer un autre message
                </button>
              </motion.div>
            ) : mode === "contact" ? (
              <form onSubmit={handleContactSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    {errorMsg}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nom &amp; Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Ex : Kamel Zerrouki"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Ex : 05 55 12 34 56"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Adresse email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="votre.email@exemple.dz"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Niveau scolaire
                    </label>
                    <select
                      value={form.level}
                      onChange={(e) => setForm({ ...form, level: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                    >
                      <option>Primaire (1AP – 5AP)</option>
                      <option>Collège / CEM (1AM – 4AM)</option>
                      <option>Lycée (3AS / BAC)</option>
                      <option>Supérieur / Formation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Matière prioritaire
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                    >
                      <option>Mathématiques</option>
                      <option>Physique-Chimie</option>
                      <option>Sciences Naturelles</option>
                      <option>Français / Anglais / Arabe</option>
                      <option>Toutes matières</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Expliquez-nous les besoins de l'élève ou posez votre question..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-blue-600 focus:bg-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? "Envoi en cours..." : "Envoyer ma demande"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleTeacherSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    {errorMsg}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nom &amp; Prénom *
                    </label>
                    <input
                      type="text"
                      required
                      value={teacherForm.fullName}
                      onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
                      placeholder="Ex : Prof. Karim Benali"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={teacherForm.phone}
                      onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                      placeholder="Ex : 06 61 22 33 44"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Numéro WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={teacherForm.whatsapp}
                      onChange={(e) => setTeacherForm({ ...teacherForm, whatsapp: e.target.value })}
                      placeholder="Si différent du téléphone"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={teacherForm.email}
                      onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                      placeholder="nom@exemple.dz"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Matière / Spécialité *
                    </label>
                    <input
                      type="text"
                      required
                      value={teacherForm.specialty}
                      onChange={(e) => setTeacherForm({ ...teacherForm, specialty: e.target.value })}
                      placeholder="Ex : Mathématiques, Physique..."
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Années d&apos;expérience
                    </label>
                    <input
                      type="text"
                      value={teacherForm.experience}
                      onChange={(e) => setTeacherForm({ ...teacherForm, experience: e.target.value })}
                      placeholder="Ex : 5 ans (Lycée / BEM)"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Présentation &amp; disponibilités
                  </label>
                  <textarea
                    rows={3}
                    value={teacherForm.message}
                    onChange={(e) => setTeacherForm({ ...teacherForm, message: e.target.value })}
                    placeholder="Diplômes, niveaux enseignés, créneaux disponibles..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-slate-900 text-sm focus:border-slate-900 focus:bg-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{loading ? "Envoi en cours..." : "Envoyer ma candidature"}</span>
                </button>
              </form>
            )}
            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 pt-4">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Données confidentielles • Réponse de la Direction sous 24h</span>
            </div>
          </div>

          {/* Coordonnées & WhatsApp Droite */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white rounded-3xl p-8 shadow-xl space-y-6">
              <div>
                <h3 className="text-xl font-black">Contacter notre direction</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Une équipe pédagogique à votre écoute en présentiel, par téléphone ou WhatsApp.
                </p>
              </div>
              <div className="space-y-4 border-t border-white/10 pt-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Téléphone (Accueil)</div>
                    <a href="tel:+21348751020" className="text-sm font-bold text-white hover:underline">
                      +213 (0) 48 75 10 20
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">WhatsApp Direct</div>
                    <a
                      href="https://wa.me/21348751020"
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-bold text-emerald-300 hover:underline"
                    >
                      Discuter sur WhatsApp →
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Email</div>
                    <div className="text-sm font-bold text-white">contact@ecole-ai.dz</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Horaires</div>
                    <div className="text-xs font-semibold text-slate-200">Dimanche au Samedi : 08h30 – 19h30</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase">Campus Principal</div>
                    <div className="text-xs font-semibold text-slate-200">
                      Boulevard de la Macta, Sidi Bel Abbès (22000), Algérie
                    </div>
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
